import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Layers,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Flame,
  Trophy,
  Zap,
  X,
  Play,
  Keyboard,
  Bookmark,
  Target,
} from 'lucide-react';
import { generateFlashcardsForTopic } from '../services/geminiService';
import {
  listFlashcards,
  saveFlashcardsBatch,
  reviewFlashcard,
  deleteFlashcard,
  toggleFlashcardBookmark,
  addStudyLog,
} from '../services/studyDataService';
import { AppView, FlashcardItem, StudyRating } from '../types';
import { INDIAN_EXAMS } from '../constants';
import {
  getDefaultAcademy,
  getExamConfig,
  getFlashcardPacksForAcademy,
  getSubjectsForAcademy,
  normalizeExamId,
} from '../constants/examRegistry';

interface FlashcardsProps {
  defaultExam?: string;
  selectedAcademy?: string;
  onSelectExam?: (exam: string, academy?: string) => void;
  userId?: string;
  onAddPoints?: (amount: number) => void;
  onNavigate: (view: AppView) => void;
}

const PACK_COLOR_MAP: Record<string, string> = {
  cyan: 'from-cyan-500/20 to-sky-500/10 border-cyan-400/30 hover:border-cyan-300',
  emerald: 'from-emerald-500/20 to-teal-500/10 border-emerald-400/30 hover:border-emerald-300',
  rose: 'from-rose-500/20 to-pink-500/10 border-rose-400/30 hover:border-rose-300',
  amber: 'from-amber-500/20 to-orange-500/10 border-amber-400/30 hover:border-amber-300',
  purple: 'from-violet-500/20 to-purple-500/10 border-violet-400/30 hover:border-violet-300',
  indigo: 'from-indigo-500/20 to-blue-500/10 border-indigo-400/30 hover:border-indigo-300',
  blue: 'from-blue-500/20 to-cyan-500/10 border-blue-400/30 hover:border-blue-300',
};

