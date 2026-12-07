
import { useState, useEffect, useRef, useCallback } from 'react';
import Editor from '@monaco-editor/react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import axiosClient from "../utils/axiosClient";
import { logoutUser } from "../authSlice";
import { clearProblemState, markProblemSolved } from "../store/problemSlice";
import SubmissionHistory from "../components/SubmissionHistory";
import ChatAi from '../components/ChatAi';
import Editorial from '../components/Editorial';
import {
  FileText, BookOpen, Code2, History,
  Play, Send, TerminalSquare, ClipboardList,
  CheckCircle2, XCircle, GripVertical,
  Bug, Sparkles, Timer as TimerIcon, RotateCcw,
  Pause, X, LogOut, UserCircle, Settings, ShieldCheck,
  ArrowLeft, AlertCircle, RefreshCw
} from 'lucide-react';

const langMap = {
  cpp: 'C++',
  java: 'Java',
  javascript: 'JavaScript'
};

const getStarterCodeForLang = (problemData, lang) => {
  const startCodeList = Array.isArray(problemData?.startCode) ? problemData.startCode : [];
  const targetLabel = (langMap[lang] || lang).toLowerCase();
  const match = startCodeList.find((sc) => {
    const scLang = String(sc?.language || '').toLowerCase();
    return scLang === targetLabel || scLang === lang.toLowerCase() || (lang === 'cpp' && scLang === 'c++');
  });
  return match?.initialCode || '';
};

// ChatAI removed from here — it now lives in the top bar (see step 6)
const LEFT_TABS = [
  { id: 'description', label: 'Description', icon: FileText },
  { id: 'editorial', label: 'Editorial', icon: BookOpen },
  { id: 'solutions', label: 'Solutions', icon: Code2 },
  { id: 'submissions', label: 'Submissions', icon: History },
];

const RIGHT_TABS = [
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'testcase', label: 'Testcase', icon: TerminalSquare },
  { id: 'result', label: 'Result', icon: ClipboardList },
];

const LANGS = ['cpp', 'java', 'javascript'];

const difficultyStyles = {
  easy: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10',
  medium: 'text-amber-400 border-amber-400/30 bg-amber-400/10',
  hard: 'text-rose-400 border-rose-400/30 bg-rose-400/10',
};

// ---- small helper: format seconds as mm:ss ----
const formatTime = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
};

