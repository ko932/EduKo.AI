
import React, { useState, useRef, useEffect } from 'react';
import { 
  Shield, Search, Globe, Filter, ExternalLink, 
  BookOpen, Target, Info, ChevronRight, PlayCircle, 
  CheckCircle, FileText, Bot, AlertTriangle, Building, 
  Landmark, GraduationCap, Briefcase, Award, TrendingUp, DollarSign,
  Fingerprint, Layers, MapPin, Map, ArrowLeft, Star, Heart, XCircle, MessageSquare, Quote, MessageCircleQuestion
} from 'lucide-react';
import { EXAMS_DATA, EXAM_FORMS, TUTOR_CONFIGS } from '../constants';
import { AppView, ExamDetail } from '../types';

interface ExamsProps {
  onNavigate: (view: AppView, params?: any) => void;
  onSetSelectedExam: (exam: string) => void;
}

const Exams: React.FC<ExamsProps> = ({ onNavigate, onSetSelectedExam }) => {
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState<'All' | 'India' | 'World'>('All');
  const [categoryFilter, setCategoryFilter] = useState<'All' | 'Entrance' | 'Scholarship' | 'Government'>('All');
  const [selectedExamId, setSelectedExamId] = useState<string | null>(null);
  const dossierRef = useRef<HTMLDivElement>(null);

  const filteredExams = EXAMS_DATA.filter(exam => {
    const matchesSearch = exam.name.toLowerCase().includes(search.toLowerCase()) || 
                         exam.category.toLowerCase().includes(search.toLowerCase());
    const matchesRegion = regionFilter === 'All' || exam.region === regionFilter;
    const matchesCategory = categoryFilter === 'All' || exam.type === categoryFilter;
    return matchesSearch && matchesRegion && matchesCategory;
  });

  const selectedExam = EXAMS_DATA.find(e => e.id === selectedExamId);
  const activeForm = selectedExam?.formId ? EXAM_FORMS.find(f => f.id === selectedExam.formId) : null;

  useEffect(() => {
    if (selectedExamId && window.innerWidth < 1024 && dossierRef.current) {
      dossierRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [selectedExamId]);

  const getRegionBadgeStyle = (region: string) => {
    switch (region) {
      case 'India':
        return { bg: 'bg-orange-500/10', text: 'text-orange-400', border: 'border-orange-500/20', icon: <Map size={10} /> };
      case 'World':
        return { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20', icon: <Globe size={10} /> };
      default:
        return { bg: 'bg-zinc-900/80', text: 'text-zinc-500', border: 'border-zinc-800', icon: <Globe size={10} /> };
    }
  };

  return (
    <div className="space-y-8 lg:space-y-12 pb-20 max-w-7xl mx-auto px-1 animate-in fade-in duration-1000 pt-10">
      {/* Tactical Hub Header */}
      <div className="text-center space-y-4 pt-10">
        <div className="flex justify-center items-center gap-3 lg:gap-6 mb-4">
           <div className="w-12 h-12 lg:w-16 lg:h-16 bg-red-600/10 text-red-500 rounded-2xl flex items-center justify-center border border-red-500/20 shadow-xl">
              <Shield size={24} />
           </div>
           <div className="w-14 h-14 lg:w-20 lg:h-20 bg-cyan-600/10 text-cyan-500 rounded-[1.5rem] lg:rounded-[2.5rem] flex items-center justify-center relative shadow-2xl">
             <Globe size={32} className="relative z-10 animate-spin-slow" />
             <div className="absolute inset-0 bg-cyan-500/10 blur-xl rounded-full" />
           </div>
           <div className="w-12 h-12 lg:w-16 lg:h-16 bg-emerald-600/10 text-emerald-500 rounded-2xl flex items-center justify-center border border-emerald-500/20 shadow-xl">
              <Award size={24} />
           </div>
        </div>
        <h1 className="text-4xl lg:text-6xl font-black tracking-tight uppercase italic glow-cyan leading-none">Exams Hub</h1>
        <p className="text-zinc-500 text-sm lg:text-xl max-w-2xl mx-auto font-medium px-4">
          Integrated intelligence logs for all Indian & Global academic missions.
        </p>
      </div>

      {/* Advanced Control Console */}
      <div className="card-glass p-6 lg:p-10 rounded-[2.5rem] lg:rounded-[4rem] border border-zinc-900 space-y-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row gap-6 items-center">
          <div className="flex-1 w-full relative group">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-cyan-500 transition-colors" size={20} />
            <input 
              type="text"
              placeholder="Search SAT, JEE, UPSC, NTSE..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-900 rounded-3xl py-5 pl-16 pr-8 text-white outline-none focus:ring-1 focus:ring-cyan-500/30 transition-all font-bold placeholder-zinc-800 text-sm"
            />
          </div>
          <div className="flex bg-zinc-900/50 p-1.5 rounded-2xl border border-zinc-800 w-full lg:w-auto">
            {(['All', 'India', 'World'] as const).map(f => (
              <button
                key={f}
                onClick={() => setRegionFilter(f)}
                className={`flex-1 lg:flex-none px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  regionFilter === f ? 'bg-white text-black shadow-lg' : 'text-zinc-600 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 justify-center border-t border-zinc-900 pt-8">
          {(['All', 'Entrance', 'Scholarship', 'Government'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-6 py-2.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all border ${
                categoryFilter === cat ? 'bg-cyan-500/10 border-cyan-500 text-cyan-400' : 'bg-zinc-900 border-zinc-800 text-zinc-600 hover:text-zinc-300'
              }`}
            >
              {cat} Missions
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start relative">
        {/* Intelligence Grid */}
        <div className={`lg:col-span-6 grid grid-cols-1 md:grid-cols-2 gap-6 ${selectedExamId && window.innerWidth < 1024 ? 'hidden lg:grid' : 'grid'}`}>
          {filteredExams.map(exam => {
            const regionStyle = getRegionBadgeStyle(exam.region);
            return (
              <div 
                key={exam.id}
                onClick={() => setSelectedExamId(exam.id)}
                className={`p-8 rounded-[3rem] border transition-all cursor-pointer group relative overflow-hidden h-full flex flex-col shadow-2xl
                  ${selectedExamId === exam.id 
                    ? 'bg-cyan-500/10 border-cyan-500 ring-1 ring-cyan-500/40' 
                    : 'bg-[#0d0d0d] border-zinc-900 hover:border-zinc-700 hover:-translate-y-1'}`}
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <div className="flex items-center justify-between mb-8 relative z-10">
                   <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-inner
                    ${exam.type === 'Government' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 
                      exam.type === 'Scholarship' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 
                      'bg-cyan-500/10 text-cyan-500 border border-cyan-500/20'}`}>
                     {exam.type === 'Government' ? <Shield size={24} /> : exam.type === 'Scholarship' ? <Heart size={24} /> : <GraduationCap size={24} />}
                   </div>
                   <span className={`text-[8px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border ${regionStyle.bg} ${regionStyle.text} ${regionStyle.border} flex items-center gap-2`}>
                     {regionStyle.icon} {exam.region}
                   </span>
                </div>
                
                <div className="relative z-10 flex-1">
                   <h3 className="text-2xl font-black mb-1 group-hover:text-cyan-400 transition-colors uppercase tracking-tighter italic">{exam.name}</h3>
                   <p className="text-[10px] font-black text-zinc-700 uppercase tracking-[0.3em] mb-6">{exam.subCategory} Mission</p>
                   <p className="text-zinc-500 text-sm leading-relaxed italic font-medium line-clamp-2">"{exam.description}"</p>
                </div>
                
                <div className="mt-8 pt-6 border-t border-zinc-900 flex items-center justify-between relative z-10">
                   <div className="flex gap-1">
                      {[1,2,3].map(i => (
                        <Star key={i} size={10} className={`${i <= (exam.difficulty === 'Elite' ? 3 : exam.difficulty === 'High' ? 2 : 1) ? 'text-yellow-500' : 'text-zinc-800'}`} fill="currentColor" />
                      ))}
                   </div>
                   <button className="flex items-center gap-2 text-[10px] font-black uppercase text-cyan-500 hover:underline">
                      Load Intelligence <ChevronRight size={14} />
                   </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Intelligence Dossier Panel */}
        <div ref={dossierRef} className={`lg:col-span-6 sticky top-10 ${!selectedExamId && window.innerWidth < 1024 ? 'hidden lg:block' : 'block'}`}>
          {selectedExam ? (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-10 duration-700">
               <div className="card-glass p-8 lg:p-12 rounded-[4rem] border border-zinc-800 space-y-10 shadow-[0_0_100px_rgba(0,0,0,0.5)] relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 blur-[120px] rounded-full" />
                  
                  <div className="flex justify-between items-start">
                     <button onClick={() => setSelectedExamId(null)} className="p-3 bg-zinc-900 rounded-xl text-zinc-500 hover:text-white lg:hidden"><ArrowLeft size={18} /></button>
                     <div className="flex gap-3">
                        <span className="px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-cyan-500/20 text-cyan-500 bg-black/40">ACTIVE MISSION</span>
                        <span className="px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-500/20 text-emerald-500 bg-black/40">VERIFIED LOGS</span>
                     </div>
                  </div>

                  <div className="space-y-4 relative z-10">
                    <h2 className="text-4xl lg:text-6xl font-black uppercase tracking-tighter italic leading-[0.9]">{selectedExam.name}</h2>
                    <p className="text-zinc-400 text-lg font-medium italic leading-relaxed">"{selectedExam.description}"</p>
                  </div>

                  {/* PROS & CONS GRID */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                     <div className="p-8 bg-emerald-500/5 border border-emerald-500/20 rounded-[2.5rem] space-y-4">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-emerald-500 flex items-center gap-2"><CheckCircle size={14} /> Mission Pros</h4>
                        <ul className="space-y-2">
                           <li className="text-xs font-bold text-zinc-300 flex items-start gap-2">• Elite status & prestige</li>
                           <li className="text-xs font-bold text-zinc-300 flex items-start gap-2">• Massive package {selectedExam.roiScope || selectedExam.salaryScope}</li>
                        </ul>
                     </div>
                     <div className="p-8 bg-red-500/5 border border-red-500/20 rounded-[2.5rem] space-y-4">
                        <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-red-500 flex items-center gap-2"><XCircle size={14} /> Mission Cons</h4>
                        <ul className="space-y-2">
                           <li className="text-xs font-bold text-zinc-300 flex items-start gap-2">• Extreme competition (Elite diff)</li>
                           <li className="text-xs font-bold text-zinc-300 flex items-start gap-2">• High temporal requirement</li>
                        </ul>
                     </div>
                  </div>

                  <div className="space-y-6 relative z-10">
                    <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600 flex items-center gap-3">
                      <Layers size={18} className="text-cyan-500" /> Syllabus Protocol
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedExam.subjects.map(subject => (
                        <span key={subject} className="px-5 py-2.5 bg-zinc-950 border border-zinc-900 rounded-2xl text-[10px] font-black text-zinc-500 uppercase tracking-widest hover:text-white transition-all shadow-inner">
                          {subject}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* ACTION BAR */}
                  <div className="pt-6 border-t border-zinc-900 grid grid-cols-2 gap-4 relative z-10">
                     {activeForm && (
                        <button onClick={() => onNavigate(AppView.FORM_CENTRAL)} className="col-span-2 py-6 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-3xl flex items-center justify-center gap-4 transition-all text-xs uppercase tracking-[0.4em] shadow-2xl active:scale-95">
                           <FileText size={20} /> Open Form Central
                        </button>
                     )}
                     <button onClick={() => { onSetSelectedExam(selectedExam.name); if (selectedExam.bestTutorId && TUTOR_CONFIGS[selectedExam.bestTutorId]) { onNavigate(AppView.AI_TUTOR, { tutorId: selectedExam.bestTutorId }); } else { onNavigate(AppView.KO_AI); } }} className="py-5 bg-white text-black font-black rounded-3xl flex items-center justify-center gap-3 transition-all text-[10px] uppercase tracking-[0.2em] shadow-xl hover:scale-105 active:scale-95">
                        <Bot size={20} /> Deploy AI Tutor
                     </button>
                     <a href={selectedExam.officialLink} target="_blank" rel="noreferrer" className="py-5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 border border-zinc-800 rounded-3xl flex items-center justify-center gap-3 transition-all text-[10px] uppercase tracking-[0.2em]">
                        <ExternalLink size={20} /> Source Intel
                     </a>
                  </div>
               </div>

               {/* STUDENT DOUBTS & REVIEWS SUB-CARDS */}
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="card-glass p-8 rounded-[3rem] border border-zinc-900 space-y-6">
                     <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2"><MessageCircleQuestion size={14} className="text-[#00d1ff]" /> Warrior Doubts</h4>
                     <div className="space-y-4">
                        <div className="p-4 bg-black/40 rounded-2xl border border-zinc-800"><p className="text-[10px] text-zinc-400 italic font-bold">"What is the negative marking protocol?"</p><p className="text-[9px] text-[#00d1ff] font-black uppercase mt-2">Ko AI: 1/4th deduction per error.</p></div>
                        <div className="p-4 bg-black/40 rounded-2xl border border-zinc-800"><p className="text-[10px] text-zinc-400 italic font-bold">"Can I use a calculator?"</p><p className="text-[9px] text-[#00d1ff] font-black uppercase mt-2">Ko AI: Only on-screen for CBT mode.</p></div>
                     </div>
                  </div>
                  <div className="card-glass p-8 rounded-[3rem] border border-zinc-900 space-y-6">
                     <h4 className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2"><Quote size={14} className="text-yellow-500" /> Peer Reviews</h4>
                     <div className="space-y-4">
                        <div className="flex gap-3"><img src="https://i.pravatar.cc/150?u=1" className="w-8 h-8 rounded-full border border-zinc-800" /><div><p className="text-[10px] font-black uppercase tracking-tighter">Aryan S.</p><div className="flex gap-0.5 mt-0.5"><Star size={8} fill="currentColor" className="text-yellow-500" /><Star size={8} fill="currentColor" className="text-yellow-500" /><Star size={8} fill="currentColor" className="text-yellow-500" /></div><p className="text-[9px] text-zinc-500 mt-1 italic leading-tight">"The syllabus is vast but structured."</p></div></div>
                        <div className="flex gap-3"><img src="https://i.pravatar.cc/150?u=2" className="w-8 h-8 rounded-full border border-zinc-800" /><div><p className="text-[10px] font-black uppercase tracking-tighter">Priya M.</p><div className="flex gap-0.5 mt-0.5"><Star size={8} fill="currentColor" className="text-yellow-500" /><Star size={8} fill="currentColor" className="text-yellow-500" /><Star size={8} fill="currentColor" className="text-yellow-500" /></div><p className="text-[9px] text-zinc-500 mt-1 italic leading-tight">"ROI is unbeatable if you clear JEE."</p></div></div>
                     </div>
                  </div>
               </div>
            </div>
          ) : (
            <div className="card-glass p-20 rounded-[4rem] border border-zinc-900 border-dashed flex flex-col items-center justify-center text-center space-y-8 h-[600px] lg:h-[750px] opacity-20 group">
              <Target size={100} strokeWidth={1} className="text-zinc-700 group-hover:scale-110 transition-transform duration-700" />
              <div className="space-y-2">
                 <h3 className="text-2xl font-black uppercase tracking-widest text-zinc-500">Inspection Idle</h3>
                 <p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-700">Select Mission Objective to load protocol dossier</p>
              </div>
            </div>
          )}
        </div>
      </div>
      
      <style>{`
        .glow-cyan { text-shadow: 0 0 40px rgba(6, 182, 212, 0.4); }
        @keyframes spin-slow { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        .animate-spin-slow { animation: spin-slow 30s linear infinite; }
      `}</style>
    </div>
  );
};

export default Exams;
