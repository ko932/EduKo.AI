import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Clock,
  BookOpen,
  Sun,
  Moon,
  Zap,
  Loader2,
  RefreshCcw,
  CheckCircle2,
  ArrowLeft,
  AlertCircle,
  Printer,
  Sparkles,
  Check,
  Coffee,
} from 'lucide-react';
import { generateTimetable } from '../services/geminiService';
import { TimetableResponse, AppView } from '../types';

interface TimetableGeneratorProps {
  defaultExam: string;
  onNavigate: (view: AppView) => void;
}

const STORAGE_KEY = 'eduko_study_timetable_v1';

const getPresetsForExam = (exam: string): string[] => {
  const e = exam.toLowerCase();
  if (/(jee|bitsat)/.test(e)) return ['Physics', 'Chemistry', 'Mathematics', 'Mock Review'];
  if (/(neet|aiims)/.test(e)) return ['Biology', 'Physics', 'Chemistry', 'NCERT Revision'];
  if (/(upsc|bpsc|mpsc|uppsc)/.test(e)) return ['Polity', 'History', 'Geography', 'Economy', 'Current Affairs', 'CSAT'];
  if (/(nda|cds|afcat)/.test(e)) return ['Mathematics', 'English', 'General Knowledge', 'Current Affairs'];
  if (/(cat)/.test(e)) return ['VARC', 'DILR', 'Quantitative Aptitude', 'Mock Analysis'];
  if (/(gate)/.test(e)) return ['Core Subject', 'Engineering Math', 'General Aptitude', 'PYQ Practice'];
  return ['Core Concepts', 'Problem Practice', 'Revision', 'Mock Test'];
};

