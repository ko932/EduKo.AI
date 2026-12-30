import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  AppView,
  User,
  CustomExamTimer,
  StudyLog,
  MockAttempt,
  FlashcardItem,
  DailyMission,
  AvatarLook,
  AppTheme,
} from '../types';
import { DashboardHeader } from './dashboard/DashboardHeader';
import { FeatureCarousel } from './dashboard/FeatureCarousel';
import { QuickAccessTools } from './dashboard/QuickAccessTools';
import { FacultyGrid } from './dashboard/FacultyGrid';
import { WeeklyStudyChart } from './dashboard/WeeklyStudyChart';
import { AcademicPerformanceChart } from './dashboard/AcademicPerformanceChart';
import { KPIGrid } from './dashboard/KPIGrid';
import { TodaysMission } from './dashboard/TodaysMission';
import { UpcomingExamsList } from './dashboard/UpcomingExamsList';
import { SubjectProgressList } from './dashboard/SubjectProgressList';
import { LearningPipeline } from './dashboard/LearningPipeline';
import { FocusTimerWidget } from './dashboard/FocusTimerWidget';
import {
  listStudyLogs,
  addStudyLog,
  listMockAttempts,
  listFlashcards,
  listMissions,
  addMission,
  toggleMission,
  deleteMission,
  buildWeeklyStudySeries,
  computeStudyStreak,
  computeExamReadiness,
  filterAttemptsByExam,
} from '../services/studyDataService';
import { getExamConfig, normalizeExamId } from '../constants/examRegistry';
import { Timer, ArrowRight, Target } from 'lucide-react';

interface DashboardProps {
  onNavigate: (view: AppView, params?: any) => void;
  points: number;
  selectedExam?: string;
  selectedAcademy?: string;
  user?: User | null;
  onAddPoints?: (amount: number) => void;
  koLook?: AvatarLook;
  appTheme?: AppTheme;
}

