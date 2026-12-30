import React from 'react';
import { INDIAN_EXAMS } from '../constants';
import { AppView, User } from '../types';
import {
  Home,
  Brain,
  BookOpen,
  Users,
  GraduationCap,
  Layers,
  Video,
  Wrench,
  Archive,
  Compass,
  FileText,
  Calendar,
  Hammer,
  Trophy,
  Sparkles,
  Settings,
  HelpCircle,
  PanelLeftClose,
  X,
  Target,
  CreditCard,
} from 'lucide-react';

interface SidebarProps {
  currentView: AppView;
  setView: (view: AppView, params?: any) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  selectedExam: string;
  setSelectedExam: (exam: string) => void;
  user: User | null;
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  setView,
  isOpen,
  setIsOpen,
  selectedExam,
  setSelectedExam,
  user,
}) => {
  const coreNav = [
    { id: AppView.HOME, label: 'Dashboard', icon: <Home size={16} /> },
    { id: AppView.KO_AI, label: 'Ko AI', icon: <Brain size={16} /> },
    { id: AppView.SMART_NOTES, label: 'Smart Notes', icon: <BookOpen size={16} /> },
    { id: AppView.STUDY_BATTLE, label: 'Study Room', icon: <Users size={16} /> },
    { id: AppView.MOCK_EXAMS, label: 'Mock Exams', icon: <GraduationCap size={16} /> },
    { id: AppView.FLASHCARDS, label: 'Flashcards', icon: <Layers size={16} /> },
    { id: AppView.VIDEO_LECTURE, label: 'AI Video Studio', icon: <Video size={16} /> },
  ];

  const toolsNav = [
    { id: AppView.TOOLS, label: 'Tools Arsenal', icon: <Wrench size={16} /> },
    { id: AppView.PYQ_ARCHIVE, label: 'Past Papers', icon: <Archive size={16} /> },
    { id: AppView.CAREER, label: 'Career Compass', icon: <Compass size={16} /> },
    { id: AppView.FORM_CENTRAL, label: 'Form Central', icon: <FileText size={16} /> },
    { id: AppView.TIMETABLE, label: 'Study Planner', icon: <Calendar size={16} /> },
    { id: AppView.AI_PROJECT_BUILDER, label: 'AI Project Builder', icon: <Hammer size={16} /> },
    { id: AppView.LEADERBOARD, label: 'Leaderboard', icon: <Trophy size={16} /> },
  ];

  const footerNav = [
    { id: AppView.PRICING, label: 'Plans & Pricing', icon: <Sparkles size={16} /> },
    { id: AppView.BILLING_CENTRE, label: 'My Billing', icon: <CreditCard size={16} /> },
    { id: AppView.CAMPUS_PASS, label: 'Campus Pass', icon: <GraduationCap size={16} /> },
    { id: AppView.ACCOUNT, label: 'Settings', icon: <Settings size={16} /> },
    { id: AppView.FAQ, label: 'FAQ', icon: <HelpCircle size={16} /> },
  ];

  const handleSelect = (id: AppView) => {
    setView(id);
    if (window.innerWidth < 1024) setIsOpen(false);
  };

  const renderNavItem = (item: { id: AppView; label: string; icon: React.ReactNode }) => {
    const isActive =
      currentView === item.id ||
      (item.id === AppView.KO_AI && currentView === AppView.AI_TUTOR);

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleSelect(item.id)}
        className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[12.5px] font-medium transition-all sidebar-item ${
          isActive
            ? 'bg-[#00d1ff]/12 border border-[#00d1ff]/45 text-[#00d1ff] shadow-[0_0_20px_rgba(0,209,255,0.12)] sidebar-item-active'
            : 'border border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.05]'
        }`}
      >
        <span className={isActive ? 'text-[#00d1ff]' : 'text-zinc-500'}>{item.icon}</span>
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-[190] bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-200 ${
          isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsOpen(false)}
      />

      <aside
        className={`fixed inset-y-0 left-0 z-[200] w-[82%] max-w-[270px] h-[100dvh] lg:w-64 bg-[#05080f]/88 backdrop-blur-2xl sidebar-container border-r border-white/10 transform transition-transform duration-200 ease-out flex flex-col top-0 shadow-2xl ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="pt-[max(1.25rem,env(safe-area-inset-top))] pb-4 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => handleSelect(AppView.HOME)}
            className="flex items-center gap-3 text-left group"
          >
            <div className="sidebar-brand-mark w-10 h-10 rounded-xl bg-[#00d1ff] flex items-center justify-center text-black font-black text-lg shadow-[0_0_22px_rgba(0,209,255,0.4)] group-hover:scale-105 transition-transform">
              E
            </div>
            <div className="min-w-0">
              <p className="sidebar-brand-name text-[15px] font-bold tracking-tight text-[#00d1ff] leading-none">
                eduko.ai
              </p>
              <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-zinc-500 mt-1 leading-none">
                Academic Platform
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-2 text-zinc-500 hover:text-white rounded-xl hover:bg-white/[0.06] border border-transparent hover:border-white/10 transition-all"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={16} className="hidden lg:block" />
            <X size={16} className="lg:hidden" />
          </button>
        </div>

        {/* Active Exam Selector */}
        <div className="px-4 pb-4">
          <div className="sidebar-exam-box relative flex items-center bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 focus-within:border-[#00d1ff]/50 transition-colors">
            <Target size={14} className="sidebar-exam-icon text-[#00d1ff] shrink-0 mr-2" />
            <select
              value={selectedExam}
              onChange={(e) => setSelectedExam(e.target.value)}
              className="w-full bg-transparent text-zinc-100 text-xs font-semibold outline-none cursor-pointer truncate"
              aria-label="Target Exam"
            >
              <option value="All Exams" className="bg-[#090d16] text-white">All Exams</option>
              {INDIAN_EXAMS.map((exam) => (
                <option key={exam} value={exam} className="bg-[#090d16] text-white">
                  {exam}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-5 custom-scrollbar pb-4">
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1.5">
              Core Center
            </p>
            {coreNav.map(renderNavItem)}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-500 mb-1.5">
              Tools Arsenal
            </p>
            {toolsNav.map(renderNavItem)}
          </div>

          <div className="space-y-1 pt-3 border-t border-white/10">
            {footerNav.map(renderNavItem)}
          </div>
        </nav>

        {/* User Footer */}
        <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-white/10">
          {user ? (
            <button
              type="button"
              onClick={() => handleSelect(AppView.ACCOUNT)}
              className="sidebar-user-card w-full flex items-center gap-3 p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 transition-all text-left"
            >
              <img
                src={user.avatar}
                className="w-9 h-9 rounded-lg object-cover border border-white/15 shrink-0"
                alt={user.name}
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-white truncate">{user.name}</p>
                <p className="text-[10px] uppercase tracking-wider text-zinc-400 truncate mt-0.5">
                  {user.targetExam || selectedExam}
                </p>
              </div>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleSelect(AppView.LOGIN)}
              className="sidebar-cta-btn w-full py-2.5 bg-[#00d1ff] hover:bg-cyan-300 text-zinc-950 rounded-xl text-xs font-bold transition-colors shadow-lg shadow-cyan-500/20"
            >
              Sign in to sync
            </button>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
