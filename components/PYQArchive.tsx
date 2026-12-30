import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Globe,
  ChevronRight,
  ChevronLeft,
  BarChart3,
  Play,
  Loader2,
  Target,
  Shield,
  ArrowLeft,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Award,
  Landmark,
  Briefcase,
  Banknote,
  ListTree,
  Sparkles,
  Timer,
  Archive,
  Info,
} from 'lucide-react';
import { analyzePYQPaper, generatePYQSimulation } from '../services/geminiService';
import { PYQAnalysisData, MockQuestion, ExamResult, AppView } from '../types';
import {
  getDefaultAcademy,
  getExamConfig,
  getOfficialMarkScheme,
  getPYQPapersForAcademy,
  getPapersForAcademy,
} from '../constants/examRegistry';

interface PYQArchiveProps {
  onNavigate: (view: AppView, params?: any) => void;
  selectedExam?: string;
  selectedAcademy?: string;
  onSelectExam?: (exam: string, academy?: string) => void;
}

const CATEGORIES = {
  engineering: {
    label: 'Engineering',
    icon: <Globe size={22} />,
    exams: ['JEE Main', 'JEE Advanced', 'BITSAT', 'GATE'],
  },
  medical: {
    label: 'Medical',
    icon: <Target size={22} />,
    exams: ['NEET UG', 'NEET PG', 'AIIMS (NEET)'],
  },
  defence: {
    label: 'Defence',
    icon: <Shield size={22} />,
    exams: ['NDA', 'CDS', 'AFCAT'],
  },
  government: {
    label: 'Government & Banking',
    icon: <Landmark size={22} />,
    exams: ['UPSC CSE (IAS/IPS)', 'SSC CGL', 'SSC CHSL', 'IBPS PO', 'SBI PO', 'RBI Grade B', 'RRB NTPC'],
  },
  commerce: {
    label: 'Management, Law & UG',
    icon: <Briefcase size={22} />,
    exams: ['CAT', 'CLAT', 'CUET', 'UGC NET'],
  },
  scholarships: {
    label: 'Scholarships',
    icon: <Banknote size={22} />,
    exams: ['NTSE', 'KVPY'],
  },
};

const YEARS = ['2026', '2025', '2024', '2023', '2022', '2021'];

const formatMark = (n: number): string =>
  Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/\.?0+$/, '');

