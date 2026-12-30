
import React from 'react';
import { TOOLS_LIST, TUTOR_CONFIGS } from '../constants';
import * as Icons from 'lucide-react';
import { AppView } from '../types';

interface ToolsArsenalProps {
  onNavigate: (view: AppView, params?: any) => void;
  selectedExam: string;
}

const ToolsArsenal: React.FC<ToolsArsenalProps> = ({ onNavigate, selectedExam }) => {
  return (
    <div className="space-y-12 pb-20 animate-in fade-in duration-700 pt-6">
      <div className="max-w-7xl mx-auto px-2">
        <button 
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-400 hover:text-[#00d1ff] transition-all text-xs font-black uppercase tracking-wider group bg-zinc-900/80 px-4 py-2 rounded-xl border border-zinc-800"
        >
          <Icons.ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
          <span>Back to Dashboard</span>
        </button>
      </div>

      <header className="text-center max-w-2xl mx-auto space-y-4">
        <div className="w-16 h-16 bg-cyan-600/10 text-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-cyan-500/20 shadow-xl">
           <Icons.Wrench size={32} />
        </div>
        <h1 className="text-5xl font-black uppercase tracking-tighter italic glow-blue leading-tight">Study Arsenal</h1>
        <p className="text-zinc-500 text-lg font-medium">Your integrated digital lab for academic firepower and domain mastery.</p>
      </header>

      {/* AI Tutor Faculty Section */}
      <section className="space-y-8">
        <div className="flex items-center gap-3 px-2">
           <Icons.Bot className="text-[#00d1ff]" size={24} />
           <h2 className="text-2xl font-black uppercase italic tracking-tighter">AI Tutor Faculty</h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
           {Object.values(TUTOR_CONFIGS).map((tutor) => (
             <div 
               key={tutor.id}
               onClick={() => onNavigate(AppView.AI_TUTOR, { tutorId: tutor.id })}
               className="card-glass p-8 rounded-[3rem] border border-zinc-900 hover:border-[#00d1ff]/50 transition-all group cursor-pointer flex flex-col items-center gap-6 shadow-2xl relative overflow-hidden"
             >
               <div className="w-16 h-16 rounded-[1.5rem] bg-[#0d0d0d] border border-zinc-800 flex items-center justify-center text-zinc-600 group-hover:text-[#00d1ff] group-hover:border-[#00d1ff] transition-all shadow-inner group-hover:scale-110">
                  {React.createElement((Icons as any)[tutor.icon] || Icons.Bot, { size: 32 })}
               </div>
               <div className="text-center">
                  <h4 className="text-[11px] font-black uppercase tracking-tighter italic text-white group-hover:text-[#00d1ff] transition-colors">{tutor.name}</h4>
                  <p className="text-[8px] font-black text-zinc-600 uppercase tracking-widest mt-1">{tutor.subject}</p>
               </div>
             </div>
           ))}
        </div>
      </section>

      {/* Core Intelligence Modules */}
      <section className="space-y-8">
        <div className="flex items-center gap-3 px-2">
           <Icons.Cpu className="text-cyan-500" size={24} />
           <h2 className="text-2xl font-black uppercase italic tracking-tighter">Intelligence Modules</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {TOOLS_LIST.map((tool) => {
            const IconComponent = (Icons as any)[tool.icon] || Icons.HelpCircle;
            
            return (
              <div 
                key={tool.id} 
                onClick={() => {
                  if (tool.id === 'flashcards') onNavigate(AppView.FLASHCARDS);
                  else if (tool.id === 'timetable_gen') onNavigate(AppView.TIMETABLE);
                  else if (tool.id === 'study_battle') onNavigate(AppView.STUDY_BATTLE);
                  else if (tool.id === 'mock_exams') onNavigate(AppView.MOCK_EXAMS);
                  else if (tool.id === 'program_evaluator') onNavigate(AppView.PROGRAM_EVALUATOR);
                  else if (tool.id === 'form_central') onNavigate(AppView.FORM_CENTRAL);
                  else if (tool.id === 'smart_notes') onNavigate(AppView.SMART_NOTES);
                  else if (tool.id === 'career_compass') onNavigate(AppView.CAREER);
                  else if (tool.id === 'video_lecture') onNavigate(AppView.VIDEO_LECTURE);
                  else if (tool.id === 'video_analysis') onNavigate(AppView.VIDEO_ANALYSIS);
                  else if (tool.id === 'image_studio') onNavigate(AppView.IMAGE_STUDIO);
                  else if (tool.id === 'ai_project_builder') onNavigate(AppView.AI_PROJECT_BUILDER);
                  else if (tool.id === 'pyq_archive') onNavigate(AppView.PYQ_ARCHIVE);
                  else if (tool.id === 'exams_hub') onNavigate(AppView.EXAMS);
                  else if (tool.id === 'exam_countdown') onNavigate(AppView.EXAM_COUNTDOWN);
                }}
                className="card-glass p-8 rounded-[3rem] border border-zinc-900 hover:border-[#00d1ff]/50 transition-all group cursor-pointer relative overflow-hidden shadow-2xl hover:-translate-y-1"
              >
                <div className="absolute -top-10 -right-10 w-24 h-24 bg-cyan-500/5 blur-2xl group-hover:bg-cyan-500/10 transition-all rounded-full" />
                <div className="flex items-start gap-6">
                  <div className="w-16 h-16 rounded-2xl flex items-center justify-center transition-all group-hover:scale-110 bg-[#0d0d0d] border border-zinc-800 text-zinc-600 group-hover:text-[#00d1ff] group-hover:border-[#00d1ff] shadow-inner">
                    <IconComponent size={32} />
                  </div>
                  <div className="flex-1 min-w-0">
                     <h3 className="text-xl font-black uppercase italic tracking-tighter mb-2 group-hover:text-white transition-colors">{tool.title}</h3>
                     <p className="text-zinc-500 text-sm leading-relaxed font-medium line-clamp-2">{tool.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <style>{`.glow-blue { text-shadow: 0 0 20px rgba(0, 209, 255, 0.3); }`}</style>
    </div>
  );
};

export default ToolsArsenal;
