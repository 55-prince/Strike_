import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Search,
  Filter,
  CheckCircle,
  Circle,
  Flag,
  ChevronLeft,
  ChevronRight,
  Lock,
  AlertCircle,
  RefreshCw,
  UserCircle,
  Settings,
  LogOut,
  ShieldCheck
} from 'lucide-react';
import { logoutUser } from '../authSlice';
import { clearProblemState, fetchAllProblems, fetchSolvedProblems } from '../store/problemSlice';

const COMPANIES = [
  { name: 'Google', count: 2322 },
  { name: 'Amazon', count: 1989 },
  { name: 'Meta', count: 1876 },
  { name: 'Microsoft', count: 1789 },
  { name: 'Apple', count: 1654 },
  { name: 'Adobe', count: 1543 },
];

const getProblemTags = (problem) => {
  if (!problem?.tags) return [];
  return Array.isArray(problem.tags) ? problem.tags.filter(Boolean) : [problem.tags].filter(Boolean);
};

const getDifficultyBadgeClass = (difficulty = '') => {
  switch (String(difficulty).toLowerCase()) {
    case 'easy':
      return 'bg-emerald-900/30 text-emerald-400 border border-emerald-500/20';
    case 'medium':
      return 'bg-amber-900/30 text-amber-400 border border-amber-500/20';
    case 'hard':
      return 'bg-rose-900/30 text-rose-400 border border-rose-500/20';
    default:
      return 'bg-gray-800 text-gray-300 border border-gray-700';
  }
};

const formatDifficultyLabel = (difficulty = '') => {
  const lower = String(difficulty).toLowerCase();
  return lower ? lower.charAt(0).toUpperCase() + lower.slice(1) : 'Unknown';
};

