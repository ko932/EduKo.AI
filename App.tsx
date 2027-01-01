import React, { useState, useEffect, lazy, Suspense } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
const KoAI = lazy(() => import('./components/KoAI'));
const ToolsArsenal = lazy(() => import('./components/ToolsArsenal'));
const Pricing = lazy(() => import('./components/Pricing'));
const LiveTutor = lazy(() => import('./components/LiveTutor'));
const StudyBattleRoom = lazy(() => import('./components/StudyBattleRoom'));
const MockExams = lazy(() => import('./components/MockExams'));
const Leaderboard = lazy(() => import('./components/Leaderboard'));
const Flashcards = lazy(() => import('./components/Flashcards'));
const TimetableGenerator = lazy(() => import('./components/TimetableGenerator'));
const ProgramEvaluator = lazy(() => import('./components/ProgramEvaluator'));
const AITutor = lazy(() => import('./components/AITutor'));
const FormCentral = lazy(() => import('./components/FormCentral'));
const SmartNotes = lazy(() => import('./components/SmartNotes'));
const CareerCompass = lazy(() => import('./components/CareerCompass'));
const Exams = lazy(() => import('./components/Exams'));
const FAQ = lazy(() => import('./components/FAQ'));
const Login = lazy(() => import('./components/Login'));
const Account = lazy(() => import('./components/Account'));
const VideoLecture = lazy(() => import('./components/VideoLecture'));
const Feedback = lazy(() => import('./components/Feedback'));
const Counselling = lazy(() => import('./components/Counselling'));
const ProjectBuilder = lazy(() => import('./components/AIProjectBuilder'));
const PYQArchive = lazy(() => import('./components/PYQArchive'));
const ExamCountdown = lazy(() => import('./components/ExamCountdown'));
const VideoAnalysis = lazy(() => import('./components/VideoAnalysis'));
const ImageStudio = lazy(() => import('./components/ImageStudio'));
const CampusPassPortal = lazy(() => import('./components/CampusPassPortal'));
const FounderConsoleGate = lazy(() => import('./components/FounderConsoleGate'));
const OnboardingWizard = lazy(() => import('./components/OnboardingWizard'));
import { AppView, ChatSession, User, AvatarConfig, AppTheme, ChatMessage, SavedMoment } from './types';
import { TUTOR_CONFIGS } from './constants';
import { Menu } from 'lucide-react';
import {
  subscribeToAuthChanges,
  getUserProfile,
  updateUserProfile,
  saveUserPreference,
  getUserPreference,
  createSavedMoment,
  listSavedMoments,
} from './services/authService';
import {
  listChatSessions,
  saveChatSession,
  recordMockAttempt,
  recordLeaderboardEntry,
  addStudyLog,
} from './services/studyDataService';
import { getDefaultAcademy } from './constants/examRegistry';

