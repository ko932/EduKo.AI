
import React, { useState } from 'react';
import { 
  ArrowUpCircle, Search, Target, Sparkles, 
  CheckCircle2, ArrowRight, Loader2, RefreshCcw, 
  Compass, Award, BarChart4, ArrowLeft, Layers, 
  ChevronUp, Zap, Building2, Landmark, AlertCircle
} from 'lucide-react';
import { evaluateProgram } from '../services/geminiService';
import { ProgramAnalysis, AppView } from '../types';

interface ProgramEvaluatorProps {
  onNavigate: (view: AppView, params?: any) => void;
}

const ProgramEvaluator: React.FC<ProgramEvaluatorProps> = ({ onNavigate }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<ProgramAnalysis | null>(null);

  // Form State
  const [currentGrade, setCurrentGrade] = useState('Class 10');
  const [interests, setInterests] = useState('');
  const [targetStream, setTargetStream] = useState('');
  const [strengths, setStrengths] = useState('');
  const [marks, setMarks] = useState('');

  const handleEvaluate = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await evaluateProgram({
        currentGrade,
        interests,
        targetStream,
        strengths,
        marks
      });
      if (!result || !result.recommendedStream) {
        throw new Error('Could not complete academic evaluation. Please refine your inputs and retry.');
      }
      setAnalysis(result);
      setStep(3);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || "Elevation sequence failed. Please verify your data and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-8 animate-in fade-in duration-1000">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <div className="w-32 h-32 border-4 border-cyan-500/15 rounded-full" />
          <Loader2 className="w-20 h-20 text-cyan-500 animate-spin absolute" />
          <ArrowUpCircle className="text-cyan-400" size={36} />
        </div>
        <div className="text-center space-y-4">
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-white glow-cyan">Ascending to Success...</h2>
          <p className="text-zinc-600 max-w-sm mx-auto font-black uppercase text-[10px] tracking-[0.5em]">
            Cross-referencing Academic Benchmarks with Global Ascension Stages
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-20 px-4 animate-in fade-in duration-700">
      <button 
        onClick={() => onNavigate(AppView.TOOLS)}
        className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group mb-12"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Arsenal
      </button>

      <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-cyan-600/10 border border-cyan-500/20 rounded-2xl flex items-center justify-center text-cyan-500 shadow-xl">
               <ArrowUpCircle size={28} />
            </div>
            <span className="px-4 py-1.5 bg-zinc-900 border border-zinc-800 rounded-xl text-[10px] font-black uppercase tracking-widest text-zinc-500 shadow-inner">
               Mission Elevation Protocol
            </span>
          </div>
          <h1 className="text-6xl font-black italic uppercase tracking-tighter glow-cyan leading-none">Program Elevator</h1>
          <p className="text-zinc-500 text-xl max-w-2xl font-medium">
             Elevate your academic pathway. We map your current sector data into ascending floors of career mastery.
          </p>
        </div>
        {step === 3 && (
          <button onClick={() => setStep(1)} className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 px-8 py-5 rounded-[2rem] text-zinc-400 hover:text-white transition-all text-[10px] font-black uppercase tracking-[0.3em] shadow-2xl active:scale-95">
             <RefreshCcw size={18} /> New Elevation Sequence
          </button>
        )}
      </div>
      
      {step === 1 && (
        <div className="card-glass p-12 rounded-[4rem] border border-zinc-800 space-y-12 animate-in slide-in-from-bottom-10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-500/5 blur-[150px] rounded-full" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 relative z-10">
            <div className="space-y-4">
               <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-2">
                  <Landmark size={14} className="text-cyan-500" /> Current Sector (Grade)
               </label>
               <select value={currentGrade} onChange={(e) => setCurrentGrade(e.target.value)} className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-2xl px-8 py-5 text-white font-black uppercase tracking-widest focus:ring-1 focus:ring-cyan-500/40 outline-none appearance-none cursor-pointer shadow-inner">
                  <option>Class 9</option><option>Class 10</option><option>Class 11</option><option>Class 12</option><option>Undergraduate</option><option>Postgraduate</option>
               </select>
            </div>
            <div className="space-y-4">
               <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-2">
                  <BarChart4 size={14} className="text-cyan-500" /> Sector Benchmark (Marks)
               </label>
               <input value={marks} onChange={(e) => setMarks(e.target.value)} placeholder="e.g. 9.5 CGPA or 92% average" className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-2xl px-8 py-5 text-white font-black uppercase tracking-widest outline-none focus:ring-1 focus:ring-cyan-500/40 shadow-inner placeholder-zinc-800" />
            </div>
            <div className="md:col-span-2 space-y-4">
               <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-2">
                  <Target size={14} className="text-cyan-500" /> Targeted Mastery (Stream)
               </label>
               <input value={targetStream} onChange={(e) => setTargetStream(e.target.value)} placeholder="e.g. AI Engineer, Surgeon, Astro-Physicist, UPSC Ranker..." className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-2xl px-8 py-5 text-white font-black uppercase tracking-widest outline-none focus:ring-1 focus:ring-cyan-500/40 shadow-inner placeholder-zinc-800" />
            </div>
          </div>
          <button onClick={() => setStep(2)} disabled={!marks || !targetStream} className="w-full py-10 bg-white text-black font-black rounded-[2.5rem] transition-all shadow-white/5 shadow-2xl flex items-center justify-center gap-6 group active:scale-[0.98] disabled:opacity-30">
             <span className="text-xs uppercase tracking-[0.6em]">Initialize Elevation Drive</span>
             <ChevronUp size={24} className="group-hover:-translate-y-1 transition-transform" />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="card-glass p-12 rounded-[4rem] border border-zinc-800 space-y-12 animate-in slide-in-from-right-10 duration-500 shadow-2xl relative overflow-hidden">
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-cyan-500/5 blur-[150px] rounded-full" />
          {error && (
            <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold flex items-center gap-3 relative z-10">
              <AlertCircle size={18} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div className="space-y-10 relative z-10">
            <div className="space-y-4">
               <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-3">
                  <Sparkles size={16} className="text-cyan-500" /> Intellectual Drivers (Interests)
               </label>
               <textarea value={interests} onChange={(e) => setInterests(e.target.value)} placeholder="What complex problems do you find worth solving?" className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-[2.5rem] px-10 py-10 text-white font-medium outline-none focus:ring-1 focus:ring-cyan-500/40 shadow-inner min-h-[180px] resize-none text-lg" />
            </div>
            <div className="space-y-4">
               <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600 flex items-center gap-3">
                  <Award size={16} className="text-emerald-500" /> Technical Edge (Strengths)
               </label>
               <textarea value={strengths} onChange={(e) => setStrengths(e.target.value)} placeholder="Where do you consistently demonstrate excellence?" className="w-full bg-[#0a0a0a] border border-zinc-800 rounded-[2.5rem] px-10 py-10 text-white font-medium outline-none focus:ring-1 focus:ring-cyan-500/40 shadow-inner min-h-[180px] resize-none text-lg" />
            </div>
          </div>
          <div className="flex flex-col md:flex-row gap-6 relative z-10">
             <button onClick={() => setStep(1)} className="flex-1 py-7 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-500 hover:text-white rounded-[2rem] font-black uppercase tracking-widest text-[10px] transition-all flex items-center justify-center gap-4 shadow-xl">
                <ArrowLeft size={18} /> Previous Phase
             </button>
             <button onClick={handleEvaluate} disabled={!interests || !strengths} className="flex-[2] py-8 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-[2.5rem] transition-all shadow-2xl shadow-cyan-500/40 flex items-center justify-center gap-4 text-xs uppercase tracking-[0.5em] active:scale-95 disabled:opacity-50">
                Confirm Ascension Parameters
             </button>
          </div>
        </div>
      )}

      {step === 3 && analysis && (
        <div className="space-y-12 animate-in zoom-in-95 duration-700">
          {/* Top Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="card-glass p-10 rounded-[3.5rem] border border-zinc-800 space-y-4 relative overflow-hidden group shadow-2xl">
               <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 blur-[80px] rounded-full" />
               <div className="flex items-center gap-3 text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] relative z-10">
                  <Target size={14} className="text-cyan-500" /> Elevator Target
               </div>
               <p className="text-4xl font-black text-white italic tracking-tighter leading-tight relative z-10">
                  {analysis.recommendedStream}
               </p>
               <div className="h-1.5 w-16 bg-cyan-500 rounded-full group-hover:w-full transition-all duration-1000 relative z-10" />
            </div>
            <div className="card-glass p-10 rounded-[3.5rem] border border-zinc-800 space-y-4 relative overflow-hidden group shadow-2xl">
               <div className="flex items-center gap-3 text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] relative z-10">
                  <Building2 size={14} className="text-purple-500" /> Sector Spec
               </div>
               <p className="text-4xl font-black text-white italic tracking-tighter leading-tight">
                  {analysis.degreeProfile.title}
               </p>
               <div className="h-1.5 w-16 bg-purple-500 rounded-full group-hover:w-full transition-all duration-1000" />
            </div>
            <div className="card-glass p-10 rounded-[3.5rem] border border-zinc-800 space-y-4 relative overflow-hidden group shadow-2xl">
               <div className="flex items-center gap-3 text-[10px] font-black text-zinc-600 uppercase tracking-[0.3em] relative z-10">
                  <Zap size={14} className="text-emerald-500" /> Ascension Yield
               </div>
               <p className="text-4xl font-black text-emerald-500 italic tracking-tighter">
                  {analysis.degreeProfile.avgPackage}
               </p>
               <div className="h-1.5 w-16 bg-emerald-500 rounded-full group-hover:w-full transition-all duration-1000" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
             {/* The Elevator Ascension Shaft */}
             <div className="lg:col-span-4 space-y-8">
                <div className="card-glass p-10 rounded-[4rem] border border-zinc-800 space-y-12 shadow-2xl relative overflow-hidden h-full">
                   <div className="flex items-center gap-4 text-cyan-500 font-black text-xs uppercase tracking-[0.4em] mb-4">
                      <Layers size={24} /> Ascension Floors
                   </div>
                   <div className="relative space-y-10 pl-12 border-l-2 border-dashed border-zinc-800">
                      {analysis.roadmap.map((step, i) => (
                        <div key={i} className="relative group">
                           <div className="absolute -left-[58px] top-0 w-12 h-12 bg-zinc-950 border-2 border-zinc-800 rounded-full flex items-center justify-center text-[10px] font-black italic text-zinc-600 group-hover:border-cyan-500 group-hover:text-cyan-400 transition-all shadow-inner">
                              {analysis.roadmap.length - i}F
                           </div>
                           <div className="p-6 bg-zinc-900/30 rounded-[2rem] border border-transparent hover:border-cyan-500/20 transition-all group-hover:translate-x-2">
                              <h4 className="text-sm font-black uppercase tracking-widest text-zinc-400 group-hover:text-white transition-colors">{step}</h4>
                           </div>
                        </div>
                      ))}
                      {/* Elevator base indicator */}
                      <div className="absolute -left-[54px] -bottom-4 w-10 h-1 bg-cyan-500 animate-pulse shadow-[0_0_15px_#06b6d4]" />
                   </div>
                </div>
             </div>

             {/* The Strategy Cabin */}
             <div className="lg:col-span-8 space-y-10">
                <div className="card-glass p-12 rounded-[4rem] border border-zinc-800 space-y-10 shadow-2xl relative overflow-hidden">
                   <div className="absolute -bottom-20 -right-20 w-80 h-80 bg-cyan-500/5 blur-[150px] rounded-full" />
                   <div className="flex items-center gap-4 text-cyan-500 font-black text-xs uppercase tracking-[0.5em] relative z-10">
                      <Compass size={24} /> Mission Narrative
                   </div>
                   <p className="text-3xl text-zinc-100 leading-relaxed font-bold italic relative z-10 tracking-tight">
                      "{analysis.verdict}"
                   </p>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-10 relative z-10 pt-10 border-t border-zinc-900">
                      <div className="space-y-6">
                         <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600">Ascension Accelerators</h4>
                         <div className="grid grid-cols-1 gap-3">
                            {analysis.degreeProfile.pros.map((pro, i) => (
                              <div key={i} className="px-5 py-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl flex items-center gap-4 text-[11px] font-black uppercase tracking-widest text-emerald-500 shadow-inner">
                                 <CheckCircle2 size={16} /> {pro}
                              </div>
                            ))}
                         </div>
                      </div>
                      <div className="space-y-6">
                         <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600">Strategic Warnings</h4>
                         <div className="grid grid-cols-1 gap-3">
                            {analysis.degreeProfile.cons.map((con, i) => (
                              <div key={i} className="px-5 py-4 bg-red-500/5 border border-red-500/20 rounded-2xl flex items-center gap-4 text-[11px] font-black uppercase tracking-widest text-red-400 shadow-inner opacity-70">
                                 <Zap size={16} /> {con}
                              </div>
                            ))}
                         </div>
                      </div>
                   </div>
                </div>
                <div className="p-8 bg-zinc-950 border border-zinc-900 rounded-[2.5rem] flex items-center justify-between gap-8 group">
                   <div className="flex items-center gap-6">
                      <div className="w-16 h-16 bg-cyan-600 rounded-2xl flex items-center justify-center text-white shadow-2xl group-hover:scale-110 transition-transform">
                         <Compass size={32} />
                      </div>
                      <div>
                         <h4 className="text-xl font-black uppercase italic tracking-tighter">Career Compass Ready</h4>
                         <p className="text-[9px] font-black text-zinc-700 uppercase tracking-widest">Connect your Ascension floors to global college repositories</p>
                      </div>
                   </div>
                   <button onClick={() => onNavigate(AppView.CAREER)} className="px-10 py-5 bg-white text-black font-black uppercase tracking-[0.3em] text-[10px] rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all">
                      Sync Compass
                   </button>
                </div>
             </div>
          </div>
        </div>
      )}
      <style>{`.glow-cyan { text-shadow: 0 0 30px rgba(6, 182, 212, 0.4); }`}</style>
    </div>
  );
};

export default ProgramEvaluator;
