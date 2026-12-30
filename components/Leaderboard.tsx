import React, { useEffect, useMemo, useState } from 'react';
import {
  Trophy,
  Crown,
  ArrowLeft,
  Target,
  Award,
  TrendingUp,
  GraduationCap,
  Loader2,
  User as UserIcon,
} from 'lucide-react';
import { AppView, LeaderboardEntry, User } from '../types';
import { INDIAN_EXAMS } from '../constants';
import {
  getDefaultAcademy,
  getExamConfig,
  getPapersForAcademy,
} from '../constants/examRegistry';
import {
  LeaderboardPeriod,
  listLeaderboardEntries,
} from '../services/studyDataService';

interface LeaderboardProps {
  onNavigate: (view: AppView, params?: any) => void;
  user?: User | null;
  selectedExam?: string;
  selectedAcademy?: string;
  onSelectExam?: (exam: string, academy?: string) => void;
}

const formatMark = (n: number): string =>
  Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');

const AvatarBadge: React.FC<{ name: string; avatar?: string; size?: 'sm' | 'lg' }> = ({
  name,
  avatar,
  size = 'sm',
}) => {
  const initials = (name || 'S')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const dim = size === 'lg' ? 'w-16 h-16 text-xl' : 'w-9 h-9 text-xs';
  if (avatar && avatar.startsWith('http')) {
    return (
      <img
        src={avatar}
        alt={name}
        className={`${dim} rounded-full object-cover border border-white/15 shrink-0`}
      />
    );
  }
  return (
    <div
      className={`${dim} rounded-full bg-cyan-500/15 border border-cyan-400/35 text-[#00d1ff] font-bold flex items-center justify-center shrink-0`}
    >
      {initials || <UserIcon size={size === 'lg' ? 24 : 15} />}
    </div>
  );
};