const PYQArchive: React.FC<PYQArchiveProps> = ({
  onNavigate,
  selectedExam: globalExam = 'JEE Main',
  selectedAcademy,
  onSelectExam,
}) => {
  // Default directly to the student's active exam papers!
  const [view, setView] = useState<'categories' | 'exams' | 'papers' | 'years' | 'analysis' | 'simulation' | 'result'>('papers');
  const [selectedCategory, setSelectedCategory] = useState<keyof typeof CATEGORIES | null>(null);
  const [localExam, setLocalExam] = useState<string>(globalExam);
  const [selectedPaper, setSelectedPaper] = useState<string>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [yearFilter, setYearFilter] = useState<string>('All');

  const [isLoading, setIsLoading] = useState(false);
  const [loadingMsg, setLoadingMsg] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<PYQAnalysisData | null>(null);
  const [simulationQuestions, setSimulationQuestions] = useState<MockQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [timeLeft, setTimeLeft] = useState(0);
  const [examResult, setExamResult] = useState<ExamResult | null>(null);
  const finishRef = useRef<() => void>(() => {});

  // Keep PYQ Archive synced when the student changes exam globally
  useEffect(() => {
    setLocalExam(globalExam);
    setSelectedPaper('');
    setSelectedYear('');
    setAnalysis(null);
    setError(null);
    setView((prev) => (prev === 'simulation' || prev === 'result' ? prev : 'papers'));
  }, [globalExam]);

  const examConfig = useMemo(() => getExamConfig(localExam), [localExam]);

  const activeAcademy = useMemo(() => {
    if (!examConfig.academies || examConfig.academies.length === 0) return undefined;
    if (selectedAcademy && examConfig.academies.some((a) => a.id === selectedAcademy)) {
      return selectedAcademy;
    }
    return getDefaultAcademy(examConfig.name);
  }, [examConfig, selectedAcademy]);

  const availablePYQPapers = useMemo(
    () => getPYQPapersForAcademy(examConfig, activeAcademy),
    [examConfig, activeAcademy]
  );

  const activePaperScheme = useMemo(() => {
    const papers = getPapersForAcademy(examConfig, activeAcademy);
    const match =
      papers.find((p) => p.subjectId === selectedSubjectId) || papers[0];
    return match ? getOfficialMarkScheme(match) : { positive: 1, negative: 0 };
  }, [examConfig, activeAcademy, selectedSubjectId]);

  const finishSimulation = () => {
    const pos = activePaperScheme.positive;
    const neg = activePaperScheme.negative;
    const rawScore = userAnswers.reduce((acc, ans, idx) => {
      if (ans === simulationQuestions[idx]?.correctAnswer) return acc + pos;
      if (ans !== -1) return acc - neg;
      return acc;
    }, 0);
    const maxScore = Math.round(simulationQuestions.length * pos * 100) / 100;
    const roundedScore = Math.round(rawScore * 100) / 100;
    setExamResult({
      score: roundedScore,
      total: maxScore,
      breakdown: {},
      questions: simulationQuestions,
      userAnswers,
    });
    setView('result');
  };

  finishRef.current = finishSimulation;

  useEffect(() => {
    if (view !== 'simulation' || simulationQuestions.length === 0) return;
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
  }, [view, simulationQuestions.length]);

  const handleAnalyze = async (year: string) => {
    setIsLoading(true);
    setLoadingMsg(`Analyzing ${examConfig.name} — ${selectedPaper} (${year})…`);
    setError(null);
    setSelectedYear(year);
    try {
      const scopedExam = activeAcademy ? `${examConfig.name} (${activeAcademy})` : examConfig.name;
      const data = await analyzePYQPaper(scopedExam, selectedPaper, year);
      if (!data || !Array.isArray(data.topicWeightage)) {
        throw new Error('Could not load paper analysis.');
      }
      setAnalysis(data);
      setView('analysis');
    } catch (e: any) {
      setError(e?.message || 'Failed to analyze previous year paper.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartSimulation = async (year: string) => {
    setIsLoading(true);
    setLoadingMsg(`Building ${examConfig.name} (${year}) timed simulation…`);
    setError(null);
    setSelectedYear(year);
    try {
      const qs = await generatePYQSimulation(examConfig.name, selectedPaper, year, activeAcademy);
      if (!Array.isArray(qs) || qs.length === 0) {
        throw new Error('No practice questions generated for this paper.');
      }
      setSimulationQuestions(qs);
      setUserAnswers(new Array(qs.length).fill(-1));
      setTimeLeft(qs.length * 90);
      setCurrentIndex(0);
      setView('simulation');
    } catch (e: any) {
      setError(e?.message || 'Failed to generate simulated paper.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    setError(null);
    if (view === 'categories' || view === 'papers') {
      onNavigate(AppView.HOME);
      return;
    }
    if (view === 'result' || view === 'analysis' || view === 'simulation') setView('years');
    else if (view === 'years') setView('papers');
    else if (view === 'exams') setView('categories');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 flex flex-col items-center justify-center text-center space-y-5">
        <Loader2 className="w-16 h-16 text-[#00d1ff] animate-spin" />
        <div className="space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-white">{loadingMsg}</h2>
          <p className="text-sm text-zinc-400">Preparing official-pattern insights and practice questions.</p>
        </div>
      </div>
    );
  }

  const displayedYears = yearFilter === 'All' ? YEARS : YEARS.filter((y) => y === yearFilter);

  const breadcrumbs = [
    ...(view === 'categories' || view === 'exams'
      ? [{ label: 'All Categories', active: view === 'categories' }]
      : []),
    ...(selectedCategory && view === 'exams'
      ? [{ label: CATEGORIES[selectedCategory].label, active: true }]
      : []),
    ...(view !== 'categories' && view !== 'exams'
      ? [{ label: examConfig.name + (activeAcademy ? ` (${activeAcademy})` : ''), active: view === 'papers' }]
      : []),
    ...(selectedPaper && ['years', 'analysis', 'simulation', 'result'].includes(view)
      ? [{ label: selectedPaper, active: view === 'years' }]
      : []),
  ];

  return (
    <div className="max-w-6xl mx-auto pb-24 px-4 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} /> {view === 'categories' || view === 'papers' ? 'Back to Dashboard' : 'Back'}
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {view !== 'categories' && view !== 'exams' && (
            <button
              type="button"
              onClick={() => setView('categories')}
              className="text-xs font-medium text-cyan-300 bg-[#0a101d]/80 backdrop-blur-xl border border-cyan-400/30 hover:border-cyan-300 px-3.5 py-2 rounded-xl transition-all"
            >
              Browse Other Exams
            </button>
          )}
          <span className="text-xs font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 px-3.5 py-2 rounded-xl inline-flex items-center gap-1.5">
            <Archive size={13} /> 2021–2026
          </span>
        </div>
      </div>

      {/* Header Card */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
          {breadcrumbs.map((b, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight size={12} className="opacity-50" />}
              <span className={b.active ? 'text-cyan-300 font-medium' : ''}>{b.label}</span>
            </React.Fragment>
          ))}
        </div>
        <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
          {view === 'categories' || view === 'exams'
            ? 'Past Year Papers'
            : `${examConfig.shortName} Past Papers`}
        </h1>
        <p className="text-sm sm:text-base text-zinc-400">
          {view === 'categories' || view === 'exams'
            ? 'Browse 6 years of topic weightage reports and simulated practice papers across every exam.'
            : `Organized by subject and year (2021–2026) strictly for ${examConfig.name}${activeAcademy ? ` (${activeAcademy})` : ''}.`}
        </p>

        {/* Academy toggle for multi-academy exams (e.g. CDS IMA/INA/AFA vs OTA) */}
        {examConfig.academies && examConfig.academies.length > 0 && view === 'papers' && (
          <div className="pt-2 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-zinc-400 mr-1">Academy:</span>
              {examConfig.academies.map((ac) => (
                <button
                  key={ac.id}
                  type="button"
                  onClick={() => onSelectExam?.(examConfig.name, ac.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                    activeAcademy === ac.id
                      ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50'
                      : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
                  }`}
                >
                  {ac.shortLabel}
                </button>
              ))}
            </div>
            {activeAcademy === 'OTA' && (
              <p className="text-xs text-amber-300/90 flex items-center gap-1.5">
                <Info size={13} className="shrink-0" />
                Elementary Mathematics is hidden for OTA because OTA only requires English & General Knowledge.
              </p>
            )}
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl flex items-center gap-3 text-red-200 text-sm">
          <AlertCircle size={18} className="text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {view === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(CATEGORIES).map(([key, cat]) => (
            <button
              key={key}
              onClick={() => {
                setSelectedCategory(key as keyof typeof CATEGORIES);
                setView('exams');
              }}
              className="text-left bg-[#070d18]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 hover:border-cyan-400/50 transition-all group flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center text-[#00d1ff] shrink-0">
                {cat.icon}
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {cat.label}
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {cat.exams.length} exams • 6 years each
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {view === 'exams' && selectedCategory && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CATEGORIES[selectedCategory].exams.map((examName) => {
            const cfg = getExamConfig(examName);
            const paperCount = getPYQPapersForAcademy(cfg, getDefaultAcademy(examName)).length;
            return (
              <button
                key={examName}
                onClick={() => {
                  setLocalExam(examName);
                  onSelectExam?.(examName, getDefaultAcademy(examName));
                  setView('papers');
                }}
                className="text-left bg-[#070d18]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 hover:border-cyan-400/50 transition-all group flex items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 truncate">{examName}</h3>
                  <p className="text-xs text-zinc-400">
                    {paperCount} paper{paperCount === 1 ? '' : 's'} • 2021–2026
                  </p>
                </div>
                <ChevronRight size={18} className="text-zinc-500 group-hover:text-[#00d1ff] shrink-0" />
              </button>
            );
          })}
        </div>
      )}

      {view === 'papers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {availablePYQPapers.map((paper) => (
            <button
              key={paper.id}
              onClick={() => {
                setSelectedPaper(paper.name);
                setSelectedSubjectId(paper.subjectId);
                setYearFilter('All');
                setView('years');
              }}
              className="text-left bg-[#070d18]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 hover:border-cyan-400/50 transition-all group space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-400/20 flex items-center justify-center text-[#00d1ff]">
                  <ListTree size={20} />
                </div>
                <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/25">
                  {paper.paperType}
                </span>
              </div>
              <div>
                <h3 className="text-base font-bold text-white group-hover:text-cyan-300">{paper.name}</h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Weightage & AI-simulated practice (2021–2026)
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {view === 'years' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['All', ...YEARS].map((y) => (
              <button
                key={y}
                type="button"
                onClick={() => setYearFilter(y)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-all ${
                  yearFilter === y
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                {y === 'All' ? 'All Years' : y}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {displayedYears.map((year) => (
              <div
                key={year}
                className="bg-[#070d18]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 hover:border-cyan-400/40 transition-all space-y-5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-white tabular-nums">{year}</span>
                  {year === '2026' && (
                    <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-400/35">
                      Latest Pattern
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-400 truncate">
                  {examConfig.name}{activeAcademy ? ` (${activeAcademy})` : ''} • {selectedPaper}
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => handleAnalyze(year)}
                    className="py-2.5 bg-white/[0.06] hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <BarChart3 size={14} className="text-[#00d1ff]" /> Weightage
                  </button>
                  <button
                    onClick={() => handleStartSimulation(year)}
                    className="py-2.5 bg-[#00d1ff] hover:bg-cyan-300 rounded-xl text-xs font-semibold text-slate-950 flex items-center justify-center gap-1.5 transition-all"
                  >
                    <Play size={14} fill="currentColor" /> Practice
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-zinc-500 flex items-center gap-1.5">
            <Info size={12} className="shrink-0" />
            Practice tests are AI-generated pattern simulations modeled on {examConfig.name} — verify final notifications with the official conducting body.
          </p>
        </div>
      )}

      {view === 'analysis' && analysis && (
        <div className="space-y-6">
          <div className="bg-[#070d18]/85 backdrop-blur-xl p-6 rounded-3xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-medium text-cyan-300">Paper Weightage Report</span>
              <h2 className="text-xl sm:text-2xl font-bold text-white mt-0.5">
                {examConfig.name}{activeAcademy ? ` (${activeAcademy})` : ''} — {selectedPaper} ({selectedYear})
              </h2>
            </div>
            <button
              onClick={() => handleStartSimulation(selectedYear)}
              className="px-5 py-3 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 shrink-0"
            >
              <Play size={14} fill="currentColor" /> Start {selectedYear} Practice Test
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#070d18]/85 border border-white/10 rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <BarChart3 size={16} className="text-[#00d1ff]" /> Topic Weightage
              </h3>
              <div className="space-y-3.5">
                {analysis.topicWeightage.map((item, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-200 font-medium">{item.topic}</span>
                      <span className="text-cyan-300 font-semibold tabular-nums">{item.percentage}%</span>
                    </div>
                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#00d1ff] to-emerald-400 rounded-full"
                        style={{ width: `${Math.min(100, item.percentage)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="bg-[#070d18]/85 border border-white/10 rounded-3xl p-6 space-y-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Target size={16} className="text-amber-400" /> Difficulty Mix
                </h3>
                <div className="grid grid-cols-3 gap-2.5 text-center">
                  <div className="p-3 bg-emerald-500/10 border border-emerald-400/20 rounded-xl">
                    <p className="text-lg font-bold text-emerald-300 tabular-nums">{analysis.difficultyDistribution?.easy ?? 30}%</p>
                    <p className="text-[11px] text-zinc-400">Easy</p>
                  </div>
                  <div className="p-3 bg-amber-500/10 border border-amber-400/20 rounded-xl">
                    <p className="text-lg font-bold text-amber-300 tabular-nums">{analysis.difficultyDistribution?.moderate ?? 45}%</p>
                    <p className="text-[11px] text-zinc-400">Moderate</p>
                  </div>
                  <div className="p-3 bg-rose-500/10 border border-rose-400/20 rounded-xl">
                    <p className="text-lg font-bold text-rose-300 tabular-nums">{analysis.difficultyDistribution?.hard ?? 25}%</p>
                    <p className="text-[11px] text-zinc-400">Hard</p>
                  </div>
                </div>
              </div>

              <div className="bg-[#070d18]/85 border border-white/10 rounded-3xl p-6 space-y-3">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <TrendingUp size={16} className="text-purple-400" /> Rising Topics
                </h3>
                <div className="flex flex-wrap gap-2">
                  {(analysis.emergingTopics || []).map((topic, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 bg-purple-500/15 border border-purple-400/25 rounded-full text-xs text-purple-200"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-[#070d18]/85 border border-white/10 rounded-3xl p-6 space-y-3">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Sparkles size={16} className="text-[#00d1ff]" /> Repeated Patterns
              </h3>
              <ul className="space-y-2">
                {(analysis.patterns || []).map((pat, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                    <CheckCircle2 size={15} className="text-cyan-400 shrink-0 mt-0.5" />
                    <span>{pat}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-emerald-500/10 border border-emerald-400/25 rounded-3xl p-6 space-y-2">
              <h3 className="text-sm font-semibold text-emerald-300">Prep Strategy</h3>
              <p className="text-sm text-zinc-100 leading-relaxed">{analysis.strategy}</p>
            </div>
          </div>
        </div>
      )}

      {view === 'simulation' && simulationQuestions.length > 0 && (
        <div className="max-w-4xl mx-auto space-y-5">
          <div className="flex flex-wrap items-center justify-between p-4 bg-[#070d18]/85 backdrop-blur-xl rounded-2xl border border-white/10 gap-3">
            <div>
              <h3 className="text-base font-bold text-white">
                {examConfig.name}{activeAcademy ? ` (${activeAcademy})` : ''} — {selectedPaper} ({selectedYear})
              </h3>
              <p className="text-xs text-cyan-300">Question {currentIndex + 1} of {simulationQuestions.length}</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 bg-rose-500/15 rounded-xl border border-rose-400/35 font-mono text-base font-bold text-rose-300">
              <Timer size={16} /> {formatTimer(timeLeft)}
            </div>
          </div>

          <div className="bg-[#070d18]/85 backdrop-blur-xl p-6 sm:p-8 rounded-3xl border border-white/10 space-y-6">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>{simulationQuestions[currentIndex]?.subject}</span>
              <span>+{formatMark(activePaperScheme.positive)} Correct / −{formatMark(activePaperScheme.negative)} Wrong</span>
            </div>
            <p className="text-base sm:text-lg font-medium text-white leading-relaxed">
              {simulationQuestions[currentIndex]?.question}
            </p>
            <div className="space-y-3">
              {simulationQuestions[currentIndex]?.options.map((opt, i) => {
                const selected = userAnswers[currentIndex] === i;
                return (
                  <button
                    key={i}
                    onClick={() => {
                      const next = [...userAnswers];
                      next[currentIndex] = i;
                      setUserAnswers(next);
                    }}
                    className={`w-full p-4 rounded-2xl text-left transition-all border text-sm flex items-start gap-3 ${
                      selected
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                        selected ? 'bg-[#00d1ff] text-slate-950' : 'bg-white/10 text-zinc-300'
                      }`}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="pt-0.5">{opt}</span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-white/10 gap-3">
              <button
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((prev) => prev - 1)}
                className="px-4 py-2.5 bg-white/[0.06] rounded-xl text-xs font-semibold text-zinc-300 hover:text-white disabled:opacity-35 flex items-center gap-1"
              >
                <ChevronLeft size={15} /> Previous
              </button>
              {currentIndex === simulationQuestions.length - 1 ? (
                <button
                  onClick={finishSimulation}
                  className="px-6 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold rounded-xl text-xs"
                >
                  Submit Paper
                </button>
              ) : (
                <button
                  onClick={() => setCurrentIndex((prev) => prev + 1)}
                  className="px-6 py-2.5 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold rounded-xl text-xs flex items-center gap-1"
                >
                  Next <ChevronRight size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {view === 'result' && examResult && (
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="bg-[#070d18]/85 backdrop-blur-xl p-8 rounded-3xl border border-white/10 text-center space-y-5">
            <div className="w-14 h-14 bg-cyan-500/15 border border-cyan-400/25 rounded-2xl flex items-center justify-center mx-auto text-[#00d1ff]">
              <Award size={28} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Practice Paper Complete</h2>
              <p className="text-sm text-zinc-400 mt-1">
                {examConfig.name}{activeAcademy ? ` (${activeAcademy})` : ''} — {selectedPaper} ({selectedYear})
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 max-w-md mx-auto">
              <div className="p-4 bg-white/[0.04] rounded-2xl border border-white/10">
                <p className="text-2xl font-bold text-white tabular-nums">
                  {formatMark(examResult.score)}/{formatMark(examResult.total)}
                </p>
                <p className="text-[11px] text-zinc-400">Marks</p>
              </div>
              <div className="p-4 bg-cyan-500/10 rounded-2xl border border-cyan-400/20">
                <p className="text-2xl font-bold text-cyan-300 tabular-nums">
                  {Math.max(0, Math.round((examResult.score / Math.max(examResult.total, 1)) * 100))}%
                </p>
                <p className="text-[11px] text-zinc-400">Score %</p>
              </div>
              <div className="p-4 bg-emerald-500/10 rounded-2xl border border-emerald-400/20">
                <p className="text-2xl font-bold text-emerald-300 tabular-nums">
                  {examResult.questions.filter((q, i) => examResult.userAnswers[i] === q.correctAnswer).length}/{examResult.questions.length}
                </p>
                <p className="text-[11px] text-zinc-400">Correct</p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {examResult.questions.map((q, idx) => {
              const isCorrect = examResult.userAnswers[idx] === q.correctAnswer;
              return (
                <div
                  key={idx}
                  className={`p-5 rounded-2xl bg-[#070d18]/85 border border-white/10 border-l-4 ${
                    isCorrect ? 'border-l-emerald-400' : 'border-l-rose-400'
                  }`}
                >
                  <p className="font-medium text-white text-sm mb-2">
                    Q{idx + 1}. {q.question}
                  </p>
                  <p className="text-xs text-emerald-300 font-medium mb-1">
                    Correct: {q.options[q.correctAnswer]}
                  </p>
                  <p className="text-xs text-zinc-400 leading-relaxed">{q.explanation}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default PYQArchive;
