import React from 'react';
import { Bell } from 'lucide-react';
import { User, AppView } from '../../types';

interface DashboardHeaderProps {
  user: User | null;
  selectedExam: string;
  dueFlashcards: number;
  streakDays: number;
  onNavigate: (view: AppView, params?: any) => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  user,
  selectedExam,
  dueFlashcards,
  streakDays,
  onNavigate,
}) => {
  const firstName =
    user && user.id !== 'guest' && user.name ? user.name.trim().split(/\s+/)[0] : '';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const contextParts: string[] = [];
  if (user && user.id !== 'guest') {
    if (user.course) contextParts.push(user.course);
    if (user.semester) contextParts.push(`Sem ${user.semester}`);
    if (!user.course && user.classLevel) contextParts.push(user.classLevel);
    if (user.institution || user.collegeName || user.schoolName) {
      contextParts.push((user.institution || user.collegeName || user.schoolName) as string);
    }
    if (contextParts.length === 0 && user.targetExam) contextParts.push(user.targetExam);
  }
  if (user?.dailyStudyTarget) {
    contextParts.push(`Daily goal: ${user.dailyStudyTarget}`);
  }
  if (streakDays > 0) {
    contextParts.push(`${streakDays}-day streak`);
  }

  const academicSubtitle =
    contextParts.length > 0
      ? contextParts.join(' · ')
      : selectedExam && selectedExam !== 'All Exams'
      ? `Focused on ${selectedExam} · Track sessions, mocks, and mastery in one workspace.`
      : 'Track study hours, mock scores, flashcards, and daily goals in one workspace.';

  return (
    <header className="dash-header flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/[0.08]">
      <div className="space-y-1.5 pl-12 lg:pl-0 min-w-0">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
          {firstName ? `${greeting}, ${firstName}` : 'Study Workspace'}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 truncate max-w-2xl">
          {academicSubtitle}
        </p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate(AppView.FLASHCARDS)}
          className="relative h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-zinc-200 hover:text-white text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00d1ff]/70"
          title={dueFlashcards > 0 ? `${dueFlashcards} flashcards due` : 'Review flashcards'}
          aria-label="Flashcard reminders"
        >
          <Bell size={15} />
          <span>Flashcards</span>
          {dueFlashcards > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-md bg-[#00d1ff] text-black text-[10px] font-bold tabular-nums flex items-center justify-center">
              {dueFlashcards > 99 ? '99+' : dueFlashcards}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
