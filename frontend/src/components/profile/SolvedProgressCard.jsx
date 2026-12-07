import { useState } from 'react';

export default function SolvedProgressCard({
  solved = { easy: 0, medium: 0, hard: 0, total: 0 },
  totalProblems = { easy: 0, medium: 0, hard: 0, total: 0 },
  acceptanceRate = 0,
  totalSubmissions = 0
}) {
  const [showSolvedCenter, setShowSolvedCenter] = useState(false);

  const size = 112;
  const strokeWidth = 6;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const totalCount = Math.max(totalProblems.total || 0, 1);
  const easyArc = ((solved.easy || 0) / totalCount) * circumference;
  const medArc = ((solved.medium || 0) / totalCount) * circumference;
  const hardArc = ((solved.hard || 0) / totalCount) * circumference;

  const solvedPct = totalProblems.total > 0
    ? Math.round((solved.total / totalProblems.total) * 100)
    : 0;

  const rows = [
    {
      label: 'Easy',
      solved: solved.easy || 0,
      total: totalProblems.easy || 0,
      textClass: 'text-emerald-400',
      barClass: 'bg-emerald-400'
    },
    {
      label: 'Medium',
      solved: solved.medium || 0,
      total: totalProblems.medium || 0,
      textClass: 'text-amber-400',
      barClass: 'bg-amber-400'
    },
    {
      label: 'Hard',
      solved: solved.hard || 0,
      total: totalProblems.hard || 0,
      textClass: 'text-rose-400',
      barClass: 'bg-rose-400'
    }
  ];

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 flex items-center gap-5">
      {/* Radial Progress Ring */}
      <button
        type="button"
        onClick={() => setShowSolvedCenter((prev) => !prev)}
        title="Click to toggle Acceptance / Solved view"
        className="relative shrink-0 w-28 h-28 flex items-center justify-center focus:outline-none"
      >
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="#27272a"
            strokeWidth={strokeWidth}
          />
          {easyArc > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#34d399"
              strokeWidth={strokeWidth}
              strokeDasharray={`${easyArc} ${circumference}`}
              strokeDashoffset={0}
              strokeLinecap="round"
            />
          )}
          {medArc > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#fbbf24"
              strokeWidth={strokeWidth}
              strokeDasharray={`${medArc} ${circumference}`}
              strokeDashoffset={-easyArc}
              strokeLinecap="round"
            />
          )}
          {hardArc > 0 && (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke="#fb7185"
              strokeWidth={strokeWidth}
              strokeDasharray={`${hardArc} ${circumference}`}
              strokeDashoffset={-(easyArc + medArc)}
              strokeLinecap="round"
            />
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {showSolvedCenter ? (
            <>
              <span className="text-lg font-semibold font-mono text-zinc-100 leading-none">
                {solved.total}
                <span className="text-xs text-zinc-500">/{totalProblems.total}</span>
              </span>
              <span className="text-[11px] text-blue-400 mt-1">Solved ({solvedPct}%)</span>
            </>
          ) : (
            <>
              <span className="text-xl font-semibold font-mono text-zinc-100 leading-none">
                {acceptanceRate}%
              </span>
              <span className="text-[11px] text-zinc-400 mt-1">Acceptance</span>
              <span className="text-[10px] text-zinc-500 mt-0.5 font-mono">
                {totalSubmissions} runs
              </span>
            </>
          )}
        </div>
      </button>

      {/* Difficulty Breakdown Bars */}
      <div className="flex-1 space-y-2.5 min-w-0">
        {rows.map((row) => {
          const pct = row.total > 0 ? Math.min(100, (row.solved / row.total) * 100) : 0;
          return (
            <div key={row.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className={`font-medium ${row.textClass}`}>{row.label}</span>
                <span className="font-mono text-zinc-200">
                  {row.solved}
                  <span className="text-zinc-500">/{row.total}</span>
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                <div
                  className={`h-full rounded-full ${row.barClass}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
