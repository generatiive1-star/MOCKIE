// MOCKIE - Gemini API Integration Layer (gemini.js)
// NOTE: For local execution without CORS blocks, this code is inlined inside index.html.


// Retrieve key from LocalStorage
export function getApiKey() {
  return localStorage.getItem('mockie_gemini_key') || '';
}

export function saveApiKey(key) {
  localStorage.setItem('mockie_gemini_key', key);
}

export function removeApiKey() {
  localStorage.removeItem('mockie_gemini_key');
}

// Temporary global debugging helper to meet approved debugging plan requirements
function logDebugInfo(locationName, extra = {}) {
  try {
    const localStorageKeys = Object.keys(localStorage);
    console.log(`[DEBUG LOG - gemini.js - ${locationName}]`, {
      questionsLength: extra.questionsLength !== undefined ? extra.questionsLength : "N/A",
      firstQuestion: extra.firstQuestion !== undefined ? extra.firstQuestion : "N/A",
      currentQuestionIndex: extra.currentQuestionIndex !== undefined ? extra.currentQuestionIndex : "N/A",
      selectedChapter: extra.selectedChapter !== undefined ? extra.selectedChapter : "N/A",
      localStorageKeys,
      ...extra
    });
  } catch (err) {
    console.error("Error in logDebugInfo helper inside gemini.js:", err);
  }
}


// Verify Key by sending a lightweight prompt to gemini-2.5-flash
export async function verifyApiKey(key) {
  if (!key) throw new Error('API Key is required.');
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: 'Respond with the word: OK' }] }],
        generationConfig: { responseMimeType: 'text/plain' }
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      const message = errorData.error?.message || 'Verification failed. Please check your API key.';
      if (response.status === 429) {
        throw new Error('Quota Exhausted: Your Gemini key has reached its rate limit.');
      }
      throw new Error(message);
    }
    
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (text) {
      return true;
    }
    throw new Error('No response from model.');
  } catch (e) {
    console.error("Gemini API Verification error: ", e);
    throw e;
  }
}

// Helper to sanitize control characters inside double-quoted JSON string values only.
// This preserves structural formatting such as commas, brackets, and external newlines.
function sanitizeJsonText(text) {
  if (typeof text !== 'string') return text;
  return text.replace(/"([^"\\]|\\.)*"/g, function(match) {
    return match
      .replace(/\r/g, "\\r")
      .replace(/\n/g, "\\n")
      .replace(/\t/g, "\\t");
  });
}

// Fallback helper to extract the first valid JSON array [...] or object {...} from response
function extractJson(text) {
  if (!text || typeof text !== 'string') return "";
  const firstBracket = text.indexOf('[');
  const firstBrace = text.indexOf('{');
  
  let startIdx = -1;
  let endIdx = -1;
  
  if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
    startIdx = firstBracket;
    endIdx = text.lastIndexOf(']');
  } else if (firstBrace !== -1) {
    startIdx = firstBrace;
    endIdx = text.lastIndexOf('}');
  }
  
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return text.substring(startIdx, endIdx + 1);
  }
  return text;
}

// Helper to log 200 characters before and after the failure position of a JSON parsing error
function logErrorContext(text, err) {
  try {
    const match = err.message.match(/at position (\d+)/i) || err.message.match(/column (\d+)/i);
    const pos = match ? parseInt(match[1], 10) : -1;
    if (pos !== -1) {
      console.log(`[Parse Error Position] ${pos}`);
      const start = Math.max(0, pos - 200);
      const end = Math.min(text.length, pos + 200);
      console.log("--- CONTEXT 200 CHARACTERS BEFORE & AFTER ERROR POSITION ---");
      console.log(text.substring(start, end));
      console.log("-------------------------------------------------------------");
      console.log("Character code at error position:", text.charCodeAt(pos));
      console.log("Exact character at error position:", JSON.stringify(text[pos]));
    } else {
      console.log("Could not extract error position from message:", err.message);
    }
  } catch (e) {
    console.error("Error logging context:", e);
  }
}

