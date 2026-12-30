import React from 'react';
import { AppView } from '../../types';
import {
  Users,
  BookOpen,
  GraduationCap,
  Layers,
  Video,
  Wrench,
  ArrowUpRight,
} from 'lucide-react';

interface QuickAccessToolsProps {
  onNavigate: (view: AppView, params?: any) => void;
}

export const QuickAccessTools: React.FC<QuickAccessToolsProps> = ({ onNavigate }) => {
  const tools = [
    {
      id: 'smart_notes',
      title: 'Smart Notes',
      desc: 'Notes & mind maps',
      icon: <BookOpen size={17} className="text-sky-300" />,
      view: AppView.SMART_NOTES,
    },
    {
      id: 'study_room',
      title: 'Study Room',
      desc: 'Live shared board',
      icon: <Users size={17} className="text-emerald-300" />,
      view: AppView.STUDY_BATTLE,
    },
    {
      id: 'mock_exams',
      title: 'Mock Exams',
      desc: 'Timed test papers',
      icon: <GraduationCap size={17} className="text-amber-300" />,
      view: AppView.MOCK_EXAMS,
    },
    {
      id: 'flashcards',
      title: 'Flashcards',
      desc: 'Active recall decks',
      icon: <Layers size={17} className="text-[#00d1ff]" />,
      view: AppView.FLASHCARDS,
    },
    {
      id: 'video_studio',
      title: 'Video Studio',
      desc: 'Visual explanations',
      icon: <Video size={17} className="text-rose-300" />,
      view: AppView.VIDEO_LECTURE,
    },
    {
      id: 'tools_arsenal',
      title: 'All Tools',
      desc: 'Full study suite',
      icon: <Wrench size={17} className="text-zinc-300" />,
      view: AppView.TOOLS,
    },
  ];

  return (
    <section className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-base sm:text-lg font-semibold tracking-tight text-white">
          Quick Launch
        </h2>
        <span className="text-xs text-zinc-500">Jump into any tool</span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => onNavigate(t.view)}
            className="dash-surface dash-surface-hover text-left p-4 rounded-2xl flex flex-col gap-3.5 group cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-zinc-200">{t.icon}</span>
              <ArrowUpRight
                size={15}
                className="text-zinc-600 group-hover:text-[#00d1ff] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{t.title}</p>
              <p className="text-xs text-zinc-500 truncate mt-0.5">{t.desc}</p>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
