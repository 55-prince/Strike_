import { useMemo, useState } from 'react';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const getCellColor = (count) => {
  if (!count || count <= 0) return 'bg-zinc-950 border border-zinc-800/80';
  if (count === 1) return 'bg-blue-950 border border-blue-800/60';
  if (count === 2) return 'bg-blue-800';
  if (count <= 4) return 'bg-blue-600';
  return 'bg-blue-400';
};

export default function SubmissionHeatmap({ heatmap, onYearChange }) {
  const [hoveredCell, setHoveredCell] = useState(null);

  const selectedYear = heatmap?.selectedYear || 'current';
  const availableYears = heatmap?.availableYears || [new Date().getUTCFullYear()];
  const submissionsInRange = heatmap?.submissionsInRange ?? 0;
  const totalActiveDays = heatmap?.totalActiveDays ?? 0;
  const maxStreak = heatmap?.maxStreak ?? 0;

  const { weeks, monthLabels } = useMemo(() => {
    const counts = heatmap?.counts || {};
    const today = new Date();
    const todayUtc = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

    let startDate;
    let endDate;

    if (selectedYear === 'current') {
      endDate = todayUtc;
      startDate = new Date(todayUtc);
      startDate.setUTCDate(startDate.getUTCDate() - 364);
    } else {
      const y = Number(selectedYear) || today.getUTCFullYear();
      startDate = new Date(Date.UTC(y, 0, 1));
      endDate = new Date(Date.UTC(y, 11, 31));
    }

    const alignedStart = new Date(startDate);
    alignedStart.setUTCDate(alignedStart.getUTCDate() - alignedStart.getUTCDay());

    const builtWeeks = [];
    const labels = [];
    let cursor = new Date(alignedStart);
    let lastLabelMonth = -1;

    while (cursor <= endDate) {
      const weekDays = [];
      let monthMarker = null;

      for (let dow = 0; dow < 7; dow++) {
        const key = cursor.toISOString().slice(0, 10);
        const inBounds = cursor >= startDate && cursor <= endDate;

        if (inBounds && cursor.getUTCDate() <= 7 && cursor.getUTCMonth() !== lastLabelMonth) {
          monthMarker = MONTH_NAMES[cursor.getUTCMonth()];
          lastLabelMonth = cursor.getUTCMonth();
        }

        weekDays.push({
          key,
          inBounds,
          count: inBounds ? counts[key] || 0 : 0
        });
        cursor.setUTCDate(cursor.getUTCDate() + 1);
      }

      builtWeeks.push(weekDays);
      labels.push(monthMarker);
    }

    return { weeks: builtWeeks, monthLabels: labels };
  }, [heatmap?.counts, selectedYear]);

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="text-sm text-zinc-300">
          <span className="font-semibold font-mono text-zinc-100">
            {submissionsInRange.toLocaleString()}
          </span>{' '}
          {selectedYear === 'current'
            ? 'submissions in the past year'
            : `submissions in ${selectedYear}`}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
          <span>
            Active days: <strong className="font-mono text-zinc-200">{totalActiveDays}</strong>
          </span>
          <span>
            Max streak: <strong className="font-mono text-zinc-200">{maxStreak}</strong>
          </span>

          <select
            value={selectedYear}
            onChange={(e) => onYearChange?.(e.target.value)}
            aria-label="Select submission year"
            className="bg-zinc-950 border border-zinc-800 text-zinc-200 text-xs rounded-md px-2 py-1 focus:outline-none focus:border-blue-500"
          >
            <option value="current">Current</option>
            {availableYears.map((yr) => (
              <option key={yr} value={String(yr)}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Heatmap Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1.5 min-w-full">
          <div className="flex gap-[3px]">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[3px]">
                {week.map((day) => (
                  <div
                    key={day.key}
                    onMouseEnter={() => day.inBounds && setHoveredCell(day)}
                    onMouseLeave={() => setHoveredCell(null)}
                    className={`w-[10px] h-[10px] rounded-[2px] transition-colors ${
                      day.inBounds
                        ? `${getCellColor(day.count)} hover:ring-1 hover:ring-blue-400 cursor-pointer`
                        : 'bg-transparent'
                    }`}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className="flex gap-[3px] text-[10px] text-zinc-500 h-4">
            {monthLabels.map((label, idx) => (
              <div key={idx} className="w-[10px] overflow-visible whitespace-nowrap">
                {label || ''}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-zinc-800/80 text-[11px] text-zinc-500 min-h-[20px]">
        <span className="font-mono">
          {hoveredCell
            ? `${hoveredCell.count} ${hoveredCell.count === 1 ? 'submission' : 'submissions'} · ${hoveredCell.key}`
            : 'Hover a day to view submission count'}
        </span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          <span className="w-2.5 h-2.5 rounded-[2px] bg-zinc-950 border border-zinc-800" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-950 border border-blue-800/60" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-800" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-600" />
          <span className="w-2.5 h-2.5 rounded-[2px] bg-blue-400" />
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
