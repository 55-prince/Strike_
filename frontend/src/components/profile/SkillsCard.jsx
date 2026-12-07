import { useState } from 'react';

const SKILL_TIERS = [
  { key: 'advanced', label: 'Advanced', dotColor: 'bg-rose-400' },
  { key: 'intermediate', label: 'Intermediate', dotColor: 'bg-amber-400' },
  { key: 'fundamental', label: 'Fundamental', dotColor: 'bg-emerald-400' }
];

export default function SkillsCard({ languages = [], skills = {} }) {
  const [showAllLangs, setShowAllLangs] = useState(false);
  const [expandedTiers, setExpandedTiers] = useState({});

  const visibleLangs = showAllLangs ? languages : languages.slice(0, 3);

  const toggleTier = (key) => {
    setExpandedTiers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-4">
      {/* Languages Section */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
          Languages
        </h3>
        {languages.length === 0 ? (
          <p className="text-xs text-zinc-500">No accepted problems yet.</p>
        ) : (
          <div className="space-y-2">
            {visibleLangs.map((lang) => (
              <div key={lang.language} className="flex items-center justify-between text-xs">
                <span className="px-2 py-0.5 rounded-md border border-zinc-800 bg-zinc-950/70 font-mono text-zinc-300">
                  {lang.language}
                </span>
                <span className="text-zinc-400 font-mono">
                  <strong className="text-zinc-200">{lang.solvedCount}</strong> solved
                </span>
              </div>
            ))}
            {languages.length > 3 && (
              <button
                type="button"
                onClick={() => setShowAllLangs((prev) => !prev)}
                className="text-xs text-blue-400 hover:text-blue-300 pt-1 transition-colors"
              >
                {showAllLangs ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Skills Section */}
      <div className="border-t border-zinc-800/80 pt-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
          Topics & Skills
        </h3>
        <div className="space-y-3.5">
          {SKILL_TIERS.map(({ key, label, dotColor }) => {
            const list = Array.isArray(skills[key]) ? skills[key] : [];
            const isExpanded = Boolean(expandedTiers[key]);
            const visibleList = isExpanded ? list : list.slice(0, 3);

            return (
              <div key={key}>
                <div className="flex items-center gap-2 text-xs font-medium text-zinc-300 mb-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                  <span>{label}</span>
                </div>
                {list.length === 0 ? (
                  <p className="text-[11px] text-zinc-600 pl-3.5">None yet</p>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {visibleList.map((item) => (
                        <span
                          key={item.tag}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-zinc-800 bg-zinc-950/60 text-xs text-zinc-300"
                        >
                          <span>{item.name}</span>
                          <span className="font-mono text-blue-400 text-[11px]">×{item.count}</span>
                        </span>
                      ))}
                    </div>
                    {list.length > 3 && (
                      <button
                        type="button"
                        onClick={() => toggleTier(key)}
                        className="text-xs text-blue-400 hover:text-blue-300 mt-1.5 transition-colors"
                      >
                        {isExpanded ? 'Show less' : 'Show more'}
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
