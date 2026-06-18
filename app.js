// MOCKIE - Core React Interface Layer (app.js)
// NOTE: For local execution without CORS blocks, this code is inlined inside index.html.
import { 
  getCurrentUser, 
  signupUser, 
  loginUser, 
  logoutUser, 
  updateCurrentUser, 
  awardXP, 
  getSessions, 
  createSession, 
  getSession, 
  saveSession,
  getQuestionBank,
  updateSessionStatus, 
  saveQuestionBank, 
  getQuestionsForSession, 
  saveActiveTest, 
  getActiveTest, 
  clearActiveTest, 
  saveTestResult, 
  getTestResults, 
  getGlobalWeakTopics, 
  removeWeakTopic, 
  getLeaderboardData, 
  calculateFileHash,
  updateGlobalStats
} from './db.js';

import { 
  getApiKey, 
  saveApiKey, 
  removeApiKey, 
  verifyApiKey, 
  analyzeStudyMaterial, 
  generateQuestionChunk, 
  generateQuestionChunkV2,
  generatePracticeQuestions, 
  generatePracticeQuestionsV2,
  getSampleChapterData 
} from './gemini.js';

const USE_BATCH_GENERATION = true;


// Temporary global debugging helper to meet approved debugging plan requirements
function logDebugInfo(locationName, extra = {}) {
  try {
    const localStorageKeys = Object.keys(localStorage);
    console.log(`[DEBUG LOG - app.js - ${locationName}]`, {
      questionsLength: extra.questionsLength !== undefined ? extra.questionsLength : "N/A",
      firstQuestion: extra.firstQuestion !== undefined ? extra.firstQuestion : "N/A",
      currentQuestionIndex: extra.currentQuestionIndex !== undefined ? extra.currentQuestionIndex : "N/A",
      selectedChapter: extra.selectedChapter !== undefined ? extra.selectedChapter : "N/A",
      localStorageKeys,
      ...extra
    });
  } catch (err) {
    console.error("Error in logDebugInfo helper inside app.js:", err);
  }
}

const { useState, useEffect, useRef } = React;


// --- SVG ICON COMPONENT (Self-contained, ultra-reliable) ---
function Icon({ name, className = "w-5 h-5", onClick }) {
  const paths = {
    award: <path d="M12 15l-3 3.5V22l3-2 3 2v-3.5L12 15zm0-13a6 6 0 00-6 6c0 3.6 6 10 6 10s6-6.4 6-10a6 6 0 00-6-6zm0 8a2 2 0 110-4 2 2 0 010 4z" />,
    flame: <path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z" />,
    book: <path d="M4 19.5A2.5 2.5 0 016.5 17H20M4 19.5A2.5 2.5 0 006.5 22H20M4 19.5V3a2.5 2.5 0 012.5-2.5H20v20H6.5a2.5 2.5 0 01-2.5-2.5z" />,
    trophy: <path d="M6 9H4.5a2.5 2.5 0 010-5H6M18 9h1.5a2.5 2.5 0 000-5H18M4 22h16M10 14.66V17c0 .55-.45 1-1 1H4v2h16v-2h-5c-.55 0-1-.45-1-1v-2.34M12 2a5 5 0 015 5c0 2.5-2 4.5-5 4.5S7 9.5 7 7a5 5 0 015-5z" />,
    settings: <path d="M12.22 2h-.44a2 2 0 00-2 2v.18a2 2 0 01-1 1.73l-.43.25a2 2 0 01-2 0l-.15-.08a2 2 0 00-2.73.73l-.22.38a2 2 0 00.73 2.73l.15.1a2 2 0 011 1.72v.51a2 2 0 01-1 1.74l-.15.09a2 2 0 00-.73 2.73l.22.38a2 2 0 002.73.73l.15-.08a2 2 0 012 0l.43.25a2 2 0 011 1.73V20a2 2 0 002 2h.44a2 2 0 002-2v-.18a2 2 0 011-1.73l.43-.25a2 2 0 012 0l.15.08a2 2 0 002.73-.73l.22-.39a2 2 0 00-.73-2.73l-.15-.08a2 2 0 01-1-1.74v-.5a2 2 0 011-1.74l.15-.1a2 2 0 00.73-2.73l-.22-.38a2 2 0 00-2.73-.73l-.15.08a2 2 0 01-2 0l-.43-.25a2 2 0 01-1-1.73V4a2 2 0 00-2-2zM12 15a3 3 0 100-6 3 3 0 000 6z" />,
    logout: <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 01-2-2h4M16 17l5-5-5-5M21 12H9" />,
    play: <path d="M5 3l14 9-14 9V3z" />,
    check: <path d="M22 11.08V12a10 10 0 11-5.93-9.14M22 4L12 14.01l-3-3" />,
    clock: <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
    warning: <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01" />,
    x: <path d="M18 6L6 18M6 6l12 12" />,
    lock: <path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zm-2 0V7a5 5 0 00-10 0v4" />,
    unlock: <path d="M19 11H5a2 2 0 00-2 2v7a2 2 0 002 2h14a2 2 0 002-2v-7a2 2 0 00-2-2zm-2 0V7a5 5 0 00-5-5 5 5 0 00-5 5" />,
    flag: <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    search: <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />,
    back: <path d="M19 12H5M12 19l-7-7 7-7" />,
    calculator: <path d="M19 3H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V5a2 2 0 00-2-2zM9 9h6M9 13h6M9 17h6" />,
    trash: <path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />,
    user: <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z" />,
    chevronRight: <path d="M9 5l7 7-7 7" />
  };

  return (
    <svg 
      className={`${className} cursor-pointer`} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
      onClick={onClick}
    >
      {paths[name] || <circle cx="12" cy="12" r="10" />}
    </svg>
  );
}

// --- APP ENTRY POINT ---
export function App() {
  const [currentUser, setCurrentUserVal] = useState(getCurrentUser());
  const [apiKeySet, setApiKeySet] = useState(!!getApiKey());
  const [activeView, setActiveView] = useState(getCurrentUser() ? 'dashboard' : 'auth');
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [activeTestLevel, setActiveTestLevel] = useState(null); // 1, 2, 3 or 'QQ'
  const [activeQQMode, setActiveQQMode] = useState('MEDIUM'); // 'EASY' | 'MEDIUM' | 'HARD'
  const [lastResult, setLastResult] = useState(null);
  
  // Custom Weak Practice states
  const [weakPracticeTopic, setWeakPracticeTopic] = useState(null);
  const [weakPracticeDifficulty, setWeakPracticeDifficulty] = useState('MEDIUM');

  useEffect(() => {
    // Sync views on state change
    if (currentUser) {
      updateGlobalStats(); // Calculate latest stats
      setCurrentUserVal(getCurrentUser());
    }
  }, [activeView]);

  const handleLogin = (email, password) => {
    const usr = loginUser(email, password);
    setCurrentUserVal(usr);
    setActiveView('dashboard');
  };

  const handleSignup = (name, email, password, college) => {
    const usr = signupUser(name, email, password, college);
    setCurrentUserVal(usr);
    setActiveView('dashboard');
  };

  const handleLogout = () => {
    logoutUser();
    setCurrentUserVal(null);
    setActiveView('auth');
  };

  return (
    <div className="min-h-screen mesh-gradient-bg text-slate-100 flex flex-col">
      {/* HEADER NAV */}
      {currentUser && (
        <header className="glass-panel border-b border-slate-800/80 sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-bold bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent tracking-wider">
              MOCKIE
            </span>
            <span className="text-xs px-2 py-0.5 rounded border border-slate-700 bg-slate-800 text-slate-400">
              MVP V1
            </span>
          </div>

          <nav className="flex items-center gap-6">
            <button 
              onClick={() => setActiveView('dashboard')}
              className={`hover:text-cyan-400 transition flex items-center gap-1.5 ${activeView === 'dashboard' ? 'text-cyan-400 font-semibold' : 'text-slate-300'}`}
            >
              <Icon name="book" className="w-4.5 h-4.5" /> Dashboard
            </button>
            <button 
              onClick={() => setActiveView('leaderboard')}
              className={`hover:text-cyan-400 transition flex items-center gap-1.5 ${activeView === 'leaderboard' ? 'text-cyan-400 font-semibold' : 'text-slate-300'}`}
            >
              <Icon name="trophy" className="w-4.5 h-4.5" /> Leaderboards
            </button>
            <button 
              onClick={() => setActiveView('settings')}
              className={`hover:text-cyan-400 transition flex items-center gap-1.5 ${activeView === 'settings' ? 'text-cyan-400 font-semibold' : 'text-slate-300'}`}
            >
              <Icon name="settings" className="w-4.5 h-4.5" /> Settings
            </button>
          </nav>

          <div className="flex items-center gap-4 border-l border-slate-800 pl-6">
            <div className="text-right">
              <p className="text-sm font-semibold">{currentUser.name}</p>
              <p className="text-xs text-violet-400 flex items-center gap-1 justify-end font-medium">
                <Icon name="award" className="w-3 h-3 text-violet-400" /> {currentUser.xp} XP
              </p>
            </div>
            <button 
              onClick={handleLogout}
              className="p-2 rounded-lg bg-slate-900/80 hover:bg-rose-950/40 border border-slate-800 hover:border-rose-900 text-slate-400 hover:text-rose-400 transition"
              title="Logout"
            >
              <Icon name="logout" className="w-5 h-5" />
            </button>
          </div>
        </header>
      )}

      <main className="flex-1 container mx-auto px-6 py-8 max-w-6xl">
        {activeView === 'auth' && <AuthView onLogin={handleLogin} onSignup={handleSignup} />}
        {activeView === 'dashboard' && (
          <DashboardView 
            user={currentUser} 
            onOpenSession={(id) => { setActiveSessionId(id); setActiveView('session'); }} 
            onOpenWeakPractice={(topic) => { setWeakPracticeTopic(topic); }}
          />
        )}
        {activeView === 'leaderboard' && <LeaderboardView />}
        {activeView === 'settings' && <SettingsView onKeyUpdated={() => setApiKeySet(!!getApiKey())} />}
        {activeView === 'session' && (
          <SessionDetailView 
            sessionId={activeSessionId} 
            onBack={() => setActiveView('dashboard')}
            onStartTest={(level) => {
              let questionsLength = "N/A";
              let firstQuestion = "N/A";
              let selectedChapter = "N/A";
              try {
                const session = getSession(activeSessionId);
                selectedChapter = session ? session.name : "null";
                const allQs = getQuestionsForSession(activeSessionId);
                questionsLength = allQs ? allQs.length : 0;
                firstQuestion = allQs && allQs.length > 0 ? allQs[0] : null;
              } catch (e) {
                console.error("Error in onStartTest logging:", e);
              }
              logDebugInfo("onStartTest main router handler", {
                questionsLength,
                firstQuestion,
                selectedChapter,
                currentQuestionIndex: "N/A",
                level
              });
              setActiveTestLevel(level);
              setActiveView('test');
            }}
            onStartQQ={(mode) => { setActiveQQMode(mode); setActiveTestLevel('QQ'); setActiveView('test'); }}
          />
        )}
        {activeView === 'test' && (
          <TestArenaView 
            sessionId={activeSessionId}
            level={activeTestLevel}
            qqMode={activeQQMode}
            onComplete={(result) => { setLastResult(result); setActiveView('results'); }}
            onBackToSession={() => setActiveView('session')}
          />
        )}
        {activeView === 'results' && (
          <ResultsView 
            result={lastResult}
            onClose={() => { setActiveView('session'); setActiveTestLevel(null); }}
          />
        )}
      </main>

      {/* Weak Practice Setup Modal */}
      {weakPracticeTopic && (
        <WeakPracticeModal 
          topic={weakPracticeTopic} 
          difficulty={weakPracticeDifficulty}
          setDifficulty={setWeakPracticeDifficulty}
          onClose={() => setWeakPracticeTopic(null)}
          onStart={() => {
            // Trigger practice mode under test level "QQ" or custom mock
            setActiveTestLevel('weak_practice');
            setActiveView('test');
            setWeakPracticeTopic(null);
          }}
        />
      )}

      <footer className="py-6 border-t border-slate-900 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} MOCKIE. Built for student chapter mastery. Private LocalStorage Database.
      </footer>
    </div>
  );
}

