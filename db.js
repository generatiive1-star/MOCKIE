// MOCKIE - LocalStorage Database Layer (db.js)
// NOTE: For local execution without CORS blocks, this code is inlined inside index.html.


// Helper to get item from localStorage with JSON parsing
function getLocal(key, defaultValue) {
  try {
    const item = localStorage.getItem(`mockie_${key}`);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.error("LocalStorage Error reading " + key, e);
    return defaultValue;
  }
}

// Helper to save item to localStorage as JSON
function setLocal(key, value) {
  try {
    localStorage.setItem(`mockie_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error("LocalStorage Error writing " + key, e);
  }
}

// Temporary global debugging helper to meet approved debugging plan requirements
function logDebugInfo(locationName, extra = {}) {
  try {
    const localStorageKeys = Object.keys(localStorage);
    console.log(`[DEBUG LOG - db.js - ${locationName}]`, {
      questionsLength: extra.questionsLength !== undefined ? extra.questionsLength : "N/A",
      firstQuestion: extra.firstQuestion !== undefined ? extra.firstQuestion : "N/A",
      currentQuestionIndex: extra.currentQuestionIndex !== undefined ? extra.currentQuestionIndex : "N/A",
      selectedChapter: extra.selectedChapter !== undefined ? extra.selectedChapter : "N/A",
      localStorageKeys,
      ...extra
    });
  } catch (err) {
    console.error("Error in logDebugInfo helper inside db.js:", err);
  }
}


// --- DUPLICATE DETECTION / HASH HELPER ---
export function calculateFileHash(fileName, fileSize, sampleText = '') {
  const normalizedText = sampleText.substring(0, 2000).replace(/\s+/g, '');
  let str = `${fileName}_${fileSize}_${normalizedText}`;
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash) + str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

// --- USER MANAGEMENT ---
export function getCurrentUser() {
  return getLocal('current_user', null);
}

export function signupUser(name, email, password, college = 'MOCKIE Academy') {
  const users = getLocal('users', []);
  if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
    throw new Error('User already exists with this email.');
  }

  const newUser = {
    id: 'usr_' + Math.random().toString(36).substring(2, 9),
    name,
    email,
    password, // Stored locally for simulation
    college,
    xp: 0,
    streak: 1,
    lastActiveDate: new Date().toISOString().split('T')[0],
    badges: ['First Step'],
    leaderboardRank: 42, // Start in middle rank
    readinessScore: 0,
    masteryLevel: 'Beginner',
    studyHours: 0
  };

  users.push(newUser);
  setLocal('users', users);
  setLocal('current_user', newUser);
  return newUser;
}

export function loginUser(email, password) {
  const users = getLocal('users', []);
  const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
  if (!user) {
    throw new Error('Invalid email or password.');
  }
  
  // Check/Update Streak
  const updatedUser = updateStreak(user);
  setLocal('current_user', updatedUser);
  
  // Update in user list
  const index = users.findIndex(u => u.id === user.id);
  users[index] = updatedUser;
  setLocal('users', users);
  
  return updatedUser;
}

export function logoutUser() {
  localStorage.removeItem('mockie_current_user');
}

export function updateCurrentUser(updatedFields) {
  const user = getCurrentUser();
  if (!user) return null;
  
  const updatedUser = { ...user, ...updatedFields };
  setLocal('current_user', updatedUser);
  
  const users = getLocal('users', []);
  const index = users.findIndex(u => u.id === user.id);
  if (index !== -1) {
    users[index] = updatedUser;
    setLocal('users', users);
  }
  return updatedUser;
}

// Update Streak function
function updateStreak(user) {
  const today = new Date().toISOString().split('T')[0];
  const lastActive = user.lastActiveDate;
  
  if (lastActive === today) {
    return user; // Already active today, streak remains same
  }
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = yesterday.toISOString().split('T')[0];
  
  let newStreak = user.streak;
  if (lastActive === yesterdayStr) {
    newStreak += 1;
  } else {
    newStreak = 1; // Streak broken
  }
  
  // Check Badges
  const badges = [...user.badges];
  if (newStreak >= 3 && !badges.includes('3 Day Streak')) badges.push('3 Day Streak');
  if (newStreak >= 7 && !badges.includes('7 Day Streak')) badges.push('7 Day Streak');
  if (newStreak >= 30 && !badges.includes('30 Day Streak')) badges.push('30 Day Streak');
  if (newStreak >= 100 && !badges.includes('100 Day Streak')) badges.push('100 Day Streak');
  
  return {
    ...user,
    streak: newStreak,
    lastActiveDate: today,
    badges
  };
}

export function awardXP(amount) {
  const user = getCurrentUser();
  if (!user) return 0;
  
  const newXP = user.xp + amount;
  const updatedUser = { ...user, xp: newXP };
  
  // Update level
  const totalCompleted = getSessions().filter(s => s.status.level1Completed || s.status.level2Completed || s.status.level3Completed).length;
  updateCurrentUser({ xp: newXP });
  return newXP;
}

// --- SESSION MANAGEMENT ---
export function getSessions() {
  return getLocal('sessions', []);
}

export function createSession(name, subjectName, topicName, examType, fileHash, analysis, recommendations) {
  const sessions = getSessions();
  
  // Check duplicate hash
  const existing = sessions.find(s => s.fileHash === fileHash && fileHash !== '');
  if (existing) {
    return existing; // Load existing session directly
  }

  const newSession = {
    id: 'sess_' + Math.random().toString(36).substring(2, 9),
    name,
    subjectName,
    topicName,
    examType,
    createdAt: new Date().toISOString(),
    fileHash,
    difficultyScore: analysis.difficultyScore || 50,
    status: {
      analysisComplete: true,
      level1Completed: false,
      level2Completed: false,
      level3Completed: false,
      quickQuizCompleted: false
    },
    recommendations,
    analysis
  };

  sessions.push(newSession);
  setLocal('sessions', sessions);
  return newSession;
}

export function getSession(id) {
  const sessions = getSessions();
  return sessions.find(s => s.id === id) || null;
}

export function saveSession(session) {
  if (!session || !session.id) return;
  const sessions = getSessions();
  const index = sessions.findIndex(s => s.id === session.id);
  if (index !== -1) {
    sessions[index] = session;
  } else {
    sessions.push(session);
  }
  setLocal('sessions', sessions);
}

export function getQuestionBank(sessionId) {
  return getQuestionsForSession(sessionId);
}

export function updateSessionStatus(sessionId, key, value) {
  const sessions = getSessions();
  const index = sessions.findIndex(s => s.id === sessionId);
  if (index !== -1) {
    sessions[index].status[key] = value;
    setLocal('sessions', sessions);
  }
}


// --- QUESTION BANK ---
export function saveQuestionBank(sessionId, questions) {
  let selectedChapter = "N/A";
  try {
    const session = getSession(sessionId);
    selectedChapter = session ? session.name : "null";
  } catch (e) {
    console.error("Error in saveQuestionBank logging:", e);
  }
  logDebugInfo("saveQuestionBank (Question Save Operation)", {
    questionsLength: questions ? questions.length : 0,
    firstQuestion: questions && questions.length > 0 ? questions[0] : null,
    selectedChapter,
    currentQuestionIndex: "N/A"
  });

  const allQuestions = getLocal('questions', []);
  
  // Remove any existing questions for this session
  const cleanQuestions = allQuestions.filter(q => q.sessionId !== sessionId);
  
  const formattedQuestions = (Array.isArray(questions) ? questions : []).map((q, idx) => {
    let type = (q.type || '').trim().toUpperCase();
    if (type.includes('MSQ') || type.includes('MULTI-SELECT') || type.includes('MULTIPLE SELECT')) type = 'MSQ';
    else if (type.includes('NAT') || type.includes('NUMERICAL')) type = 'NAT';
    else if (type.includes('QQ') || type.includes('QUICK')) type = 'QQ';
    else type = 'MCQ';

    let difficulty = (q.difficulty || 'MEDIUM').trim().toUpperCase();
    if (!['EASY', 'MEDIUM', 'HARD'].includes(difficulty)) difficulty = 'MEDIUM';

    let options = Array.isArray(q.options) ? q.options : [];
    if (type !== 'NAT' && options.length === 0) {
      options = ['Option A', 'Option B', 'Option C', 'Option D'];
    }

    let correctAnswer = q.correctAnswer;
    if (type === 'MSQ') {
      if (Array.isArray(correctAnswer)) {
        correctAnswer = correctAnswer.map(x => String(x).trim());
      } else if (typeof correctAnswer === 'string') {
        try {
          const parsed = JSON.parse(correctAnswer);
          correctAnswer = Array.isArray(parsed) ? parsed.map(x => String(x).trim()) : [String(correctAnswer).trim()];
        } catch (e) {
          correctAnswer = correctAnswer.split(/[\s,]+/).map(x => x.trim()).filter(Boolean);
        }
      } else {
        correctAnswer = [String(correctAnswer).trim()];
      }
    } else {
      if (Array.isArray(correctAnswer)) {
        correctAnswer = String(correctAnswer[0] || '0').trim();
      } else {
        correctAnswer = String(correctAnswer !== undefined && correctAnswer !== null ? correctAnswer : '0').trim();
      }
    }

    return {
      id: `q_${sessionId}_${idx}`,
      sessionId,
      type,
      difficulty,
      questionText: q.questionText || 'No question text provided.',
      options,
      correctAnswer,
      explanation: q.explanation || 'No explanation provided.',
      usedInLevel1: false,
      usedInLevel2: false,
      usedInLevel3: false,
      usedInQQ: false
    };
  });

  setLocal('questions', [...cleanQuestions, ...formattedQuestions]);
  console.log("[PIPELINE LOG] 5. After saveQuestionBank - localStorage keys:", Object.keys(localStorage));
  return formattedQuestions;
}

export function getQuestionsForSession(sessionId) {
  const allQuestions = getLocal('questions', []);
  const filtered = allQuestions.filter(q => q.sessionId === sessionId);

  let selectedChapter = "N/A";
  try {
    const session = getSession(sessionId);
    selectedChapter = session ? session.name : "null";
  } catch (e) {
    console.error("Error in getQuestionsForSession logging:", e);
  }
  logDebugInfo("getQuestionsForSession (Question Load Operation)", {
    questionsLength: filtered.length,
    firstQuestion: filtered[0] || null,
    selectedChapter,
    currentQuestionIndex: "N/A"
  });

  return filtered;
}

// --- ACTIVE TEST (RESUME SYSTEM) ---
export function saveActiveTest(sessionId, level, currentQuestionIndex, answers, flaggedQuestions, timeRemaining) {
  let questionsLength = "N/A";
  let firstQuestion = "N/A";
  let selectedChapter = "N/A";
  try {
    const session = getSession(sessionId);
    selectedChapter = session ? session.name : "null";
    const sessionQs = getQuestionsForSession(sessionId);
    questionsLength = sessionQs ? sessionQs.length : 0;
    firstQuestion = sessionQs && sessionQs.length > 0 ? sessionQs[0] : null;
  } catch (e) {
    console.error("Error in saveActiveTest logging:", e);
  }
  logDebugInfo("saveActiveTest (Question Save Operation)", {
    questionsLength,
    firstQuestion,
    currentQuestionIndex,
    selectedChapter,
    level,
    timeRemaining
  });

  const activeTests = getLocal('active_tests', {});
  activeTests[`${sessionId}_${level}`] = {
    sessionId,
    level,
    currentQuestionIndex,
    answers,
    flaggedQuestions,
    timeRemaining
  };
  setLocal('active_tests', activeTests);
}

export function getActiveTest(sessionId, level) {
  const activeTests = getLocal('active_tests', {});
  const res = activeTests[`${sessionId}_${level}`] || null;

  let questionsLength = "N/A";
  let firstQuestion = "N/A";
  let selectedChapter = "N/A";
  let currentQuestionIndex = "N/A";
  try {
    const session = getSession(sessionId);
    selectedChapter = session ? session.name : "null";
    const sessionQs = getQuestionsForSession(sessionId);
    questionsLength = sessionQs ? sessionQs.length : 0;
    firstQuestion = sessionQs && sessionQs.length > 0 ? sessionQs[0] : null;
    if (res) {
      currentQuestionIndex = res.currentQuestionIndex;
    }
  } catch (e) {
    console.error("Error in getActiveTest logging:", e);
  }
  logDebugInfo("getActiveTest (Question Load Operation)", {
    questionsLength,
    firstQuestion,
    currentQuestionIndex,
    selectedChapter,
    level,
    hasResumeState: !!res
  });

  return res;
}

export function clearActiveTest(sessionId, level) {
  const activeTests = getLocal('active_tests', {});
  delete activeTests[`${sessionId}_${level}`];
  setLocal('active_tests', activeTests);
}

// --- TEST RESULTS & STATS ---
export function saveTestResult(sessionId, level, score, maxScore, answers, weakTopics, timeTaken) {
  const results = getLocal('test_results', []);
  
  const accuracy = Math.round((answers.filter(a => a.isCorrect).length / Math.max(answers.length, 1)) * 100);
  
  const newResult = {
    id: 'res_' + Math.random().toString(36).substring(2, 9),
    sessionId,
    level, // 1, 2, 3, or 'QQ'
    score,
    maxScore,
    accuracy,
    timeTaken,
    date: new Date().toISOString(),
    answers,
    weakTopics
  };

  results.push(newResult);
  setLocal('test_results', results);

  // Update session progress status
  if (level === 1 && score >= (maxScore * 0.5)) updateSessionStatus(sessionId, 'level1Completed', true);
  if (level === 2 && score >= (maxScore * 0.5)) updateSessionStatus(sessionId, 'level2Completed', true);
  if (level === 3 && score >= (maxScore * 0.5)) updateSessionStatus(sessionId, 'level3Completed', true);
  if (level === 'QQ') updateSessionStatus(sessionId, 'quickQuizCompleted', true);

  // Re-calculate Session Mastery & Study Readiness Score
  recalculateMasteryAndReadiness(sessionId);
  
  // Track Weak Topics globally
  updateGlobalWeakTopics(weakTopics);

  return newResult;
}

export function getTestResults(sessionId = null) {
  const results = getLocal('test_results', []);
  if (sessionId) {
    return results.filter(r => r.sessionId === sessionId);
  }
  return results;
}

function updateGlobalWeakTopics(topics) {
  if (!topics || topics.length === 0) return;
  const weakTracker = getLocal('weak_topics', {});
  topics.forEach(topic => {
    weakTracker[topic] = (weakTracker[topic] || 0) + 1;
  });
  setLocal('weak_topics', weakTracker);
}

export function getGlobalWeakTopics() {
  const tracker = getLocal('weak_topics', {});
  return Object.entries(tracker)
    .sort((a, b) => b[1] - a[1])
    .map(entry => entry[0]);
}

export function removeWeakTopic(topic) {
  const tracker = getLocal('weak_topics', {});
  delete tracker[topic];
  setLocal('weak_topics', tracker);
}

// Recalculates Session Mastery and Readiness Scores
export function recalculateMasteryAndReadiness(sessionId) {
  const results = getTestResults(sessionId);
  const session = getSession(sessionId);
  if (!session) return;

  // Best scores for each level
  const l1Best = Math.max(...results.filter(r => r.level === 1).map(r => (r.score / r.maxScore) * 100), 0);
  const l2Best = Math.max(...results.filter(r => r.level === 2).map(r => (r.score / r.maxScore) * 100), 0);
  const l3Best = Math.max(...results.filter(r => r.level === 3).map(r => (r.score / r.maxScore) * 100), 0);

  // Study Readiness Score: L1 (20%) + L2 (30%) + L3 (50%)
  const readinessScore = Math.round((l1Best * 0.20) + (l2Best * 0.30) + (l3Best * 0.50));

  // Mastery score represents overall understanding percentage
  const masteryScore = Math.round((l1Best + l2Best + l3Best) / 3);

  // Update in sessions list
  const sessions = getSessions();
  const index = sessions.findIndex(s => s.id === sessionId);
  if (index !== -1) {
    sessions[index].readinessScore = readinessScore;
    sessions[index].masteryScore = masteryScore;
    setLocal('sessions', sessions);
  }

  // Update global stats
  updateGlobalStats();
}

// Update overall User stats
export function updateGlobalStats() {
  const sessions = getSessions();
  const results = getLocal('test_results', []);
  const user = getCurrentUser();
  if (!user) return;

  const totalChapters = sessions.length;
  const completedChapters = sessions.filter(s => s.status.level1Completed && s.status.level2Completed && s.status.level3Completed).length;
  
  // Total questions solved details
  let questionsSolved = 0;
  let correctAnswers = 0;
  let wrongAnswers = 0;
  let skippedQuestions = 0;
  let totalTime = 0;
  
  results.forEach(res => {
    questionsSolved += res.answers.length;
    res.answers.forEach(ans => {
      if (ans.isCorrect) correctAnswers++;
      else if (ans.userAnswer === null || ans.userAnswer === undefined || ans.userAnswer === '') skippedQuestions++;
      else wrongAnswers++;
    });
    totalTime += res.timeTaken;
  });

  const averageAccuracy = questionsSolved > 0 ? Math.round((correctAnswers / questionsSolved) * 100) : 0;
  const avgTimePerQuestion = questionsSolved > 0 ? Math.round(totalTime / questionsSolved) : 0;

  // Global Readiness Score average
  const validReadiness = sessions.map(s => s.readinessScore || 0);
  const globalReadiness = validReadiness.length > 0 ? Math.round(validReadiness.reduce((a, b) => a + b, 0) / validReadiness.length) : 0;

  // Determine Mastery Badge Level
  let masteryLevel = 'Beginner';
  if (globalReadiness >= 90) masteryLevel = 'Master';
  else if (globalReadiness >= 80) masteryLevel = 'Advanced';
  else if (globalReadiness >= 60) masteryLevel = 'Skilled';
  else if (globalReadiness >= 40) masteryLevel = 'Learner';

  // Calculate Leaderboard Rank (mock formula based on XP and activity)
  const rank = Math.max(1, 100 - Math.floor(user.xp / 100) - user.streak);

  updateCurrentUser({
    readinessScore: globalReadiness,
    masteryLevel,
    leaderboardRank: rank,
    studyHours: Math.round((totalTime + (sessions.length * 3600 * 2)) / 3600) // Mock hours: tests taken + reading recommendations
  });
}

// Get Leaderboard Mock Data (Global, Subject, College)
export function getLeaderboardData(type = 'global') {
  const user = getCurrentUser();
  const baseLeaderboard = [
    { name: 'Aditya Sen', xp: 5800, college: 'IIT Bombay', badge: 'Master', rank: 1 },
    { name: 'Kavya Nair', xp: 5200, college: 'BITS Pilani', badge: 'Master', rank: 2 },
    { name: 'Rahul Sharma', xp: 4700, college: 'DTU Delhi', badge: 'Advanced', rank: 3 },
    { name: 'Sneha Patel', xp: 4100, college: 'NIT Trichy', badge: 'Advanced', rank: 4 },
    { name: 'Varun Reddy', xp: 3900, college: 'IIT Madras', badge: 'Advanced', rank: 5 },
    { name: 'Ananya Roy', xp: 3450, college: 'IIIT Hyderabad', badge: 'Skilled', rank: 6 },
    { name: 'Kunal Verma', xp: 2980, college: 'COEP Pune', badge: 'Skilled', rank: 7 },
  ];

  if (!user) return baseLeaderboard;

  // Merge current user dynamically
  const userEntry = {
    name: user.name + ' (You)',
    xp: user.xp,
    college: user.college || 'MOCKIE Academy',
    badge: user.masteryLevel || 'Beginner',
    rank: user.leaderboardRank || 8
  };

  const list = [...baseLeaderboard, userEntry];
  
  if (type === 'college') {
    return list.filter(item => item.college === user.college || item.name.includes('(You)'))
      .sort((a, b) => b.xp - a.xp)
      .map((item, index) => ({ ...item, rank: index + 1 }));
  }

  return list.sort((a, b) => b.xp - a.xp).map((item, index) => ({ ...item, rank: index + 1 }));
}

// Initial Mock setup
export function initializeDB() {
  const users = getLocal('users', []);
  if (users.length === 0) {
    // Add default users
    signupUser('Default Student', 'student@mockie.com', 'password', 'MOCKIE Academy');
    awardXP(120);
    logoutUser();
  }
}
