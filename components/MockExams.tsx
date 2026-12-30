import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  GraduationCap,
  Timer,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  RotateCcw,
  Target,
  ArrowLeft,
  Flag,
  Sparkles,
  Award,
  XCircle,
  MinusCircle,
  Layers,
  BookOpen,
  Shield,
  SlidersHorizontal,
  Info,
} from 'lucide-react';
import { generateMockExam } from '../services/geminiService';
import { MockQuestion, ExamResult, AppView, SubjectScore, MockPaperType } from '../types';
import { INDIAN_EXAMS } from '../constants';
import {
  ExamPaperConfig,
  formatDuration,
  getDefaultAcademy,
  getExamConfig,
  getOfficialMarkScheme,
  getPapersForAcademy,
} from '../constants/examRegistry';
import { MockAttemptMetadata } from '../services/studyDataService';

interface MockExamsProps {
  onComplete: (
    xp: number,
    correctAnswers: number,
    totalQuestions: number,
    examType?: string,
    subjectScores?: Record<string, SubjectScore>,
    meta?: MockAttemptMetadata
  ) => void;
  defaultExam?: string;
  selectedAcademy?: string;
  onSelectExam?: (exam: string, academy?: string) => void;
  onNavigate: (view: AppView) => void;
}

type ReviewFilter = 'all' | 'wrong' | 'correct' | 'skipped';
type DifficultyLevel = 'foundational' | 'standard' | 'challenging';

interface ActiveMockContext {
  examName: string;
  examId: string;
  academy?: string;
  paperType: MockPaperType;
  subjectId?: string;
  label: string;
  positiveMark: number;
  negativeMark: number;
  durationMinutes: number;
  questionCount: number;
  sectionNames: string[];
  sourcePaper?: ExamPaperConfig;
}

const formatMark = (n: number): string => {
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2).replace(/\.?0+$/, '');
};

