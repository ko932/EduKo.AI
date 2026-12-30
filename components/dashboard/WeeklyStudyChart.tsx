import React, { useState, useMemo } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, Plus } from 'lucide-react';
import { StudyLog } from '../../types';
import { buildWeeklyStudySeries } from '../../services/studyDataService';

interface WeeklyStudyChartProps {
  logs: StudyLog[];
  onQuickLog: (minutes: number) => Promise<void>;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-[#090d16]/95 border border-white/15 backdrop-blur-xl px-3 py-2 rounded-xl shadow-2xl text-xs space-y-0.5">
        <p className="font-semibold text-white">{label}</p>
        <p className="text-[#00d1ff] font-mono tabular-nums">
          {data.hours}h ({data.minutes}m)
        </p>
        <p className="text-zinc-400 tabular-nums">
          {data.sessions} session{data.sessions === 1 ? '' : 's'}
        </p>
      </div>
    );
  }
  return null;
};

export const WeeklyStudyChart: React.FC<WeeklyStudyChartProps> = ({ logs, onQuickLog }) => {
  const [timeframe, setTimeframe] = useState<'thisWeek' | 'lastWeek'>('thisWeek');

  const thisWeekSeries = useMemo(() => buildWeeklyStudySeries(logs, 0), [logs]);
  const lastWeekSeries = useMemo(() => buildWeeklyStudySeries(logs, 1), [logs]);
  const activeSeries = timeframe === 'thisWeek' ? thisWeekSeries : lastWeekSeries;

  const totalMins = activeSeries.reduce((sum, d) => sum + d.minutes, 0);
  const prevMins = lastWeekSeries.reduce((sum, d) => sum + d.minutes, 0);
  const totalHours = Math.round((totalMins / 60) * 10) / 10;

  const deltaPct =
    timeframe === 'thisWeek' && prevMins > 0
      ? Math.round(((totalMins - prevMins) / prevMins) * 100)
      : null;

  return (
    <div className="dash-surface rounded-2xl p-5 sm:p-6 space-y-5 flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-zinc-400">Weekly Study Activity</p>
          <div className="flex items-baseline gap-3">
            <span className="text-2xl sm:text-3xl font-semibold text-white tabular-nums tracking-tight">
              {totalHours} hrs
            </span>
            {deltaPct !== null && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium ${
                  deltaPct >= 0 ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                <TrendingUp size={13} />
                {deltaPct >= 0 ? '+' : ''}
                {deltaPct}% vs last week
              </span>
            )}
          </div>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] self-start">
          <button
            type="button"
            onClick={() => setTimeframe('thisWeek')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              timeframe === 'thisWeek'
                ? 'bg-[#00d1ff] text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            This Week
          </button>
          <button
            type="button"
            onClick={() => setTimeframe('lastWeek')}
            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              timeframe === 'lastWeek'
                ? 'bg-[#00d1ff] text-black'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Last Week
          </button>
        </div>
      </div>

      <div className="relative h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={activeSeries} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="weeklyCyanArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00d1ff" stopOpacity={0.34} />
                <stop offset="95%" stopColor="#00d1ff" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
            <XAxis
              dataKey="day"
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
              unit="h"
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="hours"
              stroke="#00d1ff"
              strokeWidth={2.25}
              fillOpacity={1}
              fill="url(#weeklyCyanArea)"
              activeDot={{ r: 5, fill: '#00d1ff', stroke: '#090d16', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>

        {totalMins === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#090d16]/70 backdrop-blur-[2px] rounded-xl text-center p-4 gap-3">
            <p className="text-xs text-zinc-400 max-w-xs">
              No sessions logged for {timeframe === 'thisWeek' ? 'this week' : 'last week'} yet.
            </p>
            {timeframe === 'thisWeek' && (
              <button
                type="button"
                onClick={() => onQuickLog(30)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#00d1ff]/15 border border-[#00d1ff]/35 text-[#00d1ff] hover:bg-[#00d1ff]/25 text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus size={13} />
                Log 30 min session
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
