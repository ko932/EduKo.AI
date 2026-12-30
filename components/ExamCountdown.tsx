
import React, { useState, useEffect, useRef } from 'react';
import { Clock, Calendar, ArrowLeft, Target, Timer, Zap, Trophy, Plus, Trash2, Camera, Star, Info, ShieldAlert } from 'lucide-react';
import { AppView, CustomExamTimer } from '../types';

interface ExamCountdownProps {
  onNavigate: (view: AppView) => void;
}

const buildUpcomingIso = (monthIndex: number, day: number, hour: number, minute: number) => {
  const now = new Date();
  let year = now.getFullYear();
  let candidate = new Date(year, monthIndex, day, hour, minute, 0);
  if (candidate.getTime() <= now.getTime() + 86400000) {
    year += 1;
    candidate = new Date(year, monthIndex, day, hour, minute, 0);
  }
  return candidate.toISOString();
};

const getPresetDates = (): Record<string, string> => ({
  "JEE Main": buildUpcomingIso(0, 24, 9, 0),
  "NEET UG": buildUpcomingIso(4, 4, 14, 0),
  "UPSC CSE (IAS/IPS)": buildUpcomingIso(4, 25, 9, 30),
  "NDA": buildUpcomingIso(3, 21, 10, 0),
  "GATE": buildUpcomingIso(1, 7, 9, 0),
  "CAT": buildUpcomingIso(10, 24, 8, 30),
  "SSC CGL": buildUpcomingIso(8, 15, 10, 0),
});