const MockExams: React.FC<MockExamsProps> = ({
  onComplete,
  defaultExam = 'JEE Main',
  selectedAcademy,
  onSelectExam,
  onNavigate,
}) => {
  const examConfig = useMemo(() => getExamConfig(defaultExam), [defaultExam]);

  const activeAcademy = useMemo(() => {
    if (!examConfig.academies || examConfig.academies.length === 0) return undefined;
    if (selectedAcademy && examConfig.academies.some((a) => a.id === selectedAcademy)) {
      return selectedAcademy;
    }
    return getDefaultAcademy(examConfig.name);
  }, [examConfig, selectedAcademy]);

  const availablePapers = useMemo(
    () => getPapersForAcademy(examConfig, activeAcademy),
    [examConfig, activeAcademy]
  );

  const [difficulty, setDifficulty] = useState<DifficultyLevel>('standard');
  const [drillSize, setDrillSize] = useState<10 | 15 | 20>(15);
  const [showExamSwitcher, setShowExamSwitcher] = useState(false);

  const [activeContext, setActiveContext] = useState<ActiveMockContext | null>(null);
  const [questions, setQuestions] = useState<MockQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [flagged, setFlagged] = useState<number[]>([]);
  const [isExamStarted, setIsExamStarted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState<(ExamResult & { marks: number; maxMarks: number; wrongCount: number; skippedCount: number }) | null>(null);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>('all');
  const finishRef = useRef<() => void>(() => {});

  // Reset transient error when student switches exam globally
  useEffect(() => {
    if (!isExamStarted && !result) {
      setError(null);
    }
  }, [examConfig.id, activeAcademy, isExamStarted, result]);

  const finishExam = () => {
    if (questions.length === 0 || !activeContext) return;

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;

    const breakdown: Record<string, number> = {};
    const subjectScores: Record<string, SubjectScore> = {};

    questions.forEach((q, idx) => {
      const ans = userAnswers[idx];
      const subj = q.subject || activeContext.label || 'General';
      if (!breakdown[subj]) breakdown[subj] = 0;
      if (!subjectScores[subj]) subjectScores[subj] = { correct: 0, total: 0 };
      subjectScores[subj].total += 1;

      if (ans === -1 || ans === undefined) {
        skippedCount += 1;
      } else if (ans === q.correctAnswer) {
        correctCount += 1;
        breakdown[subj] += 1;
        subjectScores[subj].correct += 1;
      } else {
        wrongCount += 1;
      }
    });

    const maxMarks = Math.max(
      1,
      Math.round(questions.length * activeContext.positiveMark * 100) / 100
    );
    const rawMarks =
      correctCount * activeContext.positiveMark - wrongCount * activeContext.negativeMark;
    const marks = Math.round(rawMarks * 100) / 100;
    const accuracy = Math.round((correctCount / Math.max(questions.length, 1)) * 100);

    setResult({
      score: correctCount,
      total: questions.length,
      breakdown,
      questions,
      userAnswers,
      marks,
      maxMarks,
      wrongCount,
      skippedCount,
    });
    setReviewFilter('all');
    setIsExamStarted(false);

    const examTypeLabel = activeContext.academy
      ? `${activeContext.examName} (${activeContext.academy}) — ${activeContext.label}`
      : `${activeContext.examName} — ${activeContext.label}`;

    onComplete(
      Math.max(10, correctCount * 10),
      correctCount,
      questions.length,
      examTypeLabel,
      subjectScores,
      {
        examId: activeContext.examId,
        subjectId: activeContext.subjectId,
        subjectLabel: activeContext.paperType === 'combined' ? 'Combined Mock' : activeContext.label,
        paperType: activeContext.paperType,
        academy: activeContext.academy,
        marks,
        maxMarks,
        accuracy,
      }
    );
  };

  finishRef.current = finishExam;

  useEffect(() => {
    if (!isExamStarted || questions.length === 0) return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setTimeout(() => finishRef.current(), 0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isExamStarted, questions.length]);

  const launchMock = async (ctx: ActiveMockContext) => {
    setIsLoading(true);
    setError(null);
    setActiveContext(ctx);
    setResult(null);
    setCurrentIndex(0);
    setFlagged([]);
    try {
      const qs = await generateMockExam(ctx.examName, {
        examName: ctx.examName,
        subjectName: ctx.paperType === 'subject' ? ctx.label : undefined,
        paperType: ctx.paperType,
        academy: ctx.academy,
        difficulty,
        questionCount: ctx.questionCount,
        sectionNames: ctx.sectionNames,
      });
      if (!Array.isArray(qs) || qs.length === 0) {
        throw new Error(`Unable to generate questions for ${ctx.examName}. Please try again.`);
      }
      setQuestions(qs);
      setUserAnswers(new Array(qs.length).fill(-1));
      setTimeLeft(Math.max(300, Math.round(ctx.durationMinutes * 60)));
      setIsExamStarted(true);
    } catch (err: any) {
      setError(err?.message || `Failed to start ${ctx.label} mock test. Please try again.`);
      setIsExamStarted(false);
    } finally {
      setIsLoading(false);
    }
  };

  const startSubjectMock = (paper: ExamPaperConfig) => {
    const scheme = getOfficialMarkScheme(paper);
    const ratio = paper.questions && paper.durationMinutes ? paper.durationMinutes / paper.questions : 1;
    const scaledMins = Math.max(8, Math.round(drillSize * Math.min(2, Math.max(0.75, ratio))));
    launchMock({
      examName: examConfig.name,
      examId: examConfig.id,
      academy: activeAcademy,
      paperType: 'subject',
      subjectId: paper.subjectId,
      label: paper.label,
      positiveMark: scheme.positive,
      negativeMark: scheme.negative,
      durationMinutes: scaledMins,
      questionCount: drillSize,
      sectionNames: [paper.label],
      sourcePaper: paper,
    });
  };

  const startCombinedMock = () => {
    const firstPaper = availablePapers[0];
    const scheme = firstPaper ? getOfficialMarkScheme(firstPaper) : { positive: 1, negative: 0 };
    const totalCount = Math.min(30, Math.max(15, availablePapers.length * 6));
    const avgRatio =
      availablePapers.reduce((acc, p) => {
        if (p.questions && p.durationMinutes) return acc + p.durationMinutes / p.questions;
        return acc + 1;
      }, 0) / Math.max(1, availablePapers.length);
    const scaledMins = Math.max(15, Math.round(totalCount * Math.min(2, Math.max(0.8, avgRatio))));

    launchMock({
      examName: examConfig.name,
      examId: examConfig.id,
      academy: activeAcademy,
      paperType: 'combined',
      subjectId: 'combined',
      label: activeAcademy ? `${examConfig.combinedMockLabel} (${activeAcademy})` : examConfig.combinedMockLabel,
      positiveMark: scheme.positive,
      negativeMark: scheme.negative,
      durationMinutes: scaledMins,
      questionCount: totalCount,
      sectionNames: availablePapers.map((p) => p.label),
    });
  };

  const retakeSamePaper = () => {
    if (!activeContext) return;
    setResult(null);
    setCurrentIndex(0);
    setFlagged([]);
    setUserAnswers(new Array(questions.length).fill(-1));
    setTimeLeft(Math.max(300, Math.round(activeContext.durationMinutes * 60)));
    setIsExamStarted(true);
  };

  const toggleFlag = (idx: number) => {
    setFlagged((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]));
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const answeredCount = userAnswers.filter((a) => a !== -1).length;

  // Combined official blueprint totals (only shown when all compulsory papers have verified counts)
  const officialTotals = useMemo(() => {
    const allHaveCounts =
      availablePapers.length > 0 &&
      availablePapers.every((p) => typeof p.questions === 'number' && typeof p.maxMarks === 'number');
    if (!allHaveCounts) return null;
    return {
      questions: availablePapers.reduce((s, p) => s + (p.questions || 0), 0),
      maxMarks: availablePapers.reduce((s, p) => s + (p.maxMarks || 0), 0),
      durationMinutes: availablePapers.reduce((s, p) => s + (p.durationMinutes || 0), 0),
    };
  }, [availablePapers]);

  if (isLoading && activeContext) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center justify-center text-center space-y-5">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-cyan-400/20" />
          <div className="w-20 h-20 border-4 border-[#00d1ff] border-t-transparent rounded-full animate-spin" />
          <GraduationCap size={26} className="text-[#00d1ff] absolute" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-semibold text-white">
            Preparing {activeContext.examName}
            {activeContext.academy ? ` (${activeContext.academy})` : ''} mock…
          </h2>
          <p className="text-sm text-zinc-400">
            Generating {activeContext.questionCount} {difficulty} questions strictly for {activeContext.label}.
          </p>
        </div>
      </div>
    );
  }

  if (result && activeContext) {
    const accuracy = Math.round((result.score / Math.max(result.total, 1)) * 100);

    const subjectStats = result.questions.reduce<Record<string, { correct: number; total: number }>>((acc, q, i) => {
      const subj = q.subject || activeContext.label || 'General';
      if (!acc[subj]) acc[subj] = { correct: 0, total: 0 };
      acc[subj].total += 1;
      if (result.userAnswers[i] === q.correctAnswer) acc[subj].correct += 1;
      return acc;
    }, {});

    const filteredItems = result.questions
      .map((q, idx) => ({ q, idx, userAns: result.userAnswers[idx] }))
      .filter(({ q, userAns }) => {
        if (reviewFilter === 'correct') return userAns === q.correctAnswer;
        if (reviewFilter === 'wrong') return userAns !== -1 && userAns !== q.correctAnswer;
        if (reviewFilter === 'skipped') return userAns === -1;
        return true;
      });

    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pb-20 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
          <button
            onClick={() => {
              setResult(null);
              setIsExamStarted(false);
              setActiveContext(null);
            }}
            className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 px-4 py-2 rounded-xl text-xs font-medium transition-all"
          >
            <ArrowLeft size={15} />
            <span>Back to {examConfig.shortName} Mocks</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigate(AppView.LEADERBOARD)}
              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-cyan-300 flex items-center gap-1.5 transition-all"
            >
              <Award size={14} />
              <span>View {examConfig.shortName} Rank</span>
            </button>
            <button
              onClick={retakeSamePaper}
              className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-white flex items-center gap-1.5 transition-all"
            >
              <RotateCcw size={14} />
              <span>Retry Paper</span>
            </button>
            <button
              onClick={() => launchMock(activeContext)}
              className="px-4 py-2 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-xs font-semibold text-slate-950 flex items-center gap-1.5 transition-all"
            >
              <Sparkles size={14} />
              <span>New Test</span>
            </button>
          </div>
        </div>

        {/* Score Summary Card */}
        <div className="bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-[#00d1ff] shrink-0">
                <Award size={32} />
              </div>
              <div>
                <p className="text-xs font-medium text-cyan-300">
                  {activeContext.examName}
                  {activeContext.academy ? ` · ${activeContext.academy}` : ''} · {activeContext.label}
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">
                  {accuracy >= 80 ? 'Strong performance!' : accuracy >= 50 ? 'Solid progress' : 'Good practice run'}
                </h2>
              </div>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-4xl font-bold text-white tabular-nums">{accuracy}%</p>
              <p className="text-xs text-zinc-400">Overall Accuracy</p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-4">
              <p className="text-xs text-zinc-400">Marks (Net)</p>
              <p className="text-2xl font-bold text-white mt-1 tabular-nums">
                {formatMark(result.marks)}/{formatMark(result.maxMarks)}
              </p>
            </div>
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/20 p-4">
              <p className="text-xs text-emerald-300">Correct</p>
              <p className="text-2xl font-bold text-emerald-300 mt-1 tabular-nums">{result.score}</p>
            </div>
            <div className="rounded-2xl bg-rose-500/10 border border-rose-400/20 p-4">
              <p className="text-xs text-rose-300">Wrong</p>
              <p className="text-2xl font-bold text-rose-300 mt-1 tabular-nums">{result.wrongCount}</p>
            </div>
            <div className="rounded-2xl bg-cyan-500/10 border border-cyan-400/20 p-4">
              <p className="text-xs text-cyan-300">Skipped</p>
              <p className="text-2xl font-bold text-cyan-300 mt-1 tabular-nums">{result.skippedCount}</p>
            </div>
          </div>

          {activeContext.negativeMark > 0 && (
            <p className="text-xs text-zinc-400 flex items-center gap-1.5">
              <Info size={13} className="text-cyan-400 shrink-0" />
              Scored with official marking: +{formatMark(activeContext.positiveMark)} correct, −{formatMark(activeContext.negativeMark)} incorrect.
            </p>
          )}

          {/* Subject Accuracy Bars */}
          <div className="pt-2 space-y-3">
            <h3 className="text-xs font-semibold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
              <BarChart3 size={14} className="text-[#00d1ff]" />
              <span>Section Breakdown</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {Object.entries(subjectStats).map(([subj, stat]) => {
                const pct = Math.round((stat.correct / Math.max(stat.total, 1)) * 100);
                return (
                  <div key={subj} className="rounded-xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-white">{subj}</span>
                      <span className="text-zinc-400 tabular-nums">
                        {stat.correct}/{stat.total} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          pct >= 75 ? 'bg-emerald-400' : pct >= 45 ? 'bg-[#00d1ff]' : 'bg-amber-400'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Review Filter */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-white">Detailed Answer Review</h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: `All (${result.total})` },
                { id: 'wrong', label: `Wrong (${result.wrongCount})` },
                { id: 'correct', label: `Correct (${result.score})` },
                { id: 'skipped', label: `Skipped (${result.skippedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setReviewFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  reviewFilter === tab.id
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'bg-white/[0.04] text-zinc-400 border border-white/10 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Questions Review */}
        <div className="space-y-4">
          {filteredItems.map(({ q, idx, userAns }) => {
            const isCorrect = userAns === q.correctAnswer;
            const isSkipped = userAns === -1;
            return (
              <div
                key={idx}
                className={`p-5 sm:p-6 rounded-2xl bg-[#070d18]/85 backdrop-blur-xl border-l-4 border border-white/10 ${
                  isCorrect ? 'border-l-emerald-400' : isSkipped ? 'border-l-zinc-500' : 'border-l-rose-400'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-medium text-zinc-400">
                    Q{idx + 1} • {q.subject || activeContext.label}
                  </span>
                  {isCorrect ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300">
                      <CheckCircle2 size={14} /> Correct
                    </span>
                  ) : isSkipped ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-400">
                      <MinusCircle size={14} /> Skipped
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-300">
                      <XCircle size={14} /> Incorrect
                    </span>
                  )}
                </div>
                <p className="text-white text-sm sm:text-base font-medium mb-4 leading-relaxed">{q.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
                  {q.options.map((opt, i) => {
                    const isRight = i === q.correctAnswer;
                    const isPick = i === userAns;
                    return (
                      <div
                        key={i}
                        className={`p-3 rounded-xl text-sm border flex items-start gap-2.5 ${
                          isRight
                            ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400/40'
                            : isPick
                            ? 'bg-rose-500/15 text-rose-200 border-rose-400/40'
                            : 'bg-white/[0.03] text-zinc-400 border-white/10'
                        }`}
                      >
                        <span className="font-semibold shrink-0">{String.fromCharCode(65 + i)}.</span>
                        <span>{opt}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="bg-cyan-500/10 p-3.5 rounded-xl border border-cyan-400/20">
                  <p className="text-xs font-semibold text-cyan-300 mb-1 flex items-center gap-1.5">
                    <GraduationCap size={13} /> Explanation
                  </p>
                  <p className="text-sm text-zinc-200 leading-relaxed">{q.explanation}</p>
                </div>
              </div>
            );
          })}
          {filteredItems.length === 0 && (
            <div className="text-center py-12 text-zinc-400 text-sm bg-[#070d18]/60 rounded-2xl border border-white/10">
              No questions match this filter.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (isExamStarted && activeContext) {
    const q = questions[currentIndex];
    const isLowTime = timeLeft <= 60;
    const isFlagged = flagged.includes(currentIndex);

    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 space-y-5">
        {/* Active Test Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 pl-14 lg:pl-4 bg-[#070d18]/85 backdrop-blur-xl rounded-2xl border border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-cyan-500/15 border border-cyan-400/25 rounded-xl flex items-center justify-center text-[#00d1ff] shrink-0">
              <GraduationCap size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-white text-sm sm:text-base truncate">
                {activeContext.examName}
                {activeContext.academy ? ` (${activeContext.academy})` : ''} — {activeContext.label}
              </h3>
              <p className="text-xs text-zinc-400">
                {answeredCount} of {questions.length} answered · +{formatMark(activeContext.positiveMark)} / −{formatMark(activeContext.negativeMark)}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono text-sm sm:text-base font-bold border ${
                isLowTime
                  ? 'bg-rose-500/15 border-rose-400/40 text-rose-300 animate-pulse'
                  : 'bg-white/[0.05] border-white/10 text-white'
              }`}
            >
              <Timer size={16} className={isLowTime ? 'text-rose-300' : 'text-[#00d1ff]'} />
              <span>{formatTime(timeLeft)}</span>
            </div>
            <button
              onClick={finishExam}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs sm:text-sm transition-all"
            >
              Submit
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Question Area */}
          <div className="lg:col-span-8 bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-5 sm:p-7 space-y-6">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                  Question {currentIndex + 1} / {questions.length}
                </span>
                <span className="text-xs text-zinc-400">{q?.subject || activeContext.label}</span>
              </div>
              <button
                onClick={() => toggleFlag(currentIndex)}
                className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-all ${
                  isFlagged
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                    : 'bg-white/[0.04] border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <Flag size={13} />
                <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
              </button>
            </div>

            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#00d1ff] rounded-full transition-all duration-300"
                style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
              />
            </div>

            <p className="text-base sm:text-lg font-medium text-white leading-relaxed">{q?.question}</p>

            <div className="space-y-3">
              {q?.options.map((option, idx) => {
                const selected = userAnswers[currentIndex] === idx;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      const next = [...userAnswers];
                      next[currentIndex] = idx;
                      setUserAnswers(next);
                    }}
                    className={`w-full p-4 rounded-2xl text-left transition-all border flex items-start gap-3 ${
                      selected
                        ? 'bg-cyan-500/20 border-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07] hover:border-white/20'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        selected ? 'bg-[#00d1ff] text-slate-950' : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="text-sm sm:text-base pt-0.5">{option}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <button
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => prev - 1)}
                className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-zinc-300 text-sm font-medium disabled:opacity-35 flex items-center gap-1.5 transition-all"
              >
                <ChevronLeft size={16} /> Previous
              </button>

              {userAnswers[currentIndex] !== -1 && (
                <button
                  onClick={() => {
                    const next = [...userAnswers];
                    next[currentIndex] = -1;
                    setUserAnswers(next);
                  }}
                  className="text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  Clear choice
                </button>
              )}

              {currentIndex === questions.length - 1 ? (
                <button
                  onClick={finishExam}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-semibold transition-all"
                >
                  Finish & Grade
                </button>
              ) : (
                <button
                  onClick={() => setCurrentIndex((prev) => prev + 1)}
                  className="px-6 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 text-sm font-semibold flex items-center gap-1.5 transition-all"
                >
                  Next <ChevronRight size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Question Palette */}
          <div className="lg:col-span-4 bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-5 space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Question Navigator</h4>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((_, i) => {
                const isCurrent = i === currentIndex;
                const isAnswered = userAnswers[i] !== -1;
                const isQFlagged = flagged.includes(i);
                return (
                  <button
                    key={i}
                    onClick={() => setCurrentIndex(i)}
                    className={`relative h-10 rounded-xl text-xs font-semibold border transition-all ${
                      isCurrent
                        ? 'bg-[#00d1ff] text-slate-950 border-cyan-300 scale-105'
                        : isAnswered
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                        : 'bg-white/[0.04] text-zinc-400 border-white/10 hover:text-white'
                    }`}
                  >
                    {i + 1}
                    {isQFlagged && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-[#070d18]" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-white/10 space-y-2 text-xs text-zinc-400">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400/60" /> Answered
                </span>
                <span className="text-white font-medium">{answeredCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-white/15" /> Remaining
                </span>
                <span className="text-white font-medium">{questions.length - answeredCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Flagged
                </span>
                <span className="text-white font-medium">{flagged.length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center gap-2 flex-wrap">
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
      </div>

      {/* Collapsible Global Exam Switcher */}
      {showExamSwitcher && onSelectExam && (
        <div className="bg-[#070d18]/90 backdrop-blur-xl border border-cyan-400/25 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-white">Switch Target Exam (updates all modules)</p>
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

      {/* Exam-Focused Hero Card */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-cyan-300 font-medium">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/25">
                <Shield size={13} /> {examConfig.category}
              </span>
              {examConfig.stageLabel && (
                <span className="text-zinc-400">{examConfig.stageLabel}</span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              {examConfig.name} Mock Exams
            </h1>
            <p className="text-sm sm:text-base text-zinc-400">
              Focused exclusively on {examConfig.name} — choose a subject-wise paper or take a combined mock aligned with your active syllabus.
            </p>
          </div>

          <button
            onClick={startCombinedMock}
            className="px-6 py-3.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/20 whitespace-nowrap transition-all shrink-0"
          >
            <Layers size={18} />
            <span>Start Combined Mock</span>
          </button>
        </div>

        {/* Academy Selector (shown dynamically for exams with academies, e.g., CDS IMA/INA/AFA/OTA) */}
        {examConfig.academies && examConfig.academies.length > 0 && (
          <div className="pt-4 border-t border-white/10 space-y-2.5">
            <p className="text-xs font-semibold text-zinc-300 uppercase tracking-wider">
              Select Academy / Track
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {examConfig.academies.map((ac) => {
                const isSelected = activeAcademy === ac.id;
                return (
                  <button
                    key={ac.id}
                    type="button"
                    onClick={() => onSelectExam?.(examConfig.name, ac.id)}
                    className={`p-3 rounded-xl text-left border transition-all ${
                      isSelected
                        ? 'bg-cyan-500/15 border-cyan-400/60 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'
                    }`}
                  >
                    <p className="text-sm font-bold">{ac.shortLabel}</p>
                    <p className="text-[11px] opacity-80 mt-0.5 line-clamp-2">
                      {ac.id === 'OTA' ? 'English + GK only' : 'English + GK + Maths'}
                    </p>
                  </button>
                );
              })}
            </div>
            {activeAcademy && examConfig.academies.find((a) => a.id === activeAcademy)?.note && (
              <p className="text-xs text-amber-300/90 flex items-center gap-1.5">
                <Info size={13} className="shrink-0" />
                {examConfig.academies.find((a) => a.id === activeAcademy)?.note}
              </p>
            )}
          </div>
        )}

        {/* Difficulty & Drill Size Controls */}
        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-zinc-400 inline-flex items-center gap-1.5 mr-1">
              <SlidersHorizontal size={13} className="text-[#00d1ff]" /> Difficulty:
            </span>
            {(['foundational', 'standard', 'challenging'] as DifficultyLevel[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setDifficulty(level)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-all ${
                  difficulty === level
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-zinc-400 mr-1">Subject Drill:</span>
            {([10, 15, 20] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDrillSize(n)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all tabular-nums ${
                  drillSize === n
                    ? 'bg-white text-slate-950 border-white font-semibold'
                    : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                {n} Qs
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {/* Section A: Official Exam Pattern Blueprint (transparent when verified) */}
      {examConfig.hasVerifiedPattern && availablePapers.some((p) => p.questions) && (
        <section className="bg-[#070d18]/75 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-white">
                Official Paper Blueprint — {examConfig.name}
                {activeAcademy ? ` (${activeAcademy})` : ''}
              </h2>
              {examConfig.markingNote && (
                <p className="text-xs text-zinc-400 mt-0.5">{examConfig.markingNote}</p>
              )}
            </div>
            {officialTotals && (
              <span className="text-xs font-medium text-cyan-300 tabular-nums">
                Total: {officialTotals.questions} Qs · {officialTotals.maxMarks} Marks · {formatDuration(officialTotals.durationMinutes)}
              </span>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-zinc-400">
                  <th className="px-6 py-3 font-medium">Paper / Subject</th>
                  <th className="px-6 py-3 font-medium">Questions</th>
                  <th className="px-6 py-3 font-medium">Max Marks</th>
                  <th className="px-6 py-3 font-medium">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {availablePapers.map((p) => (
                  <tr key={p.id} className="hover:bg-white/[0.02]">
                    <td className="px-6 py-3.5 text-white font-medium">{p.label}</td>
                    <td className="px-6 py-3.5 text-zinc-300 tabular-nums">
                      {p.questions ?? 'Varies'}
                    </td>
                    <td className="px-6 py-3.5 text-zinc-300 tabular-nums">
                      {p.maxMarks ?? 'Varies'}
                    </td>
                    <td className="px-6 py-3.5 text-zinc-300 tabular-nums">
                      {formatDuration(p.durationMinutes)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Section B: Subject-Wise Mock Tests */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-white flex items-center gap-2">
            <BookOpen size={17} className="text-[#00d1ff]" />
            <span>Subject-Wise Mock Tests</span>
          </h2>
          <span className="text-xs text-zinc-400">
            {availablePapers.length} {availablePapers.length === 1 ? 'paper' : 'papers'} for {examConfig.shortName}
            {activeAcademy ? ` (${activeAcademy})` : ''}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {availablePapers.map((paper) => {
            const scheme = getOfficialMarkScheme(paper);
            return (
              <div
                key={paper.id}
                className="bg-[#070d18]/75 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 rounded-2xl p-5 flex flex-col transition-all group"
              >
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="w-10 h-10 bg-cyan-500/10 border border-cyan-400/20 rounded-xl flex items-center justify-center text-[#00d1ff]">
                    <GraduationCap size={20} />
                  </div>
                  {paper.questions && paper.maxMarks ? (
                    <span className="text-[11px] font-medium text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 px-2.5 py-1 rounded-lg tabular-nums">
                      {paper.questions} Qs · {paper.maxMarks}M
                    </span>
                  ) : (
                    <span className="text-[11px] font-medium text-zinc-400 bg-white/[0.05] border border-white/10 px-2.5 py-1 rounded-lg">
                      {examConfig.shortName}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-semibold text-white mb-1">{paper.label}</h3>
                <p className="text-xs text-zinc-400 leading-relaxed mb-4 flex-1">
                  {paper.description}
                </p>

                <div className="text-[11px] text-zinc-500 flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/[0.06]">
                  <span>Official: {formatDuration(paper.durationMinutes)}</span>
                  <span>
                    +{formatMark(scheme.positive)} / −{formatMark(scheme.negative)}
                  </span>
                </div>

                <button
                  onClick={() => startSubjectMock(paper)}
                  className="w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-[#00d1ff] text-zinc-200 hover:text-slate-950 font-semibold text-xs border border-white/10 hover:border-cyan-300 transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Start {drillSize}-Q Practice</span>
                  <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section C: Full-Length Combined Mock */}
      <section className="bg-gradient-to-br from-cyan-500/10 via-[#070d18]/90 to-[#070d18]/90 backdrop-blur-xl border border-cyan-400/30 rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-cyan-300">
            <Layers size={15} />
            <span>Combined Assessment</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white">
            {examConfig.combinedMockLabel}
            {activeAcademy ? ` — ${activeAcademy}` : ''}
          </h2>
          <p className="text-sm text-zinc-300 leading-relaxed">
            {examConfig.combinedMockDescription}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {availablePapers.map((p) => (
              <span
                key={p.id}
                className="text-xs px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-zinc-200"
              >
                {p.shortLabel}
              </span>
            ))}
          </div>
        </div>

        <button
          onClick={startCombinedMock}
          className="px-7 py-3.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition-all shrink-0 whitespace-nowrap"
        >
          <span>Launch Combined Mock</span>
          <ChevronRight size={16} />
        </button>
      </section>
    </div>
  );
};

export default MockExams;