function PracticePage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const { problems, solvedProblems, hasFetched, loading, error } = useSelector((state) => state.problem);

  const [searchTerm, setSearchTerm] = useState('');
  const [companySearch, setCompanySearch] = useState('');
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [filters, setFilters] = useState({
    difficulty: 'all',
    tag: 'all',
    status: 'all',
    company: 'all'
  });
  const [currentDate, setCurrentDate] = useState(() => new Date());

  const [openDropdown, setOpenDropdown] = useState(null);
  const filterBarRef = useRef(null);

  const userId = user?._id;

  useEffect(() => {
    dispatch(fetchAllProblems());
    if (userId) {
      dispatch(fetchSolvedProblems());
    }
  }, [dispatch, userId]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (filterBarRef.current && !filterBarRef.current.contains(event.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await dispatch(logoutUser());
    dispatch(clearProblemState());
    navigate('/login');
  };

  const solvedIdSet = new Set(
    (solvedProblems || []).filter(Boolean).map((sp) => String(sp._id))
  );

  // Filter Logic
  const filteredProblems = problems.filter((problem) => {
    const matchesSearch = String(problem.title || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    const isSolved = solvedIdSet.has(String(problem._id));
    const difficultyMatch =
      filters.difficulty === 'all' ||
      String(problem.difficulty || '').toLowerCase() === filters.difficulty;
    const problemTags = getProblemTags(problem);
    const tagMatch = filters.tag === 'all' || problemTags.includes(filters.tag);
    const statusMatch =
      filters.status === 'all' ||
      (filters.status === 'solved' && isSolved) ||
      (filters.status === 'unsolved' && !isSolved);
    const companyMatch =
      filters.company === 'all' || problem.companies?.includes(filters.company);

    return matchesSearch && difficultyMatch && tagMatch && statusMatch && companyMatch;
  });

  // Compute unique tags & counts from actual problems
  const tagCountsMap = problems.reduce((acc, problem) => {
    for (const tag of getProblemTags(problem)) {
      acc[tag] = (acc[tag] || 0) + 1;
    }
    return acc;
  }, {});

  const topicList = Object.entries(tagCountsMap)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const visibleTopics = showAllTopics ? topicList : topicList.slice(0, 7);
  const allTags = topicList.map((t) => t.name);

  // Calendar Helper
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });
  const today = new Date();
  const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;

  const filteredCompanies = COMPANIES.filter((c) =>
    c.name.toLowerCase().includes(companySearch.toLowerCase())
  );

  const hasActiveFilters =
    searchTerm.trim().length > 0 ||
    filters.difficulty !== 'all' ||
    filters.tag !== 'all' ||
    filters.status !== 'all' ||
    filters.company !== 'all';

  const clearAllFilters = () => {
    setSearchTerm('');
    setFilters({ difficulty: 'all', tag: 'all', status: 'all', company: 'all' });
  };

  return (
    <div className="min-h-screen bg-[#0d1117] text-gray-300 font-sans">
      {/* --- Fixed Navbar --- */}
      <nav className="fixed w-full z-50 bg-[#161b22]/95 backdrop-blur-md border-b border-gray-800 h-16 flex items-center px-4 md:px-8 justify-between shadow-lg">
        <div className="flex items-center gap-8">
          <NavLink to="/" className="text-2xl font-bold text-white tracking-tight">
            STRIKE
          </NavLink>
          <div className="hidden md:flex items-center gap-6 text-sm font-medium text-gray-400">
            <NavLink to="/" className="hover:text-white transition">
              Home
            </NavLink>
            <NavLink
              to="/practice"
              className="text-white border-b-2 border-blue-500 h-16 flex items-center"
            >
              Practice
            </NavLink>
            <NavLink to="/profile" className="hover:text-white transition">
              Profile
            </NavLink>
            {user?.role === 'admin' && (
              <NavLink to="/admin" className="hover:text-white transition">
                Admin
              </NavLink>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/profile')}
            className="hidden sm:flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-full text-sm font-medium transition shadow-lg shadow-blue-900/20"
          >
            <UserCircle className="w-4 h-4" />
            <span>My Profile</span>
          </button>

          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" className="btn btn-ghost btn-circle avatar">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.firstName || 'User'}
                  className="w-9 h-9 rounded-full object-cover border border-gray-700"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm">
                  {user?.firstName?.[0]?.toUpperCase() || 'U'}
                </div>
              )}
            </div>
            <ul
              tabIndex={0}
              className="menu menu-sm dropdown-content mt-3 z-[60] p-2 shadow-xl bg-[#161b22] rounded-xl border border-gray-700 w-52"
            >
              <li className="menu-title text-gray-400">
                Welcome, {user?.firstName || 'User'}
              </li>
              <li>
                <NavLink to="/profile" className="hover:bg-gray-800 flex items-center gap-2">
                  <UserCircle className="w-4 h-4" /> Profile
                </NavLink>
              </li>
              <li>
                <NavLink to="/settings" className="hover:bg-gray-800 flex items-center gap-2">
                  <Settings className="w-4 h-4" /> Settings
                </NavLink>
              </li>
              {user?.role === 'admin' && (
                <li>
                  <NavLink to="/admin" className="hover:bg-gray-800 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" /> Admin
                  </NavLink>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-red-400 hover:bg-red-900/20 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>

      <div className="pt-24 px-4 md:px-8 max-w-[1400px] mx-auto grid grid-cols-1 lg:grid-cols-4 gap-8 pb-12">
        {/* --- Left Sidebar (1/4 width) --- */}
        <div className="lg:col-span-1 space-y-6">
          {/* Calendar Widget */}
          <div className="bg-[#161b22] rounded-xl p-4 border border-gray-800 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-white font-semibold text-lg">Daily Activity</h3>
              <div className="flex gap-1 bg-gray-800 rounded-lg p-1">
                <button
                  type="button"
                  onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                  className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                  className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white transition"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-sm text-gray-400 mb-4 font-medium">
              {monthName} {year}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs mb-2 text-gray-500 font-medium">
              <div>Su</div><div>Mo</div><div>Tu</div><div>We</div><div>Th</div><div>Fr</div><div>Sa</div>
            </div>

            <div className="grid grid-cols-7 gap-1 mb-4">
              {[...Array(firstDayOffset)].map((_, i) => (
                <div key={`empty-${i}`} className="h-7"></div>
              ))}

              {[...Array(daysInMonth)].map((_, i) => {
                const day = i + 1;
                const isToday = isCurrentMonth && day === today.getDate();
                return (
                  <div
                    key={day}
                    className={`h-7 rounded flex items-center justify-center text-xs transition ${
                      isToday
                        ? 'bg-blue-600 text-white font-semibold ring-1 ring-blue-400'
                        : 'bg-gray-800/80 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {day}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-800">
              <span>Solved: {solvedIdSet.size}/{problems.length}</span>
              <NavLink to="/profile" className="text-blue-400 hover:text-blue-300">
                View heatmap →
              </NavLink>
            </div>
          </div>

          {/* Trending Companies */}
          <div className="bg-[#161b22] rounded-xl p-4 border border-gray-800 shadow-xl">
            <h3 className="text-white font-semibold text-lg mb-4">Trending Companies</h3>
            <div className="flex items-center gap-2 mb-3">
              <Search className="w-4 h-4 text-gray-500" />
              <input
                type="text"
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
                placeholder="Search for a company..."
                className="w-full bg-[#0d1117] border border-gray-700 rounded-lg text-xs text-white placeholder-gray-600 px-2 py-1.5 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-2">
              {filteredCompanies.map((company) => (
                <div
                  key={company.name}
                  className="flex items-center justify-between py-2 px-3 rounded bg-[#0d1117] hover:bg-gray-800 transition"
                >
                  <span className="text-gray-300 text-sm">{company.name}</span>
                  <span className="text-xs font-medium text-blue-400">{company.count}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Progress Summary */}
          <div className="bg-[#161b22] rounded-xl p-4 border border-gray-800 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-white font-semibold text-lg">Your Progress</h3>
              <NavLink to="/profile" className="text-blue-400 text-xs hover:text-blue-300">
                Details →
              </NavLink>
            </div>
            <div className="space-y-2 text-sm">
              {['easy', 'medium', 'hard'].map((level) => {
                const total = problems.filter(
                  (p) => String(p.difficulty || '').toLowerCase() === level
                ).length;
                const solved = problems.filter(
                  (p) =>
                    String(p.difficulty || '').toLowerCase() === level &&
                    solvedIdSet.has(String(p._id))
                ).length;
                return (
                  <div
                    key={level}
                    className="flex items-center justify-between py-2 px-3 rounded bg-[#0d1117]"
                  >
                    <span className="capitalize text-gray-300">{level}</span>
                    <span className="text-xs font-mono text-blue-400">
                      {solved} / {total}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* --- Right Column: Main Content (3/4 width) --- */}
        <div className="lg:col-span-3 space-y-6">
          {/* Top Filter Pills */}
          <div className="bg-[#161b22] rounded-xl p-4 border border-gray-800 shadow-xl">
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                type="button"
                onClick={() => setFilters({ ...filters, tag: 'all' })}
                className={`px-4 py-2 rounded-full text-sm font-medium transition ${
                  filters.tag === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'border border-gray-700 bg-[#0d1117] text-gray-300 hover:border-blue-500'
                }`}
              >
                All Topics
              </button>
              {visibleTopics.map((topic) => (
                <button
                  type="button"
                  key={topic.name}
                  onClick={() =>
                    setFilters({
                      ...filters,
                      tag: filters.tag === topic.name ? 'all' : topic.name
                    })
                  }
                  className={`px-4 py-2 rounded-full border text-sm transition ${
                    filters.tag === topic.name
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'border-gray-700 bg-[#161b22] hover:border-blue-500 hover:text-blue-400 text-gray-300'
                  }`}
                >
                  {topic.name}{' '}
                  <span className="text-xs opacity-70 ml-1">({topic.count})</span>
                </button>
              ))}
              {topicList.length > 7 && (
                <button
                  type="button"
                  onClick={() => setShowAllTopics((prev) => !prev)}
                  className="px-4 py-2 rounded-full text-blue-400 border border-blue-500/30 bg-blue-500/10 text-sm font-medium hover:bg-blue-500/20 transition"
                >
                  {showAllTopics ? 'Collapse' : 'Expand'}
                </button>
              )}
            </div>

            {/* Search & Filter Bar */}
            <div
              ref={filterBarRef}
              className="flex flex-col md:flex-row gap-4 items-center justify-between"
            >
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search questions"
                  className="w-full pl-10 pr-4 py-2 bg-[#0d1117] border border-gray-700 rounded-lg text-sm focus:outline-none focus:border-blue-500 transition text-white placeholder-gray-600"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {/* Difficulty Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    className={`flex items-center gap-2 px-4 py-2 bg-[#0d1117] border rounded-lg text-sm transition ${
                      filters.difficulty !== 'all'
                        ? 'border-blue-500 text-blue-400'
                        : 'border-gray-700 hover:border-gray-600 text-gray-300'
                    }`}
                    onClick={() =>
                      setOpenDropdown((prev) => (prev === 'difficulty' ? null : 'difficulty'))
                    }
                  >
                    <Filter className="w-4 h-4" />
                    {filters.difficulty === 'all'
                      ? 'Difficulty'
                      : formatDifficultyLabel(filters.difficulty)}
                  </button>
                  {openDropdown === 'difficulty' && (
                    <div className="absolute top-full left-0 mt-1 w-48 bg-[#161b22] border border-gray-700 rounded-lg shadow-lg z-20 p-2 space-y-1">
                      {['all', 'easy', 'medium', 'hard'].map((level) => (
                        <button
                          type="button"
                          key={level}
                          onClick={() => {
                            setFilters({ ...filters, difficulty: level });
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded text-sm ${
                            filters.difficulty === level
                              ? 'bg-blue-600 text-white'
                              : 'hover:bg-gray-800 text-gray-300'
                          }`}
                        >
                          {level === 'all' ? 'All Difficulties' : formatDifficultyLabel(level)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Tag Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    className={`flex items-center gap-2 px-4 py-2 bg-[#0d1117] border rounded-lg text-sm transition ${
                      filters.tag !== 'all'
                        ? 'border-blue-500 text-blue-400'
                        : 'border-gray-700 hover:border-gray-600 text-gray-300'
                    }`}
                    onClick={() => setOpenDropdown((prev) => (prev === 'tag' ? null : 'tag'))}
                  >
                    <Filter className="w-4 h-4" />
                    {filters.tag === 'all' ? 'Tag' : filters.tag}
                  </button>
                  {openDropdown === 'tag' && (
                    <div className="absolute top-full left-0 mt-1 w-52 max-h-64 overflow-y-auto bg-[#161b22] border border-gray-700 rounded-lg shadow-lg z-20 p-2 space-y-1">
                      <button
                        type="button"
                        onClick={() => {
                          setFilters({ ...filters, tag: 'all' });
                          setOpenDropdown(null);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded text-sm ${
                          filters.tag === 'all'
                            ? 'bg-blue-600 text-white'
                            : 'hover:bg-gray-800 text-gray-300'
                        }`}
                      >
                        All Tags
                      </button>
                      {allTags.map((tag) => (
                        <button
                          type="button"
                          key={tag}
                          onClick={() => {
                            setFilters({ ...filters, tag });
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded text-sm ${
                            filters.tag === tag
                              ? 'bg-purple-600 text-white'
                              : 'hover:bg-gray-800 text-gray-300'
                          }`}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    className={`flex items-center gap-2 px-4 py-2 bg-[#0d1117] border rounded-lg text-sm transition ${
                      filters.status !== 'all'
                        ? 'border-blue-500 text-blue-400'
                        : 'border-gray-700 hover:border-gray-600 text-gray-300'
                    }`}
                    onClick={() =>
                      setOpenDropdown((prev) => (prev === 'status' ? null : 'status'))
                    }
                  >
                    <Filter className="w-4 h-4" />
                    {filters.status === 'all'
                      ? 'Status'
                      : filters.status === 'solved'
                        ? 'Solved'
                        : 'Unsolved'}
                  </button>
                  {openDropdown === 'status' && (
                    <div className="absolute top-full left-0 mt-1 w-48 bg-[#161b22] border border-gray-700 rounded-lg shadow-lg z-20 p-2 space-y-1">
                      {[
                        { value: 'all', label: 'All Problems' },
                        { value: 'solved', label: 'Solved' },
                        { value: 'unsolved', label: 'Unsolved' }
                      ].map((opt) => (
                        <button
                          type="button"
                          key={opt.value}
                          onClick={() => {
                            setFilters({ ...filters, status: opt.value });
                            setOpenDropdown(null);
                          }}
                          className={`w-full text-left px-3 py-1.5 rounded text-sm ${
                            filters.status === opt.value
                              ? 'bg-blue-600 text-white'
                              : 'hover:bg-gray-800 text-gray-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="flex items-center gap-1.5 px-3 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-xs text-gray-300 transition"
                  >
                    <Flag className="w-3.5 h-3.5" /> Reset
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Problems List */}
          <div className="space-y-4">
            {loading && !hasFetched ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="bg-[#161b22] rounded-xl p-5 border border-gray-800 animate-pulse"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="h-5 w-64 bg-gray-800 rounded"></div>
                      <div className="h-5 w-16 bg-gray-800 rounded"></div>
                    </div>
                    <div className="h-3 w-40 bg-gray-800/70 rounded"></div>
                  </div>
                ))}
              </div>
            ) : error && problems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 bg-[#161b22] rounded-xl border border-rose-500/20 text-center px-4">
                <AlertCircle className="w-10 h-10 text-rose-400 mb-3" />
                <p className="text-base font-medium text-white mb-1">
                  Unable to load problems
                </p>
                <p className="text-sm text-gray-400 mb-4">{error}</p>
                <button
                  type="button"
                  onClick={() => dispatch(fetchAllProblems())}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition"
                >
                  <RefreshCw className="w-4 h-4" /> Retry
                </button>
              </div>
            ) : filteredProblems.length > 0 ? (
              filteredProblems.map((problem, idx) => {
                const isSolved = solvedIdSet.has(String(problem._id));
                const tags = getProblemTags(problem);
                return (
                  <div
                    key={problem._id}
                    onClick={() => navigate(`/problem/${problem._id}`)}
                    className="bg-[#161b22] rounded-xl p-4 border border-gray-800 hover:border-blue-500/40 transition group cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-3 gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {isSolved ? (
                          <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-gray-600 group-hover:text-gray-400 shrink-0" />
                        )}
                        <span className="text-gray-500 text-xs font-mono shrink-0">
                          #{idx + 1}
                        </span>
                        <h3 className="text-white font-medium group-hover:text-blue-400 transition truncate">
                          <NavLink
                            to={`/problem/${problem._id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="hover:underline"
                          >
                            {problem.title}
                          </NavLink>
                        </h3>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded text-xs font-medium ${getDifficultyBadgeClass(
                            problem.difficulty
                          )}`}
                        >
                          {formatDifficultyLabel(problem.difficulty)}
                        </span>
                        {problem.locked && <Lock className="w-4 h-4 text-gray-500" />}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                      <div className="flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2 py-0.5 rounded bg-[#0d1117] border border-gray-800 text-gray-400"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      {problem.companies && problem.companies.length > 0 && (
                        <div className="flex gap-1">
                          {problem.companies.slice(0, 2).map((company) => (
                            <span key={company} className="text-gray-400">
                              • {company}
                            </span>
                          ))}
                          {problem.companies.length > 2 && (
                            <span className="text-gray-400">
                              +{problem.companies.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center py-12 bg-[#161b22] rounded-xl border border-gray-800 text-gray-500">
                <Search className="w-12 h-12 mb-4 opacity-50" />
                <p className="text-lg font-medium text-gray-300">
                  {problems.length === 0
                    ? 'No problems available yet'
                    : 'No problems match your filters'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-3 text-blue-400 hover:text-blue-300 underline font-medium"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default PracticePage;