const DEFAULT_AVATAR_CONFIG: AvatarConfig = {
  style: 'anime',
  look: 'executive',
  voiceTone: 1.0,
  speed: 1.0,
  emotionLevel: 1.0,
  cameraAngle: 'mid',
  environment: 'minimal-focus',
  personality: 'Friendly',
  customInstructions: '',
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<AppView>(() =>
    typeof window !== 'undefined' && window.location.pathname === '/founder-console'
      ? AppView.FOUNDER_CONSOLE
      : typeof window !== 'undefined' && /[?&]stripe_(session|cancelled)=/.test(window.location.search)
      ? AppView.BILLING_CENTRE
      : AppView.HOME
  );
  const [previousView, setPreviousView] = useState<AppView>(AppView.HOME);
  const [viewParams, setViewParams] = useState<any>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [liveTutorId, setLiveTutorId] = useState<string>('ko');
  const [avatarConfig, setAvatarConfig] = useState<AvatarConfig>(() => {
    try {
      const saved = localStorage.getItem('eduko_avatar_config');
      return saved ? { ...DEFAULT_AVATAR_CONFIG, ...JSON.parse(saved) } : DEFAULT_AVATAR_CONFIG;
    } catch {
      return DEFAULT_AVATAR_CONFIG;
    }
  });
  const [appTheme, setAppTheme] = useState<AppTheme>(() => {
    try {
      const migrated = localStorage.getItem('eduko_theme_default_monochrome_v1');
      if (!migrated) {
        localStorage.setItem('eduko_theme_default_monochrome_v1', '1');
        localStorage.setItem('eduko_app_theme', 'obsidian');
        return 'obsidian';
      }
      const saved = localStorage.getItem('eduko_app_theme') as AppTheme | null;
      const valid: AppTheme[] = ['obsidian', 'dark', 'light'];
      return saved && valid.includes(saved) ? saved : 'obsidian';
    } catch {
      return 'obsidian';
    }
  });
  const [points, setPoints] = useState(4250);
  const [selectedExam, setSelectedExam] = useState<string>(() => {
    try {
      return localStorage.getItem('eduko_selected_exam') || 'JEE Main';
    } catch {
      return 'JEE Main';
    }
  });
  const [selectedAcademy, setSelectedAcademy] = useState<string | undefined>(() => {
    try {
      return localStorage.getItem('eduko_selected_academy') || undefined;
    } catch {
      return undefined;
    }
  });
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem('eduko_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [savedMoments, setSavedMoments] = useState<SavedMoment[]>([]);

  const handleSelectExam = (exam: string, academy?: string) => {
    const cleanExam = (exam || 'JEE Main').trim() || 'JEE Main';
    const nextAcademy = academy ?? getDefaultAcademy(cleanExam);
    setSelectedExam(cleanExam);
    setSelectedAcademy(nextAcademy);
    try {
      localStorage.setItem('eduko_selected_exam', cleanExam);
      if (nextAcademy) {
        localStorage.setItem('eduko_selected_academy', nextAcademy);
      } else {
        localStorage.removeItem('eduko_selected_academy');
      }
    } catch {}

    if (user && user.id !== 'guest') {
      const updatedUser: User = {
        ...user,
        targetExam: cleanExam,
        ...(nextAcademy ? { selectedAcademy: nextAcademy } : {}),
      };
      setUser(updatedUser);
      try {
        localStorage.setItem('eduko_user', JSON.stringify(updatedUser));
      } catch {}
      updateUserProfile(user.id, {
        targetExam: cleanExam,
        ...(nextAcademy ? { selectedAcademy: nextAcademy } : {}),
      }).catch((err) => {
        console.warn('Could not sync target exam to Firestore:', err);
      });
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges(async (firebaseUser) => {
      if (firebaseUser) {
        const profile = await getUserProfile(firebaseUser.uid);
        if (profile) {
          setUser(profile);
          if (profile.avatarConfig) setAvatarConfig((prev) => ({ ...prev, ...profile.avatarConfig }));
          if (profile.targetExam) {
            setSelectedExam(profile.targetExam);
            try {
              localStorage.setItem('eduko_selected_exam', profile.targetExam);
            } catch {}
            const resolvedAcademy = profile.selectedAcademy || getDefaultAcademy(profile.targetExam);
            setSelectedAcademy(resolvedAcademy);
            if (resolvedAcademy) {
              try {
                localStorage.setItem('eduko_selected_academy', resolvedAcademy);
              } catch {}
            }
          }
        }
        try {
          const pref = await getUserPreference(firebaseUser.uid);
          if (pref) {
            setAvatarConfig((prev) => ({
              ...prev,
              speed: pref.speechRate,
              personality: pref.personalityId,
              environment: pref.environment,
              style: pref.style,
              cameraAngle: pref.cameraAngle,
            }));
          }
          const [moments, chats] = await Promise.all([
            listSavedMoments(firebaseUser.uid),
            listChatSessions(firebaseUser.uid),
          ]);
          setSavedMoments(moments);
          setChatSessions(chats);
        } catch (err) {
          console.warn('Could not load saved user preferences/moments/chats:', err);
        }
      } else {
        setUser(null);
        setSavedMoments([]);
        listChatSessions('guest').then(setChatSessions).catch(() => {});
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const isDarkTheme = appTheme !== 'light';
    document.body.className = `theme-${appTheme}`;
    document.documentElement.setAttribute('data-theme', appTheme);
    document.documentElement.classList.toggle('dark', isDarkTheme);
    try {
      localStorage.setItem('eduko_app_theme', appTheme);
    } catch {}
  }, [appTheme]);

  const handleUpdateAvatar = (newConfig: AvatarConfig) => {
    setAvatarConfig(newConfig);
    localStorage.setItem('eduko_avatar_config', JSON.stringify(newConfig));
    if (user) {
      const updatedUser = { ...user, avatarConfig: newConfig };
      setUser(updatedUser);
      localStorage.setItem('eduko_user', JSON.stringify(updatedUser));
      saveUserPreference(user.id, newConfig).catch((err) => {
        console.warn('Could not sync preference to Firestore:', err);
      });
    }
  };

  const handleSaveMoment = async (title: string, content: string, tutorId?: string) => {
    const uid = user?.id || 'guest';
    const created = await createSavedMoment(uid, title, content, tutorId);
    setSavedMoments((prev) => [created, ...prev]);
  };

  const handleAddPoints = (amount: number) => {
    if (amount <= 0) return;
    if (user) {
      const nextPoints = (user.points || 0) + amount;
      const updated = { ...user, points: nextPoints };
      setUser(updated);
      localStorage.setItem('eduko_user', JSON.stringify(updated));
      updateUserProfile(user.id, { points: nextPoints }).catch(() => {});
    } else {
      setPoints((prev) => prev + amount);
    }
  };

  const handleUpdateSession = (id: string, messages: ChatMessage[], title?: string) => {
    const uid = user?.id || 'guest';
    setChatSessions((prev) => {
      const existing = prev.find((s) => s.id === id);
      let updatedSession: ChatSession;
      let nextList: ChatSession[];
      if (existing) {
        updatedSession = {
          ...existing,
          title: title || existing.title,
          messages,
          lastTimestamp: Date.now(),
        };
        nextList = prev.map((s) => (s.id === id ? updatedSession : s));
      } else {
        const type = id.startsWith('tutor_') ? 'tutor' : 'ko';
        const tutorId = type === 'tutor' ? id.split('_')[1] : undefined;
        updatedSession = {
          id,
          type,
          tutorId,
          title: title || 'New Interaction',
          messages,
          lastTimestamp: Date.now(),
          mode: 'chat',
        };
        nextList = [updatedSession, ...prev];
      }
      saveChatSession(uid, updatedSession).catch(() => {});
      return nextList;
    });
  };

  const navigateTo = (view: AppView, params?: any) => {
    if (view === AppView.LIVE_TUTOR) {
      if (currentView !== AppView.LIVE_TUTOR) setPreviousView(currentView);
      setLiveTutorId(params?.tutorId || 'ko');
    } else if (params?.goLive) {
      setPreviousView(currentView);
      setLiveTutorId(params?.tutorId || 'ko');
      setCurrentView(AppView.LIVE_TUTOR);
      setViewParams(params);
      if (window.innerWidth < 1024) setIsSidebarOpen(false);
      return;
    }

    setCurrentView(view);
    setViewParams(params);
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const openLiveSession = (tutorId?: string) => {
    if (currentView !== AppView.LIVE_TUTOR) setPreviousView(currentView);
    setLiveTutorId(tutorId || 'ko');
    setCurrentView(AppView.LIVE_TUTOR);
    if (window.innerWidth < 1024) setIsSidebarOpen(false);
  };

  const renderView = () => {
    switch (currentView) {
      case AppView.HOME:
        return (
          <Dashboard
            onNavigate={navigateTo}
            points={user?.points ?? points}
            selectedExam={selectedExam}
            selectedAcademy={selectedAcademy}
            user={user}
            onAddPoints={handleAddPoints}
            koLook={avatarConfig.look}
            appTheme={appTheme}
          />
        );
      case AppView.KO_AI:
        return (
          <KoAI
            onGoLive={() => openLiveSession(undefined)}
            session={chatSessions.find((s) => s.id === viewParams?.sessionId)}
            allSessions={chatSessions}
            onUpdateSession={handleUpdateSession}
            onNavigateSession={(id) => navigateTo(AppView.KO_AI, { sessionId: id })}
            isMainSidebarOpen={isSidebarOpen}
            onToggleMainSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            avatarConfig={avatarConfig}
            onUpdateAvatarConfig={handleUpdateAvatar}
            onNavigate={navigateTo}
            savedMoments={savedMoments}
            onSaveMoment={handleSaveMoment}
          />
        );
      case AppView.PYQ_ARCHIVE:
        return (
          <PYQArchive
            onNavigate={navigateTo}
            selectedExam={selectedExam}
            selectedAcademy={selectedAcademy}
            onSelectExam={handleSelectExam}
          />
        );
      case AppView.SMART_NOTES:
        return (
          <SmartNotes
            selectedExam={selectedExam}
            onNavigate={navigateTo}
            initialTopic={viewParams?.initialTopic}
            initialContext={viewParams?.initialContext}
          />
        );
      case AppView.AI_TUTOR: {
        const tutor = TUTOR_CONFIGS[viewParams?.tutorId];
        return tutor ? (
          <AITutor
            tutor={tutor}
            exam={selectedExam}
            onBack={() => navigateTo(AppView.TOOLS)}
            session={chatSessions.find((s) => s.id === viewParams?.sessionId)}
            allSessions={chatSessions}
            onUpdateSession={handleUpdateSession}
            onNavigateSession={(id) => navigateTo(AppView.AI_TUTOR, { tutorId: tutor.id, sessionId: id })}
            isMainSidebarOpen={isSidebarOpen}
            onToggleMainSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
            avatarConfig={avatarConfig}
            onUpdateAvatarConfig={handleUpdateAvatar}
            onNavigate={navigateTo}
            onGoLive={(id) => openLiveSession(id)}
            savedMoments={savedMoments}
            onSaveMoment={handleSaveMoment}
          />
        ) : (
          <ToolsArsenal onNavigate={navigateTo} selectedExam={selectedExam} />
        );
      }
      case AppView.LIVE_TUTOR:
        return (
          <LiveTutor
            onClose={() => navigateTo(previousView === AppView.LIVE_TUTOR ? AppView.HOME : previousView)}
            onSwitchToChat={(tid) =>
              tid && tid !== 'ko'
                ? navigateTo(AppView.AI_TUTOR, { tutorId: tid })
                : navigateTo(AppView.KO_AI)
            }
            onSelectTutor={(tid) => setLiveTutorId(tid)}
            onUpdateAvatarConfig={handleUpdateAvatar}
            selectedExam={selectedExam}
            avatarConfig={avatarConfig}
            tutorId={liveTutorId || viewParams?.tutorId || 'ko'}
          />
        );
      case AppView.STUDY_BATTLE:
        return <StudyBattleRoom avatarConfig={avatarConfig} onNavigate={navigateTo} selectedExam={selectedExam} />;
      case AppView.TOOLS:
        return <ToolsArsenal onNavigate={navigateTo} selectedExam={selectedExam} />;
      case AppView.FLASHCARDS:
        return (
          <Flashcards
            defaultExam={selectedExam}
            selectedAcademy={selectedAcademy}
            onSelectExam={handleSelectExam}
            userId={user?.id || 'guest'}
            onAddPoints={handleAddPoints}
            onNavigate={navigateTo}
          />
        );
      case AppView.MOCK_EXAMS:
        return (
          <MockExams
            onComplete={async (p, score, total, examType, subjectScores, meta) => {
              const uid = user?.id || 'guest';
              const attempt = await recordMockAttempt(
                uid,
                examType || selectedExam || 'Mock Exam',
                score,
                total,
                subjectScores || {},
                meta
              );
              await recordLeaderboardEntry(
                uid,
                user?.name || 'Guest Candidate',
                user?.avatar,
                attempt
              ).catch(() => {});
              await addStudyLog(
                uid,
                Math.max(5, total * 2),
                examType || selectedExam || 'Mock Exam',
                'mock'
              ).catch(() => {});

              if (user) {
                const didTop = total > 0 && score / total >= 0.8;
                const newPoints = (user.points || 0) + p;
                const newMockCount = (user.mockTestsCount || 0) + 1;
                const newToppedCount = (user.toppedCount || 0) + (didTop ? 1 : 0);

                const earnedBadges = [...(user.badges || ['active_warrior'])];
                if (newMockCount >= 1 && !earnedBadges.includes('mock_pioneer')) {
                  earnedBadges.push('mock_pioneer');
                }
                if (newToppedCount >= 1 && !earnedBadges.includes('topper_elixir')) {
                  earnedBadges.push('topper_elixir');
                }
                if (newPoints >= 4000 && !earnedBadges.includes('points_conqueror')) {
                  earnedBadges.push('points_conqueror');
                }

                const updatedUser = {
                  ...user,
                  points: newPoints,
                  mockTestsCount: newMockCount,
                  toppedCount: newToppedCount,
                  badges: earnedBadges,
                };
                setUser(updatedUser);
                localStorage.setItem('eduko_user', JSON.stringify(updatedUser));

                try {
                  await updateUserProfile(user.id, {
                    points: newPoints,
                    mockTestsCount: newMockCount,
                    toppedCount: newToppedCount,
                    badges: earnedBadges,
                  });
                } catch (err) {
                  console.error('Failed to update user profile in Firestore:', err);
                }
              } else {
                setPoints((prev) => prev + p);
              }
            }}
            defaultExam={selectedExam}
            selectedAcademy={selectedAcademy}
            onSelectExam={handleSelectExam}
            onNavigate={navigateTo}
          />
        );
      case AppView.LEADERBOARD:
        return (
          <Leaderboard
            onNavigate={navigateTo}
            user={user}
            selectedExam={selectedExam}
            selectedAcademy={selectedAcademy}
            onSelectExam={handleSelectExam}
          />
        );
      case AppView.TIMETABLE:
        return <TimetableGenerator defaultExam={selectedExam} onNavigate={navigateTo} />;
      case AppView.PROGRAM_EVALUATOR:
        return <ProgramEvaluator onNavigate={navigateTo} />;
      case AppView.FORM_CENTRAL:
        return <FormCentral onUpdateSession={() => {}} onNavigate={navigateTo} />;
      case AppView.CAREER:
        return <CareerCompass onNavigate={navigateTo} />;
      case AppView.EXAMS:
        return <Exams onNavigate={navigateTo} onSetSelectedExam={(e) => handleSelectExam(e)} />;
      case AppView.PRICING:
        return (
          <Pricing
            user={user}
            onNavigate={navigateTo}
            initialTab="plans"
            appTheme={appTheme}
          />
        );
      case AppView.BILLING_CENTRE:
        return (
          <Pricing
            user={user}
            onNavigate={navigateTo}
            initialTab="billing"
            appTheme={appTheme}
          />
        );
      case AppView.CAMPUS_PASS:
        return <CampusPassPortal user={user} onNavigate={navigateTo} />;
      case AppView.FOUNDER_CONSOLE:
        return <FounderConsoleGate user={user} onNavigate={navigateTo} />;
      case AppView.ONBOARDING:
        return (
          <OnboardingWizard
            existingUser={user}
            appTheme={appTheme}
            onBackToLogin={() => setCurrentView(AppView.LOGIN)}
            onComplete={(completedUser) => {
              setUser(completedUser);
              if (completedUser.targetExam) setSelectedExam(completedUser.targetExam);
              localStorage.setItem('eduko_user', JSON.stringify(completedUser));
              setCurrentView(AppView.HOME);
            }}
          />
        );
      case AppView.COUNSELLING:
        return <Counselling onNavigate={navigateTo} />;
      case AppView.FEEDBACK:
        return <Feedback onNavigate={navigateTo} />;
      case AppView.FAQ:
        return <FAQ onNavigate={navigateTo} />;
      case AppView.LOGIN:
        return (
          <Login
            appTheme={appTheme}
            onLogin={(u) => {
              setUser(u);
              if (u.targetExam) setSelectedExam(u.targetExam);
              localStorage.setItem('eduko_user', JSON.stringify(u));
              if (u.onboardingCompleted === false) {
                setCurrentView(AppView.ONBOARDING);
              } else {
                setCurrentView(AppView.HOME);
              }
            }}
            onNavigate={navigateTo}
          />
        );
      case AppView.ACCOUNT:
        return (
          <Account
            user={
              user || {
                id: 'guest',
                name: 'Warrior',
                email: 'guest@eduko.ai',
                avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=guest',
                grade: 'Guest',
                targetExam: selectedExam,
                points,
                joinedDate: 'Today',
              }
            }
            onLogout={() => {
              setUser(null);
              localStorage.removeItem('eduko_user');
            }}
            onNavigate={navigateTo}
            onUpdateUser={(u) => {
              setUser(u);
              if (u.targetExam) handleSelectExam(u.targetExam, u.selectedAcademy);
            }}
            appTheme={appTheme}
            setAppTheme={setAppTheme}
          />
        );
      case AppView.VIDEO_LECTURE:
        return <VideoLecture onNavigate={navigateTo} />;
      case AppView.VIDEO_ANALYSIS:
        return <VideoAnalysis onNavigate={navigateTo} />;
      case AppView.IMAGE_STUDIO:
        return <ImageStudio onNavigate={navigateTo} />;
      case AppView.AI_PROJECT_BUILDER:
        return <ProjectBuilder onNavigate={navigateTo} />;
      case AppView.EXAM_COUNTDOWN:
        return <ExamCountdown onNavigate={navigateTo} />;
        default:
        return (
          <Dashboard
            onNavigate={navigateTo}
            points={user?.points ?? points}
            selectedExam={selectedExam}
            selectedAcademy={selectedAcademy}
            user={user}
            onAddPoints={handleAddPoints}
            koLook={avatarConfig.look}
            appTheme={appTheme}
          />
        );
    }
  };

  return (
    <div className={`opening-reveal app-shell flex h-[100dvh] w-full max-w-full bg-[#080808] text-white overflow-hidden smooth-transition theme-${appTheme} relative`}>
      {/* Theme-aware atmospheric material background & uploaded tactile textures */}
      <div
        aria-hidden="true"
        className="app-ambient-layer pointer-events-none fixed inset-0 z-0 overflow-hidden"
      >
        <div className="ambient-texture-silk" />
        <div className="ambient-blob-a" />
        <div className="ambient-blob-b" />
        <div className="ambient-blob-c" />
      </div>
      <div
        aria-hidden="true"
        className="app-grain-overlay pointer-events-none fixed inset-0 z-[1]"
      />

      <Sidebar
        currentView={currentView}
        setView={navigateTo}
        isOpen={isSidebarOpen}
        setIsOpen={setIsSidebarOpen}
        selectedExam={selectedExam}
        setSelectedExam={(e) => handleSelectExam(e)}
        user={user}
        onLogout={() => {
          setUser(null);
          localStorage.removeItem('eduko_user');
        }}
      />

      {!isSidebarOpen && currentView !== AppView.LIVE_TUTOR && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="mobile-menu-btn fixed top-[max(0.625rem,env(safe-area-inset-top))] left-3 z-[210] w-10 h-10 bg-[#0d0d0d]/90 backdrop-blur-xl border border-white/15 text-zinc-100 rounded-xl flex items-center justify-center hover:border-white/30 transition-all shadow-xl"
          aria-label="Open menu"
        >
          <Menu size={18} />
        </button>
      )}

      <main className={`flex-1 h-full min-w-0 relative z-10 transition-all duration-300 ease-in-out ${isSidebarOpen && currentView !== AppView.LIVE_TUTOR ? 'lg:pl-64' : 'pl-0'}`}>
        <div
          className={`h-full overflow-y-auto overflow-x-hidden custom-scrollbar ${
            currentView === AppView.KO_AI ||
            currentView === AppView.AI_TUTOR ||
            currentView === AppView.STUDY_BATTLE ||
            currentView === AppView.LIVE_TUTOR
              ? 'p-0'
              : 'px-3.5 sm:px-6 lg:px-10 pt-[max(3.75rem,calc(env(safe-area-inset-top)+3.25rem))] lg:pt-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:pb-8'
          }`}
        >
          <Suspense fallback={<div role="status" className="p-6 text-sm text-zinc-400">Loading workspace…</div>}>
            {renderView()}
          </Suspense>
        </div>
      </main>
    </div>
  );
};

export default App;