const Leaderboard: React.FC<LeaderboardProps> = ({
  onNavigate,
  user,
  selectedExam = 'JEE Main',
  selectedAcademy,
  onSelectExam,
}) => {
  const examConfig = useMemo(() => getExamConfig(selectedExam), [selectedExam]);

  const activeAcademy = useMemo(() => {
    if (!examConfig.academies || examConfig.academies.length === 0) return undefined;
    if (selectedAcademy && examConfig.academies.some((a) => a.id === selectedAcademy)) {
      return selectedAcademy;
    }
    return getDefaultAcademy(examConfig.name);
  }, [examConfig, selectedAcademy]);

  const examPapers = useMemo(
    () => getPapersForAcademy(examConfig, activeAcademy),
    [examConfig, activeAcademy]
  );

  const [period, setPeriod] = useState<LeaderboardPeriod>('overall');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showExamSwitcher, setShowExamSwitcher] = useState(false);

  // Reset subject filter whenever the student switches exams
  useEffect(() => {
    setSubjectFilter('all');
  }, [examConfig.id, activeAcademy]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    listLeaderboardEntries(examConfig.name, period, subjectFilter)
      .then((rows) => {
        if (!active) return;
        setEntries(rows);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [examConfig.name, period, subjectFilter]);

  // Collapse to each student's best verified run in this exam/period/subject filter
  const rankedStudents = useMemo(() => {
    const bestByUser = new Map<string, LeaderboardEntry>();
    for (const entry of entries) {
      const key = entry.ownerId || entry.displayName;
      const existing = bestByUser.get(key);
      if (
        !existing ||
        entry.accuracy > existing.accuracy ||
        (entry.accuracy === existing.accuracy && entry.marks > existing.marks)
      ) {
        bestByUser.set(key, entry);
      }
    }
    return Array.from(bestByUser.values())
      .sort((a, b) => {
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return b.marks - a.marks;
      })
      .map((entry, idx) => ({
        ...entry,
        rank: idx + 1,
        isCurrentUser: Boolean(user && entry.ownerId === user.id) || entry.ownerId === 'guest',
      }));
  }, [entries, user]);

  const currentUserRank = useMemo(
    () => rankedStudents.find((r) => r.isCurrentUser) || null,
    [rankedStudents]
  );

  const topper = rankedStudents[0] || null;

  const subjectToppers = useMemo(() => {
    return examPapers
      .map((paper) => {
        const match = entries.find((e) => e.subjectId === paper.subjectId);
        return match ? { paper, leader: match } : null;
      })
      .filter((x): x is { paper: typeof examPapers[number]; leader: LeaderboardEntry } => Boolean(x));
  }, [examPapers, entries]);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-24 px-4 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} />
          <span>Back to Dashboard</span>
        </button>

        {onSelectExam && (
          <button
            type="button"
            onClick={() => setShowExamSwitcher((v) => !v)}
            className="flex items-center gap-2 text-xs font-medium text-cyan-300 bg-[#0a101d]/80 backdrop-blur-xl border border-cyan-400/30 hover:border-cyan-300 px-3.5 py-2 rounded-xl transition-all"
          >
            <Target size={14} />
            <span>Exam: {examConfig.name}</span>
            <span className="text-zinc-400 text-[11px]">(Switch)</span>
          </button>
        )}
      </div>

      {/* Collapsible Global Exam Switcher */}
      {showExamSwitcher && onSelectExam && (
        <div className="bg-[#070d18]/90 backdrop-blur-xl border border-cyan-400/25 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-white">Switch Target Exam (leaderboard updates instantly)</p>
            <button
              type="button"
              onClick={() => setShowExamSwitcher(false)}
              className="text-xs text-zinc-400 hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {INDIAN_EXAMS.map((examName) => {
              const active = getExamConfig(examName).id === examConfig.id;
              return (
                <button
                  key={examName}
                  type="button"
                  onClick={() => {
                    onSelectExam(examName, getDefaultAcademy(examName));
                    setShowExamSwitcher(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                    active
                      ? 'bg-[#00d1ff] text-slate-950 border-cyan-300 font-semibold'
                      : 'bg-white/[0.04] text-zinc-300 border-white/10 hover:border-cyan-400/40 hover:text-white'
                  }`}
                >
                  {examName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-amber-500/15 border border-amber-400/30 text-amber-400 rounded-2xl flex items-center justify-center shrink-0">
            <Trophy size={32} />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
              Exam-Isolated Rankings
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {examConfig.name} Leaderboard
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400">
              Ranked strictly on verified {examConfig.shortName} mock test performance — never mixed with other exams.
            </p>
          </div>
        </div>

        {/* Period Tabs */}
        <div className="flex bg-white/[0.04] border border-white/10 p-1 rounded-xl self-start">
          {(['weekly', 'monthly', 'overall'] as LeaderboardPeriod[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold capitalize transition-all ${
                period === p
                  ? 'bg-[#00d1ff] text-slate-950'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Subject Filter Tabs (strictly selected exam subjects) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSubjectFilter('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-all ${
            subjectFilter === 'all'
              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
              : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
          }`}
        >
          Overall {examConfig.shortName}
        </button>
        <button
          type="button"
          onClick={() => setSubjectFilter('combined')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-all ${
            subjectFilter === 'combined'
              ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
              : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
          }`}
        >
          Combined Mock
        </button>
        {examPapers.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSubjectFilter(p.subjectId)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-all ${
              subjectFilter === p.subjectId
                ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
            }`}
          >
            {p.shortLabel}
          </button>
        ))}
      </div>

      {/* Highlights Strip */}
      {topper && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-amber-500/10 border border-amber-400/30 rounded-2xl p-5 flex items-center gap-3.5">
            <Crown size={26} className="text-amber-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-amber-200/80 uppercase tracking-wider">
                {examConfig.shortName} Topper
              </p>
              <p className="text-base font-bold text-white truncate">{topper.displayName}</p>
              <p className="text-xs text-amber-300 tabular-nums">{topper.accuracy}% accuracy</p>
            </div>
          </div>

          <div className="bg-[#070d18]/80 border border-white/10 rounded-2xl p-5 flex items-center gap-3.5">
            <Award size={26} className="text-[#00d1ff] shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                Highest Mock Score
              </p>
              <p className="text-base font-bold text-white tabular-nums">
                {formatMark(topper.marks)} / {formatMark(topper.maxMarks)}
              </p>
              <p className="text-xs text-zinc-400 truncate">
                {topper.subjectLabel || 'Mock Test'}
              </p>
            </div>
          </div>

          <div className="bg-[#070d18]/80 border border-white/10 rounded-2xl p-5 flex items-center gap-3.5">
            <TrendingUp size={26} className="text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">
                Your Rank
              </p>
              <p className="text-base font-bold text-white tabular-nums">
                {currentUserRank ? `#${currentUserRank.rank}` : 'Unranked'}
              </p>
              <p className="text-xs text-zinc-400 tabular-nums">
                {currentUserRank
                  ? `${currentUserRank.accuracy}% best accuracy`
                  : `Take a ${examConfig.shortName} mock`}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Loading / Empty / Rankings */}
      {isLoading ? (
        <div className="bg-[#070d18]/75 border border-white/10 rounded-3xl py-16 flex flex-col items-center justify-center gap-3 text-zinc-400">
          <Loader2 className="w-8 h-8 text-[#00d1ff] animate-spin" />
          <p className="text-xs">Loading verified {examConfig.shortName} rankings…</p>
        </div>
      ) : rankedStudents.length === 0 ? (
        <div className="bg-[#070d18]/75 border border-dashed border-white/15 rounded-3xl p-10 sm:p-14 text-center space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 flex items-center justify-center mx-auto text-[#00d1ff]">
            <GraduationCap size={30} />
          </div>
          <div className="space-y-1.5 max-w-md mx-auto">
            <h2 className="text-xl font-bold text-white">No {examConfig.shortName} rankings yet</h2>
            <p className="text-sm text-zinc-400">
              Rankings only count verified mock test attempts for {examConfig.name}. Complete your first mock test to claim #1 on this leaderboard!
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(AppView.MOCK_EXAMS)}
            className="px-6 py-3 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 transition-all"
          >
            <GraduationCap size={16} />
            <span>Start {examConfig.shortName} Mock Test</span>
          </button>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {rankedStudents.length >= 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {rankedStudents.slice(0, 3).map((leader, i) => (
                <div
                  key={leader.attemptId}
                  className={`p-6 rounded-3xl border text-center relative bg-[#070d18]/80 backdrop-blur-xl ${
                    i === 0 ? 'border-amber-400/50 bg-amber-500/[0.06]' : 'border-white/10'
                  }`}
                >
                  {i === 0 && (
                    <Crown
                      className="mx-auto mb-2 text-amber-400"
                      size={28}
                    />
                  )}
                  <div className="flex justify-center mb-3">
                    <AvatarBadge name={leader.displayName} avatar={leader.avatar} size="lg" />
                  </div>
                  <h3 className="text-base font-bold text-white truncate">
                    {leader.displayName}
                    {leader.isCurrentUser ? ' (You)' : ''}
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                    {leader.subjectLabel || examConfig.shortName}
                    {leader.academy ? ` · ${leader.academy}` : ''}
                  </p>
                  <div className="text-2xl font-bold text-white mt-3 tabular-nums">
                    {leader.accuracy}%
                  </div>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    {formatMark(leader.marks)} / {formatMark(leader.maxMarks)} marks
                  </p>
                  <div
                    className={`mt-3 inline-block px-3 py-0.5 rounded-full text-[11px] font-semibold ${
                      i === 0
                        ? 'bg-amber-400 text-slate-950'
                        : i === 1
                        ? 'bg-zinc-300 text-slate-950'
                        : 'bg-orange-600 text-white'
                    }`}
                  >
                    Rank #{leader.rank}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Full Standings Table */}
          <div className="bg-[#070d18]/80 backdrop-blur-xl rounded-3xl border border-white/10 overflow-hidden">
            <div className="px-6 py-4 border-b border-white/10 grid grid-cols-12 text-xs font-medium text-zinc-400">
              <div className="col-span-2 sm:col-span-1">Rank</div>
              <div className="col-span-6 sm:col-span-5">Candidate</div>
              <div className="col-span-2 sm:col-span-3 text-right">Score</div>
              <div className="col-span-2 sm:col-span-3 text-right">Accuracy</div>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {rankedStudents.map((leader) => (
                <div
                  key={leader.attemptId}
                  className={`px-6 py-4 grid grid-cols-12 items-center hover:bg-white/[0.03] transition-colors ${
                    leader.isCurrentUser ? 'bg-cyan-500/10 border-l-4 border-l-[#00d1ff]' : ''
                  }`}
                >
                  <div className="col-span-2 sm:col-span-1 font-bold text-zinc-400 tabular-nums">
                    #{leader.rank}
                  </div>
                  <div className="col-span-6 sm:col-span-5 flex items-center gap-3 min-w-0">
                    <AvatarBadge name={leader.displayName} avatar={leader.avatar} />
                    <div className="min-w-0">
                      <p className="font-semibold text-white text-sm truncate">
                        {leader.displayName}
                        {leader.isCurrentUser ? ' (You)' : ''}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {leader.subjectLabel || examConfig.shortName}
                        {leader.academy ? ` · ${leader.academy}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="col-span-2 sm:col-span-3 text-right text-xs sm:text-sm text-zinc-300 font-medium tabular-nums">
                    {formatMark(leader.marks)}/{formatMark(leader.maxMarks)}
                  </div>
                  <div className="col-span-2 sm:col-span-3 text-right font-bold text-[#00d1ff] text-sm tabular-nums">
                    {leader.accuracy}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Subject-Wise Top Performers */}
          {subjectToppers.length > 0 && subjectFilter === 'all' && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-white">
                {examConfig.shortName} Subject-Wise Toppers
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {subjectToppers.map(({ paper, leader }) => (
                  <div
                    key={paper.id}
                    className="bg-[#070d18]/75 border border-white/10 rounded-2xl p-4 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-cyan-300 truncate">{paper.shortLabel}</p>
                      <p className="text-sm font-bold text-white truncate mt-0.5">{leader.displayName}</p>
                    </div>
                    <span className="text-sm font-bold text-emerald-300 tabular-nums shrink-0">
                      {leader.accuracy}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};

export default Leaderboard;