const ProblemPage = () => {
  const [problem, setProblem] = useState(null);
  const [fetchError, setFetchError] = useState(null);
  const [selectedLanguage, setSelectedLanguage] = useState('cpp');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [runResult, setRunResult] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [activeLeftTab, setActiveLeftTab] = useState('description');
  const [activeRightTab, setActiveRightTab] = useState('code');
  const editorRef = useRef(null);
  const codeByLangRef = useRef({});
  const { problemId } = useParams();

  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // ---------- 1 & 2: brand / back button -> navigate to practice page ----------
  const goToPracticePage = () => navigate('/practice');

  // ---------- 3: profile dropdown ----------
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setProfileOpen(false);
    await dispatch(logoutUser());
    dispatch(clearProblemState());
    navigate('/login');
  };

  // ---------- 4: stopwatch ----------
  const [seconds, setSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(true);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  const resetTimer = () => {
    setSeconds(0);
    setTimerRunning(true);
  };

  // ---------- 5: bug report button ----------
  const handleReportBug = () => {
    // TODO: once your bug-report API exists, replace this with something like:
    // await axiosClient.post('/feedback/bug', { problemId, code, language: selectedLanguage });
    console.log('Report bug clicked — wire this up to your API later.');
  };

  // ---------- 6: AI drawer (moved out of the left tab list) ----------
  const [aiOpen, setAiOpen] = useState(false);
  const getInitialAiWidth = () => {
    if (typeof window === 'undefined') return 760;
    const max = window.innerWidth <= 640 ? window.innerWidth : Math.max(280, window.innerWidth * 0.92);
    const min = Math.min(420, max);
    if (window.innerWidth <= 640) return max;
    const preferred = Math.min(900, Math.max(560, Math.round(window.innerWidth * 0.58)));
    return Math.min(max, Math.max(min, preferred));
  };
  const [aiWidth, setAiWidth] = useState(getInitialAiWidth);
  const isAiResizing = useRef(false);

  const getAiWidthBounds = useCallback(() => {
    const max = window.innerWidth <= 640 ? window.innerWidth : Math.max(280, window.innerWidth * 0.92);
    const min = Math.min(420, max);
    return { min, max };
  }, []);

  const startAiResize = useCallback((event) => {
    event.preventDefault();
    isAiResizing.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const handleAiResizeKeyDown = useCallback((event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const { min, max } = getAiWidthBounds();
    setAiWidth((current) => {
      if (event.key === 'Home') return min;
      if (event.key === 'End') return max;
      // The separator is on the drawer's left edge: ArrowLeft makes it wider.
      return Math.min(max, Math.max(min, current + (event.key === 'ArrowLeft' ? 32 : -32)));
    });
  }, [getAiWidthBounds]);

  useEffect(() => {
    const handlePointerMove = (event) => {
      if (!isAiResizing.current) return;
      const { min, max } = getAiWidthBounds();
      const nextWidth = window.innerWidth - event.clientX;
      setAiWidth(Math.min(max, Math.max(min, nextWidth)));
    };

    const stopAiResize = () => {
      if (!isAiResizing.current) return;
      isAiResizing.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    const handleWindowResize = () => {
      const { min, max } = getAiWidthBounds();
      setAiWidth((current) => Math.min(max, Math.max(min, current)));
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopAiResize);
    window.addEventListener('pointercancel', stopAiResize);
    window.addEventListener('resize', handleWindowResize);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopAiResize);
      window.removeEventListener('pointercancel', stopAiResize);
      window.removeEventListener('resize', handleWindowResize);
      stopAiResize();
    };
  }, [getAiWidthBounds]);

  // ---------- Resizable split panel ----------
  const [leftWidth, setLeftWidth] = useState(50);
  const containerRef = useRef(null);
  const isDragging = useRef(false);

  const handleDividerMouseDown = useCallback(() => {
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!isDragging.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      let pct = ((e.clientX - rect.left) / rect.width) * 100;
      pct = Math.min(75, Math.max(25, pct));
      setLeftWidth(pct);
    };
    const handleMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const selectedLangRef = useRef(selectedLanguage);
  selectedLangRef.current = selectedLanguage;

  const fetchProblem = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    codeByLangRef.current = {};
    try {
      const response = await axiosClient.get(`/problem/problemById/${problemId}`);
      const problemData = response.data;
      setProblem(problemData);
      const activeLang = selectedLangRef.current;
      const initialCode = getStarterCodeForLang(problemData, activeLang);
      codeByLangRef.current[activeLang] = initialCode;
      setCode(initialCode);
    } catch (error) {
      console.error('Error fetching problem:', error);
      setFetchError(
        error.response?.data?.message ||
        (typeof error.response?.data === 'string' ? error.response.data : null) ||
        'Unable to load this problem. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [problemId]);

  useEffect(() => {
    fetchProblem();
  }, [fetchProblem]);

  const handleEditorChange = (value) => {
    const nextCode = value || '';
    codeByLangRef.current[selectedLanguage] = nextCode;
    setCode(nextCode);
  };
  const handleEditorDidMount = (editor) => { editorRef.current = editor; };
  const handleLanguageChange = (language) => {
    codeByLangRef.current[selectedLanguage] = code;
    setSelectedLanguage(language);
    if (codeByLangRef.current[language] !== undefined) {
      setCode(codeByLangRef.current[language]);
    } else if (problem) {
      const starter = getStarterCodeForLang(problem, language);
      codeByLangRef.current[language] = starter;
      setCode(starter);
    }
  };

  const handleRun = async () => {
    setLoading(true);
    setRunResult(null);
    try {
      const response = await axiosClient.post(`/submission/run/${problemId}`, {
        code,
        language: selectedLanguage
      });
      setRunResult(response.data);
      setActiveRightTab('testcase');
    } catch (error) {
      console.error('Error running code:', error);
      setRunResult({
        success: false,
        error: error.response?.data?.message || 'Unable to execute code. Please try again.'
      });
      setActiveRightTab('testcase');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitCode = async () => {
    setLoading(true);
    setSubmitResult(null);
    try {
      const response = await axiosClient.post(`/submission/submit/${problemId}`, {
        code: code,
        language: selectedLanguage
      });
      setSubmitResult(response.data);
      if (response.data?.accepted && problem) {
        dispatch(markProblemSolved(problem));
      }
      setActiveRightTab('result');
    } catch (error) {
      console.error('Error submitting code:', error);
      setSubmitResult({
        accepted: false,
        error: error.response?.data?.message || 'Submission failed. Please try again.',
        passedTestCases: 0,
        totalTestCases: 0
      });
      setActiveRightTab('result');
    } finally {
      setLoading(false);
    }
  };

  const getLanguageForMonaco = (lang) => {
    switch (lang) {
      case 'javascript': return 'javascript';
      case 'java': return 'java';
      case 'cpp': return 'cpp';
      default: return 'javascript';
    }
  };

  if (loading && !problem) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-zinc-950">
        <span className="loading loading-spinner loading-lg text-blue-500"></span>
      </div>
    );
  }

  if (fetchError && !problem) {
    return (
      <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 text-center space-y-4">
          <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
          <h2 className="text-lg font-semibold">Failed to load problem</h2>
          <p className="text-sm text-zinc-400">{fetchError}</p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={goToPracticePage}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-sm transition"
            >
              <ArrowLeft size={15} /> Back to Problems
            </button>
            <button
              type="button"
              onClick={fetchProblem}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-sm font-medium text-white transition"
            >
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  const TabButton = ({ tab, active, onClick }) => {
    const Icon = tab.icon;
    return (
      <button
        onClick={onClick}
        className={`relative flex items-center gap-1.5 px-4 py-3 text-sm font-medium transition-colors
          ${active ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'}`}
      >
        <Icon size={15} strokeWidth={2} />
        {tab.label}
        {active && (
          <span className="absolute left-2 right-2 -bottom-px h-[2px] rounded-full bg-blue-500" />
        )}
      </button>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-zinc-100">

      {/* ---------------- Top bar ---------------- */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-zinc-900/60 shrink-0 gap-4">

        {/* Left: brand & back -> navigates to practice/problem list page */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={goToPracticePage}
            className="flex items-center gap-2 shrink-0 group"
            title="Back to problem list"
          >
            <span className="w-7 h-7 rounded-md bg-blue-600 flex items-center justify-center">
              <Code2 size={16} className="text-white" />
            </span>
            <span className="text-sm font-bold tracking-wide text-zinc-100 group-hover:text-blue-400 transition-colors">
              STRIKE
            </span>
          </button>
          <span className="text-zinc-700">/</span>
          <button
            type="button"
            onClick={goToPracticePage}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
          >
            <ArrowLeft size={14} /> Problems
          </button>
        </div>

        {/* Middle-right: bug report, AI, timer */}
        <div className="flex items-center gap-2 ml-auto">

          {/* 5: bug report */}
          <button
            onClick={handleReportBug}
            title="Report a bug"
            className="w-8 h-8 flex items-center justify-center rounded-md text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
          >
            <Bug size={16} />
          </button>

          {/* 6: AI, moved out of the left tab bar */}
          <button
            onClick={() => setAiOpen(true)}
            title="Ask AI"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium
              text-blue-300 hover:text-white bg-blue-500/10 hover:bg-blue-600 border border-blue-500/30 transition-colors"
          >
            <Sparkles size={14} /> Ask AI
          </button>

          {/* 4: timer / stopwatch */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-zinc-800/60 border border-zinc-700 text-sm font-mono">
            <TimerIcon size={14} className="text-zinc-400" />
            <span className="text-zinc-200 min-w-[38px] text-center">{formatTime(seconds)}</span>
            <button
              onClick={() => setTimerRunning((r) => !r)}
              title={timerRunning ? 'Pause' : 'Resume'}
              className="text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              {timerRunning ? <Pause size={13} /> : <Play size={13} />}
            </button>
            <button
              onClick={resetTimer}
              title="Reset timer"
              className="text-zinc-400 hover:text-zinc-100 transition-colors"
            >
              <RotateCcw size={13} />
            </button>
          </div>

          {/* 3: profile dropdown, replaces the old Run/Submit buttons here */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setProfileOpen((o) => !o)}
              className="w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 flex items-center justify-center text-sm font-semibold text-white transition-colors"
            >
              {user?.firstName ? user.firstName[0].toUpperCase() : <UserCircle size={18} />}
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-xl border border-zinc-800 bg-zinc-900 shadow-xl py-2 z-50">
                <div className="px-4 py-2 border-b border-zinc-800">
                  <p className="text-sm font-semibold text-zinc-100">
                    Welcome, {user?.firstName || 'there'}
                  </p>
                </div>
                <button
                  onClick={() => { setProfileOpen(false); navigate('/profile'); }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                >
                  <UserCircle size={15} /> Profile
                </button>
                <button
                  onClick={() => { setProfileOpen(false); navigate('/settings'); }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                >
                  <Settings size={15} /> Settings
                </button>
                {user?.role === 'admin' && (
                  <button
                    onClick={() => { setProfileOpen(false); navigate('/admin'); }}
                    className="w-full flex items-center gap-2 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
                  >
                    <ShieldCheck size={15} /> Admin
                  </button>
                )}
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-rose-400 hover:bg-zinc-800 transition-colors"
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------------- Split panels ---------------- */}
      <div ref={containerRef} className="flex-1 flex min-w-0 overflow-hidden">

        {/* Left Panel */}
        <div className="flex flex-col min-w-0 overflow-hidden" style={{ width: `${leftWidth}%` }}>
          <div className="flex bg-zinc-900/40 border-b border-zinc-800 px-2 shrink-0 overflow-x-auto">
            {LEFT_TABS.map(tab => (
              <TabButton
                key={tab.id}
                tab={tab}
                active={activeLeftTab === tab.id}
                onClick={() => setActiveLeftTab(tab.id)}
              />
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-6 min-w-0">
            {problem && (
              <>
                {activeLeftTab === "description" && (
                  <div className="space-y-6">
                    <div>
                      <h1 className="text-2xl font-bold text-zinc-50">{problem.title}</h1>
                      <div className="flex flex-wrap gap-2 mt-3">
                        <span className={`px-2.5 py-1 rounded-md text-xs font-semibold border ${difficultyStyles[problem.difficulty] || 'text-zinc-400 border-zinc-700'}`}>
                          {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
                        </span>
                        {problem.tags && (Array.isArray(problem.tags) ? problem.tags : [problem.tags]).map((tag, i) => (
                          <span key={i} className="px-2.5 py-1 rounded-md text-xs border border-zinc-700 text-zinc-400">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
                      <div className="whitespace-pre-wrap text-[15px] leading-7 text-zinc-300">
                        {problem.description}
                      </div>
                    </div>

                    {problem.visibleTestCases?.length > 0 && (
                      <div>
                        <h2 className="text-lg font-semibold mb-3 text-zinc-100">Examples</h2>
                        <div className="space-y-3">
                          {problem.visibleTestCases.map((example, index) => (
                            <div key={index} className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
                              <h3 className="text-sm font-semibold mb-3 text-zinc-200">Example {index + 1}</h3>
                              <div className="space-y-2 text-sm font-mono">
                                <div><span className="text-zinc-500">Input:</span> <span className="text-blue-300">{example.input}</span></div>
                                <div><span className="text-zinc-500">Output:</span> <span className="text-emerald-300">{example.output}</span></div>
                                {example.explanation && (
                                  <div className="text-zinc-400 font-sans pt-1">
                                    <span className="text-zinc-500 font-mono">Explanation: </span>{example.explanation}
                                  </div>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {problem.constraints?.length > 0 && (
                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
                        <h2 className="text-lg font-semibold mb-3 text-zinc-100">Constraints</h2>
                        <ul className="space-y-2">
                          {problem.constraints.map((c, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <span className="text-blue-400 mt-1">•</span>
                              <code className="text-zinc-400">{c}</code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {['Topics', 'Companies', 'Hint'].map((section) => (
                      <details key={section} className="group rounded-xl border border-zinc-800 overflow-hidden">
                        <summary className="cursor-pointer select-none px-5 py-3 font-medium text-zinc-200 bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors flex items-center justify-between">
                          {section}
                          <span className="text-zinc-500 group-open:rotate-90 transition-transform">›</span>
                        </summary>
                        <div className="px-5 py-4 border-t border-zinc-800">
                          {section === 'Topics' && (
                            <div className="flex flex-wrap gap-2">
                              {(Array.isArray(problem.tags) ? problem.tags : [problem.tags].filter(Boolean)).map((t, i) => (
                                <span key={i} className="px-2.5 py-1 rounded-md text-xs border border-zinc-700 text-zinc-400">{t}</span>
                              ))}
                            </div>
                          )}
                          {section === 'Companies' && (
                            <div className="flex flex-wrap gap-2">
                              {problem.companies?.map((c, i) => (
                                <span key={i} className="px-2.5 py-1 rounded-md text-xs bg-blue-500/10 text-blue-300 border border-blue-500/20">{c}</span>
                              ))}
                            </div>
                          )}
                          {section === 'Hint' && (
                            <p className="text-sm text-zinc-400">{problem.hint}</p>
                          )}
                        </div>
                      </details>
                    ))}
                  </div>
                )}

                {activeLeftTab === 'editorial' && (
                  <div>
                    <h2 className="text-lg font-semibold mb-4 text-zinc-100">Editorial</h2>
                    <Editorial secureUrl={problem.secureUrl} thumbnailUrl={problem.thumbnailUrl} duration={problem.duration} />
                  </div>
                )}

                {activeLeftTab === 'solutions' && (
                  <div>
                    <h2 className="text-lg font-semibold mb-4 text-zinc-100">Solutions</h2>
                    <div className="space-y-4">
                      {problem.referenceSolution?.map((solution, index) => (
                        <div key={index} className="rounded-xl border border-zinc-800 overflow-hidden">
                          <div className="bg-zinc-900/70 px-4 py-2 border-b border-zinc-800">
                            <h3 className="font-medium text-sm text-zinc-200">{problem?.title} — {solution?.language}</h3>
                          </div>
                          <pre className="bg-zinc-950 p-4 text-sm overflow-x-auto text-zinc-300">
                            <code>{solution?.completeCode}</code>
                          </pre>
                        </div>
                      )) || <p className="text-zinc-500 text-sm">Solutions will be available after you solve the problem.</p>}
                    </div>
                  </div>
                )}

                {activeLeftTab === 'submissions' && (
                  <div>
                    <h2 className="text-lg font-semibold mb-4 text-zinc-100">My Submissions</h2>
                    <SubmissionHistory problemId={problemId} />
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Divider */}
        <div
          onMouseDown={handleDividerMouseDown}
          className="w-1.5 shrink-0 cursor-col-resize bg-zinc-800 hover:bg-blue-600/60 active:bg-blue-600 transition-colors relative group flex items-center justify-center"
        >
          <GripVertical size={12} className="text-zinc-600 group-hover:text-blue-200 absolute" />
        </div>

        {/* Right Panel */}
        <div className="flex flex-col min-w-0 overflow-hidden flex-1">
          <div className="flex bg-zinc-900/40 border-b border-zinc-800 px-2 shrink-0">
            {RIGHT_TABS.map(tab => (
              <TabButton
                key={tab.id}
                tab={tab}
                active={activeRightTab === tab.id}
                onClick={() => setActiveRightTab(tab.id)}
              />
            ))}
          </div>

          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            {activeRightTab === 'code' && (
              <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <div className="flex items-center gap-1 p-2 border-b border-zinc-800 shrink-0">
                  {LANGS.map((lang) => (
                    <button
                      key={lang}
                      onClick={() => handleLanguageChange(lang)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors
                        ${selectedLanguage === lang
                          ? 'bg-blue-600 text-white'
                          : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'}`}
                    >
                      {lang === 'cpp' ? 'C++' : lang === 'javascript' ? 'JavaScript' : 'Java'}
                    </button>
                  ))}
                </div>

                <div className="flex-1 min-w-0 min-h-0">
                  <Editor
                    height="100%"
                    language={getLanguageForMonaco(selectedLanguage)}
                    value={code}
                    onChange={handleEditorChange}
                    onMount={handleEditorDidMount}
                    theme="vs-dark"
                    options={{
                      fontSize: 14,
                      minimap: { enabled: false },
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      tabSize: 2,
                      insertSpaces: true,
                      wordWrap: 'on',
                      lineNumbers: 'on',
                      glyphMargin: false,
                      folding: true,
                      lineDecorationsWidth: 10,
                      lineNumbersMinChars: 3,
                      renderLineHighlight: 'line',
                      selectOnLineNumbers: true,
                      roundedSelection: false,
                      readOnly: false,
                      cursorStyle: 'line',
                      mouseWheelZoom: true,
                    }}
                  />
                </div>

                <div className="p-3 border-t border-zinc-800 flex justify-between items-center shrink-0">
                  <button
                    className="text-xs text-zinc-400 hover:text-zinc-200 flex items-center gap-1.5"
                    onClick={() => setActiveRightTab('testcase')}
                  >
                    <TerminalSquare size={14} /> Console
                  </button>
                  <div className="flex gap-2">
                    <button
                      onClick={handleRun}
                      disabled={loading}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium
                        bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 disabled:opacity-50 transition-colors"
                    >
                      <Play size={14} /> Run
                    </button>
                    <button
                      onClick={handleSubmitCode}
                      disabled={loading}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium
                        bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50 transition-colors"
                    >
                      <Send size={14} /> Submit
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeRightTab === 'testcase' && (
              <div className="flex-1 p-4 overflow-y-auto">
                <h3 className="font-semibold mb-4 text-zinc-100 text-sm">Test Results</h3>
                {runResult ? (
                  <div className={`rounded-xl border p-4 ${runResult.success ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'}`}>
                    {runResult.success ? (
                      <div>
                        <h4 className="font-semibold flex items-center gap-2 text-emerald-400">
                          <CheckCircle2 size={16} /> All test cases passed
                        </h4>
                        <p className="text-xs mt-2 text-zinc-400">Runtime: {runResult.runtime} sec</p>
                        <p className="text-xs text-zinc-400">Memory: {runResult.memory} KB</p>
                        <div className="mt-4 space-y-2">
                          {runResult.testCases.map((tc, i) => (
                            <div key={i} className="bg-zinc-900/60 border border-zinc-800 p-3 rounded-lg text-xs font-mono">
                              <div><span className="text-zinc-500">Input:</span> {tc.stdin}</div>
                              <div><span className="text-zinc-500">Expected:</span> {tc.expected_output}</div>
                              <div><span className="text-zinc-500">Output:</span> {tc.stdout}</div>
                              <div className="text-emerald-400 mt-1">✓ Passed</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <h4 className="font-semibold flex items-center gap-2 text-rose-400">
                          <XCircle size={16} /> Error
                        </h4>
                        {runResult.error && (
                          <p className="mt-2 text-xs text-rose-300">{runResult.error}</p>
                        )}
                        {Array.isArray(runResult.testCases) && runResult.testCases.length > 0 && (
                          <div className="mt-4 space-y-2">
                            {runResult.testCases.map((tc, i) => (
                              <div key={i} className="bg-zinc-900/60 border border-zinc-800 p-3 rounded-lg text-xs font-mono">
                                <div><span className="text-zinc-500">Input:</span> {tc.stdin}</div>
                                <div><span className="text-zinc-500">Expected:</span> {tc.expected_output}</div>
                                <div><span className="text-zinc-500">Output:</span> {tc.stdout}</div>
                                {tc.stderr && <div className="text-rose-400 mt-1">{tc.stderr}</div>}
                                <div className={tc.status_id == 3 ? 'text-emerald-400 mt-1' : 'text-rose-400 mt-1'}>
                                  {tc.status_id == 3 ? '✓ Passed' : '✗ Failed'}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-zinc-500 text-sm">Click "Run" to test your code with the example test cases.</div>
                )}
              </div>
            )}

            {activeRightTab === 'result' && (
              <div className="flex-1 p-4 overflow-y-auto">
                <h3 className="font-semibold mb-4 text-zinc-100 text-sm">Submission Result</h3>
                {submitResult ? (
                  <div className={`rounded-xl border p-4 ${submitResult.accepted ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-rose-500/30 bg-rose-500/5'}`}>
                    {submitResult.accepted ? (
                      <div>
                        <h4 className="font-semibold flex items-center gap-2 text-emerald-400 text-base">
                          <CheckCircle2 size={18} /> Accepted
                        </h4>
                        <div className="mt-3 space-y-1 text-sm text-zinc-400">
                          <p>Test Cases Passed: {submitResult.passedTestCases}/{submitResult.totalTestCases}</p>
                          <p>Runtime: {submitResult.runtime} sec</p>
                          <p>Memory: {submitResult.memory} KB</p>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <h4 className="font-semibold flex items-center gap-2 text-rose-400 text-base">
                          <XCircle size={18} /> {submitResult.error || 'Wrong Answer'}
                        </h4>
                        <div className="mt-3 text-sm text-zinc-400">
                          <p>Test Cases Passed: {submitResult.passedTestCases ?? 0}/{submitResult.totalTestCases ?? 0}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-zinc-500 text-sm">Click "Submit" to submit your solution for evaluation.</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ---------------- 6: AI drawer ---------------- */}
      {aiOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <button
            type="button"
            aria-label="Close AI assistant"
            className="absolute inset-0 cursor-default bg-black/65 backdrop-blur-[2px]"
            onClick={() => setAiOpen(false)}
          />
          <aside
            className="relative flex h-[100dvh] w-full max-w-full flex-col overflow-hidden sm:max-w-[92vw] border-l border-white/10 bg-[#090a0f] shadow-[-24px_0_80px_rgba(0,0,0,0.45)]"
            style={{ width: `${aiWidth}px` }}
          >
            {/* Drag the left edge to widen or narrow STRIKE AI. Keyboard: ← / →, Home / End. */}
            <div
              role="separator"
              aria-label="Resize AI assistant"
              aria-orientation="vertical"
              aria-valuemin={Math.round(getAiWidthBounds().min)}
              aria-valuemax={Math.round(getAiWidthBounds().max)}
              aria-valuenow={Math.round(aiWidth)}
              tabIndex={0}
              title="Drag to resize AI panel. Use arrow keys for fine adjustments."
              onPointerDown={startAiResize}
              onKeyDown={handleAiResizeKeyDown}
              onDoubleClick={() => setAiWidth(getInitialAiWidth())}
              className="group absolute inset-y-0 left-0 z-30 hidden w-3 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center outline-none sm:flex focus-visible:bg-blue-500/10"
              style={{ touchAction: 'none' }}
            >
              <span className="flex h-14 w-3 items-center justify-center rounded-full border border-white/10 bg-[#171922] text-zinc-500 shadow-lg transition group-hover:border-blue-400/40 group-hover:text-blue-300 group-focus-visible:border-blue-400 group-focus-visible:text-blue-300">
                <GripVertical size={16} />
              </span>
            </div>
            <div className="flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#0d0e15] px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 text-blue-300">
                  <Sparkles size={19} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold tracking-wide text-zinc-100">STRIKE AI</h2>
                    <span className="rounded-full border border-blue-400/20 bg-blue-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-blue-300">Beta</span>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-zinc-500">Your personal DSA copilot</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                aria-label="Close AI assistant"
                className="ml-3 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/10 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <ChatAi problem={problem} code={code} language={selectedLanguage} />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default ProblemPage;