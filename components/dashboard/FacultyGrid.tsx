import React from 'react';
import { AppView, AvatarLook } from '../../types';
import { resolveKoLook } from '../../constants/koLooks';
import KoAvatarImage from '../KoAvatarImage';
import {
  Zap,
  Beaker,
  Calculator,
  Code,
  Activity,
  Languages,
  History,
  Brain,
  ArrowRight,
  Radio,
} from 'lucide-react';

interface FacultyGridProps {
  onNavigate: (view: AppView, params?: any) => void;
  koLook?: AvatarLook;
}

export const FacultyGrid: React.FC<FacultyGridProps> = ({ onNavigate, koLook }) => {
  const activeKoLook = resolveKoLook(koLook);
  const facultyList = [
    {
      id: 'ko',
      name: 'Ko AI',
      subject: 'Lead Tutor',
      desc: 'All-round guide & doubt solver',
      icon: <Brain size={17} className="text-[#00d1ff]" />,
      isKo: true,
      accent: 'text-[#00d1ff]',
    },
    {
      id: 'ohm',
      name: 'Mr. Ohm',
      subject: 'Physics',
      desc: 'Mechanics, circuits & optics',
      icon: <Zap size={17} className="text-amber-300" />,
      accent: 'text-amber-300',
    },
    {
      id: 'bondz',
      name: 'Mr. Bondz',
      subject: 'Chemistry',
      desc: 'Organic, inorganic & physical',
      icon: <Beaker size={17} className="text-emerald-300" />,
      accent: 'text-emerald-300',
    },
    {
      id: 'vasu',
      name: 'Mr. Vasu',
      subject: 'Mathematics',
      desc: 'Calculus, algebra & proofs',
      icon: <Calculator size={17} className="text-sky-300" />,
      accent: 'text-sky-300',
    },
    {
      id: 'sanjivani',
      name: 'Miss Sanjivani',
      subject: 'Biology',
      desc: 'Anatomy, genetics & NEET',
      icon: <Activity size={17} className="text-rose-300" />,
      accent: 'text-rose-300',
    },
    {
      id: 'kiki',
      name: 'Miss Kiki',
      subject: 'English',
      desc: 'Grammar, logic & literature',
      icon: <Languages size={17} className="text-purple-300" />,
      accent: 'text-purple-300',
    },
    {
      id: 'beth',
      name: 'Miss Beth',
      subject: 'History & Polity',
      desc: 'World history & Indian civics',
      icon: <History size={17} className="text-amber-200" />,
      accent: 'text-amber-200',
    },
    {
      id: 'aryan',
      name: 'Mr. Aryan',
      subject: 'Computer Science',
      desc: 'DSA, systems & web dev',
      icon: <Code size={17} className="text-indigo-300" />,
      accent: 'text-indigo-300',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            AI Subject Mentors
          </h2>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            One-on-one chat or live voice tutoring across every core subject
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate(AppView.AI_TUTOR)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00d1ff] hover:text-cyan-300 transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <span>Explore all faculty</span>
          <ArrowRight size={14} />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {facultyList.map((fac) => (
          <div
            key={fac.id}
            onClick={() =>
              fac.isKo
                ? onNavigate(AppView.KO_AI)
                : onNavigate(AppView.AI_TUTOR, { tutorId: fac.id })
            }
            className="dash-surface dash-surface-hover group rounded-2xl p-5 flex flex-col justify-between gap-4 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-3">
              {fac.isKo ? (
                <div className="w-11 h-11 rounded-xl overflow-hidden border border-[#00d1ff]/40 shrink-0 bg-white">
                  <KoAvatarImage look={activeKoLook} variant="avatar" alt="Ko AI" />
                </div>
              ) : (
                <div className="w-10 h-10 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                  {fac.icon}
                </div>
              )}
              <span className={`text-xs font-medium ${fac.accent}`}>{fac.subject}</span>
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white group-hover:text-[#00d1ff] transition-colors">
                {fac.name}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed">{fac.desc}</p>
            </div>

            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
              <span className="text-xs text-zinc-500 group-hover:text-zinc-300 transition-colors">
                Open chat
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate(AppView.LIVE_TUTOR, { tutorId: fac.id });
                }}
                className="px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-[#00d1ff]/15 border border-white/10 hover:border-[#00d1ff]/40 text-xs font-medium text-zinc-300 hover:text-[#00d1ff] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                title={`Go Live with ${fac.name}`}
              >
                <Radio size={12} />
                <span>Go Live</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
