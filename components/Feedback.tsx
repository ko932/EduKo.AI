
import React, { useState, useEffect } from 'react';
import { MessageSquare, Send, Shield, Sparkles, CheckCircle2, History, Loader2, Bot, ArrowLeft } from 'lucide-react';
import { AppView } from '../types';

interface FeedbackProps {
  onNavigate: (view: AppView) => void;
}

interface FeedbackReport {
  id: string;
  type: 'Bug' | 'Feature' | 'Academic';
  subject: string;
  message: string;
  status: string;
  date: string;
}

const DEFAULT_PREVIOUS_REPORTS: FeedbackReport[] = [
  { id: 'R-4421', type: 'Feature', subject: 'More JEE Tutors', message: 'Expanded 3D tutoring presets for Physics.', status: 'In Analysis', date: '2d ago' },
  { id: 'R-3982', type: 'Bug', subject: 'Audio context lag', message: 'AudioWorklet buffer tuning on low-end devices.', status: 'Resolved', date: '5d ago' },
];

const Feedback: React.FC<FeedbackProps> = ({ onNavigate }) => {
  const [type, setType] = useState<'Bug' | 'Feature' | 'Academic'>('Academic');
  const [message, setMessage] = useState('');
  const [subject, setSubject] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [reports, setReports] = useState<FeedbackReport[]>(DEFAULT_PREVIOUS_REPORTS);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('eduko_feedback_reports');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setReports(parsed);
      }
    } catch (e) {
      console.warn('Could not load saved feedback reports:', e);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !subject.trim()) return;
    setIsSubmitting(true);
    const newReport: FeedbackReport = {
      id: `R-${Math.floor(1000 + Math.random() * 9000)}`,
      type,
      subject: subject.trim(),
      message: message.trim(),
      status: 'Logged',
      date: 'Just now',
    };
    const updated = [newReport, ...reports];
    setReports(updated);
    localStorage.setItem('eduko_feedback_reports', JSON.stringify(updated));
    setIsSubmitting(false);
    setShowSuccess(true);
    setMessage('');
    setSubject('');
  };

  return (
    <div className="max-w-5xl mx-auto pb-20 animate-in fade-in duration-700 space-y-12 px-4">
      <button 
        onClick={() => onNavigate(AppView.HOME)}
        className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group mb-4"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Home
      </button>

      <header className="text-center space-y-4">
        <div className="w-16 h-16 bg-cyan-600/10 text-cyan-500 rounded-2xl flex items-center justify-center mx-auto border border-cyan-500/20 shadow-xl">
           <MessageSquare size={32} />
        </div>
        <h1 className="text-4xl font-black uppercase tracking-tight italic glow-cyan">Command Intel Report</h1>
        <p className="text-zinc-500 text-lg max-w-2xl mx-auto">Help optimize the Eduko ecosystem. Submit bug reports, tactical requests, or academic insights.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-7">
          <div className="card-glass p-8 rounded-[2.5rem] border border-zinc-800 space-y-8 shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-40 h-40 bg-cyan-500/5 blur-3xl rounded-full" />
             {showSuccess ? (
               <div className="py-20 flex flex-col items-center justify-center text-center space-y-6 animate-in zoom-in-95 duration-500"><div className="w-20 h-20 bg-green-500/10 text-green-500 rounded-full flex items-center justify-center ring-4 ring-green-500/20"><CheckCircle2 size={40} /></div><div><h3 className="text-2xl font-black uppercase italic">Transmission Confirmed</h3><p className="text-zinc-500 mt-2">Your report has been saved to your command log.</p></div><button onClick={() => setShowSuccess(false)} className="text-cyan-500 font-black uppercase tracking-widest text-[10px] hover:underline">File Another Report</button></div>
             ) : (
               <form onSubmit={handleSubmit} className="space-y-6 relative z-10">
                  <div className="flex bg-zinc-900/50 p-1.5 rounded-2xl border border-zinc-800">{(['Academic', 'Bug', 'Feature'] as const).map((t) => (<button key={t} type="button" onClick={() => setType(t)} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${type === t ? 'bg-white text-black shadow-lg' : 'text-zinc-600 hover:text-zinc-300'}`}>{t === 'Bug' ? 'Combat Error' : t === 'Feature' ? 'Strategy Request' : 'Academic Intel'}</button>))}</div>
                  <div className="space-y-4"><label className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Report Subject</label><input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Concise summary of your input..." className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-4 text-white focus:ring-1 focus:ring-cyan-500/40 outline-none font-bold" required /></div>
                  <div className="space-y-4"><div className="flex items-center justify-between"><label className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Detailed Intelligence</label><div className="flex items-center gap-2 text-[9px] font-bold text-cyan-500/60 uppercase"><Bot size={12} /> Ready for intake</div></div><textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Describe the issue, requested module, or academic feedback in detail..." className="w-full h-48 bg-zinc-900 border border-zinc-800 rounded-2xl px-6 py-5 text-white focus:ring-1 focus:ring-cyan-500/40 outline-none resize-none font-medium text-sm leading-relaxed" required /></div>
                  <button type="submit" disabled={isSubmitting || !message.trim() || !subject.trim()} className={`w-full py-6 rounded-3xl font-black text-xs uppercase tracking-[0.3em] transition-all shadow-xl flex items-center justify-center gap-3 relative overflow-hidden group ${isSubmitting ? 'bg-zinc-800 text-zinc-600' : 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/40 active:scale-95'}`}>{isSubmitting ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />}{isSubmitting ? 'Uploading...' : 'Transmit Command Intelligence'}<div className="absolute top-0 left-0 right-0 h-[2px] bg-white/20" /></button>
               </form>
             )}
          </div>
        </div>
        <div className="lg:col-span-5 space-y-6">
           <div className="card-glass p-8 rounded-[2.5rem] border border-zinc-800 space-y-4 shadow-xl">
             <div className="flex items-center gap-3 text-cyan-500 font-black text-xs uppercase tracking-widest"><Shield size={18} /> Protocol Info</div>
             <p className="text-sm text-zinc-400 leading-relaxed font-medium">Your feedback is logged and reviewed to improve academic accuracy and performance across all modules.</p>
           </div>
           <div className="card-glass p-8 rounded-[2.5rem] border border-zinc-800 space-y-4 shadow-xl">
             <div className="flex items-center gap-3 text-zinc-300 font-black text-xs uppercase tracking-widest"><History size={16} className="text-cyan-500" /> Submitted Reports</div>
             <div className="space-y-3 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
               {reports.map((r) => (
                 <div key={r.id} className="p-4 rounded-2xl bg-zinc-900/60 border border-zinc-800 space-y-1.5">
                   <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider">
                     <span className="text-cyan-400">{r.id} • {r.type}</span>
                     <span className="px-2 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-zinc-300">{r.status}</span>
                   </div>
                   <p className="text-sm font-bold text-white">{r.subject}</p>
                   <p className="text-[11px] text-zinc-500 line-clamp-2">{r.message}</p>
                   <p className="text-[9px] text-zinc-600 uppercase font-mono">{r.date}</p>
                 </div>
               ))}
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Feedback;