const RATING_OPTIONS: { id: StudyRating; label: string; keyHint: string; hint: string; cls: string }[] = [
  { id: 'again', label: 'Again', keyHint: '1', hint: '10m', cls: 'bg-rose-500/15 border-rose-400/40 text-rose-200 hover:bg-rose-500/25' },
  { id: 'hard', label: 'Hard', keyHint: '2', hint: '1–3d', cls: 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25' },
  { id: 'good', label: 'Good', keyHint: '3', hint: '1–6d', cls: 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25' },
  { id: 'easy', label: 'Easy', keyHint: '4', hint: '7d+', cls: 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:bg-emerald-500/25' },
];

const Flashcards: React.FC<FlashcardsProps> = ({
  defaultExam = 'JEE Main',
  selectedAcademy,
  onSelectExam,
  userId = 'guest',
  onAddPoints,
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

  const examPacks = useMemo(
    () => getFlashcardPacksForAcademy(examConfig, activeAcademy),
    [examConfig, activeAcademy]
  );

  const examSubjects = useMemo(
    () => getSubjectsForAcademy(examConfig, activeAcademy),
    [examConfig, activeAcademy]
  );

  const [step, setStep] = useState<'hub' | 'study' | 'complete'>('hub');
  const [savedCards, setSavedCards] = useState<FlashcardItem[]>([]);
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [showExamSwitcher, setShowExamSwitcher] = useState(false);

  const [studyQueue, setStudyQueue] = useState<FlashcardItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [rememberedCount, setRememberedCount] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);

  // Instant prompt creator
  const [quickTopic, setQuickTopic] = useState('');
  const [quickSubject, setQuickSubject] = useState('');
  const [quickNotes, setQuickNotes] = useState('');
  const [showNotesInput, setShowNotesInput] = useState(false);
  const [activeGenTopic, setActiveGenTopic] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Manual Card Modal
  const [showManual, setShowManual] = useState(false);
  const [manualFront, setManualFront] = useState('');
  const [manualBack, setManualBack] = useState('');
  const [manualSubject, setManualSubject] = useState('');
  const [manualDeck, setManualDeck] = useState('');

  // Keep subject defaults synced with the active exam
  useEffect(() => {
    setSubjectFilter('All');
    setOnlyBookmarked(false);
    setQuickSubject(examSubjects[0]?.label || 'General');
    setManualSubject(examSubjects[0]?.label || 'General');
    setManualDeck(`${examConfig.shortName} Revision`);
  }, [examConfig.id, activeAcademy, examSubjects]);

  useEffect(() => {
    let active = true;
    listFlashcards(userId).then((cards) => {
      if (active) setSavedCards(cards);
    });
    return () => {
      active = false;
    };
  }, [userId]);

  // Filter saved cards strictly to the active exam without ever deleting cards from other exams
  const examScopedCards = useMemo(() => {
    const allowedSubjects = new Set(examSubjects.map((s) => s.label.toLowerCase()));
    const examNameLower = examConfig.name.toLowerCase();
    const shortLower = examConfig.shortName.toLowerCase();

    return savedCards.filter((card) => {
      // Explicit examId metadata always wins
      if (card.examId) {
        if (normalizeExamId(card.examId) !== examConfig.id) return false;
      } else {
        // Backward-compatible legacy matching by examContext or subject
        const ctx = (card.examContext || '').toLowerCase();
        const subj = (card.subject || '').toLowerCase();
        const matchesExamContext =
          (ctx && (ctx.includes(examNameLower) || ctx.includes(shortLower))) || false;
        const matchesSubject = allowedSubjects.has(subj);
        if (!matchesExamContext && !matchesSubject) return false;
      }

      // Exclude Elementary Mathematics flashcards when CDS OTA is active
      if (
        examConfig.id === 'cds' &&
        activeAcademy === 'OTA' &&
        /elementary\s*math|mathematics/i.test(card.subject || '')
      ) {
        return false;
      }
      return true;
    });
  }, [savedCards, examConfig.id, examConfig.name, examConfig.shortName, examSubjects, activeAcademy]);

  const filteredCards = useMemo(() => {
    return examScopedCards.filter((c) => {
      const matchSubj =
        subjectFilter === 'All' || (c.subject || '').toLowerCase() === subjectFilter.toLowerCase();
      const matchBookmark = !onlyBookmarked || Boolean(c.bookmarked);
      return matchSubj && matchBookmark;
    });
  }, [examScopedCards, subjectFilter, onlyBookmarked]);

  const hiddenOtherExamCount = Math.max(0, savedCards.length - examScopedCards.length);

  const dueCards = useMemo(() => {
    const now = Date.now();
    return filteredCards.filter((c) => (c.dueAtMs || 0) <= now);
  }, [filteredCards]);

  const masteredCount = useMemo(() => {
    return examScopedCards.filter((c) => (c.repetitions || 0) >= 2).length;
  }, [examScopedCards]);

  const decks = useMemo(() => {
    const map = new Map<string, { total: number; due: number; mastered: number; subject: string; bookmarked: number }>();
    const now = Date.now();
    for (const c of filteredCards) {
      const entry = map.get(c.deck) || { total: 0, due: 0, mastered: 0, subject: c.subject, bookmarked: 0 };
      entry.total += 1;
      if ((c.dueAtMs || 0) <= now) entry.due += 1;
      if ((c.repetitions || 0) >= 2) entry.mastered += 1;
      if (c.bookmarked) entry.bookmarked += 1;
      map.set(c.deck, entry);
    }
    return Array.from(map.entries()).map(([name, info]) => ({ name, ...info }));
  }, [filteredCards]);

  const launchQueue = (queue: FlashcardItem[]) => {
    if (queue.length === 0) return;
    setStudyQueue(queue);
    setCurrentIndex(0);
    setIsFlipped(false);
    setReviewedCount(0);
    setRememberedCount(0);
    setComboStreak(0);
    setBestCombo(0);
    setStep('study');
  };

  const generateDeck = async (targetTopic: string, targetSubject?: string, extraNotes = '') => {
    const cleanTopic = targetTopic.trim();
    const subjectLabel = targetSubject || quickSubject || examSubjects[0]?.label || 'General';
    if (!cleanTopic) return;
    setActiveGenTopic(cleanTopic);
    setIsLoading(true);
    setError(null);
    try {
      const scopedExamLabel = activeAcademy ? `${examConfig.name} (${activeAcademy})` : examConfig.name;
      const generated = await generateFlashcardsForTopic(scopedExamLabel, subjectLabel, cleanTopic, extraNotes);
      if (!Array.isArray(generated) || generated.length === 0) {
        throw new Error('Could not generate flashcards for this topic. Try a more specific phrase.');
      }
      const created = await saveFlashcardsBatch(
        userId,
        generated.map((g) => ({
          deck: cleanTopic,
          subject: subjectLabel,
          examId: examConfig.id,
          topic: cleanTopic,
          front: g.front,
          back: g.back,
          examContext: g.examContext || `${examConfig.name} · ${subjectLabel}`,
        }))
      );
      setSavedCards((prev) => [...created, ...prev]);
      setQuickTopic('');
      setQuickNotes('');
      setShowNotesInput(false);
      launchQueue(created);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate deck. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddManualCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualFront.trim() || !manualBack.trim()) return;
    const subj = manualSubject.trim() || examSubjects[0]?.label || 'General';
    const created = await saveFlashcardsBatch(userId, [
      {
        deck: manualDeck.trim() || `${examConfig.shortName} Revision`,
        subject: subj,
        examId: examConfig.id,
        front: manualFront.trim(),
        back: manualBack.trim(),
        examContext: `${examConfig.name} · ${subj}`,
      },
    ]);
    setSavedCards((prev) => [...created, ...prev]);
    setManualFront('');
    setManualBack('');
    setShowManual(false);
    setNotice(`Card saved to your ${examConfig.shortName} deck.`);
    setTimeout(() => setNotice(null), 2500);
  };

  const handleToggleBookmark = async (card: FlashcardItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = await toggleFlashcardBookmark(userId, card);
    setSavedCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    setStudyQueue((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleRating = useCallback(
    async (rating: StudyRating) => {
      const card = studyQueue[currentIndex];
      if (!card) return;
      const updated = await reviewFlashcard(userId, card, rating);
      setSavedCards((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setReviewedCount((c) => c + 1);

      const nextRemembered = rating !== 'again' ? rememberedCount + 1 : rememberedCount;
      if (rating !== 'again') {
        setRememberedCount(nextRemembered);
        setComboStreak((prev) => {
          const next = prev + 1;
          setBestCombo((b) => Math.max(b, next));
          return next;
        });
      } else {
        setComboStreak(0);
      }

      if (currentIndex < studyQueue.length - 1) {
        setIsFlipped(false);
        setTimeout(() => setCurrentIndex((i) => i + 1), 120);
      } else {
        await addStudyLog(userId, Math.max(5, Math.round(studyQueue.length * 1.5)), card.subject, 'flashcards');
        onAddPoints?.(Math.max(10, nextRemembered * 5));
        setStep('complete');
      }
    },
    [studyQueue, currentIndex, userId, rememberedCount, onAddPoints]
  );

  // Keyboard shortcuts during study
  useEffect(() => {
    if (step !== 'study') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (isFlipped) {
        if (e.key === '1') handleRating('again');
        if (e.key === '2') handleRating('hard');
        if (e.key === '3') handleRating('good');
        if (e.key === '4') handleRating('easy');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [step, isFlipped, handleRating]);

  const handleDeleteDeck = async (deckName: string) => {
    const cardsInDeck = examScopedCards.filter((c) => c.deck === deckName);
    await Promise.all(cardsInDeck.map((c) => deleteFlashcard(userId, c.id)));
    const deletedIds = new Set(cardsInDeck.map((c) => c.id));
    setSavedCards((prev) => prev.filter((c) => !deletedIds.has(c.id)));
  };

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 flex flex-col items-center justify-center text-center space-y-5">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="w-20 h-20 rounded-full border-4 border-[#00d1ff] border-t-transparent animate-spin" />
          <Sparkles size={24} className="text-[#00d1ff] absolute" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-2xl font-bold text-white">Shuffling your {examConfig.shortName} deck…</h2>
          <p className="text-sm text-zinc-400">Creating 10 active-recall flashcards for “{activeGenTopic}”.</p>
        </div>
      </div>
    );
  }

  if (step === 'complete') {
    const pct = reviewedCount > 0 ? Math.round((rememberedCount / reviewedCount) * 100) : 0;
    const earnedXp = Math.max(10, rememberedCount * 5);
    return (
      <div className="max-w-lg mx-auto py-14 px-4">
        <div className="bg-[#070d18]/90 backdrop-blur-xl border border-white/10 rounded-3xl p-8 text-center space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center mx-auto text-emerald-300">
            <Trophy size={32} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {pct >= 80 ? 'Awesome recall!' : 'Session complete!'}
            </h2>
            <p className="text-sm text-zinc-400">
              Your {examConfig.shortName} review schedule updated automatically.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-white/[0.04] border border-white/10 rounded-2xl p-4">
              <p className="text-2xl font-bold text-white">{pct}%</p>
              <p className="text-[11px] text-zinc-400 mt-0.5">Accuracy</p>
            </div>
            <div className="bg-amber-500/10 border border-amber-400/20 rounded-2xl p-4">
              <p className="text-2xl font-bold text-amber-300">{bestCombo}x</p>
              <p className="text-[11px] text-amber-200/80 mt-0.5">Best Streak</p>
            </div>
            <div className="bg-cyan-500/10 border border-cyan-400/20 rounded-2xl p-4">
              <p className="text-2xl font-bold text-cyan-300">+{earnedXp}</p>
              <p className="text-[11px] text-cyan-200/80 mt-0.5">XP Earned</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              onClick={() => launchQueue(studyQueue)}
              className="flex-1 py-3 bg-white/[0.06] hover:bg-white/10 border border-white/10 text-white rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-all"
            >
              <RotateCcw size={15} /> Replay Deck
            </button>
            <button
              onClick={() => setStep('hub')}
              className="flex-1 py-3 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 rounded-xl text-sm font-semibold flex items-center justify-center gap-1.5 transition-all"
            >
              {examConfig.shortName} Decks <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'study') {
    const card = studyQueue[currentIndex];
    const progress = ((currentIndex + (isFlipped ? 0.5 : 0)) / Math.max(studyQueue.length, 1)) * 100;

    return (
      <div className="max-w-3xl mx-auto space-y-6 px-4 pb-16">
        <div className="flex items-center justify-between gap-3 pl-12 lg:pl-0">
          <button
            onClick={() => setStep('hub')}
            className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 px-3.5 py-2 rounded-xl"
          >
            <ArrowLeft size={14} /> Decks
          </button>

          <div className="flex items-center gap-2">
            {card && (
              <button
                onClick={(e) => handleToggleBookmark(card, e)}
                className={`inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-xl border transition-all ${
                  card.bookmarked
                    ? 'bg-amber-500/20 border-amber-400/40 text-amber-300'
                    : 'bg-[#0a101d]/80 border-white/10 text-zinc-400 hover:text-white'
                }`}
                aria-label="Bookmark card"
              >
                <Bookmark size={13} fill={card.bookmarked ? 'currentColor' : 'none'} />
              </button>
            )}
            {comboStreak > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300">
                <Flame size={13} fill="currentColor" /> {comboStreak} streak
              </span>
            )}
            <span className="text-xs font-semibold text-zinc-300 bg-[#0a101d]/80 border border-white/10 px-3 py-1.5 rounded-xl tabular-nums">
              {currentIndex + 1} / {studyQueue.length}
            </span>
          </div>
        </div>

        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#00d1ff] to-emerald-400 rounded-full transition-all duration-500"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>

        <div
          onClick={() => setIsFlipped((f) => !f)}
          className="cursor-pointer select-none"
          style={{ perspective: '1200px' }}
        >
          <div
            className="relative w-full min-h-[340px] sm:min-h-[380px] transition-transform duration-500"
            style={{
              transformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            }}
          >
            <div
              className="absolute inset-0 rounded-3xl p-7 sm:p-10 bg-gradient-to-br from-[#0d1a2e]/95 to-[#070d18]/95 backdrop-blur-xl border border-cyan-400/25 shadow-2xl flex flex-col justify-between"
              style={{ backfaceVisibility: 'hidden' }}
            >
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="px-2.5 py-1 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 font-medium shrink-0">
                  {examConfig.shortName} · Question
                </span>
                <span className="text-zinc-400 truncate">{card?.deck} • {card?.subject}</span>
              </div>

              <div className="my-6 text-center">
                <p className="text-xl sm:text-3xl font-semibold text-white leading-snug">
                  {card?.front}
                </p>
              </div>

              <p className="text-center text-xs text-zinc-400 flex items-center justify-center gap-1.5">
                <Zap size={13} className="text-[#00d1ff]" /> Tap card or press Space to flip
              </p>
            </div>

            <div
              className="absolute inset-0 rounded-3xl p-7 sm:p-10 bg-gradient-to-br from-[#0b2321]/95 to-[#071018]/95 backdrop-blur-xl border border-emerald-400/35 shadow-2xl flex flex-col justify-between"
              style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 font-medium">
                  Answer
                </span>
                <span className="text-zinc-400">{card?.subject}</span>
              </div>

              <div className="my-5 text-center space-y-4 overflow-y-auto max-h-[240px]">
                <p className="text-lg sm:text-2xl font-medium text-white leading-relaxed">
                  {card?.back}
                </p>
                {card?.examContext && (
                  <p className="text-xs sm:text-sm text-cyan-200 bg-cyan-500/10 border border-cyan-400/25 rounded-xl px-4 py-2.5 inline-block max-w-xl">
                    {card.examContext}
                  </p>
                )}
              </div>

              <p className="text-center text-xs text-emerald-300/80">
                How well did you know this?
              </p>
            </div>
          </div>
        </div>

        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-3 transition-all duration-300 ${
            isFlipped ? 'opacity-100 translate-y-0' : 'opacity-40 pointer-events-none translate-y-1'
          }`}
        >
          {RATING_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => handleRating(opt.id)}
              className={`py-3.5 px-3 rounded-2xl border text-center transition-all active:scale-95 ${opt.cls}`}
            >
              <p className="text-sm font-semibold">{opt.label}</p>
              <p className="text-[11px] opacity-80 mt-0.5">
                {opt.hint} · [{opt.keyHint}]
              </p>
            </button>
          ))}
        </div>

        <p className="hidden sm:flex items-center justify-center gap-1.5 text-[11px] text-zinc-500">
          <Keyboard size={12} /> Shortcuts: Space to flip • 1–4 to rate recall
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {onSelectExam && (
            <button
              type="button"
              onClick={() => setShowExamSwitcher((v) => !v)}
              className="flex items-center gap-2 text-xs font-medium text-cyan-300 bg-[#0a101d]/80 backdrop-blur-xl border border-cyan-400/30 hover:border-cyan-300 px-3.5 py-2 rounded-xl transition-all"
            >
              <Target size={14} />
              <span>
                {examConfig.shortName}
                {activeAcademy ? ` (${activeAcademy})` : ''}
              </span>
              <span className="text-zinc-400 text-[11px]">(Switch)</span>
            </button>
          )}
          <button
            onClick={() => setShowManual(true)}
            className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-all"
          >
            <Plus size={14} /> Add Card
          </button>
          {dueCards.length > 0 && (
            <button
              onClick={() => launchQueue(dueCards)}
              className="px-4 py-2 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition-all"
            >
              <Play size={13} fill="currentColor" /> Study Due ({dueCards.length})
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Global Exam Switcher */}
      {showExamSwitcher && onSelectExam && (
        <div className="bg-[#070d18]/90 backdrop-blur-xl border border-cyan-400/25 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-white">Switch Target Exam (syncs flashcards, mocks & leaderboard)</p>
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

      {/* Hero Instant Deck Creator */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
              {examConfig.shortName} Flashcards
            </h1>
            <p className="text-sm sm:text-base text-zinc-400">
              Active-recall decks strictly tailored for {examConfig.name}
              {activeAcademy ? ` (${activeAcademy})` : ''}. Cards from other exams stay safely stored.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-2xl bg-cyan-500/10 border border-cyan-400/20 px-4 py-3 text-center">
              <p className="text-xl font-bold text-cyan-300 tabular-nums">{dueCards.length}</p>
              <p className="text-[11px] text-zinc-400">Due Now</p>
            </div>
            <div className="rounded-2xl bg-emerald-500/10 border border-emerald-400/20 px-4 py-3 text-center">
              <p className="text-xl font-bold text-emerald-300 tabular-nums">{masteredCount}</p>
              <p className="text-[11px] text-zinc-400">Mastered</p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] border border-white/10 px-4 py-3 text-center">
              <p className="text-xl font-bold text-white tabular-nums">{decks.length}</p>
              <p className="text-[11px] text-zinc-400">Decks</p>
            </div>
          </div>
        </div>

        {/* Academy toggle when applicable */}
        {examConfig.academies && examConfig.academies.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap pt-1">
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
        )}

        {/* Single-line instant prompt bar with subject selector */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            generateDeck(quickTopic, quickSubject, quickNotes);
          }}
          className="space-y-2.5"
        >
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Sparkles className="absolute left-4 top-1/2 -translate-y-1/2 text-[#00d1ff]" size={18} />
              <input
                value={quickTopic}
                onChange={(e) => setQuickTopic(e.target.value)}
                placeholder={`Type any ${examConfig.shortName} topic (e.g. ${examPacks[0]?.topic || 'core formulas'})…`}
                className="w-full bg-white/[0.05] border border-white/15 focus:border-cyan-400/60 rounded-2xl py-3.5 pl-11 pr-4 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
              />
            </div>
            <select
              value={quickSubject}
              onChange={(e) => setQuickSubject(e.target.value)}
              className="bg-[#0a1220] border border-white/15 focus:border-cyan-400/60 rounded-2xl px-4 py-3.5 text-sm text-white outline-none sm:max-w-[200px]"
              aria-label="Flashcard subject"
            >
              {examSubjects.map((s) => (
                <option key={s.id} value={s.label}>
                  {s.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!quickTopic.trim()}
              className="px-6 py-3.5 rounded-2xl bg-[#00d1ff] hover:bg-cyan-300 disabled:bg-white/10 disabled:text-zinc-500 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-all"
            >
              <Zap size={16} /> Create Deck
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setShowNotesInput((v) => !v)}
              className="text-xs text-zinc-400 hover:text-cyan-300 transition-colors"
            >
              {showNotesInput ? '− Hide optional notes' : '+ Paste notes or formulas (optional)'}
            </button>
            {hiddenOtherExamCount > 0 && (
              <span className="text-[11px] text-zinc-500">
                {hiddenOtherExamCount} card{hiddenOtherExamCount === 1 ? '' : 's'} from other exams hidden safely
              </span>
            )}
          </div>

          {showNotesInput && (
            <textarea
              value={quickNotes}
              onChange={(e) => setQuickNotes(e.target.value)}
              placeholder="Paste formulas, definitions, or bullet points to include in this deck…"
              className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-2xl p-3.5 text-sm text-white placeholder-zinc-500 outline-none min-h-[84px]"
            />
          )}
        </form>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {/* Exam-Specific 1-Tap Study Packs */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Flame size={16} className="text-amber-400" />
            <span>
              {examConfig.shortName} Study Packs
              {activeAcademy ? ` (${activeAcademy})` : ''}
            </span>
          </h2>
          <span className="text-xs text-zinc-400">{examPacks.length} focused decks</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {examPacks.map((pack) => {
            const colorCls = PACK_COLOR_MAP[pack.color] || PACK_COLOR_MAP.cyan;
            return (
              <button
                key={pack.id}
                onClick={() => generateDeck(pack.topic, pack.subject)}
                className={`group text-left p-5 rounded-2xl bg-gradient-to-br border backdrop-blur-xl transition-all hover:-translate-y-0.5 ${colorCls}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-medium text-white/85 uppercase tracking-wider">
                    {pack.subject}
                  </span>
                  <Sparkles size={14} className="text-white/60 group-hover:text-white transition-colors" />
                </div>
                <p className="text-base font-bold text-white leading-snug">{pack.topic}</p>
                <p className="text-xs text-white/70 mt-1 line-clamp-2">{pack.description}</p>
                <p className="text-xs text-white/85 mt-2.5 flex items-center gap-1 font-medium">
                  Generate 10 flip cards <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Saved Decks for Active Exam */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Layers size={16} className="text-[#00d1ff]" />
            <span>Your {examConfig.shortName} Decks</span>
          </h2>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSubjectFilter('All')}
              className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                subjectFilter === 'All'
                  ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                  : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
              }`}
            >
              All
            </button>
            {examSubjects.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubjectFilter(s.label)}
                className={`px-3 py-1 rounded-lg text-xs font-medium border transition-all ${
                  subjectFilter === s.label
                    ? 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40'
                    : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setOnlyBookmarked((v) => !v)}
              className={`px-3 py-1 rounded-lg text-xs font-medium border inline-flex items-center gap-1 transition-all ${
                onlyBookmarked
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                  : 'bg-white/[0.03] text-zinc-400 border-white/10 hover:text-white'
              }`}
            >
              <Bookmark size={12} fill={onlyBookmarked ? 'currentColor' : 'none'} /> Saved
            </button>
          </div>
        </div>

        {decks.length === 0 ? (
          <div className="bg-[#070d18]/60 border border-dashed border-white/15 rounded-2xl p-8 text-center text-sm text-zinc-400">
            No {examConfig.shortName} decks yet{subjectFilter !== 'All' ? ` under ${subjectFilter}` : ''}. Tap any Study Pack above or type a topic to build your first deck!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {decks.map((d) => {
              const masteryPct = Math.round((d.mastered / Math.max(d.total, 1)) * 100);
              return (
                <div
                  key={d.name}
                  className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/35 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-base font-semibold text-white truncate">{d.name}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">
                          {d.subject} · {d.total} card{d.total === 1 ? '' : 's'}
                          {d.bookmarked > 0 ? ` · ${d.bookmarked} saved` : ''}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${
                          d.due > 0
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                            : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                        }`}
                      >
                        {d.due > 0 ? `${d.due} due` : 'Caught up'}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-[11px] text-zinc-400">
                        <span>Mastery</span>
                        <span className="text-zinc-200 font-medium">{masteryPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div className="h-full bg-emerald-400 rounded-full" style={{ width: `${masteryPct}%` }} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const deckCards = filteredCards.filter((c) => c.deck === d.name);
                        const dueInDeck = deckCards.filter((c) => (c.dueAtMs || 0) <= Date.now());
                        launchQueue(dueInDeck.length > 0 ? dueInDeck : deckCards);
                      }}
                      className="flex-1 py-2.5 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Play size={13} fill="currentColor" />
                      {d.due > 0 ? `Study ${d.due} Due` : 'Practice Deck'}
                    </button>
                    <button
                      onClick={() => handleDeleteDeck(d.name)}
                      className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 text-zinc-400 hover:text-rose-300 border border-white/10 transition-all"
                      title="Delete deck"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Manual Card Modal */}
      {showManual && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleAddManualCard}
            className="w-full max-w-md bg-[#0a1220] border border-white/15 rounded-3xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Add {examConfig.shortName} Card</h3>
              <button
                type="button"
                onClick={() => setShowManual(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                value={manualDeck}
                onChange={(e) => setManualDeck(e.target.value)}
                placeholder="Deck name"
                className="bg-white/[0.05] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400/60"
              />
              <select
                value={manualSubject}
                onChange={(e) => setManualSubject(e.target.value)}
                className="bg-[#070d18] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-cyan-400/60"
              >
                {examSubjects.map((s) => (
                  <option key={s.id} value={s.label}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <input
              value={manualFront}
              onChange={(e) => setManualFront(e.target.value)}
              placeholder="Front — Question or term"
              className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400/60"
              required
            />
            <textarea
              value={manualBack}
              onChange={(e) => setManualBack(e.target.value)}
              placeholder="Back — Answer or explanation"
              className="w-full bg-white/[0.05] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400/60 min-h-[96px]"
              required
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowManual(false)}
                className="px-4 py-2 text-sm text-zinc-400 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-sm rounded-xl"
              >
                Save Card
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Flashcards;