function cleanAndParseJson(text) {
  window.lastGeminiResponse = text;
  console.log("RAW GEMINI RESPONSE:", text);
  if (!text || typeof text !== 'string') {
    throw new Error('Invalid or empty response received from Gemini.');
  }
  
  let cleaned = text.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?/gi, '').replace(/```$/g, '').trim();
  }
  console.log("CLEANED RESPONSE:", cleaned);
  
  // Step 1: Attempt direct JSON parsing
  try {
    const parsed = JSON.parse(cleaned);
    window.lastParsedQuestions = parsed;
    return parsed;
  } catch (firstErr) {
    console.warn("Direct parse failed. Error:", firstErr.message);
    logErrorContext(cleaned, firstErr);
    
    // Step-2: Attempt parsing after sanitizing inside double-quoted string values only
    console.log("Attempting string value sanitization...");
    const sanitized = sanitizeJsonText(cleaned);
    try {
      const parsed = JSON.parse(sanitized);
      console.log("Sanitized parse succeeded!");
      window.lastParsedQuestions = parsed;
      return parsed;
    } catch (secondErr) {
      console.warn("Sanitized parse failed. Error:", secondErr.message);
      logErrorContext(sanitized, secondErr);
      
      // Step 3: Attempt parsing after extracting the first valid JSON array/object
      console.log("Attempting fallback JSON extraction...");
      const extracted = extractJson(cleaned);
      if (extracted && extracted !== cleaned) {
        console.log("Extracted candidate JSON:", extracted);
        try {
          const parsed = JSON.parse(extracted);
          window.lastParsedQuestions = parsed;
          return parsed;
        } catch (thirdErr) {
          console.warn("Extracted parse failed. Trying sanitized extracted...");
          const sanitizedExtracted = sanitizeJsonText(extracted);
          try {
            const parsed = JSON.parse(sanitizedExtracted);
            window.lastParsedQuestions = parsed;
            return parsed;
          } catch (fourthErr) {
            console.error("All parsing attempts failed.");
            logErrorContext(sanitizedExtracted, fourthErr);
            if (typeof alert === 'function') {
              alert("All JSON parsing attempts failed! First 500 characters of response:\n" + cleaned.substring(0, 500));
            }
            throw fourthErr;
          }
        }
      } else {
        console.error("All parsing attempts failed. Extraction did not yield a new candidate.");
        if (typeof alert === 'function') {
          alert("All JSON parsing attempts failed! First 500 characters of response:\n" + cleaned.substring(0, 500));
        }
        throw secondErr;
      }
    }
  }
}

// Call Gemini Helper
async function callGemini(prompt, isJson = true, systemInstruction = '', model = 'gemini-2.5-flash') {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error('Gemini API Key is missing. Please add your key in Settings.');
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {}
  };

  if (isJson) {
    payload.generationConfig.responseMimeType = 'application/json';
  }

  if (systemInstruction) {
    payload.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    if (response.status === 429) {
      throw new Error('Quota Exhausted: Gemini API rate limit reached. Please wait a minute and try again.');
    }
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `Gemini API Call failed with status ${response.status}`);
  }

  const data = await response.json();
  const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!resultText) {
    throw new Error('Empty response received from Gemini.');
  }

  return isJson ? cleanAndParseJson(resultText) : resultText;
}

// --- CHAPTER ANALYSIS ---
export async function analyzeStudyMaterial(materialText, pyqText = '') {
  const prompt = `
    Analyze the following study material. 
    ${pyqText ? `Also analyze these Previous Year Questions (PYQs) and map their importance:\n\n[PYQ TEXT START]\n${pyqText}\n[PYQ TEXT END]\n\n` : ''}
    
    [STUDY MATERIAL START]
    ${materialText.substring(0, 40000)} // Truncate safely
    [STUDY MATERIAL END]

    Generate a complete chapter analysis. 
    You MUST respond with a JSON object matching this exact schema:
    {
      "difficultyScore": 75, // Overall difficulty 0-100
      "summary": "Provide a comprehensive 3-paragraph executive summary of the content.",
      "concepts": [
        { "name": "Concept Title", "definition": "Clear explanation of this concept" }
      ],
      "formulas": [
        { "name": "Formula Name", "formula": "LaTeX format e.g. E = mc^2", "explanation": "Detailed parameter details" }
      ],
      "expectedTopics": [
        "Highly probable topic 1", "Highly probable topic 2"
      ],
      "difficulty": {
        "easy": ["Topic A", "Topic B"],
        "medium": ["Topic C", "Topic D"],
        "hard": ["Topic E"]
      },
      "estimatedStudyTime": 3, // Suggested study hours (integer)
      "recommendedRevisionCycles": 2, // Suggested revisions (integer)
      "pyqAnalysis": {
        "frequentTopics": ["Topic X", "Topic Y"],
        "numericalPatterns": ["Pattern description 1"],
        "weightage": "High (e.g. 15% of Exam)"
      }
    }
  `;

  const systemMessage = "You are an expert curriculum designer and senior examiner. Extract key facts, concepts, formulas, and recommendations in clean JSON formats. Do not wrap code blocks.";
  return await callGemini(prompt, true, systemMessage);
}

function ensureArray(data) {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object') {
    for (const key in data) {
      if (Array.isArray(data[key])) return data[key];
    }
    if (data.questionText || data.correctAnswer) return [data];
  }
  return [];
}

// --- QUESTION BANK GENERATOR ---
// Generate questions in chunked calls to avoid timeouts and token limits
export async function generateQuestionChunk(topicName, type, count, offset = 0) {
  let questionFormatInstructions = '';
  
  if (type === 'MCQ') {
    questionFormatInstructions = `
      Each question must be a Multiple Choice Question (MCQ) with exactly 4 options.
      Provide options as a string array of length 4.
      Provide correctAnswer as the index of the correct option (string: "0", "1", "2", or "3").
    `;
  } else if (type === 'MSQ') {
    questionFormatInstructions = `
      Each question must be a Multiple Select Question (MSQ) where one OR MORE options can be correct.
      Provide options as a string array of length 4.
      Provide correctAnswer as a JSON array of strings containing the indices of all correct options (e.g. ["0", "2"] or ["1", "2", "3"]).
    `;
  } else if (type === 'NAT') {
    questionFormatInstructions = `
      Each question must be a Numerical Answer Type (NAT) question requiring a specific numeric value as the answer.
      Do not provide options.
      Provide correctAnswer as a plain numeric string representing the exact value (e.g. "15.4" or "42").
    `;
  } else if (type === 'QQ') {
    questionFormatInstructions = `
      Each question must be a short conceptual MCQ suitable for a 30-second response.
      Provide options as a string array of length 4.
      Provide correctAnswer as the index string (e.g. "0").
    `;
  }

  const prompt = `
    Generate ${count} questions for the topic: "${topicName}".
    Question Type: ${type}
    Difficulty level mix: Easy, Medium, Hard.
    
    ${questionFormatInstructions}

    You MUST respond with a JSON array of objects, matching this exact schema:
    [
      {
        "type": "${type}",
        "difficulty": "EASY", // "EASY" | "MEDIUM" | "HARD"
        "questionText": "Clear, standalone question text...",
        "options": ["Option A", "Option B", "Option C", "Option D"], // Omit if NAT
        "correctAnswer": "0", // String index for MCQ/QQ, array ["0","2"] for MSQ, numeric string for NAT
        "explanation": "Detailed step-by-step reason explaining why this is correct."
      }
    ]
  `;

  console.log(`[PIPELINE LOG] 1. Before Gemini request - topicName: "${topicName}", type: "${type}", count: ${count}`);
  const systemMessage = "You are a professional examiner. Create high-quality, non-trivial, exam-standard questions. Provide clean JSON arrays without formatting wrappers.";
  const result = await callGemini(prompt, true, systemMessage);
  console.log(`[PIPELINE LOG] 2. After Gemini response - raw text length: ${result ? result.length : 0}`);
  const parsedArray = ensureArray(result);
  console.log(`[PIPELINE LOG] 3. After JSON parsing - generated question count: ${parsedArray.length}`);
  logDebugInfo("generateQuestionChunk (Question Generation Result)", {
    questionsLength: parsedArray.length,
    firstQuestion: parsedArray[0] || null,
    selectedChapter: topicName,
    currentQuestionIndex: "N/A",
    questionType: type
  });
  return parsedArray;
}

// --- WEAK TOPIC PRACTICE TEST GENERATOR ---
export async function generatePracticeQuestions(weakTopic, difficulty, count = 10) {
  const prompt = `
    Generate ${count} custom practice questions for the weak concept: "${weakTopic}".
    Target Difficulty: ${difficulty} (EASY, MEDIUM, or HARD).
    
    Format: Use standard Multiple Choice Questions (MCQ) format with 4 options.
    
    You MUST respond with a JSON array of objects, matching this exact schema:
    [
      {
        "type": "MCQ",
        "difficulty": "${difficulty}",
        "questionText": "Clear question text on ${weakTopic}...",
        "options": ["A", "B", "C", "D"],
        "correctAnswer": "0", // Index of correct option (string "0" to "3")
        "explanation": "Detailed explanation of the solution."
      }
    ]
  `;

  console.log(`[PIPELINE LOG] 1. Before Gemini request (Practice) - weakTopic: "${weakTopic}", difficulty: "${difficulty}", count: ${count}`);
  const systemMessage = `You are a helpful AI tutor. Create ${count} custom practice questions of ${difficulty} difficulty on ${weakTopic} to help the student master the concept.`;
  const result = await callGemini(prompt, true, systemMessage);
  console.log(`[PIPELINE LOG] 2. After Gemini response (Practice) - raw text length: ${result ? result.length : 0}`);
  const parsedArray = ensureArray(result);
  console.log(`[PIPELINE LOG] 3. After JSON parsing (Practice) - generated question count: ${parsedArray.length}`);
  logDebugInfo("generatePracticeQuestions (Question Generation Result)", {
    questionsLength: parsedArray.length,
    firstQuestion: parsedArray[0] || null,
    selectedChapter: weakTopic,
    currentQuestionIndex: "N/A",
    difficulty
  });
  return parsedArray;
}

// --- STATIC SAMPLE FALLBACK CHAPTER (Binary Search Trees) ---
// Permits testing out of the box if no Gemini key is provided!
export function getSampleChapterData() {
  const fileHash = "sample_hash_bst_101";
  
  const analysis = {
    difficultyScore: 68,
    summary: "A Binary Search Tree (BST) is a hierarchical node-based data structure where each node has at most two children. The defining property of a BST is that for any node, the values in its left subtree are strictly less than its value, and the values in its right subtree are strictly greater than its value. This property makes searching, insertion, and deletion operations highly efficient compared to linear arrays.\n\nThe time complexity of operations in a BST is directly proportional to the tree's height. In a balanced BST (like an AVL or Red-Black Tree), operations take logarithmic time O(log n). However, in the worst-case scenario where elements are inserted in sorted order, the tree degenerates into a skewed line (like a linked list), resulting in linear time complexity O(n). To prevent skewing, self-balancing trees are utilized in database indexing and file system storage.\n\nKey traversals include Inorder, Preorder, and Postorder. Notably, an inorder traversal of a BST visits the nodes in ascending sorted order. Applications of BSTs range from implementing sets and maps in standard libraries to managing memory allocations and routing tables.",
    concepts: [
      { name: "BST Property", definition: "For any node N, value(left child) < value(N) < value(right child)." },
      { name: "Inorder Traversal", definition: "A depth-first traversal strategy (Left, Node, Right) which yields elements in sorted, non-decreasing order." },
      { name: "Skewed Tree", definition: "A tree where every parent node has only one child, transforming operations to O(n) worst-case time." },
      { name: "Successor & Predecessor", definition: "The inorder successor is the smallest node in the right subtree; the predecessor is the largest node in the left subtree." }
    ],
    formulas: [
      { name: "Best/Average Case Search Time", formula: "O(\\log n)", explanation: "Occurs when the tree is balanced, minimizing path length." },
      { name: "Worst Case Space Complexity", formula: "O(n)", explanation: "Corresponds to the depth of call stacks during recursive operations on a skewed tree." },
      { name: "Max Nodes at Height h", formula: "2^{h+1} - 1", explanation: "Calculates the maximum capacity of a tree of height h (0-indexed)." }
    ],
    expectedTopics: [
      "Inorder Successor calculation after deletion",
      "Worst-case height of trees built from specific insertion orders",
      "Counting distinct BSTs possible for n keys"
    ],
    difficulty: {
      easy: ["Basic Traversals", "Searching in BST"],
      medium: ["Node Deletion Algorithms", "Finding Inorder Successor"],
      hard: ["Self-Balancing Rotations", "BST construction combinatorics"]
    },
    estimatedStudyTime: 3,
    recommendedRevisionCycles: 2,
    pyqAnalysis: {
      frequentTopics: ["Deletion cases", "Preorder-to-Postorder recovery", "Catalan number BST counts"],
      numericalPatterns: ["Finding number of unique BST trees for n=4, 5", "Calculating path lengths"],
      weightage: "High (Approx 6-8% of GATE CS Syllabus)"
    }
  };

  const recommendations = {
    easyTopics: ["Basic Traversals", "Searching in BST"],
    mediumTopics: ["Node Deletion Algorithms", "Finding Inorder Successor"],
    hardTopics: ["Self-Balancing Rotations", "BST construction combinatorics"],
    estimatedStudyTime: 3,
    recommendedRevisionCycles: 2
  };

  // Build a sample list of questions (170 total: 50 MCQ, 50 MSQ, 50 NAT, 20 QQ)
  const questions = [];

  // 1. Generate 50 MCQs
  for (let i = 0; i < 50; i++) {
    const isEasy = i < 20;
    const isMedium = i >= 20 && i < 40;
    questions.push({
      type: 'MCQ',
      difficulty: isEasy ? 'EASY' : (isMedium ? 'MEDIUM' : 'HARD'),
      questionText: `[BST MCQ ${i + 1}] What is the average time complexity of searching for a key in a balanced Binary Search Tree containing n elements?`,
      options: [
        "O(n)",
        "O(log n)",
        "O(n log n)",
        "O(1)"
      ],
      correctAnswer: "1",
      explanation: "For a balanced Binary Search Tree, the height of the tree is bounded by O(log n). Since each comparison reduces the search space by half (moving to left or right subtree), the average and best-case search complexity is O(log n)."
    });
  }

  // 2. Generate 50 MSQs
  for (let i = 0; i < 50; i++) {
    const isEasy = i < 15;
    const isMedium = i >= 15 && i < 35;
    questions.push({
      type: 'MSQ',
      difficulty: isEasy ? 'EASY' : (isMedium ? 'MEDIUM' : 'HARD'),
      questionText: `[BST MSQ ${i + 1}] Which of the following properties are true regarding a Binary Search Tree (BST)? (Select all correct answers)`,
      options: [
        "The minimum key is always located at the leftmost leaf node.",
        "An Inorder traversal of a BST always returns keys in sorted ascending order.",
        "A Preorder traversal is sufficient to uniquely reconstruct a BST if keys are distinct.",
        "Searching a BST always takes O(log n) time in the worst case."
      ],
      correctAnswer: ["0", "1", "2"],
      explanation: "1) The minimum key is the leftmost node. 2) Inorder traversal visits left-node-right, which returns keys in ascending order. 3) Preorder traversal (node-left-right) combined with the BST property allows unique reconstruction because sorting preorder gives inorder, and preorder+inorder recovers the tree. 4) Worst case is O(n) for skewed trees, not O(log n)."
    });
  }

  // 3. Generate 50 NATs
  for (let i = 0; i < 50; i++) {
    const isEasy = i < 15;
    const isMedium = i >= 15 && i < 35;
    questions.push({
      type: 'NAT',
      difficulty: isEasy ? 'EASY' : (isMedium ? 'MEDIUM' : 'HARD'),
      questionText: `[BST NAT ${i + 1}] How many distinct Binary Search Trees can be constructed using 3 distinct keys?`,
      correctAnswer: "5",
      explanation: "The number of unique BSTs that can be formed using n distinct keys is given by the Catalan number: C_n = (2n)! / ((n+1)! * n!). For n=3, C_3 = 6! / (4! * 3!) = 720 / (24 * 6) = 720 / 144 = 5."
    });
  }

  // 4. Generate 20 QQ Questions
  for (let i = 0; i < 20; i++) {
    questions.push({
      type: 'QQ',
      difficulty: 'MEDIUM',
      questionText: `[BST Quick Quiz ${i + 1}] To delete a node with two children from a BST, we replace it with its:`,
      options: [
        "Inorder successor or Inorder predecessor",
        "Left child node",
        "Right child node",
        "Parent node"
      ],
      correctAnswer: "0",
      explanation: "To preserve the BST property when deleting a node with two children, we replace its value with either its inorder successor (smallest node in right subtree) or its inorder predecessor (largest node in left subtree) and then recursively delete that successor/predecessor node."
    });
  }

  return {
    fileHash,
    analysis,
    recommendations,
    questions
  };
}

// --- V2 QUESTION GENERATION WITH BATCHING, RETRIES, AND ERROR ISOLATION ---
export async function generateQuestionChunkV2(topicName, type, count, batchNumber = null) {
  let qInst = '';
  if (type === 'MCQ') {
    qInst = 'Each question must be a Multiple Choice Question (MCQ) with exactly 4 options. Options: string array of length 4. correctAnswer: index string of the correct option ("0", "1", "2", or "3").';
  } else if (type === 'MSQ') {
    qInst = 'Each question must be a Multiple Select Question (MSQ) where one OR MORE options can be correct. Options: string array of length 4. correctAnswer: JSON array of strings containing the indices of all correct options (e.g. ["0", "2"]).';
  } else if (type === 'NAT') {
    qInst = 'Each question must be a Numerical Answer Type (NAT) requiring a specific numeric value. Do not provide options. correctAnswer: plain numeric string representing the exact value (e.g. "15.4" or "42").';
  } else if (type === 'QQ') {
    qInst = 'Each question must be a short conceptual MCQ suitable for a 30-second response. Options: string array of length 4. correctAnswer: index string (e.g. "0").';
  }

  const prompt = `
    Generate ${count} questions for the topic: "${topicName}".
    Question Type: ${type}
    Difficulty level mix: Easy, Medium, Hard.
    
    ${qInst}

    You MUST respond with a JSON array of objects, matching this exact schema:
    [
      {
        "type": "${type}",
        "difficulty": "EASY", // "EASY" | "MEDIUM" | "HARD"
        "questionText": "Clear, standalone question text...",
        "options": ["Option A", "Option B", "Option C", "Option D"], // Omit if NAT
        "correctAnswer": "0", // String index for MCQ/QQ, array ["0","2"] for MSQ, numeric string for NAT
        "explanation": "Detailed step-by-step reason explaining why this is correct."
      }
    ]

    Strict JSON Rules:
    - Return ONLY JSON.
    - Do NOT wrap the response in markdown code blocks or code fences.
    - No explanations before or after the JSON.
    - No text before the JSON or after the JSON.
    - Return a valid JSON array only.
  `;

  const systemMessage = "You are a professional examiner. Create high-quality, exam-standard questions. Return ONLY a valid JSON array matching the requested schema. No markdown wrappers or code fences.";

  try {
    console.log(`[PIPELINE LOG] 1. Before Gemini request (V2) - topicName: "${topicName}", type: "${type}", count: ${count}, batch: ${batchNumber}`);
    
    // Call with isJson = false so we can intercept raw text before cleanAndParseJson
    const resultText = await callGemini(prompt, false, systemMessage);
    
    console.log(`[PIPELINE LOG] 2. After Gemini response (V2) - raw text length: ${resultText ? resultText.length : 0}`);
    
    // Save raw response for debugging specific batch
    window.lastGeminiResponse = resultText;
    if (batchNumber !== null) {
      window[`lastGeminiResponseBatch_${type}_${batchNumber}`] = resultText;
      window[`lastGeminiResponseBatch${batchNumber}`] = resultText;
    }
    
    const parsed = cleanAndParseJson(resultText);
    const parsedArray = ensureArray(parsed);
    
    console.log(`[PIPELINE LOG] 3. After JSON parsing (V2) - generated count: ${parsedArray.length}`);
    return parsedArray;
  } catch (err) {
    console.warn(`[BATCH WARNING] Generation failed for type ${type}, count ${count}, batch ${batchNumber}. Error: ${err.message}`);
    
    // Retry fallback: Retry once with count = 3
    if (count !== 3) {
      console.log(`[RETRY FALLBACK] Retrying once with count = 3 questions for type ${type}, batch ${batchNumber}...`);
      try {
        const retryPrompt = prompt.replace(`Generate ${count} questions`, `Generate 3 questions`);
        const retryResultText = await callGemini(retryPrompt, false, systemMessage);
        
        // Save raw retry response
        window.lastGeminiResponse = retryResultText;
        if (batchNumber !== null) {
          window[`lastGeminiResponseBatch_${type}_${batchNumber}`] = retryResultText;
          window[`lastGeminiResponseBatch${batchNumber}`] = retryResultText;
        }
        
        const parsed = cleanAndParseJson(retryResultText);
        const parsedArray = ensureArray(parsed);
        console.log(`[RETRY SUCCESS] Fallback batch generated ${parsedArray.length} questions successfully.`);
        return parsedArray;
      } catch (retryErr) {
        console.error(`[RETRY FAILED] Fallback retry also failed: ${retryErr.message}`);
        throw retryErr;
      }
    } else {
      throw err;
    }
  }
}

export async function generatePracticeQuestionsV2(weakTopic, difficulty, count = 10, batchNumber = null) {
  const prompt = `
    Generate ${count} custom practice questions for the weak concept: "${weakTopic}".
    Target Difficulty: ${difficulty} (EASY, MEDIUM, or HARD).
    
    Format: Use standard Multiple Choice Questions (MCQ) format with 4 options.
    
    You MUST respond with a JSON array of objects, matching this exact schema:
    [
      {
        "type": "MCQ",
        "difficulty": "${difficulty}",
        "questionText": "Clear question text on ${weakTopic}...",
        "options": ["A", "B", "C", "D"],
        "correctAnswer": "0", // Index of correct option (string "0" to "3")
        "explanation": "Detailed explanation of the solution."
      }
    ]

    Strict JSON Rules:
    - Return ONLY JSON.
    - Do NOT wrap the response in markdown code blocks or code fences.
    - No explanations before or after the JSON.
    - No text before the JSON or after the JSON.
    - Return a valid JSON array only.
  `;

  const systemMessage = `You are a helpful AI tutor. Create ${count} custom practice questions of ${difficulty} difficulty on ${weakTopic}. Return ONLY a valid JSON array. No code fences.`;

  try {
    console.log(`[PIPELINE LOG] 1. Before Gemini request (Practice V2) - weakTopic: "${weakTopic}", difficulty: "${difficulty}", count: ${count}, batch: ${batchNumber}`);
    const resultText = await callGemini(prompt, false, systemMessage);
    
    console.log(`[PIPELINE LOG] 2. After Gemini response (Practice V2) - raw text length: ${resultText ? resultText.length : 0}`);
    
    window.lastGeminiResponse = resultText;
    if (batchNumber !== null) {
      window[`lastGeminiResponseBatch_PRACTICE_${batchNumber}`] = resultText;
      window[`lastGeminiResponseBatch${batchNumber}`] = resultText;
    }
    
    const parsed = cleanAndParseJson(resultText);
    const parsedArray = ensureArray(parsed);
    
    console.log(`[PIPELINE LOG] 3. After JSON parsing (Practice V2) - generated count: ${parsedArray.length}`);
    return parsedArray;
  } catch (err) {
    console.warn(`[BATCH WARNING] Practice generation failed. Error: ${err.message}`);
    
    // Retry fallback: Retry once with count = 3
    if (count !== 3) {
      console.log(`[RETRY FALLBACK] Retrying once with count = 3 practice questions...`);
      try {
        const retryPrompt = prompt.replace(`Generate ${count} custom practice questions`, `Generate 3 custom practice questions`);
        const retryResultText = await callGemini(retryPrompt, false, systemMessage);
        
        window.lastGeminiResponse = retryResultText;
        if (batchNumber !== null) {
          window[`lastGeminiResponseBatch_PRACTICE_${batchNumber}`] = retryResultText;
          window[`lastGeminiResponseBatch${batchNumber}`] = retryResultText;
        }
        
        const parsed = cleanAndParseJson(retryResultText);
        const parsedArray = ensureArray(parsed);
        console.log(`[RETRY SUCCESS] Practice fallback generated ${parsedArray.length} questions successfully.`);
        return parsedArray;
      } catch (retryErr) {
        console.error(`[RETRY FAILED] Practice fallback retry also failed: ${retryErr.message}`);
        throw retryErr;
      }
    } else {
      throw err;
    }
  }
}

