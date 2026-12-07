import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Code2, History, ListChecks, X } from 'lucide-react';

const formatRelativeTime = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '—';

  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

const DIFF_STYLES = {
  easy: 'text-emerald-400 border-emerald-400/30 bg-emerald-400/10',
  medium: 'text-amber-400 border-amber-400/30 bg-amber-400/10',
  hard: 'text-rose-400 border-rose-400/30 bg-rose-400/10'
};

const STATUS_STYLES = {
  accepted: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  wrong: 'border-rose-500/30 bg-rose-500/10 text-rose-300',
  error: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  pending: 'border-blue-500/30 bg-blue-500/10 text-blue-300'
};

export default function RecentActivityTabs({
  recentAccepted = [],
  recentSubmissions = [],
  solvedProblems = []
}) {
  const [activeTab, setActiveTab] = useState('recent_ac');
  const [selectedCodeSub, setSelectedCodeSub] = useState(null);

  const tabs = [
    { id: 'recent_ac', label: 'Recent AC', icon: CheckCircle2 },
    { id: 'solved', label: 'Solved Problems', icon: ListChecks },
    { id: 'submissions', label: 'Submissions', icon: History }
  ];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden">
      {/* Tab Header matching ProblemPage.jsx */}
      <div className="flex items-center justify-between bg-zinc-900/60 border-b border-zinc-800 px-2 overflow-x-auto">
        <div className="flex items-center">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  active ? 'text-blue-400' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon size={15} strokeWidth={2} />
                {tab.label}
                {active && (
                  <span className="absolute left-2 right-2 -bottom-px h-[2px] rounded-full bg-blue-500" />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('submissions')}
          className="hidden sm:inline-flex px-3 text-xs text-zinc-400 hover:text-blue-400 transition-colors whitespace-nowrap"
        >
          View all ›
        </button>
      </div>

      {/* Tab Content */}
      <div className="p-4">
        {activeTab === 'recent_ac' && (
          <div className="divide-y divide-zinc-800/70">
            {recentAccepted.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-sm">
                No accepted submissions yet.{' '}
                <Link to="/practice" className="text-blue-400 hover:underline">
                  Solve a problem →
                </Link>
              </div>
            ) : (
              recentAccepted.map((item) => (
                <Link
                  key={item._id}
                  to={`/problem/${item.problemId}`}
                  className="flex items-center justify-between gap-4 px-3 py-3 rounded-lg hover:bg-zinc-900/80 transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span className="text-sm font-medium text-zinc-100 truncate">
                      {item.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize shrink-0 ${
                        DIFF_STYLES[String(item.difficulty).toLowerCase()] || 'text-zinc-400 border-zinc-700'
                      }`}
                    >
                      {item.difficulty}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-zinc-500">
                    <span className="font-mono text-zinc-300">{item.language}</span>
                    <span className="font-mono">{formatRelativeTime(item.createdAt)}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        )}

        {activeTab === 'solved' && (
          <div className="divide-y divide-zinc-800/70">
            {solvedProblems.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-sm">
                No solved problems yet.{' '}
                <Link to="/practice" className="text-blue-400 hover:underline">
                  Browse problems →
                </Link>
              </div>
            ) : (
              solvedProblems.map((problem) => (
                <Link
                  key={problem._id}
                  to={`/problem/${problem._id}`}
                  className="flex items-center justify-between gap-4 px-3 py-3 rounded-lg hover:bg-zinc-900/80 transition-colors"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <span className="text-sm font-medium text-zinc-100 truncate">
                      {problem.title}
                    </span>
                    <div className="hidden sm:flex gap-1.5">
                      {(Array.isArray(problem.tags) ? problem.tags : []).slice(0, 2).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md text-[11px] border border-zinc-800 text-zinc-400"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize shrink-0 ${
                      DIFF_STYLES[String(problem.difficulty).toLowerCase()] || 'text-zinc-400 border-zinc-700'
                    }`}
                  >
                    {problem.difficulty}
                  </span>
                </Link>
              ))
            )}
          </div>
        )}

        {activeTab === 'submissions' && (
          <div className="overflow-x-auto">
            {recentSubmissions.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-sm">
                No submissions recorded yet.
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-zinc-500 border-b border-zinc-800">
                  <tr>
                    <th className="px-3 py-2.5 font-medium">Problem</th>
                    <th className="px-3 py-2.5 font-medium">Verdict</th>
                    <th className="px-3 py-2.5 font-medium">Language</th>
                    <th className="px-3 py-2.5 font-medium">When</th>
                    <th className="px-3 py-2.5 font-medium text-right">Code</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {recentSubmissions.map((sub) => (
                    <tr key={sub._id} className="hover:bg-zinc-900/70 transition-colors">
                      <td className="px-3 py-2.5">
                        {sub.problemExists ? (
                          <Link
                            to={`/problem/${sub.problemId}`}
                            className="font-medium text-zinc-200 hover:text-blue-400 transition-colors"
                          >
                            {sub.title}
                          </Link>
                        ) : (
                          <span className="text-zinc-500">{sub.title}</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            STATUS_STYLES[String(sub.status).toLowerCase()] || STATUS_STYLES.pending
                          }`}
                        >
                          {sub.status}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-xs text-zinc-300">{sub.language}</td>
                      <td className="px-3 py-2.5 font-mono text-xs text-zinc-500">
                        {formatRelativeTime(sub.createdAt)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCodeSub(sub)}
                          className="rounded-md border border-blue-500/30 bg-blue-500/10 px-2.5 py-1 text-xs font-medium text-blue-300 hover:bg-blue-500/20 transition-colors"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* Submission Code Modal matching SubmissionHistory.jsx */}
      {selectedCodeSub && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setSelectedCodeSub(null);
          }}
        >
          <div className="w-full max-w-4xl rounded-2xl border border-zinc-700 bg-zinc-950 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800">
              <div>
                <h3 className="font-semibold text-zinc-100">{selectedCodeSub.title}</h3>
                <p className="text-xs text-zinc-500 mt-0.5 font-mono">
                  {selectedCodeSub.language} · {selectedCodeSub.status} ·{' '}
                  {selectedCodeSub.testCasesPassed ?? 0}/{selectedCodeSub.testCasesTotal ?? 0} passed
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCodeSub(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-3 max-h-[75vh] overflow-y-auto">
              {selectedCodeSub.errorMessage && (
                <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs text-rose-200">
                  {selectedCodeSub.errorMessage}
                </div>
              )}
              <div className="overflow-hidden rounded-xl border border-zinc-800">
                <div className="flex items-center gap-2 border-b border-zinc-800 bg-zinc-900 px-4 py-2 text-xs text-zinc-400">
                  <Code2 className="w-4 h-4" /> Submitted source code
                </div>
                <pre className="max-h-[55vh] overflow-auto bg-[#09090b] p-4 text-sm leading-6 text-zinc-200">
                  <code>{selectedCodeSub.code || '// No source code saved'}</code>
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
