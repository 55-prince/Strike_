import { useState } from 'react';
import { Award, Flame, Code2, Zap, Shield, Trophy, Lock, X, ChevronRight } from 'lucide-react';

const getBadgeIcon = (badgeId) => {
  switch (badgeId) {
    case 'first-strike':
      return Zap;
    case 'problem-solver-5':
      return Trophy;
    case 'polyglot-coder':
      return Code2;
    case 'streak-3':
    case 'streak-7':
      return Flame;
    case 'hard-crusher':
      return Shield;
    default:
      return Award;
  }
};

export default function OverviewStatsCard({ stats }) {
  const [badgesModalOpen, setBadgesModalOpen] = useState(false);

  const rank = stats?.rank ?? 1;
  const totalUsers = stats?.totalUsers ?? 1;
  const activeDays = stats?.heatmap?.totalActiveDays ?? 0;
  const maxStreak = stats?.heatmap?.maxStreak ?? 0;
  const currentStreak = stats?.heatmap?.currentStreak ?? 0;
  const solvedTotal = stats?.solved?.total ?? 0;
  const totalProblems = stats?.totalProblems?.total ?? 0;

  const badges = stats?.badges || {};
  const earned = Array.isArray(badges.earned) ? badges.earned : [];
  const catalog = Array.isArray(badges.catalog) ? badges.catalog : [];

  const metrics = [
    { label: 'Global Rank', value: `#${rank}`, sub: `of ${totalUsers}` },
    { label: 'Solved', value: `${solvedTotal}`, sub: `/ ${totalProblems}` },
    { label: 'Active Days', value: `${activeDays}`, sub: currentStreak > 0 ? `${currentStreak}d current` : 'total days' },
    { label: 'Max Streak', value: `${maxStreak}`, sub: maxStreak === 1 ? 'day' : 'days' }
  ];

  return (
    <>
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 flex flex-col justify-between gap-4">
        <div className="grid grid-cols-2 gap-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="rounded-lg border border-zinc-800/90 bg-zinc-950/60 px-3 py-2.5"
            >
              <p className="text-[11px] text-zinc-500">{m.label}</p>
              <p className="text-base font-semibold font-mono text-zinc-100 mt-0.5">
                {m.value}{' '}
                <span className="text-xs font-normal text-zinc-500">{m.sub}</span>
              </p>
            </div>
          ))}
        </div>

        <div className="border-t border-zinc-800/80 pt-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-xs font-medium text-zinc-400 shrink-0">
              Badges ({earned.length})
            </span>
            <div className="flex items-center gap-1.5 overflow-hidden">
              {(earned.length > 0 ? earned.slice(0, 4) : catalog.slice(0, 3)).map((badge) => {
                const Icon = getBadgeIcon(badge.badgeId);
                return (
                  <span
                    key={badge.badgeId}
                    title={`${badge.name} — ${badge.description}`}
                    className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 ${
                      badge.unlocked
                        ? 'border-blue-500/30 bg-blue-500/10 text-blue-400'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-600'
                    }`}
                  >
                    <Icon size={14} />
                  </span>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBadgesModalOpen(true)}
            className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 shrink-0 transition-colors"
          >
            All <ChevronRight size={13} />
          </button>
        </div>
      </div>

      {badgesModalOpen && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setBadgesModalOpen(false);
          }}
        >
          <div className="w-full max-w-xl rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800 bg-zinc-900/60">
              <div>
                <h3 className="text-sm font-semibold text-zinc-100">Milestone Badges</h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  {earned.length} of {catalog.length} unlocked
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBadgesModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[70vh] overflow-y-auto">
              {catalog.map((badge) => {
                const Icon = getBadgeIcon(badge.badgeId);
                return (
                  <div
                    key={badge.badgeId}
                    className={`rounded-lg border p-3.5 flex items-start gap-3 ${
                      badge.unlocked
                        ? 'border-zinc-700 bg-zinc-900/60'
                        : 'border-zinc-800/80 bg-zinc-900/20 opacity-60'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg border shrink-0 flex items-center justify-center ${
                        badge.unlocked
                          ? 'border-blue-500/30 bg-blue-500/10 text-blue-400'
                          : 'border-zinc-800 bg-zinc-950 text-zinc-600'
                      }`}
                    >
                      {badge.unlocked ? <Icon size={16} /> : <Lock size={14} />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-100 truncate">{badge.name}</p>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
