import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { ArrowRight } from 'lucide-react';
import { AppView, MockAttempt } from '../../types';
import { buildSubjectPerformance } from '../../services/studyDataService';

interface AcademicPerformanceChartProps {
  attempts: MockAttempt[];
  onNavigate: (view: AppView) => void;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#090d16]/95 border border-white/15 backdrop-blur-xl px-3 py-2 rounded-xl shadow-2xl text-xs space-y-0.5">
        <p className="font-semibold text-white">{label}</p>
        <p className="text-[#00d1ff] font-mono tabular-nums">
          {data.score}% ({data.correct}/{data.total} correct)
        </p>
      </div>
    );
  }
  return null;
};

export const AcademicPerformanceChart: React.FC<AcademicPerformanceChartProps> = ({
  attempts,
  onNavigate,
}) => {
  const series = useMemo(() => buildSubjectPerformance(attempts), [attempts]);

  const avgScore =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) /
            attempts.length
        )
      : 0;

  return (
    <div className="dash-surface rounded-2xl p-5 sm:p-6 space-y-5 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-400">Subject Mastery</p>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-semibold text-white tabular-nums tracking-tight">
              {attempts.length > 0 ? `${avgScore}%` : '—'}
            </span>
            <span className="text-xs text-zinc-500">
              {series.length} {series.length === 1 ? 'subject' : 'subjects'} tracked
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate(AppView.MOCK_EXAMS)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-medium text-zinc-200 hover:text-white transition-colors self-start whitespace-nowrap cursor-pointer"
        >
          <span>Take mock exam</span>
          <ArrowRight size={13} className="text-[#00d1ff]" />
        </button>
      </div>

      <div className="relative h-60 w-full">
        {series.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center gap-3 border border-dashed border-white/10 rounded-xl bg-white/[0.02] p-6">
            <p className="text-xs text-zinc-400 max-w-xs">
              Complete a mock exam to see per-subject accuracy bars and mastery tracking.
            </p>
            <button
              type="button"
              onClick={() => onNavigate(AppView.MOCK_EXAMS)}
              className="px-4 py-2 rounded-xl bg-[#00d1ff]/15 border border-[#00d1ff]/35 text-[#00d1ff] hover:bg-[#00d1ff]/25 text-xs font-semibold transition-colors cursor-pointer"
            >
              Start mock exam
            </button>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis
                dataKey="subject"
                stroke="#71717a"
                fontSize={11}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#71717a"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                unit="%"
                domain={[0, 100]}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
              <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={42}>
                {series.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={
                      entry.score >= 85
                        ? '#00d1ff'
                        : entry.score >= 70
                        ? '#0ea5e9'
                        : '#0369a1'
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