const ExamCountdown: React.FC<ExamCountdownProps> = ({ onNavigate }) => {
  const [timers, setTimers] = useState<CustomExamTimer[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, mins: 0, secs: 0 });
  const [showForm, setShowForm] = useState(false);
  
  // Form State
  const [newName, setNewName] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newImage, setNewImage] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const presetMap = getPresetDates();
    const saved = localStorage.getItem('eduko_timers');
    if (saved) {
      try {
        const parsed: CustomExamTimer[] = JSON.parse(saved);
        const now = Date.now();
        const refreshed = parsed.map(t => {
          if (t.id.startsWith('preset_') && new Date(t.date).getTime() <= now && presetMap[t.name]) {
            return { ...t, date: presetMap[t.name] };
          }
          return t;
        });
        setTimers(refreshed);
        localStorage.setItem('eduko_timers', JSON.stringify(refreshed));
        const pinned = refreshed.find((t) => t.isPinned);
        if (pinned) setSelectedId(pinned.id);
        else if (refreshed.length > 0) setSelectedId(refreshed[0].id);
        return;
      } catch (e) {
        console.warn('Could not parse saved timers, resetting presets:', e);
      }
    }
    const initial: CustomExamTimer[] = Object.entries(presetMap).map(([name, date], idx) => ({
      id: `preset_${idx}`,
      name,
      date,
      isPinned: idx === 0
    }));
    setTimers(initial);
    setSelectedId(initial[0].id);
    localStorage.setItem('eduko_timers', JSON.stringify(initial));
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const current = timers.find(t => t.id === selectedId);
    if (!current) return;

    const timer = setInterval(() => {
      const target = new Date(current.date).getTime();
      const now = new Date().getTime();
      const diff = target - now;

      if (diff > 0) {
        setTimeLeft({
          days: Math.floor(diff / (1000 * 60 * 60 * 24)),
          hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
          mins: Math.floor((diff / 1000 / 60) % 60),
          secs: Math.floor((diff / 1000) % 60),
        });
      } else {
        setTimeLeft({ days: 0, hours: 0, mins: 0, secs: 0 });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [selectedId, timers]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newDate) return;
    const timer: CustomExamTimer = {
      id: `custom_${Date.now()}`,
      name: newName,
      date: newDate,
      imageUrl: newImage,
      isPinned: timers.length === 0
    };
    const updated = [...timers, timer];
    setTimers(updated);
    localStorage.setItem('eduko_timers', JSON.stringify(updated));
    setSelectedId(timer.id);
    setShowForm(false);
    setNewName('');
    setNewDate('');
    setNewImage('');
  };

  const handleDelete = (id: string) => {
    const updated = timers.filter(t => t.id !== id);
    setTimers(updated);
    localStorage.setItem('eduko_timers', JSON.stringify(updated));
    if (selectedId === id && updated.length > 0) setSelectedId(updated[0].id);
  };

  const handlePin = (id: string) => {
    const updated = timers.map(t => ({ ...t, isPinned: t.id === id }));
    setTimers(updated);
    localStorage.setItem('eduko_timers', JSON.stringify(updated));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setNewImage(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const activeTimer = timers.find(t => t.id === selectedId);

  return (
    <div className="max-w-6xl mx-auto pb-20 animate-in fade-in duration-700 px-4">
      <button 
        onClick={() => onNavigate(AppView.TOOLS)}
        className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group mb-8"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Arsenal
      </button>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div className="space-y-2">
           <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-600/10 text-red-500 rounded-2xl flex items-center justify-center border border-red-500/20 shadow-lg">
                 <Timer size={24} />
              </div>
              <h1 className="text-4xl font-black uppercase tracking-tighter italic glow-red">Exam Battle Clock</h1>
           </div>
           <p className="text-zinc-500 font-medium">Coordinate your temporal strategy. Every second counts in the final approach.</p>
        </div>
        <button 
          onClick={() => setShowForm(true)}
          className="flex items-center gap-3 px-8 py-4 bg-white text-black font-black uppercase tracking-widest text-[10px] rounded-2xl shadow-xl hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={18} /> Deploy New Mission
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Mission List */}
        <div className="lg:col-span-4 space-y-6">
           <div className="card-glass p-8 rounded-[2.5rem] border border-zinc-800 space-y-6 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-red-600/5 blur-3xl rounded-full" />
              <label className="text-[10px] font-black uppercase tracking-widest text-zinc-500 flex items-center gap-2 relative z-10">
                 <Target size={14} className="text-red-500" /> Active Operations
              </label>
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar relative z-10">
                {timers.map(timer => (
                  <div 
                    key={timer.id}
                    onClick={() => setSelectedId(timer.id)}
                    className={`group w-full p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${selectedId === timer.id ? 'bg-red-600/10 border-red-500 text-white shadow-xl shadow-red-500/5' : 'bg-zinc-900/50 border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                       <div className="w-10 h-10 rounded-xl overflow-hidden bg-zinc-800 shrink-0 border border-zinc-700">
                          {timer.imageUrl ? <img src={timer.imageUrl} className="w-full h-full object-cover" /> : <ShieldAlert className="w-full h-full p-2 opacity-20" />}
                       </div>
                       <div className="truncate">
                          <h4 className={`text-xs font-black uppercase tracking-widest ${selectedId === timer.id ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-200'}`}>{timer.name}</h4>
                          <p className="text-[8px] font-bold text-zinc-600 uppercase tracking-tighter mt-0.5">{new Date(timer.date).toLocaleDateString()}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                       <button onClick={(e) => { e.stopPropagation(); handlePin(timer.id); }} className={`p-2 rounded-lg transition-all ${timer.isPinned ? 'text-yellow-500 bg-yellow-500/10' : 'text-zinc-600 hover:text-white'}`}><Star size={14} fill={timer.isPinned ? "currentColor" : "none"} /></button>
                       <button onClick={(e) => { e.stopPropagation(); handleDelete(timer.id); }} className="p-2 text-zinc-600 hover:text-red-500 transition-all"><Trash2 size={14} /></button>
                    </div>
                  </div>
                ))}
              </div>
           </div>
        </div>

        {/* Tactical Countdown Display */}
        <div className="lg:col-span-8">
           {activeTimer ? (
             <div className="card-glass p-12 rounded-[4rem] border border-zinc-800 flex flex-col items-center justify-center space-y-12 relative overflow-hidden shadow-2xl min-h-[500px]">
                {activeTimer.imageUrl ? (
                  <div className="absolute inset-0 z-0">
                     <img src={activeTimer.imageUrl} className="w-full h-full object-cover opacity-10 blur-sm scale-105" />
                     <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
                  </div>
                ) : (
                  <div className="absolute top-0 left-0 w-80 h-80 bg-red-600/5 blur-[120px] rounded-full" />
                )}
                
                <div className="text-center space-y-3 relative z-10">
                   <h2 className="text-5xl font-black uppercase italic tracking-tighter text-white glow-red">{activeTimer.name}</h2>
                   <p className="text-red-500 font-black uppercase tracking-[0.6em] text-[11px] flex items-center justify-center gap-2">
                      {activeTimer.isPinned && <Star size={12} fill="currentColor" />} Strategic Launch Countdown
                   </p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-10 relative z-10">
                   {[
                     { label: 'Days', value: timeLeft.days },
                     { label: 'Hours', value: timeLeft.hours },
                     { label: 'Mins', value: timeLeft.mins },
                     { label: 'Secs', value: timeLeft.secs },
                   ].map(unit => (
                     <div key={unit.label} className="flex flex-col items-center space-y-4">
                        <div className="w-24 h-24 md:w-32 md:h-32 bg-black border-2 border-zinc-800 rounded-[2rem] flex items-center justify-center shadow-2xl relative overflow-hidden group">
                           <div className="absolute inset-0 bg-gradient-to-b from-white/5 to-transparent pointer-events-none" />
                           <div className="absolute inset-0 bg-red-600 opacity-0 group-hover:opacity-5 transition-opacity" />
                           <span className="text-4xl md:text-6xl font-black italic text-white tracking-tighter tabular-nums">{unit.value.toString().padStart(2, '0')}</span>
                        </div>
                        <span className="text-[10px] font-black uppercase tracking-[0.4em] text-zinc-600">{unit.label}</span>
                     </div>
                   ))}
                </div>

                <div className="p-8 bg-zinc-950/80 border border-zinc-900 rounded-[2.5rem] w-full max-w-lg relative z-10 flex items-center gap-8 shadow-2xl">
                   <Zap className="text-red-500 shrink-0 animate-pulse" size={36} />
                   <div className="space-y-1">
                      <p className="text-xs font-bold text-zinc-400 italic leading-relaxed">
                        "The distance between dreams and reality is called action. Lock in, Warrior."
                      </p>
                      <p className="text-[8px] font-black uppercase tracking-widest text-zinc-700">Sector Analysis • Combat Discipline</p>
                   </div>
                </div>
             </div>
           ) : (
             <div className="card-glass p-20 rounded-[4rem] border border-zinc-800 border-dashed flex flex-col items-center justify-center text-center space-y-6 opacity-20 h-[500px]">
                <ShieldAlert size={80} strokeWidth={1} />
                <h3 className="text-2xl font-black uppercase tracking-widest">No Active Objective</h3>
             </div>
           )}
        </div>
      </div>

      {/* Creation Modal */}
      {showForm && (
        <div className="fixed inset-0 z-[1000] bg-black/90 backdrop-blur-xl flex items-center justify-center p-4">
           <div className="w-full max-w-lg card-glass p-10 rounded-[3rem] border border-zinc-800 space-y-10 shadow-2xl relative overflow-hidden animate-in zoom-in-95 duration-500">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-red-500 to-transparent opacity-50" />
              
              <div className="flex items-center justify-between">
                 <div>
                    <h3 className="text-2xl font-black uppercase italic tracking-tighter">Mission Architect</h3>
                    <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest mt-1">Configure Target Parameters</p>
                 </div>
                 <button onClick={() => setShowForm(false)} className="p-3 bg-zinc-900 rounded-xl text-zinc-500 hover:text-white transition-all"><Plus className="rotate-45" size={24} /></button>
              </div>

              <form onSubmit={handleCreate} className="space-y-6">
                 <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Objective Name</label>
                    <input 
                      value={newName}
                      onChange={e => setNewName(e.target.value)}
                      placeholder="e.g. JEE ADVANCED 2027"
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl px-6 py-5 text-white font-bold placeholder-zinc-800 outline-none focus:ring-1 focus:ring-red-500/40"
                      required
                    />
                 </div>
                 <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Temporal Marker (Target Date)</label>
                    <input 
                      type="datetime-local"
                      value={newDate}
                      onChange={e => setNewDate(e.target.value)}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl px-6 py-5 text-white font-bold outline-none focus:ring-1 focus:ring-red-500/40"
                      required
                    />
                 </div>
                 <div className="space-y-4">
                    <label className="text-[10px] font-black uppercase tracking-widest text-zinc-600">Mission Banner (Image)</label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full h-32 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-3 cursor-pointer transition-all ${newImage ? 'bg-red-500/5 border-red-500/50' : 'bg-zinc-900 border-zinc-800 hover:border-red-500/30'}`}
                    >
                       <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                       {newImage ? (
                         <img src={newImage} className="w-full h-full object-cover rounded-2xl opacity-40" />
                       ) : (
                         <>
                           <Camera size={32} className="text-zinc-700" />
                           <p className="text-[10px] font-black text-zinc-600 uppercase tracking-widest">Upload Tactical Imagery</p>
                         </>
                       )}
                    </div>
                 </div>
                 <button type="submit" className="w-full py-6 bg-red-600 hover:bg-red-500 text-white font-black uppercase tracking-[0.4em] text-[10px] rounded-2xl shadow-xl shadow-red-600/20 active:scale-95 transition-all">
                    Initiate Deployment
                 </button>
              </form>
           </div>
        </div>
      )}

      <style>{`.glow-red { text-shadow: 0 0 30px rgba(239, 68, 68, 0.4); }`}</style>
    </div>
  );
};

export default ExamCountdown;