const Dashboard: React.FC<DashboardProps> = ({
  onNavigate,
  selectedExam = 'JEE Main',
  selectedAcademy,
  user,
  onAddPoints,
  koLook,
  appTheme = 'obsidian',
}) => {
  const uid = user?.id || 'guest';

  const [studyLogs, setStudyLogs] = useState<StudyLog[]>([]);
  const [mockAttempts, setMockAttempts] = useState<MockAttempt[]>([]);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>([]);
  const [missions, setMissions] = useState<DailyMission[]>([]);
  const [pinnedTimer, setPinnedTimer] = useState<CustomExamTimer | null>(null);
  const [timeLeft, setTimeLeft] = useState({ d: '00', h: '00', m: '00', s: '00' });

  useEffect(() => {
    let active = true;
    Promise.all([
      listStudyLogs(uid),
      listMockAttempts(uid),
      listFlashcards(uid),
      listMissions(uid),
    ]).then(([logs, attempts, cards, msns]) => {
      if (!active) return;
      setStudyLogs(logs);
      setMockAttempts(attempts);
      setFlashcards(cards);
      setMissions(msns);
    });
    return () => {
      active = false;
    };
  }, [uid]);

  useEffect(() => {
    const saved = localStorage.getItem('eduko_timers');
    if (saved) {
      try {
        const timers: CustomExamTimer[] = JSON.parse(saved);
        const pinned = timers.find((t) => t.isPinned);
        if (pinned) setPinnedTimer(pinned);
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (!pinnedTimer) return;
    const interval = setInterval(() => {
      const diff = new Date(pinnedTimer.date).getTime() - Date.now();
      if (diff > 0) {
        setTimeLeft({
          d: Math.floor(diff / (1000 * 60 * 60 * 24)).toString().padStart(2, '0'),
          h: Math.floor((diff / (1000 * 60 * 60)) % 24).toString().padStart(2, '0'),
          m: Math.floor((diff / 1000 / 60) % 60).toString().padStart(2, '0'),
          s: Math.floor((diff / 1000) % 60).toString().padStart(2, '0'),
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [pinnedTimer]);

  const handleLogSession = useCallback(
    async (minutes: number, subject: string, source: 'focus' | 'manual') => {
      const created = await addStudyLog(uid, minutes, subject, source);
      setStudyLogs((prev) => [created, ...prev]);
      onAddPoints?.(Math.max(5, Math.round(minutes / 2)));
    },
    [uid, onAddPoints]
  );

  const handleAddMission = async (title: string, subject: string, minutes: number) => {
    const created = await addMission(uid, title, subject, minutes);
    setMissions((prev) => [created, ...prev]);
  };

  const handleToggleMission = async (mission: DailyMission) => {
    const updated = await toggleMission(uid, mission);
    setMissions((prev) => prev.map((m) => (m.id === mission.id ? updated : m)));
    if (updated.completed) onAddPoints?.(10);
  };

  const handleDeleteMission = async (id: string) => {
    await deleteMission(uid, id);
    setMissions((prev) => prev.filter((m) => m.id !== id));
  };

  const weeklyHours = useMemo(() => {
    const mins = buildWeeklyStudySeries(studyLogs, 0).reduce((s, d) => s + d.minutes, 0);
    return Math.round((mins / 60) * 10) / 10;
  }, [studyLogs]);

  const streakDays = useMemo(() => computeStudyStreak(studyLogs), [studyLogs]);

  const examConfig = useMemo(() => getExamConfig(selectedExam), [selectedExam]);
  const isAllExams = (selectedExam || '').toLowerCase() === 'all exams';

  const scopedAttempts = useMemo(
    () => (isAllExams ? mockAttempts : filterAttemptsByExam(mockAttempts, selectedExam)),
    [mockAttempts, selectedExam, isAllExams]
  );

  const scopedFlashcards = useMemo(() => {
    if (isAllExams) return flashcards;
    const targetId = normalizeExamId(selectedExam);
    return flashcards.filter((c) => {
      if (c.examId) return normalizeExamId(c.examId) === targetId;
      const ctx = (c.examContext || '').toLowerCase();
      return !ctx || ctx.includes(examConfig.name.toLowerCase()) || ctx.includes(examConfig.shortName.toLowerCase());
    });
  }, [flashcards, selectedExam, isAllExams, examConfig]);

  const dueFlashcards = useMemo(() => {
    const now = Date.now();
    return scopedFlashcards.filter((c) => (c.dueAtMs || 0) <= now).length;
  }, [scopedFlashcards]);

  const readinessScore = useMemo(
    () => computeExamReadiness(scopedAttempts, studyLogs, scopedFlashcards),
    [scopedAttempts, studyLogs, scopedFlashcards]
  );

  const examAvgAccuracy = useMemo(() => {
    if (scopedAttempts.length === 0) return 0;
    return Math.round(
      scopedAttempts.reduce((sum, a) => sum + (a.total > 0 ? (a.score / a.total) * 100 : 0), 0) /
        scopedAttempts.length
    );
  }, [scopedAttempts]);

  const completedTasks = useMemo(
    () => missions.filter((m) => m.completed).length,
    [missions]
  );

  const suggestedActivity = useMemo(() => {
    const exam = (user?.targetExam || selectedExam || '').toLowerCase();
    const goals = (user?.learningGoals || []).join(' ').toLowerCase();
    const course = (user?.course || '').toLowerCase();
    if (exam.includes('upsc') || exam.includes('civil') || exam.includes('ssc') || goals.includes('government')) {
      return {
        label: 'Past Papers & Smart Notes',
        desc: 'Review six years of solved question trends for your target exam.',
        view: AppView.PYQ_ARCHIVE,
        cta: 'Open Past Papers',
      };
    }
    if (course.includes('b.tech') || course.includes('bca') || course.includes('cs') || goals.includes('coding')) {
      return {
        label: 'AI Project Builder',
        desc: 'Build a portfolio project linked with GitHub & LinkedIn.',
        view: AppView.AI_PROJECT_BUILDER,
        cta: 'Launch Builder',
      };
    }
    if (user?.educationLevel === 'school' || exam.includes('board') || exam.includes('cbse')) {
      return {
        label: 'Active Flashcard Review',
        desc: dueFlashcards > 0 ? `${dueFlashcards} cards are ready for quick revision.` : 'Build visual revision cards from your chapters.',
        view: AppView.FLASHCARDS,
        cta: 'Start Revising',
      };
    }
    return {
      label: 'Timed Mock Exam',
      desc: `Practice under exam conditions tailored for ${user?.targetExam || selectedExam || 'your goal'}.`,
      view: AppView.MOCK_EXAMS,
      cta: 'Take a Mock',
    };
  }, [user, selectedExam, dueFlashcards]);

  const showPersonalizedStrip = Boolean(
    user &&
      user.id !== 'guest' &&
      ((user.learningGoals && user.learningGoals.length > 0) ||
        (user.preferredSubjects && user.preferredSubjects.length > 0) ||
        user.primaryGoal ||
        user.dailyStudyTarget)
  );

  return (
    <div className="space-y-8 pb-24 max-w-[1440px] mx-auto">
      {/* 1. Workspace Header */}
      <DashboardHeader
        user={user || null}
        selectedExam={selectedExam}
        dueFlashcards={dueFlashcards}
        streakDays={streakDays}
        onNavigate={onNavigate}
      />

      {/* 2. Cinematic Hero Spotlight */}
      <FeatureCarousel onNavigate={onNavigate} appTheme={appTheme} />

      {/* 3. Key Metrics Strip (Single-Elevation, scoped to active exam) */}
      <section className="space-y-3">
        {!isAllExams && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300">
              <Target size={14} className="text-[#00d1ff]" />
              <span>
                Active Focus: <strong className="text-white">{examConfig.name}</strong>
                {selectedAcademy ? ` (${selectedAcademy})` : ''}
              </span>
            </div>
            {scopedAttempts.length > 0 && (
              <span className="text-xs text-zinc-400 tabular-nums">
                {scopedAttempts.length} {examConfig.shortName} mock{scopedAttempts.length === 1 ? '' : 's'} · {examAvgAccuracy}% avg accuracy
              </span>
            )}
          </div>
        )}
        <KPIGrid
          readinessScore={readinessScore}
          weeklyHours={weeklyHours}
          streakDays={streakDays}
          completedTasks={completedTasks}
          totalTasks={missions.length}
          totalMocks={scopedAttempts.length}
        />
      </section>

      {/* Optional Personalized Next Step Strip */}
      {showPersonalizedStrip && (
        <section className="dash-surface rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <p className="text-xs font-medium text-[#00d1ff]">
              Personalized Focus
              {user?.educationLevel ? ` · ${user.educationLevel.charAt(0).toUpperCase() + user.educationLevel.slice(1)}` : ''}
            </p>
            <p className="text-sm text-zinc-200 leading-relaxed">
              {[
                user?.primaryGoal,
                ...(user?.preferredSubjects || []).slice(0, 4),
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigate(suggestedActivity.view)}
            className="shrink-0 h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white text-xs font-semibold inline-flex items-center justify-between lg:justify-end gap-3 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>{suggestedActivity.cta}</span>
            <ArrowRight size={15} className="text-[#00d1ff] shrink-0" />
          </button>
        </section>
      )}

      {/* Optional Pinned Exam Countdown */}
      {pinnedTimer && (
        <button
          type="button"
          onClick={() => onNavigate(AppView.EXAM_COUNTDOWN)}
          className="dash-surface dash-surface-hover w-full text-left p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#00d1ff]/12 text-[#00d1ff] rounded-xl flex items-center justify-center shrink-0">
              <Timer size={18} />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{pinnedTimer.name}</p>
              <p className="text-xs text-zinc-500">Pinned exam countdown</p>
            </div>
          </div>
          <div className="flex gap-6">
            {[
              { label: 'Days', val: timeLeft.d },
              { label: 'Hrs', val: timeLeft.h },
              { label: 'Min', val: timeLeft.m },
              { label: 'Sec', val: timeLeft.s },
            ].map((u) => (
              <div key={u.label} className="text-center">
                <p className="text-2xl font-semibold text-[#00d1ff] font-mono tabular-nums leading-none">
                  {u.val}
                </p>
                <p className="text-[11px] text-zinc-500 mt-1">{u.label}</p>
              </div>
            ))}
          </div>
        </button>
      )}

      {/* 4. Quick Launch Row */}
      <QuickAccessTools onNavigate={onNavigate} />

      {/* 5. AI Tutors Faculty Grid */}
      <section>
        <FacultyGrid onNavigate={onNavigate} koLook={koLook} />
      </section>

      {/* 6. Weekly Study Activity & Academic Performance Charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <WeeklyStudyChart
          logs={studyLogs}
          onQuickLog={(mins) => handleLogSession(mins, selectedExam, 'manual')}
        />
        <AcademicPerformanceChart attempts={scopedAttempts} onNavigate={onNavigate} />
      </section>

      {/* 7. Today's Mission | Upcoming Exams | Subject Progress */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <TodaysMission
          missions={missions}
          onAdd={handleAddMission}
          onToggle={handleToggleMission}
          onDelete={handleDeleteMission}
        />
        <UpcomingExamsList
          readinessScore={readinessScore}
          selectedExam={selectedExam}
          selectedAcademy={selectedAcademy}
        />
        <SubjectProgressList attempts={scopedAttempts} onNavigate={onNavigate} />
      </section>

      {/* 8. Learning Pipeline Kanban */}
      <section>
        <LearningPipeline selectedExam={selectedExam} selectedAcademy={selectedAcademy} />
      </section>

      {/* 9. Focus Timer */}
      <section>
        <FocusTimerWidget defaultSubject={selectedExam} onLogSession={handleLogSession} />
      </section>
    </div>
  );
};

export default Dashboard;