const TimetableGenerator: React.FC<TimetableGeneratorProps> = ({ defaultExam, onNavigate }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timetable, setTimetable] = useState<TimetableResponse | null>(null);
  const [checkedSlots, setCheckedSlots] = useState<Record<number, boolean>>({});

  // Form State
  const [studyHours, setStudyHours] = useState(6);
  const [wakeUpTime, setWakeUpTime] = useState('06:30');
  const [chronotype, setChronotype] = useState<'early_bird' | 'night_owl'>('early_bird');
  const [subjects, setSubjects] = useState<string>(() => getPresetsForExam(defaultExam).join(', '));
  const [difficultySubjects, setDifficultySubjects] = useState<string>('');

  // Load saved timetable
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.timetable?.schedule?.length) {
          setTimetable(parsed.timetable);
          setCheckedSlots(parsed.checkedSlots || {});
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistPlan = (nextPlan: TimetableResponse | null, nextChecks: Record<number, boolean>) => {
    try {
      if (!nextPlan) {
        localStorage.removeItem(STORAGE_KEY);
      } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ timetable: nextPlan, checkedSlots: nextChecks }));
      }
    } catch {
      // Ignore storage errors
    }
  };

  const toggleSlot = (idx: number) => {
    const next = { ...checkedSlots, [idx]: !checkedSlots[idx] };
    setCheckedSlots(next);
    persistPlan(timetable, next);
  };

  const handleGenerate = async () => {
    const subjectList = subjects
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (subjectList.length === 0) {
      setError('Please enter at least one subject to build your plan.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const result = await generateTimetable({
        exam: defaultExam,
        subjects: subjectList,
        studyHours,
        wakeUpTime,
        chronotype,
        difficultySubjects: difficultySubjects
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      if (!result || !Array.isArray(result.schedule) || result.schedule.length === 0) {
        throw new Error('Could not generate a valid schedule. Please try again.');
      }
      setTimetable(result);
      setCheckedSlots({});
      persistPlan(result, {});
    } catch (err: any) {
      setError(err?.message || 'Failed to generate timetable. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const presets = getPresetsForExam(defaultExam);
  const studyBlocks = timetable?.schedule?.filter((s) => !s.isBreak) || [];
  const doneCount = timetable?.schedule?.filter((s, idx) => !s.isBreak && checkedSlots[idx]).length || 0;
  const pct = studyBlocks.length > 0 ? Math.round((doneCount / studyBlocks.length) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto pb-20 px-4 sm:px-6 space-y-6">
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        {timetable && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 bg-white/[0.05] hover:bg-white/10 border border-white/10 rounded-xl text-xs font-medium text-zinc-200 flex items-center gap-1.5"
            >
              <Printer size={14} /> Print
            </button>
            <button
              onClick={() => {
                setTimetable(null);
                setCheckedSlots({});
                persistPlan(null, {});
              }}
              className="px-3.5 py-2 bg-white/[0.05] hover:bg-white/10 border border-white/10 rounded-xl text-xs font-medium text-zinc-200 flex items-center gap-1.5"
            >
              <RefreshCcw size={14} /> Reset
            </button>
          </div>
        )}
      </div>

      {/* Header */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Study Planner</h1>
          <p className="text-sm sm:text-base text-zinc-400">
            Build a personalized, break-balanced daily timetable tailored for <span className="text-cyan-300 font-medium">{defaultExam}</span>. Saved automatically to your browser.
          </p>
        </div>
        <div className="hidden sm:flex w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 items-center justify-center text-[#00d1ff] shrink-0">
          <Calendar size={28} />
        </div>
      </div>

      {/* Single-page Planner Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls */}
        <div className="print:hidden lg:col-span-5 bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-zinc-300 flex items-center gap-1.5">
                <Clock size={14} className="text-[#00d1ff]" /> Daily Study Goal
              </span>
              <span className="text-base font-bold text-[#00d1ff]">{studyHours} hrs</span>
            </div>
            <input
              type="range"
              min="2"
              max="14"
              value={studyHours}
              onChange={(e) => setStudyHours(parseInt(e.target.value, 10))}
              className="w-full accent-[#00d1ff] h-2 bg-white/10 rounded-full cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Start / Wake-Up</label>
              <input
                type="time"
                value={wakeUpTime}
                onChange={(e) => setWakeUpTime(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-300">Peak Focus</label>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setChronotype('early_bird')}
                  className={`py-2.5 rounded-xl text-xs font-medium border flex items-center justify-center gap-1 transition-all ${
                    chronotype === 'early_bird'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400'
                  }`}
                >
                  <Sun size={13} /> Morning
                </button>
                <button
                  type="button"
                  onClick={() => setChronotype('night_owl')}
                  className={`py-2.5 rounded-xl text-xs font-medium border flex items-center justify-center gap-1 transition-all ${
                    chronotype === 'night_owl'
                      ? 'bg-indigo-500/20 border-indigo-400/50 text-indigo-200'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400'
                  }`}
                >
                  <Moon size={13} /> Night
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
              <BookOpen size={14} className="text-[#00d1ff]" /> Subjects to Cover
            </label>
            <input
              value={subjects}
              onChange={(e) => setSubjects(e.target.value)}
              placeholder="Physics, Chemistry, Math…"
              className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    const list = subjects
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    if (!list.includes(p)) setSubjects([...list, p].join(', '));
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-cyan-500/15 border border-white/10 text-zinc-300 transition-colors"
                >
                  + {p}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-zinc-300">Priority / Hardest Topics (optional)</label>
            <input
              value={difficultySubjects}
              onChange={(e) => setDifficultySubjects(e.target.value)}
              placeholder="e.g. Organic Chemistry, Rotational Motion"
              className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={loading || !subjects.trim()}
            className="w-full py-3.5 bg-[#00d1ff] hover:bg-cyan-300 disabled:bg-white/10 disabled:text-zinc-500 text-slate-950 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-all"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Building Plan…
              </>
            ) : (
              <>
                <Sparkles size={16} /> {timetable ? 'Regenerate Timetable' : 'Generate Timetable'}
              </>
            )}
          </button>
        </div>

        {/* Schedule View */}
        <div className="lg:col-span-7 space-y-4">
          {!timetable && !loading ? (
            <div className="bg-[#070d18]/65 backdrop-blur-xl border border-dashed border-white/15 rounded-3xl p-10 text-center space-y-3 min-h-[360px] flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center text-[#00d1ff]">
                <Calendar size={26} />
              </div>
              <h3 className="text-lg font-semibold text-white">Your schedule will appear here</h3>
              <p className="text-sm text-zinc-400 max-w-sm">
                Pick your daily hours, peak focus window, and subjects, then hit Generate Timetable.
              </p>
            </div>
          ) : loading ? (
            <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-12 text-center space-y-4 min-h-[360px] flex flex-col items-center justify-center">
              <Loader2 className="w-12 h-12 text-[#00d1ff] animate-spin" />
              <p className="text-base font-semibold text-white">Optimizing your study blocks…</p>
              <p className="text-xs text-zinc-400">Balancing deep focus sessions with restorative breaks.</p>
            </div>
          ) : timetable ? (
            <>
              <div className="bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden">
                <div className="p-5 border-b border-white/10 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white flex items-center gap-2">
                      <CheckCircle2 size={16} className="text-emerald-400" /> Today's Study Plan
                    </span>
                    <span className="text-xs text-cyan-300 font-medium">
                      {doneCount}/{studyBlocks.length} completed ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full bg-emerald-400 rounded-full transition-all duration-300" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="divide-y divide-white/[0.06]">
                  {timetable.schedule.map((entry, idx) => {
                    const isDone = !!checkedSlots[idx];
                    return (
                      <div
                        key={idx}
                        onClick={() => !entry.isBreak && toggleSlot(idx)}
                        className={`p-4 sm:p-5 flex items-start gap-4 transition-colors ${
                          entry.isBreak
                            ? 'bg-white/[0.02] text-zinc-400'
                            : 'cursor-pointer hover:bg-white/[0.04]'
                        }`}
                      >
                        <div className="mt-0.5 shrink-0">
                          {entry.isBreak ? (
                            <div className="w-6 h-6 rounded-lg bg-emerald-500/15 text-emerald-300 flex items-center justify-center">
                              <Coffee size={13} />
                            </div>
                          ) : (
                            <div
                              className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all ${
                                isDone
                                  ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                  : 'bg-white/[0.04] border-white/20 text-transparent'
                              }`}
                            >
                              <Check size={13} strokeWidth={3} />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p
                              className={`text-sm font-semibold ${
                                entry.isBreak
                                  ? 'text-emerald-200/80'
                                  : isDone
                                  ? 'line-through text-zinc-500'
                                  : 'text-white'
                              }`}
                            >
                              {entry.activity}
                            </p>
                            <span className="text-xs font-mono text-zinc-400 shrink-0">{entry.time}</span>
                          </div>
                          {entry.subject && !entry.isBreak && (
                            <span className="inline-block mt-1.5 text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/20">
                              {entry.subject}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {timetable.strategyAdvice && (
                <div className="bg-cyan-500/10 border border-cyan-400/25 rounded-2xl p-5 flex items-start gap-3">
                  <Zap size={18} className="text-[#00d1ff] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">Study Tip</p>
                    <p className="text-sm text-zinc-100 leading-relaxed">{timetable.strategyAdvice}</p>
                  </div>
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default TimetableGenerator;
