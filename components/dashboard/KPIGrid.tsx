import React from 'react';

interface KPIGridProps {
  readinessScore: number;
  weeklyHours: number;
  streakDays: number;
  completedTasks: number;
  totalTasks: number;
  totalMocks: number;
}

export const KPIGrid: React.FC<KPIGridProps> = ({
  readinessScore,
  weeklyHours,
  streakDays,
  completedTasks,
  totalTasks,
  totalMocks,
}) => {
  const taskPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const kpis = [
    {
      id: 'streak',
      label: 'Study Streak',
      value: `${streakDays}d`,
      meta: streakDays > 0 ? 'Active daily rhythm' : 'Log a session to start',
      accent: 'text-amber-300',
    },
    {
      id: 'hours',
      label: 'Weekly Hours',
      value: `${weeklyHours}h`,
      meta: 'Logged in the last 7 days',
      accent: 'text-[#00d1ff]',
    },
    {
      id: 'performance',
      label: 'Readiness Score',
      value: readinessScore > 0 ? `${readinessScore}%` : '—',
      meta: `${totalMocks} mock${totalMocks === 1 ? '' : 's'} completed`,
      accent: 'text-emerald-300',
    },
    {
      id: 'tasks',
      label: 'Missions Done',
      value: totalTasks > 0 ? `${completedTasks}/${totalTasks}` : `${completedTasks}`,
      meta: totalTasks > 0 ? `${taskPct}% of today’s target` : 'Add tasks below',
      accent: 'text-zinc-200',
    },
  ];

  return (
    <div className="dash-surface rounded-2xl overflow-hidden grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.08]">
      {kpis.map((kpi, idx) => (
        <div
          key={kpi.id}
          className={`p-5 sm:p-6 flex flex-col justify-between gap-3 ${
            idx % 2 === 1 ? 'border-l lg:border-l-0 border-white/[0.08]' : ''
          }`}
        >
          <p className="text-xs font-medium text-zinc-400">{kpi.label}</p>
          <div className="space-y-1">
            <p className={`text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums leading-none ${kpi.accent}`}>
              {kpi.value}
            </p>
            <p className="text-xs text-zinc-500 pt-1">{kpi.meta}</p>
          </div>
        </div>
      ))}
    </div>
  );
};