// --- SIGNUP/LOGIN SCREEN ---
function AuthView({ onLogin, onSignup }) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [college, setCollege] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        onLogin(email, password);
      } else {
        if (!name || !college) throw new Error("Name and College are required.");
        onSignup(name, email, password, college);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGoogleSimulate = () => {
    setName('Scholar User');
    setEmail('scholar@google.com');
    setPassword('google-simulated');
    setCollege('Vellore Institute of Technology');
    setIsLogin(false);
    setError('Google credentials loaded. Enter password and click Register to complete local setup.');
  };

  return (
    <div className="max-w-md mx-auto my-16 glass-card p-8 rounded-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl"></div>
      
      <div className="text-center mb-8">
        <h2 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-cyan-400 to-violet-500 bg-clip-text text-transparent">
          {isLogin ? 'Login to MOCKIE' : 'Join MOCKIE'}
        </h2>
        <p className="text-slate-400 text-sm mt-2">
          {isLogin ? 'Test, Analyze, Improve and Master your study chapters' : 'Create an account to begin mastering chapters'}
        </p>
      </div>

      {error && (
        <div className={`p-3 rounded-lg text-sm mb-4 border ${error.includes('loaded') ? 'bg-cyan-950/30 border-cyan-800 text-cyan-300' : 'bg-rose-950/30 border-rose-800 text-rose-300'}`}>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {!isLogin && (
          <>
            <div>
              <label className="block text-xs text-slate-400 uppercase font-semibold mb-1">Full Name</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                className="w-full glass-input p-3 rounded-xl text-sm" 
                required 
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 uppercase font-semibold mb-1">College / Institution</label>
              <input 
                type="text" 
                value={college} 
                onChange={(e) => setCollege(e.target.value)}
                placeholder="e.g. IIT Delhi"
                className="w-full glass-input p-3 rounded-xl text-sm" 
                required 
              />
            </div>
          </>
        )}
        <div>
          <label className="block text-xs text-slate-400 uppercase font-semibold mb-1">Email Address</label>
          <input 
            type="email" 
            value={email} 
            onChange={(e) => setEmail(e.target.value)}
            className="w-full glass-input p-3 rounded-xl text-sm" 
            required 
          />
        </div>
        <div>
          <label className="block text-xs text-slate-400 uppercase font-semibold mb-1">Password</label>
          <input 
            type="password" 
            value={password} 
            onChange={(e) => setPassword(e.target.value)}
            className="w-full glass-input p-3 rounded-xl text-sm" 
            required 
          />
        </div>

        <button type="submit" className="w-full glass-button-cyan p-3 rounded-xl text-sm font-semibold mt-6">
          {isLogin ? 'Login' : 'Register Profile'}
        </button>
      </form>

      <div className="relative flex items-center justify-center my-6">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-800"></div></div>
        <span className="relative bg-[#080c14] px-3 text-xs text-slate-500 uppercase">Or Continue With</span>
      </div>

      <button 
        onClick={handleGoogleSimulate}
        className="w-full bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 py-3 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24">
          <path fill="#EA4335" d="M12 5.04c1.64 0 3.12.56 4.28 1.67l3.2-3.2C17.52 1.58 14.99 1 12 1 7.35 1 3.39 3.67 1.48 7.56l3.77 2.92C6.18 7.15 8.87 5.04 12 5.04z" />
          <path fill="#4285F4" d="M23.49 12.27c0-.81-.07-1.59-.2-2.34H12v4.44h6.45c-.28 1.48-1.11 2.74-2.37 3.59l3.69 2.87c2.16-2 3.72-4.94 3.72-8.56z" />
          <path fill="#FBBC05" d="M5.25 14.75c-.25-.76-.39-1.57-.39-2.41s.14-1.65.39-2.41L1.48 7.01C.53 8.92 0 11.03 0 13.25s.53 4.33 1.48 6.24l3.77-2.92c-.25-.76-.39-1.57-.39-2.41z" />
          <path fill="#34A853" d="M12 23.5c3.24 0 5.97-1.07 7.96-2.91l-3.69-2.87c-1.02.68-2.33 1.09-3.96 1.09-3.13 0-5.82-2.11-6.76-4.97L.77 16.71C2.68 20.61 6.64 23.5 12 23.5z" />
        </svg>
        Google Login (Simulated)
      </button>

      <div className="text-center mt-6 text-xs text-slate-500">
        {isLogin ? (
          <p>Don't have a profile? <span onClick={() => setIsLogin(false)} className="text-cyan-400 hover:underline cursor-pointer">Register here</span></p>
        ) : (
          <p>Already registered? <span onClick={() => setIsLogin(true)} className="text-cyan-400 hover:underline cursor-pointer">Login here</span></p>
        )}
      </div>
    </div>
  );
}

// --- SETTINGS VIEW (API KEY CONFIG) ---
function SettingsView({ onKeyUpdated }) {
  const [apiKey, setKey] = useState(getApiKey());
  const [status, setStatus] = useState(getApiKey() ? 'Connected' : 'Not Configured');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    if (!apiKey.trim()) {
      removeApiKey();
      setStatus('Not Configured');
      setMessage('API key removed.');
      onKeyUpdated();
      return;
    }
    
    setLoading(true);
    setMessage('');
    try {
      const isValid = await verifyApiKey(apiKey.trim());
      if (isValid) {
        saveApiKey(apiKey.trim());
        setStatus('Connected');
        setMessage('API Key successfully verified and saved!');
        onKeyUpdated();
      }
    } catch (e) {
      setStatus('Invalid');
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto glass-card p-8 rounded-2xl relative">
      <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
        <Icon name="settings" className="text-cyan-400" /> Settings & Gemini Configuration
      </h2>

      <div className="border border-slate-800 bg-slate-900/40 p-4 rounded-xl mb-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">Security Notice</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          <strong className="text-amber-500">MVP Version Mode:</strong> Your Gemini API Key is stored entirely on the client side inside the browser's <code>LocalStorage</code>. All network calls are executed directly from your browser to Google's API servers.
          <br /><br />
          <strong className="text-cyan-400">Production Mode:</strong> When deploying this platform, keys will be migrated to encrypted backend servers with access tokens to secure keys from client exposure.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs uppercase font-semibold text-slate-400 mb-2">Gemini API Key</label>
          <input 
            type="password"
            value={apiKey}
            onChange={(e) => setKey(e.target.value)}
            placeholder="AIzaSy..."
            className="w-full glass-input p-3 rounded-xl text-sm"
          />
        </div>

        <div className="flex items-center justify-between py-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Key Status:</span>
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
              status === 'Connected' ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800' :
              status === 'Invalid' ? 'bg-rose-950/40 text-rose-400 border border-rose-800' :
              'bg-slate-800 text-slate-400'
            }`}>
              {status}
            </span>
          </div>
          <button 
            onClick={handleSave} 
            disabled={loading}
            className="glass-button-cyan px-6 py-2.5 rounded-xl text-xs font-semibold"
          >
            {loading ? 'Verifying...' : 'Save & Verify Key'}
          </button>
        </div>

        {message && (
          <div className={`p-3 rounded-lg text-xs border ${
            status === 'Connected' ? 'bg-emerald-950/30 border-emerald-800 text-emerald-400' : 'bg-rose-950/30 border-rose-800 text-rose-400'
          }`}>
            {message}
          </div>
        )}
      </div>

      <div className="mt-8 border-t border-slate-800 pt-6">
        <h4 className="text-sm font-semibold mb-2">How to get a free API Key?</h4>
        <ol className="list-decimal pl-4 text-xs text-slate-400 space-y-2">
          <li>Go to <a href="https://aistudio.google.com/" target="_blank" className="text-cyan-400 hover:underline">Google AI Studio</a>.</li>
          <li>Login using your standard Google Account.</li>
          <li>Click **Create API Key** -> Agree to Terms.</li>
          <li>Copy the key, paste it here, and click Save.</li>
        </ol>
      </div>
    </div>
  );
}

// --- LEADERBOARD VIEW ---
function LeaderboardView() {
  const [boardType, setBoardType] = useState('global');
  const list = getLeaderboardData(boardType);

  return (
    <div className="max-w-3xl mx-auto glass-card p-8 rounded-2xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Icon name="trophy" className="text-violet-400" /> Leaderboard Rankings
        </h2>
        <div className="flex gap-2">
          {['global', 'college'].map(type => (
            <button
              key={type}
              onClick={() => setBoardType(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                boardType === type ? 'glass-button-cyan' : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {type === 'global' ? 'Global' : 'My College'}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-xs text-slate-400 uppercase">
              <th className="py-3 px-4">Rank</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">College</th>
              <th className="py-3 px-4 text-right">XP Earned</th>
            </tr>
          </thead>
          <tbody className="text-sm">
            {list.map((item, idx) => (
              <tr 
                key={idx} 
                className={`border-b border-slate-900/60 hover:bg-slate-900/20 transition ${
                  item.name.includes('(You)') ? 'bg-cyan-950/20 text-cyan-300 font-semibold' : ''
                }`}
              >
                <td className="py-4 px-4 font-bold text-slate-400 flex items-center gap-1.5">
                  {idx === 0 && <span className="text-amber-400 text-lg">🥇</span>}
                  {idx === 1 && <span className="text-slate-300 text-lg">🥈</span>}
                  {idx === 2 && <span className="text-amber-600 text-lg">🥉</span>}
                  {idx > 2 && `#${item.rank}`}
                </td>
                <td className="py-4 px-4">
                  {item.name}
                  <span className="ml-2 text-3xs px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400">
                    {item.badge}
                  </span>
                </td>
                <td className="py-4 px-4 text-slate-400">{item.college}</td>
                <td className="py-4 px-4 text-right text-violet-400 font-semibold">{item.xp} XP</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// --- DASHBOARD VIEW ---
function DashboardView({ user, onOpenSession, onOpenWeakPractice }) {
  const [sessions, setSessions] = useState(getSessions());
  const [weakTopics, setWeakTopics] = useState(getGlobalWeakTopics());
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    setSessions(getSessions());
    setWeakTopics(getGlobalWeakTopics());
  }, []);

  const handleSessionCreated = () => {
    setSessions(getSessions());
    setShowCreateModal(false);
  };

  const handleLoadSample = () => {
    const data = getSampleChapterData();
    const existing = sessions.find(s => s.fileHash === data.fileHash);
    
    if (existing) {
      const existingQs = getQuestionsForSession(existing.id);
      if (existingQs && existingQs.length > 0) {
        onOpenSession(existing.id);
        return;
      }
      console.warn("[PIPELINE LOG] Sample session exists but questions are missing. Re-saving questions...");
      console.log(`[PIPELINE LOG] 4. Before saveQuestionBank (Sample/Restore) - sessionId: ${existing.id}, questions count: ${data.questions.length}`);
      saveQuestionBank(existing.id, data.questions);
      console.log(`[PIPELINE LOG] 5. After saveQuestionBank (Sample/Restore caller) - localStorage keys:`, Object.keys(localStorage));
      onOpenSession(existing.id);
      return;
    }

    const sess = createSession(
      "Binary Search Trees",
      "Data Structures & Algorithms",
      "Trees",
      "GATE",
      data.fileHash,
      data.analysis,
      data.recommendations
    );
    console.log(`[PIPELINE LOG] 4. Before saveQuestionBank (Sample) - sessionId: ${sess.id}, questions count: ${data.questions.length}`);
    saveQuestionBank(sess.id, data.questions);
    console.log(`[PIPELINE LOG] 5. After saveQuestionBank (Sample caller) - localStorage keys:`, Object.keys(localStorage));
    
    setSessions(getSessions());
    onOpenSession(sess.id);
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="glass-card p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden pulse-border-cyan">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Hi, <span className="bg-gradient-to-r from-cyan-400 to-violet-400 bg-clip-text text-transparent">{user.name}</span>
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Let's turn your study material into exam success. Your Current Readiness is <strong className="text-cyan-400">{user.readinessScore || 0}%</strong>.
          </p>
        </div>

        <div className="flex gap-4">
          <div className="flex items-center gap-2.5 px-4 py-2 bg-slate-900/60 border border-slate-800 rounded-xl">
            <Icon name="flame" className="text-amber-500 w-7 h-7" />
            <div>
              <p className="text-xs text-slate-400 uppercase font-semibold">Streak</p>
              <p className="text-sm font-bold text-amber-500">{user.streak} Days</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 px-4 py-2 bg-slate-900/60 border border-slate-800 rounded-xl">
            <Icon name="award" className="text-violet-400 w-7 h-7" />
            <div>
              <p className="text-xs text-slate-400 uppercase font-semibold">Mastery Badge</p>
              <p className="text-sm font-bold text-violet-400">{user.masteryLevel || 'Beginner'}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Core Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: 'Chapters Studied', val: sessions.length, icon: 'book', color: 'text-cyan-400' },
          { label: 'Total XP', val: `${user.xp} XP`, icon: 'award', color: 'text-violet-400' },
          { label: 'Readiness Score', val: `${user.readinessScore || 0}%`, icon: 'check', color: 'text-emerald-400' },
          { label: 'Questions Solved', val: user.xp > 0 ? Math.round(user.xp / 10) : 0, icon: 'calculator', color: 'text-blue-400' },
          { label: 'Study Hours', val: `${user.studyHours || 0}h`, icon: 'clock', color: 'text-amber-400' },
        ].map((stat, idx) => (
          <div key={idx} className="glass-panel p-4 rounded-xl flex items-center gap-3">
            <Icon name={stat.icon} className={`${stat.color} w-8 h-8`} />
            <div>
              <p className="text-3xs uppercase tracking-wider text-slate-400 font-semibold">{stat.label}</p>
              <p className="text-base font-extrabold mt-0.5">{stat.val}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Chapters / Sessions */}
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Icon name="book" className="text-cyan-400" /> Active Chapters
            </h2>
            <div className="flex gap-2">
              <button 
                onClick={handleLoadSample}
                className="glass-button-emerald px-3 py-1.5 rounded-lg text-xs font-semibold"
              >
                Try Sample Chapter
              </button>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="glass-button-cyan px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1"
              >
                <Icon name="plus" className="w-3.5 h-3.5" /> New Session
              </button>
            </div>
          </div>

          {sessions.length === 0 ? (
            <div className="glass-card p-12 text-center text-slate-400 rounded-2xl border-dashed">
              <Icon name="book" className="w-12 h-12 mx-auto text-slate-600 mb-3" />
              <p className="font-semibold text-slate-300">No active study sessions yet</p>
              <p className="text-xs mt-1">Upload a PDF or try the Sample Chapter to generate your exam system.</p>
              <div className="mt-4 flex justify-center gap-3">
                <button onClick={handleLoadSample} className="glass-button-emerald px-4 py-2 rounded-xl text-xs">Load Sample Chapter</button>
                <button onClick={() => setShowCreateModal(true)} className="glass-button-cyan px-4 py-2 rounded-xl text-xs">New Session</button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sessions.map((sess) => (
                <div 
                  key={sess.id} 
                  onClick={() => onOpenSession(sess.id)}
                  className="glass-card p-5 rounded-2xl cursor-pointer card-hover-scale hover:border-cyan-500/50 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-3xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-400 uppercase font-semibold">
                        {sess.examType}
                      </span>
                      <span className="text-xs font-bold text-violet-400 flex items-center gap-0.5">
                        Mastery: {sess.masteryScore || 0}%
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-slate-200 line-clamp-1">{sess.name}</h3>
                    <p className="text-xs text-slate-400 mt-1">{sess.subjectName} &bull; {sess.topicName}</p>
                  </div>

                  <div className="border-t border-slate-900 mt-4 pt-3 flex items-center justify-between text-2xs text-slate-400">
                    <div className="flex flex-wrap gap-1">
                      <span className={`px-1.5 py-0.5 rounded ${sess.status.analysisComplete ? 'text-emerald-400' : 'text-slate-500'}`}>
                        ✓ Analysis
                      </span>
                      <span className={`px-1.5 py-0.5 rounded ${sess.status.level1Completed ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {sess.status.level1Completed ? '✓ L1' : '□ L1'}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded ${sess.status.level2Completed ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {sess.status.level2Completed ? '✓ L2' : '□ L2'}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded ${sess.status.level3Completed ? 'text-emerald-400' : 'text-slate-500'}`}>
                        {sess.status.level3Completed ? '✓ L3' : '□ L3'}
                      </span>
                    </div>
                    <span className="text-3xs bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 text-amber-500 font-bold">
                      Diff: {sess.difficultyScore}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Weak Topics & Streaks */}
        <div className="space-y-6">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2 mb-4">
              <Icon name="warning" className="text-amber-500" /> Weak Topic Tracker
            </h2>
            <div className="glass-card p-5 rounded-2xl space-y-3">
              {weakTopics.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-500">
                  <Icon name="check" className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-50" />
                  No weak topics identified yet! Take tests to begin diagnostic profiling.
                </div>
              ) : (
                weakTopics.map((topic, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 bg-slate-950/40 border border-slate-900 rounded-xl hover:border-slate-800 transition">
                    <span className="text-xs font-semibold text-slate-300 line-clamp-1">{topic}</span>
                    <button 
                      onClick={() => onOpenWeakPractice(topic)}
                      className="glass-button-cyan px-2.5 py-1 rounded-lg text-3xs font-bold whitespace-nowrap"
                    >
                      Practice Now
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Mastery Level Badge Chart */}
          <div className="glass-card p-5 rounded-2xl bg-gradient-to-br from-violet-950/20 to-slate-900">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-3">Mastery Profile</h3>
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16 flex items-center justify-center bg-violet-950/30 border border-violet-800/80 rounded-full">
                <span className="text-3xl">🛡️</span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-violet-400">{user.masteryLevel || 'Beginner'}</h4>
                <p className="text-2xs text-slate-400 leading-relaxed mt-0.5">
                  Readiness average of all chapters is **{user.readinessScore || 0}%**. Reach 80% to achieve Advanced badge rank!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <CreateSessionModal 
          onClose={() => setShowCreateModal(false)} 
          onSuccess={handleSessionCreated} 
        />
      )}
    </div>
  );
}

// Helper to validate questions structure as per Phase 3 requirements
function validateQuestion(q) {
  if (!q) return false;
  if (!q.type) { console.warn("Skipping question: missing 'type'", q); return false; }
  if (!q.difficulty) { console.warn("Skipping question: missing 'difficulty'", q); return false; }
  if (!q.questionText) { console.warn("Skipping question: missing 'questionText'", q); return false; }
  if (q.type !== 'NAT' && !Array.isArray(q.options)) { console.warn("Skipping question: missing or invalid 'options' for non-NAT type", q); return false; }
  if (q.correctAnswer === undefined || q.correctAnswer === null || q.correctAnswer === '') { console.warn("Skipping question: missing 'correctAnswer'", q); return false; }
  return true;
}

// --- STUDY SESSION CREATION MODAL ---
function CreateSessionModal({ onClose, onSuccess }) {
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [examType, setExamType] = useState('College Exam');
  const [customExam, setCustomExam] = useState('');
  
  const [file, setFile] = useState(null);
  const [pyqFile, setPyqFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [log, setLog] = useState('');
  const [step, setStep] = useState(0); // 0: details, 1: files, 2: processing

  const handleCreate = async () => {
    if (!name || !subject || !topic) return;
    setStep(2);
    setLoading(true);
    setLog("Initializing upload session...");

    try {
      if (!getApiKey()) {
        throw new Error("Gemini API Key is not set! Click settings to add your key or try out the Sample Chapter.");
      }

      // Read material
      setLog("Reading uploaded study material...");
      const materialText = file ? await readFileAsText(file) : "Generic textbook note data.";
      const pyqText = pyqFile ? await readFileAsText(pyqFile) : "";

      // File hashing
      setLog("Checking for duplicates...");
      const fileHash = calculateFileHash(file ? file.name : name, file ? file.size : 1000, materialText);
      
      const sessions = getSessions();
      const duplicate = sessions.find(s => s.fileHash === fileHash && fileHash !== '');
      if (duplicate) {
        setLog("Duplicate PDF Detected! Instantly restoring existing analysis...");
        await new Promise(r => setTimeout(r, 1500));
        onSuccess();
        return;
      }

      // Gemini Analysis
      setLog("Sending chapter to Gemini for Concept & Formula Analysis...");
      const analysis = await analyzeStudyMaterial(materialText, pyqText);

      // Recommendations
      const recommendations = {
        easyTopics: analysis.difficulty?.easy || [],
        mediumTopics: analysis.difficulty?.medium || [],
        hardTopics: analysis.difficulty?.hard || [],
        estimatedStudyTime: analysis.estimatedStudyTime || 3,
        recommendedRevisionCycles: analysis.recommendedRevisionCycles || 2
      };

      // Create local DB Session record
      setLog("Saving Session structure to database...");
      const newSess = createSession(
        name,
        subject,
        topic,
        examType === 'Custom' ? customExam : examType,
        fileHash,
        analysis,
        recommendations
      );

      // Generate Questions
      let allQuestions = [];
      if (USE_BATCH_GENERATION) {
        let failedBatches = 0;
        let batchIndex = 1;

        // MCQ: 5 batches × 10 questions
        for (let b = 1; b <= 5; b++) {
          try {
            setLog(`Generating MCQ Batch ${b}/5`);
            const batchQuestions = await generateQuestionChunkV2(topic, 'MCQ', 10, batchIndex++);
            const valid = batchQuestions.filter(q => validateQuestion(q));
            allQuestions = allQuestions.concat(valid);
            saveQuestionBank(newSess.id, allQuestions);
            console.log("[BATCH]", b);
            console.log("[QUESTION COUNT]", valid.length);
          } catch (err) {
            failedBatches++;
            console.error(`[BATCH ERROR] MCQ Batch ${b} failed:`, err);
          }
        }

        // MSQ: 4 batches × 5 questions
        for (let b = 1; b <= 4; b++) {
          try {
            setLog(`Generating MSQ Batch ${b}/4`);
            const batchQuestions = await generateQuestionChunkV2(topic, 'MSQ', 5, batchIndex++);
            const valid = batchQuestions.filter(q => validateQuestion(q));
            allQuestions = allQuestions.concat(valid);
            saveQuestionBank(newSess.id, allQuestions);
            console.log("[BATCH]", b);
            console.log("[QUESTION COUNT]", valid.length);
          } catch (err) {
            failedBatches++;
            console.error(`[BATCH ERROR] MSQ Batch ${b} failed:`, err);
          }
        }

        // NAT: 4 batches × 5 questions
        for (let b = 1; b <= 4; b++) {
          try {
            setLog(`Generating NAT Batch ${b}/4`);
            const batchQuestions = await generateQuestionChunkV2(topic, 'NAT', 5, batchIndex++);
            const valid = batchQuestions.filter(q => validateQuestion(q));
            allQuestions = allQuestions.concat(valid);
            saveQuestionBank(newSess.id, allQuestions);
            console.log("[BATCH]", b);
            console.log("[QUESTION COUNT]", valid.length);
          } catch (err) {
            failedBatches++;
            console.error(`[BATCH ERROR] NAT Batch ${b} failed:`, err);
          }
        }

        // QQ: 2 batches × 5 questions
        for (let b = 1; b <= 2; b++) {
          try {
            setLog(`Generating QQ Batch ${b}/2`);
            const batchQuestions = await generateQuestionChunkV2(topic, 'QQ', 5, batchIndex++);
            const valid = batchQuestions.filter(q => validateQuestion(q));
            allQuestions = allQuestions.concat(valid);
            saveQuestionBank(newSess.id, allQuestions);
            console.log("[BATCH]", b);
            console.log("[QUESTION COUNT]", valid.length);
          } catch (err) {
            failedBatches++;
            console.error(`[BATCH ERROR] QQ Batch ${b} failed:`, err);
          }
        }

        console.log("Generated:", allQuestions.length, "Failed Batches:", failedBatches);

        if (allQuestions.length < 10) {
          throw new Error("Question generation incomplete");
        }
      } else {
        setLog("Generating MCQ Question bank chunk (50 questions)...");
        const mcqResult = await generateQuestionChunk(topic, 'MCQ', 50);
        
        setLog("Generating MSQ Question bank chunk (50 questions)...");
        const msqResult = await generateQuestionChunk(topic, 'MSQ', 50);
        
        setLog("Generating NAT Question bank chunk (50 questions)...");
        const natResult = await generateQuestionChunk(topic, 'NAT', 50);
        
        setLog("Generating Quick Quiz Question bank chunk (20 questions)...");
        const qqResult = await generateQuestionChunk(topic, 'QQ', 20);

        allQuestions = [...mcqResult, ...msqResult, ...natResult, ...qqResult];
        console.log(`[PIPELINE LOG] 4. Before saveQuestionBank - sessionId: ${newSess.id}, questions count: ${allQuestions.length}`);
        saveQuestionBank(newSess.id, allQuestions);
        console.log(`[PIPELINE LOG] 5. After saveQuestionBank (caller) - localStorage keys:`, Object.keys(localStorage));
      }

      setLog("Session Mastery setup complete!");
      onSuccess();
    } catch (e) {
      setLog(`Error during upload: ${e.message}`);
      setLoading(false);
    }
  };

  // Read file contents as text helper
  const readFileAsText = (f) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const text = e.target.result;
        // If it's a PDF, try to extract text if pdfjs is loaded, else read raw text/ASCII
        if (f.name.endsWith('.pdf') && window.pdfjsLib) {
          try {
            const arrayBuffer = await f.arrayBuffer();
            const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let extracted = '';
            for (let i = 1; i <= Math.min(pdf.numPages, 12); i++) {
              const page = await pdf.getPage(i);
              const content = await page.getTextContent();
              extracted += content.items.map(item => item.str).join(' ') + '\n';
            }
            resolve(extracted || text);
          } catch (pdfErr) {
            console.error("PDF Parsing failed, reading as standard string fallback", pdfErr);
            resolve(text);
          }
        } else {
          resolve(text);
        }
      };
      reader.onerror = () => reject(new Error("File read error"));
      reader.readAsText(f);
    });
  };

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-card w-full max-w-lg p-6 rounded-2xl relative overflow-hidden">
        {step < 2 && (
          <button onClick={onClose} className="absolute top-4 right-4 text-slate-400 hover:text-white">
            <Icon name="x" />
          </button>
        )}

        <h3 className="text-xl font-bold mb-4 bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
          Create Study Session
        </h3>

        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label className="block text-2xs uppercase font-semibold text-slate-400 mb-1">Session / Chapter Name</label>
              <input 
                type="text" 
                value={name} 
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chapter 4: AVL Trees"
                className="w-full glass-input p-3 rounded-xl text-sm" 
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-2xs uppercase font-semibold text-slate-400 mb-1">Subject</label>
                <input 
                  type="text" 
                  value={subject} 
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Data Structures"
                  className="w-full glass-input p-3 rounded-xl text-sm" 
                />
              </div>
              <div>
                <label className="block text-2xs uppercase font-semibold text-slate-400 mb-1">Topic</label>
                <input 
                  type="text" 
                  value={topic} 
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g. AVL Balance Factors"
                  className="w-full glass-input p-3 rounded-xl text-sm" 
                />
              </div>
            </div>
            <div>
              <label className="block text-2xs uppercase font-semibold text-slate-400 mb-1">Exam Format Target</label>
              <select 
                value={examType} 
                onChange={(e) => setExamType(e.target.value)}
                className="w-full glass-input p-3 rounded-xl text-sm"
              >
                {['College Exam', 'GATE', 'UPSC', 'SSC', 'JEE', 'NEET', 'CAT', 'Custom'].map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            {examType === 'Custom' && (
              <div>
                <label className="block text-2xs uppercase font-semibold text-slate-400 mb-1">Specify Custom Exam</label>
                <input 
                  type="text" 
                  value={customExam} 
                  onChange={(e) => setCustomExam(e.target.value)}
                  className="w-full glass-input p-3 rounded-xl text-sm" 
                />
              </div>
            )}
            <button 
              onClick={() => setStep(1)} 
              disabled={!name || !subject || !topic}
              className="w-full glass-button-cyan p-3 rounded-xl text-sm font-semibold mt-4 disabled:opacity-50"
            >
              Continue to File Upload
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="border-2 border-dashed border-slate-700 bg-slate-900/30 rounded-xl p-6 text-center hover:border-cyan-500/50 transition cursor-pointer relative">
              <input 
                type="file" 
                accept=".pdf,.txt" 
                onChange={(e) => setFile(e.target.files[0])}
                className="absolute inset-0 opacity-0 cursor-pointer" 
              />
              <Icon name="book" className="mx-auto w-8 h-8 text-cyan-400 mb-2" />
              <p className="text-xs font-semibold">{file ? file.name : "Upload Chapter PDF / TXT"}</p>
              <p className="text-3xs text-slate-500 mt-1">Accepts PDF & Text files up to 10MB</p>
            </div>

            <div className="border-2 border-dashed border-slate-700 bg-slate-900/30 rounded-xl p-6 text-center hover:border-violet-500/50 transition cursor-pointer relative">
              <input 
                type="file" 
                accept=".pdf,.txt" 
                onChange={(e) => setPyqFile(e.target.files[0])}
                className="absolute inset-0 opacity-0 cursor-pointer" 
              />
              <Icon name="award" className="mx-auto w-8 h-8 text-violet-400 mb-2" />
              <p className="text-xs font-semibold">{pyqFile ? pyqFile.name : "Upload Optional PYQs (Previous Year Questions)"}</p>
              <p className="text-3xs text-slate-500 mt-1">Helps examiner predict highly expected topics</p>
            </div>

            <div className="flex gap-4 mt-6">
              <button onClick={() => setStep(0)} className="w-1/3 bg-slate-900 border border-slate-800 text-slate-300 py-3 rounded-xl text-xs font-semibold">Back</button>
              <button 
                onClick={handleCreate} 
                disabled={!file}
                className="w-2/3 glass-button-cyan py-3 rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                Start Chapter Analysis
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="text-center py-8 space-y-6">
            <div className="relative w-20 h-20 mx-auto">
              <div className="absolute inset-0 rounded-full border-4 border-slate-800"></div>
              <div className="absolute inset-0 rounded-full border-4 border-t-cyan-400 border-r-violet-400 animate-spin"></div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-300">Generating Study Ecosystem</p>
              <p className="text-2xs text-cyan-400 loading-gradient bg-clip-text text-transparent mt-1.5 font-medium px-4">
                {log}
              </p>
            </div>
            {!loading && (
              <button onClick={() => setStep(0)} className="glass-button-cyan px-6 py-2 rounded-xl text-xs">Try Again</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// --- WEAK PRACTICE MODAL ---
function WeakPracticeModal({ topic, difficulty, setDifficulty, onClose, onStart }) {
  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="glass-card w-full max-w-sm p-6 rounded-2xl text-center">
        <Icon name="warning" className="w-12 h-12 mx-auto text-amber-500 mb-3" />
        <h3 className="text-lg font-bold text-slate-200">Weak Topic Practice Mode</h3>
        <p className="text-xs text-slate-400 mt-1 mb-6">Target Concept: <strong className="text-cyan-400">{topic}</strong></p>

        <div className="space-y-4 text-left">
          <label className="block text-3xs uppercase font-semibold text-slate-400">Target Difficulty</label>
          <div className="grid grid-cols-3 gap-2">
            {['EASY', 'MEDIUM', 'HARD'].map(lvl => (
              <button
                key={lvl}
                onClick={() => setDifficulty(lvl)}
                className={`py-2 rounded-lg text-xs font-semibold border ${
                  difficulty === lvl ? 'glass-button-cyan' : 'bg-slate-900 border-slate-800 text-slate-400'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-3 mt-8">
          <button onClick={onClose} className="w-1/2 bg-slate-900 border border-slate-800 text-slate-300 py-2.5 rounded-xl text-xs">Cancel</button>
          <button onClick={onStart} className="w-1/2 glass-button-cyan py-2.5 rounded-xl text-xs">Generate 10 Qs</button>
        </div>
      </div>
    </div>
  );
}

// --- SESSION DETAIL / STUDY GUIDE VIEW ---
function SessionDetailView({ sessionId, onBack, onStartTest, onStartQQ }) {
  const session = getSession(sessionId);
  const [activeTab, setActiveTab] = useState('guide');
  const [questions, setQuestions] = useState([]);
  const [resumeState, setResumeState] = useState(null);

  useEffect(() => {
    if (session) {
      setQuestions(getQuestionsForSession(sessionId));
      
      // Check for resume states on active levels
      const rL1 = getActiveTest(sessionId, 1);
      const rL2 = getActiveTest(sessionId, 2);
      const rL3 = getActiveTest(sessionId, 3);
      const rQQ = getActiveTest(sessionId, 'QQ');
      
      if (rL1) setResumeState({ level: 1, ...rL1 });
      else if (rL2) setResumeState({ level: 2, ...rL2 });
      else if (rL3) setResumeState({ level: 3, ...rL3 });
      else if (rQQ) setResumeState({ level: 'QQ', ...rQQ });
      else setResumeState(null);
    }
  }, [sessionId]);

  if (!session) return <div>Session not found.</div>;

  // Locks mapping (Level 1 Pass -> Unlocks Level 2, etc.)
  const isL2Locked = !session.status.level1Completed;
  const isL3Locked = !session.status.level2Completed;

  return (
    <div className="space-y-6">
      {/* Session Title Header */}
      <div className="flex items-center justify-between">
        <button onClick={onBack} className="text-slate-400 hover:text-white flex items-center gap-1.5 text-sm">
          <Icon name="back" className="w-4 h-4" /> Back to Dashboard
        </button>

        <div className="text-right">
          <span className="text-3xs px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-cyan-400 font-bold uppercase">
            {session.examType}
          </span>
        </div>
      </div>

      <div className="glass-card p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-bold">{session.name}</h2>
          <p className="text-xs text-slate-400 mt-1">Topic: {session.topicName} &bull; Created {new Date(session.createdAt).toLocaleDateString()}</p>
        </div>

        <div className="flex gap-4">
          <div className="text-center bg-slate-900/40 px-4 py-2 border border-slate-800 rounded-xl">
            <p className="text-3xs text-slate-400 uppercase font-semibold">Mastery Score</p>
            <p className="text-lg font-bold text-violet-400">{session.masteryScore || 0}%</p>
          </div>
          <div className="text-center bg-slate-900/40 px-4 py-2 border border-slate-800 rounded-xl">
            <p className="text-3xs text-slate-400 uppercase font-semibold">Readiness Score</p>
            <p className="text-lg font-bold text-cyan-400">{session.readinessScore || 0}%</p>
          </div>
        </div>
      </div>

      {/* Resume Banner */}
      {resumeState && (
        <div className="bg-gradient-to-r from-amber-950/40 to-slate-900 border border-amber-900/60 p-4 rounded-xl flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-3">
            <Icon name="warning" className="text-amber-500" />
            <div>
              <p className="text-xs font-semibold text-slate-200">Test Resume Available</p>
              <p className="text-3xs text-slate-400">
                You have an active Level {resumeState.level === 'QQ' ? 'Quick Quiz' : resumeState.level} test in progress with {Math.floor(resumeState.timeRemaining / 60)}m left.
              </p>
            </div>
          </div>
          <button 
            onClick={() => onStartTest(resumeState.level)}
            className="glass-button-cyan px-4 py-1.5 rounded-lg text-2xs font-bold"
          >
            Resume Test
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800 gap-6">
        <button 
          onClick={() => setActiveTab('guide')}
          className={`py-3 text-sm font-bold border-b-2 transition ${activeTab === 'guide' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400'}`}
        >
          Study Guide
        </button>
        <button 
          onClick={() => setActiveTab('tests')}
          className={`py-3 text-sm font-bold border-b-2 transition ${activeTab === 'tests' ? 'border-cyan-400 text-cyan-400' : 'border-transparent text-slate-400'}`}
        >
          Mastery Test Arena
        </button>
      </div>

      {activeTab === 'guide' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main summary and concepts */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary */}
            <div className="glass-card p-6 rounded-2xl">
              <h3 className="text-base font-bold text-cyan-400 mb-3">Executive Summary</h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">{session.analysis.summary}</p>
            </div>

            {/* Concepts */}
            <div className="glass-card p-6 rounded-2xl">
              <h3 className="text-base font-bold text-cyan-400 mb-4">Core Concepts & Definitions</h3>
              <div className="space-y-4">
                {session.analysis.concepts.map((concept, idx) => (
                  <div key={idx} className="p-4 bg-slate-950/30 border border-slate-900 rounded-xl">
                    <h4 className="text-sm font-bold text-slate-200">{concept.name}</h4>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{concept.definition}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Formulas */}
            {session.analysis.formulas && session.analysis.formulas.length > 0 && (
              <div className="glass-card p-6 rounded-2xl">
                <h3 className="text-base font-bold text-cyan-400 mb-4">Key Formulas</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {session.analysis.formulas.map((form, idx) => (
                    <div key={idx} className="p-4 bg-slate-950/30 border border-slate-900 rounded-xl flex flex-col justify-between">
                      <div>
                        <h4 className="text-xs uppercase tracking-wider text-slate-400 font-semibold">{form.name}</h4>
                        <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800 text-center font-mono text-cyan-300 my-2.5 text-sm overflow-x-auto">
                          {form.formula}
                        </div>
                      </div>
                      <p className="text-2xs text-slate-400 mt-1 leading-normal">{form.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar Recommendations */}
          <div className="space-y-6">
            {/* Recommendations */}
            <div className="glass-card p-5 rounded-2xl space-y-4 bg-gradient-to-br from-cyan-950/10 to-slate-900">
              <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold">Chapter Study Plan</h3>
              <div className="flex items-center gap-3">
                <Icon name="clock" className="text-cyan-400 w-6 h-6" />
                <div>
                  <p className="text-3xs text-slate-500 font-semibold uppercase">Estimated Study Time</p>
                  <p className="text-sm font-extrabold text-slate-200">{session.recommendations.estimatedStudyTime} Hours</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Icon name="award" className="text-violet-400 w-6 h-6" />
                <div>
                  <p className="text-3xs text-slate-500 font-semibold uppercase">Recommended Revision Cycles</p>
                  <p className="text-sm font-extrabold text-slate-200">{session.recommendations.recommendedRevisionCycles} cycles</p>
                </div>
              </div>
            </div>

            {/* Expected Topics */}
            <div className="glass-card p-5 rounded-2xl">
              <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-3">Expected Exam Topics</h3>
              <ul className="space-y-2.5 text-xs text-slate-300">
                {session.analysis.expectedTopics.map((topic, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-cyan-400 text-xs">⚡</span>
                    <span>{topic}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* PYQ Analysis Weightage */}
            {session.analysis.pyqAnalysis && (
              <div className="glass-card p-5 rounded-2xl border-violet-950/60 bg-gradient-to-br from-slate-900 to-violet-950/10">
                <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-3">PYQ Weightage Analyzer</h3>
                <div className="p-3 bg-violet-950/20 border border-violet-900/50 rounded-xl mb-4 text-center">
                  <p className="text-3xs text-slate-400 uppercase">Estimated Weightage</p>
                  <p className="text-sm font-bold text-violet-400 mt-0.5">{session.analysis.pyqAnalysis.weightage}</p>
                </div>
                <div className="space-y-3 text-2xs text-slate-300">
                  <div>
                    <strong className="text-slate-400">Frequent Topics:</strong>
                    <p className="mt-0.5">{session.analysis.pyqAnalysis.frequentTopics.join(', ')}</p>
                  </div>
                  <div>
                    <strong className="text-slate-400">Numerical Patterns:</strong>
                    <p className="mt-0.5">{session.analysis.pyqAnalysis.numericalPatterns.join(', ')}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'tests' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Level 1 */}
          <div className="glass-card p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/30">
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-cyan-400">Level 1 Test</span>
                <span className={`text-3xs px-2 py-0.5 rounded-full font-bold uppercase ${
                  session.status.level1Completed ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800' : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}>
                  {session.status.level1Completed ? 'Pass' : 'Not Complete'}
                </span>
              </div>
              <h3 className="text-lg font-bold">Theory & Basics (MCQs)</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                20 Multiple Choice Questions (Theory & Basic Calculations) to assess basic concept absorption.
              </p>
              <div className="flex gap-4 border-t border-slate-900 mt-4 pt-3 text-3xs text-slate-400">
                <span>Timer: <strong>20 Mins</strong></span>
                <span>Grading: <strong>+1 / 0</strong></span>
                <span>Pass: <strong>10/20 (50%)</strong></span>
              </div>
            </div>
            <button 
              onClick={() => {
                let questionsLength = "N/A";
                let firstQuestion = "N/A";
                let selectedChapter = "N/A";
                try {
                  const session = getSession(sessionId);
                  selectedChapter = session ? session.name : "null";
                  const allQs = getQuestionsForSession(sessionId);
                  questionsLength = allQs ? allQs.length : 0;
                  firstQuestion = allQs && allQs.length > 0 ? allQs[0] : null;
                } catch (e) {
                  console.error("Error in Start Level 1 click handler logging:", e);
                }
                logDebugInfo("Start Level 1 Click Handler", {
                  questionsLength,
                  firstQuestion,
                  selectedChapter,
                  currentQuestionIndex: "N/A",
                  level: 1
                });
                onStartTest(1);
              }}
              className="glass-button-cyan w-full py-2.5 rounded-xl text-xs font-bold mt-6"
            >
              Start Level 1
            </button>
          </div>

          {/* Level 2 */}
          <div className="glass-card p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/30">
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-cyan-400">Level 2 Test</span>
                <span className={`text-3xs px-2 py-0.5 rounded-full font-bold uppercase ${
                  session.status.level2Completed ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800' : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}>
                  {session.status.level2Completed ? 'Pass' : isL2Locked ? 'Locked 🔒' : 'Not Complete'}
                </span>
              </div>
              <h3 className="text-lg font-bold">Deep Understanding (MSQs)</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                20 Multiple Select Questions (One or more correct answers) to test deep analytical correctness.
              </p>
              <div className="flex gap-4 border-t border-slate-900 mt-4 pt-3 text-3xs text-slate-400">
                <span>Timer: <strong>30 Mins</strong></span>
                <span>Grading: <strong>+2 / -1 / 0</strong></span>
                <span>Pass: <strong>20/40 (50%)</strong></span>
              </div>
            </div>
            <button 
              onClick={() => onStartTest(2)}
              disabled={isL2Locked}
              className="glass-button-cyan w-full py-2.5 rounded-xl text-xs font-bold mt-6 disabled:opacity-40"
            >
              {isL2Locked ? 'Pass L1 to Unlock' : 'Start Level 2'}
            </button>
          </div>

          {/* Level 3 */}
          <div className="glass-card p-6 rounded-2xl flex flex-col justify-between hover:border-cyan-500/30">
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-cyan-400">Level 3 Test</span>
                <span className={`text-3xs px-2 py-0.5 rounded-full font-bold uppercase ${
                  session.status.level3Completed ? 'bg-emerald-950/40 text-emerald-400 border border-emerald-800' : 'bg-slate-900 text-slate-500 border border-slate-800'
                }`}>
                  {session.status.level3Completed ? 'Pass' : isL3Locked ? 'Locked 🔒' : 'Not Complete'}
                </span>
              </div>
              <h3 className="text-lg font-bold">Competitive Practice (NATs)</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                20 Numerical Answer Type questions. Requires inputting exact calculations. Highly rigorous.
              </p>
              <div className="flex gap-4 border-t border-slate-900 mt-4 pt-3 text-3xs text-slate-400">
                <span>Timer: <strong>40 Mins</strong></span>
                <span>Grading: <strong>+4 / -2 / -1</strong></span>
                <span>Pass: <strong>40/80 (50%)</strong></span>
              </div>
            </div>
            <button 
              onClick={() => onStartTest(3)}
              disabled={isL3Locked}
              className="glass-button-cyan w-full py-2.5 rounded-xl text-xs font-bold mt-6 disabled:opacity-40"
            >
              {isL3Locked ? 'Pass L2 to Unlock' : 'Start Level 3'}
            </button>
          </div>

          {/* Quick Quiz */}
          <div className="glass-card p-6 rounded-2xl flex flex-col justify-between hover:border-violet-500/30">
            <div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-bold text-violet-400 font-bold">Quick Quiz (QQ)</span>
                <span className="text-3xs px-2 py-0.5 rounded-full bg-slate-900 text-violet-400 border border-slate-800 font-bold uppercase">
                  Revision
                </span>
              </div>
              <h3 className="text-lg font-bold">Rapid conceptual recall</h3>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                10 random recall questions. 30 seconds timer per question with auto-next skip!
              </p>

              <div className="mt-4">
                <label className="block text-3xs uppercase font-semibold text-slate-400 mb-1.5">Quiz Difficulty Mode</label>
                <div className="grid grid-cols-3 gap-2">
                  {['EASY', 'MEDIUM', 'HARD'].map(mode => (
                    <button
                      key={mode}
                      onClick={() => onStartQQ(mode)}
                      className="glass-button-violet py-2 rounded-lg text-3xs font-extrabold"
                    >
                      QQ {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4 border-t border-slate-900 mt-4 pt-3 text-3xs text-slate-400">
                <span>Timer: <strong>5 Mins (30s/q)</strong></span>
                <span>Grading: <strong>+1 / 0</strong></span>
                <span>Auto Next: <strong>Enabled</strong></span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- TEST ARENA VIEW ---
function TestArenaView({ sessionId, level, qqMode, onComplete, onBackToSession }) {
  const session = getSession(sessionId);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flagged, setFlagged] = useState([]);
  const [visited, setVisited] = useState([]);
  const [timeLeft, setTimeLeft] = useState(1200); // Defaults
  const [calcOpen, setCalcOpen] = useState(false);
  
  // Custom practice mock fields
  const [loading, setLoading] = useState(false);
  const [practiceTopic, setPracticeTopic] = useState('');

  const timerRef = useRef(null);

  useEffect(() => {
    if (level === 'weak_practice') {
      loadPracticeQuestions();
    } else {
      loadSessionQuestions();
    }
  }, [sessionId, level]);

  // Handle countdown timer
  useEffect(() => {
    if (questions.length === 0) return;
    
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          handleSubmit(true); // Auto Submit on timeout
          return 0;
        }

        // Auto Save to active tests schema every 10 seconds for Resume System
        if (level !== 'weak_practice' && prev % 10 === 0) {
          saveActiveTest(sessionId, level, currentIndex, answers, flagged, prev - 1);
        }

        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [questions, answers, flagged, currentIndex]);

  // Load level-specific question array
  const loadSessionQuestions = () => {
    const allQs = getQuestionsForSession(sessionId);
    let filtered = [];
    let initialTime = 1200; // 20 mins

    if (level === 1) {
      filtered = allQs.filter(q => q.type === 'MCQ').slice(0, 20);
      initialTime = 20 * 60;
    } else if (level === 2) {
      filtered = allQs.filter(q => q.type === 'MSQ').slice(0, 20);
      initialTime = 30 * 60;
    } else if (level === 3) {
      filtered = allQs.filter(q => q.type === 'NAT').slice(0, 20);
      initialTime = 40 * 60;
    } else if (level === 'QQ') {
      // Pick 10 random questions matching the chosen QQ difficulty level
      filtered = allQs.filter(q => q.type === 'QQ' && q.difficulty === qqMode).slice(0, 10);
      if (filtered.length < 10) {
        // Fallback to general QQ
        filtered = allQs.filter(q => q.type === 'QQ').slice(0, 10);
      }
      initialTime = 5 * 60;
    }

    // Load active resume test if exists
    const resume = getActiveTest(sessionId, level);
    if (resume) {
      setAnswers(resume.answers);
      setFlagged(resume.flaggedQuestions);
      setCurrentIndex(resume.currentQuestionIndex);
      setTimeLeft(resume.timeRemaining);
    } else {
      setTimeLeft(initialTime);
    }

    setQuestions(filtered);
    setVisited([0]);
  };

  const loadPracticeQuestions = async () => {
    setLoading(true);
    try {
      const globalWeak = getGlobalWeakTopics();
      const topic = globalWeak[0] || 'AVL Trees';
      setPracticeTopic(topic);
      
      const qData = USE_BATCH_GENERATION 
        ? await generatePracticeQuestionsV2(topic, 'MEDIUM', 10, 1)
        : await generatePracticeQuestions(topic, 'MEDIUM', 10);
      
      const validQData = qData.filter(q => validateQuestion(q));
      if (validQData.length < 3) {
        throw new Error("Failed to generate sufficient practice questions.");
      }
      setQuestions(validQData.map((q, idx) => ({ ...q, id: `prac_${idx}` })));
      setTimeLeft(15 * 60); // 15 minutes practice
      setVisited([0]);
    } catch (e) {
      alert(`Could not load practice questions: ${e.message}`);
      onBackToSession();
    } finally {
      setLoading(false);
    }
  };

  // Skip mechanism on Quick Quiz timer limits (30 seconds auto-next)
  useEffect(() => {
    if (level === 'QQ' && questions.length > 0) {
      // Determine question timer offset
      const qSecondsPassed = (5 * 60 - timeLeft) % 30;
      if (qSecondsPassed === 0 && timeLeft < 5 * 60) {
        // Auto Next question
        if (currentIndex < questions.length - 1) {
          handleNext();
        } else {
          handleSubmit(true);
        }
      }
    }
  }, [timeLeft]);

  const handleNext = () => {
    const nextIdx = currentIndex + 1;
    setCurrentIndex(nextIdx);
    if (!visited.includes(nextIdx)) {
      setVisited([...visited, nextIdx]);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleSelectOption = (qId, optionIdxStr) => {
    if (level === 2) {
      // MSQ Multi Selection
      const current = answers[qId] || [];
      const updated = current.includes(optionIdxStr)
        ? current.filter(x => x !== optionIdxStr)
        : [...current, optionIdxStr].sort();
      setAnswers({ ...answers, [qId]: updated });
    } else {
      // MCQ Single Selection
      setAnswers({ ...answers, [qId]: optionIdxStr });
    }
  };

  const handleNatChange = (qId, val) => {
    setAnswers({ ...answers, [qId]: val });
  };

  const handleToggleFlag = (qId) => {
    setFlagged(prev => prev.includes(qId) ? prev.filter(id => id !== qId) : [...prev, qId]);
  };

  const handleSubmit = (autoSubmit = false) => {
    if (!autoSubmit && !window.confirm("Are you sure you want to submit your test?")) return;
    
    clearInterval(timerRef.current);
    if (level !== 'weak_practice') {
      clearActiveTest(sessionId, level);
    }

    // Compute score and grading parameters
    let score = 0;
    let maxScore = 0;
    const testAnswers = questions.map((q, idx) => {
      const uAns = answers[q.id];
      let isCorrect = false;

      // Grade logic
      if (q.type === 'MCQ' || q.type === 'QQ') {
        isCorrect = uAns === q.correctAnswer;
        score += isCorrect ? 1 : 0;
        maxScore += 1;
      } else if (q.type === 'MSQ') {
        // Verify perfect match of array elements
        const corrArr = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
        const userArr = Array.isArray(uAns) ? uAns : (uAns ? [uAns] : []);
        isCorrect = corrArr.length === userArr.length && corrArr.every(x => userArr.includes(x));
        
        if (isCorrect) score += 2;
        else if (userArr.length > 0) score -= 1; // Negative mark
        maxScore += 2;
      } else if (q.type === 'NAT') {
        isCorrect = uAns !== undefined && uAns !== null && uAns.trim() === q.correctAnswer.trim();
        if (isCorrect) score += 4;
        else if (uAns !== undefined && uAns !== null && uAns.trim() !== '') score -= 2; // Wrong: -2
        else score -= 1; // Skipped: -1
        maxScore += 4;
      }

      return {
        questionId: q.id,
        questionText: q.questionText,
        options: q.options || null,
        correctAnswer: q.correctAnswer,
        userAnswer: uAns || null,
        isCorrect,
        explanation: q.explanation
      };
    });

    // Time calculations
    const limit = level === 1 ? 1200 : (level === 2 ? 1800 : (level === 3 ? 2400 : 300));
    const timeSpent = limit - timeLeft;

    // Diagnose Weak topics
    const failedTopics = [];
    testAnswers.forEach((ans, idx) => {
      if (!ans.isCorrect) {
        // Add specific key terms or concept titles as weak topic categories
        failedTopics.push(session ? session.topicName : practiceTopic);
      }
    });

    // Award XP on successful completions
    let xpAwarded = 0;
    if (level === 1) {
      xpAwarded += 20; // Complete
      if (score >= (maxScore * 0.5)) xpAwarded += 50; // Pass
    } else if (level === 2) {
      xpAwarded += 40;
      if (score >= (maxScore * 0.5)) xpAwarded += 100;
    } else if (level === 3) {
      xpAwarded += 80;
      if (score >= (maxScore * 0.5)) xpAwarded += 200;
    } else if (level === 'QQ') {
      if (score === maxScore) xpAwarded += 10; // Per perfect Win
    }

    if (xpAwarded > 0) {
      awardXP(xpAwarded);
    }

    // Save test result record
    if (level !== 'weak_practice') {
      const resultObj = saveTestResult(
        sessionId,
        level,
        score,
        maxScore,
        testAnswers,
        failedTopics.slice(0, 3),
        timeSpent
      );
      onComplete({ ...resultObj, xpAwarded });
    } else {
      // Weak practice mock complete
      onComplete({
        level: 'Practice',
        score,
        maxScore,
        accuracy: Math.round((testAnswers.filter(a => a.isCorrect).length / testAnswers.length) * 100),
        timeTaken: timeSpent,
        answers: testAnswers,
        weakTopics: [],
        xpAwarded: 10
      });
    }
  };

  try {
    logDebugInfo("TestArenaView Render Start", {
      questionsLength: questions ? questions.length : 0,
      firstQuestion: questions && questions.length > 0 ? questions[0] : null,
      currentQuestionIndex: currentIndex,
      selectedChapter: session ? session.name : "null"
    });

    if (loading) {
      return (
        <div className="text-center py-20 space-y-4">
          <div className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm font-semibold">Assembling custom tutor practice set...</p>
        </div>
      );
    }

    if (questions.length === 0) {
      console.warn("[TestArenaView] Render - questions is empty, returning null.");
      return null;
    }

    const currentQ = questions[currentIndex];
    if (!currentQ) {
      throw new Error(`No question found at currentIndex ${currentIndex} (questions.length = ${questions.length})`);
    }

    const userAns = answers[currentQ.id];
    const isFlagged = flagged.includes(currentQ.id);

    // Formatter for countdown
    const formatTime = (seconds) => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    return (
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start select-none">
        {/* LEFT: EXAM CARD PANEL */}
        <div className="lg:col-span-3 space-y-6">
          {/* Test Control Header */}
          <div className="flex justify-between items-center bg-slate-900/40 p-4 border border-slate-800 rounded-xl">
            <button 
              onClick={() => {
                if (window.confirm("Leave test? Your current progress is automatically saved to resume later.")) {
                  onBackToSession();
                }
              }} 
              className="text-slate-400 hover:text-white flex items-center gap-1 text-xs"
            >
              <Icon name="back" className="w-3.5 h-3.5" /> Close & Save
            </button>

            <span className="text-xs font-semibold text-slate-300">
              Question {currentIndex + 1} of {questions.length}
            </span>

            <div className="flex items-center gap-3">
              <button 
                onClick={() => setCalcOpen(!calcOpen)}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg"
                title="Open Calculator"
              >
                <Icon name="calculator" className="w-4 h-4" />
              </button>
              <div className={`text-sm font-mono px-3 py-1.5 rounded-lg font-bold border ${
                timeLeft < 120 ? 'bg-rose-950/40 border-rose-800 text-rose-400 animate-pulse' : 'bg-slate-800 border-slate-700 text-cyan-400'
              }`}>
                ⏱️ {formatTime(timeLeft)}
              </div>
            </div>
          </div>

          {/* Question Panel */}
          <div className="glass-card p-8 rounded-2xl relative min-h-[300px] flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-4">
                <span className="text-3xs uppercase px-2 py-0.5 rounded bg-slate-800 text-cyan-400 border border-slate-700 font-bold">
                  {currentQ.difficulty} &bull; {currentQ.type}
                </span>
                <button 
                  onClick={() => handleToggleFlag(currentQ.id)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-2xs border transition ${
                    isFlagged ? 'bg-amber-950/40 border-amber-800 text-amber-400' : 'bg-slate-900 border-slate-800 text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Icon name="flag" className="w-3.5 h-3.5" /> {isFlagged ? 'Flagged' : 'Flag Question'}
                </button>
              </div>

              <p className="text-base font-medium leading-relaxed mb-8">{currentQ.questionText}</p>

              {/* Answer Input Renderers */}
              {currentQ.type === 'NAT' ? (
                <div className="space-y-2 max-w-xs">
                  <label className="block text-2xs uppercase tracking-wider text-slate-400 font-semibold">Your Numeric Answer</label>
                  <input 
                    type="text" 
                    value={userAns || ''} 
                    onChange={(e) => handleNatChange(currentQ.id, e.target.value)}
                    placeholder="e.g. 15.4"
                    className="w-full glass-input p-3.5 rounded-xl font-mono text-sm"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {currentQ.options.map((opt, idx) => {
                    const idxStr = idx.toString();
                    const isSelected = level === 2 
                      ? (userAns || []).includes(idxStr)
                      : userAns === idxStr;

                    return (
                      <div 
                        key={idx} 
                        onClick={() => handleSelectOption(currentQ.id, idxStr)}
                        className={`p-4 rounded-xl border cursor-pointer flex items-center gap-3 transition ${
                          isSelected 
                            ? 'bg-cyan-950/20 border-cyan-500 text-cyan-200' 
                            : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs border ${
                          isSelected ? 'bg-cyan-500 border-cyan-400 text-slate-900' : 'bg-slate-800 border-slate-700 text-slate-400'
                        }`}>
                          {String.fromCharCode(65 + idx)}
                        </div>
                        <span className="text-xs leading-normal">{opt}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Navigation Controls */}
            <div className="flex justify-between items-center border-t border-slate-900 mt-8 pt-6">
              <button 
                onClick={handlePrev} 
                disabled={currentIndex === 0}
                className="glass-button-cyan px-5 py-2.5 rounded-xl text-xs font-bold disabled:opacity-40"
              >
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button 
                  onClick={handleNext}
                  className="glass-button-cyan px-5 py-2.5 rounded-xl text-xs font-bold"
                >
                  Next
                </button>
              ) : (
                <button 
                  onClick={() => handleSubmit(false)}
                  className="glass-button-emerald px-6 py-2.5 rounded-xl text-xs font-bold"
                >
                  Submit Test
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: NAVIGATION INDEX SIDEBAR */}
        <div className="space-y-6">
          {/* Navigation Grid */}
          <div className="glass-card p-5 rounded-2xl">
            <h3 className="text-xs uppercase tracking-wider text-slate-400 font-bold mb-4">Question Grid</h3>
            <div className="grid grid-cols-5 gap-2.5">
              {questions.map((q, idx) => {
                const isAns = answers[q.id] !== undefined && answers[q.id] !== null && answers[q.id] !== '' && (Array.isArray(answers[q.id]) ? answers[q.id].length > 0 : true);
                const isFlg = flagged.includes(q.id);
                const isVis = visited.includes(idx);

                let cardBg = 'bg-slate-900 border-slate-800 text-slate-500';
                if (isFlg) cardBg = 'bg-amber-950/40 border-amber-800 text-amber-400';
                else if (isAns) cardBg = 'bg-emerald-950/40 border-emerald-800 text-emerald-400';
                else if (isVis) cardBg = 'bg-slate-800 border-slate-700 text-slate-300';

                return (
                  <div 
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs border cursor-pointer transition ${cardBg} ${
                      currentIndex === idx ? 'ring-2 ring-cyan-400 ring-offset-2 ring-offset-[#080c14]' : ''
                    }`}
                  >
                    {idx + 1}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 border-t border-slate-900 pt-4 space-y-2 text-3xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-slate-900 border border-slate-800"></span> Unvisited
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-slate-800 border border-slate-700"></span> Visited / Skipped
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-emerald-950/40 border border-emerald-800"></span> Answered
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded bg-amber-950/40 border border-amber-800"></span> Flagged
              </div>
            </div>
          </div>
        </div>

        {/* Floating Scientific Calculator Widget */}
        {calcOpen && (
          <ScientificCalculator onClose={() => setCalcOpen(false)} />
        )}
      </div>
    );
  } catch (error) {
    console.error("CRITICAL EXCEPTION IN TestArenaView Render:", error);
    return (
      <div className="p-8 bg-rose-950/40 border border-rose-900 rounded-xl text-center space-y-4 max-w-xl mx-auto my-10 text-slate-200">
        <h3 className="text-lg font-bold text-rose-400">Rendering Error in TestArenaView</h3>
        <p className="text-xs text-slate-350">A runtime exception occurred while rendering the Test Arena:</p>
        <pre className="p-4 bg-slate-950 text-rose-300 rounded-lg text-left text-3xs font-mono overflow-auto max-h-48 whitespace-pre-wrap">
          {error.toString() + "\n\nStack Trace:\n" + error.stack}
        </pre>
        <button 
          onClick={() => { localStorage.clear(); location.reload(); }}
          className="px-4 py-2 bg-rose-900 hover:bg-rose-800 text-rose-100 rounded-lg text-xs font-semibold"
        >
          Clear Storage & Reset
        </button>
      </div>
    );
  }
}

// --- BUILT-IN SCIENTIFIC CALCULATOR COMPONENT ---
function ScientificCalculator({ onClose }) {
  const [expr, setExpr] = useState('');
  const [result, setResult] = useState('');

  const press = (char) => {
    setExpr(prev => prev + char);
  };

  const clear = () => {
    setExpr('');
    setResult('');
  };

  const evaluate = () => {
    try {
      // Safely evaluate math syntax replacements
      let safeExpr = expr
        .replace(/π/g, 'Math.PI')
        .replace(/e/g, 'Math.E')
        .replace(/log\(/g, 'Math.log10(')
        .replace(/ln\(/g, 'Math.log(')
        .replace(/sin\(/g, 'Math.sin(')
        .replace(/cos\(/g, 'Math.cos(')
        .replace(/tan\(/g, 'Math.tan(')
        .replace(/sqrt\(/g, 'Math.sqrt(')
        .replace(/\^/g, '**');

      const evalVal = eval(safeExpr);
      setResult(Number.isFinite(evalVal) ? Math.round(evalVal * 10000) / 10000 : 'Error');
    } catch (e) {
      setResult('Syntax Error');
    }
  };

  return (
    <div className="fixed bottom-6 right-6 w-80 glass-card p-4 rounded-xl border border-cyan-800/80 shadow-2xl z-40 select-none">
      <div className="flex justify-between items-center mb-3">
        <h4 className="text-xs font-bold text-cyan-400 flex items-center gap-1">
          <Icon name="calculator" className="w-4 h-4" /> Scientific Calculator
        </h4>
        <button onClick={onClose} className="text-slate-400 hover:text-white"><Icon name="x" className="w-4 h-4" /></button>
      </div>

      {/* Screen */}
      <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-right font-mono mb-3">
        <div className="text-3xs text-slate-500 overflow-x-auto whitespace-nowrap min-h-[14px]">{expr || '0'}</div>
        <div className="text-base font-extrabold text-cyan-300 overflow-x-auto whitespace-nowrap mt-1">{result || '0'}</div>
      </div>

      {/* Buttons */}
      <div className="grid grid-cols-4 gap-1.5 text-2xs font-mono">
        {['sin(', 'cos(', 'tan(', 'sqrt('].map(fn => (
          <button key={fn} onClick={() => press(fn)} className="p-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded">{fn}</button>
        ))}
        {['ln(', 'log(', 'π', '^'].map(fn => (
          <button key={fn} onClick={() => press(fn)} className="p-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 rounded">{fn}</button>
        ))}
        {['(', ')', 'e', 'C'].map(fn => (
          <button key={fn} onClick={fn === 'C' ? clear : () => press(fn)} className={`p-2 border rounded ${fn === 'C' ? 'bg-rose-950/40 border-rose-900 text-rose-400' : 'bg-slate-900 border-slate-800'}`}>{fn}</button>
        ))}
        {['7', '8', '9', '/'].map(fn => (
          <button key={fn} onClick={() => press(fn)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded font-semibold">{fn}</button>
        ))}
        {['4', '5', '6', '*'].map(fn => (
          <button key={fn} onClick={() => press(fn)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded font-semibold">{fn}</button>
        ))}
        {['1', '2', '3', '-'].map(fn => (
          <button key={fn} onClick={() => press(fn)} className="p-2 bg-slate-800 hover:bg-slate-700 rounded font-semibold">{fn}</button>
        ))}
        {['0', '.', '=', '+'].map(fn => (
          <button key={fn} onClick={fn === '=' ? evaluate : () => press(fn)} className={`p-2 rounded font-semibold ${fn === '=' ? 'bg-cyan-500 text-slate-950 font-bold hover:bg-cyan-400' : 'bg-slate-850 hover:bg-slate-700'}`}>{fn}</button>
        ))}
      </div>
    </div>
  );
}

// --- RESULTS & FEEDBACK VIEW ---
function ResultsView({ result, onClose }) {
  const isPass = result.score >= (result.maxScore * 0.5);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Summary Score Card */}
      <div className={`glass-card p-8 rounded-2xl relative overflow-hidden text-center border-t-4 ${
        isPass ? 'border-t-emerald-500' : 'border-t-rose-500'
      }`}>
        <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl"></div>
        
        <h2 className="text-3xl font-extrabold tracking-tight">
          Test {isPass ? 'Passed! 🎉' : 'Completed'}
        </h2>
        <p className="text-slate-400 text-xs mt-1">Level {result.level} Details &bull; Accuracy {result.accuracy}%</p>

        {/* Circular Indicator */}
        <div className="relative w-32 h-32 mx-auto my-6 flex items-center justify-center">
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="40" className="circle-progress-bg" strokeWidth="6" />
            <circle 
              cx="50" 
              cy="50" 
              r="40" 
              className="circle-progress-value" 
              strokeWidth="6" 
              stroke={isPass ? "#10b981" : "#f43f5e"}
              strokeDasharray={`${2 * Math.PI * 40}`}
              strokeDashoffset={`${2 * Math.PI * 40 * (1 - result.score / result.maxScore)}`}
            />
          </svg>
          <div className="absolute text-center">
            <p className="text-2xl font-black">{result.score}</p>
            <p className="text-3xs text-slate-500 uppercase font-semibold">Max: {result.maxScore}</p>
          </div>
        </div>

        <div className="flex justify-center gap-6 mt-4 text-xs font-semibold">
          <div className="text-center">
            <p className="text-slate-400 text-3xs uppercase">XP Awarded</p>
            <p className="text-sm font-bold text-violet-400">{result.xpAwarded} XP</p>
          </div>
          <div className="text-center">
            <p className="text-slate-400 text-3xs uppercase">Time Taken</p>
            <p className="text-sm font-bold text-slate-200">{Math.floor(result.timeTaken / 60)}m {result.timeTaken % 60}s</p>
          </div>
        </div>

        <button 
          onClick={onClose}
          className="glass-button-cyan px-8 py-2.5 rounded-xl text-xs font-bold mt-8"
        >
          Return to Study Guide
        </button>
      </div>

      {/* Answer Key Review */}
      <div className="glass-card p-6 rounded-2xl">
        <h3 className="text-base font-bold text-cyan-400 mb-4">Question Review</h3>
        <div className="space-y-4">
          {result.answers.map((ans, idx) => (
            <div 
              key={idx} 
              className={`p-5 rounded-xl border ${
                ans.isCorrect ? 'bg-emerald-950/20 border-emerald-900/60' : 'bg-rose-950/15 border-rose-900/60'
              }`}
            >
              <div className="flex justify-between items-start mb-2.5">
                <span className="text-xs font-bold text-slate-400">Question {idx + 1}</span>
                <span className={`text-3xs px-2 py-0.5 rounded font-bold uppercase ${
                  ans.isCorrect ? 'bg-emerald-900/40 text-emerald-400' : 'bg-rose-900/40 text-rose-400'
                }`}>
                  {ans.isCorrect ? 'Correct' : 'Incorrect'}
                </span>
              </div>
              <p className="text-sm font-medium leading-relaxed mb-4">{ans.questionText}</p>

              {ans.options ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs mb-4">
                  {ans.options.map((opt, oIdx) => {
                    const oIdxStr = oIdx.toString();
                    
                    const isChosen = Array.isArray(ans.userAnswer) 
                      ? ans.userAnswer.includes(oIdxStr) 
                      : ans.userAnswer === oIdxStr;
                      
                    const isCorrectOption = Array.isArray(ans.correctAnswer)
                      ? ans.correctAnswer.includes(oIdxStr)
                      : ans.correctAnswer === oIdxStr;

                    let optBg = 'bg-slate-900 border-slate-850';
                    if (isCorrectOption) optBg = 'bg-emerald-950/40 border-emerald-800 text-emerald-300';
                    else if (isChosen) optBg = 'bg-rose-950/40 border-rose-800 text-rose-300';

                    return (
                      <div key={oIdx} className={`p-2.5 border rounded-lg flex items-center gap-2 ${optBg}`}>
                        <span className="font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1.5 text-xs mb-4">
                  <p className="text-slate-400">Your Answer: <strong className="font-mono text-slate-200">{ans.userAnswer || 'Skipped'}</strong></p>
                  <p className="text-slate-400">Correct Answer: <strong className="font-mono text-emerald-400">{ans.correctAnswer}</strong></p>
                </div>
              )}

              <p className="text-xs text-slate-400 bg-slate-900/40 p-3 rounded-lg border border-slate-900 leading-relaxed">
                <strong className="text-cyan-400 block text-3xs uppercase mb-1">Explanation</strong>
                {ans.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
