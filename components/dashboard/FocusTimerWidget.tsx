import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Check } from 'lucide-react';

interface FocusTimerWidgetProps {
  defaultSubject?: string;
  onLogSession: (minutes: number, subject: string, source: 'focus' | 'manual') => Promise<void>;
}

const PRESETS = [
  { id: '15', label: '15m', minutes: 15 },
  { id: '25', label: '25m', minutes: 25 },
  { id: '50', label: '50m', minutes: 50 },
];

export const FocusTimerWidget: React.FC<FocusTimerWidgetProps> = ({
  defaultSubject = 'General Study',
  onLogSession,
}) => {
  const [selectedMinutes, setSelectedMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [subject, setSubject] = useState(defaultSubject);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setSubject(defaultSubject);
  }, [defaultSubject]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          onLogSession(selectedMinutes, subject || 'General Study', 'focus');
          setSavedNotice(`Logged ${selectedMinutes} min`);
          setTimeout(() => setSavedNotice(null), 3500);
          return selectedMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, onLogSession, selectedMinutes, subject]);

  const selectPreset = (mins: number) => {
    setIsRunning(false);
    setSelectedMinutes(mins);
    setSecondsLeft(mins * 60);
  };

  const handleCompleteNow = async () => {
    const elapsedMins = Math.max(
      1,
      Math.round((selectedMinutes * 60 - secondsLeft) / 60) || selectedMinutes
    );
    setIsRunning(false);
    setSecondsLeft(selectedMinutes * 60);
    await onLogSession(
      elapsedMins,
      subject || 'General Study',
      elapsedMins === selectedMinutes ? 'manual' : 'focus'
    );
    setSavedNotice(`Logged ${elapsedMins} min`);
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const progress = Math.max(
    0,
    Math.min(100, ((selectedMinutes * 60 - secondsLeft) / (selectedMinutes * 60)) * 100)
  );

  return (
    <div className="dash-surface rounded-2xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h3 className="text-base font-semibold text-white">Focus Timer</h3>
          <p className="text-xs text-zinc-400">
            Completed blocks log automatically to your weekly study chart
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] self-start">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.minutes)}
              className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedMinutes === p.minutes
                  ? 'bg-[#00d1ff] text-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex flex-col sm:flex-row sm:items-baseline gap-4">
          <div className="text-4xl sm:text-5xl font-mono font-semibold text-white tabular-nums tracking-tight leading-none">
            {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
          </div>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject or topic"
            className="bg-transparent border-b border-white/15 focus:border-[#00d1ff]/70 text-sm text-zinc-200 placeholder-zinc-600 py-1 outline-none w-52 transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRunning((r) => !r)}
            className={`h-10 px-5 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer ${
              isRunning
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-[#00d1ff] text-black hover:bg-cyan-300'
            }`}
          >
            {isRunning ? <Pause size={14} /> : <Play size={14} />}
            <span>{isRunning ? 'Pause' : 'Start Focus'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsRunning(false);
              setSecondsLeft(selectedMinutes * 60);
            }}
            className="h-10 w-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Reset timer"
            aria-label="Reset timer"
          >
            <RotateCcw size={14} />
          </button>

          <button
            type="button"
            onClick={handleCompleteNow}
            className="h-10 px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-zinc-200 hover:text-white text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Log this study session now"
          >
            <Check size={14} className="text-emerald-400" />
            <span>Log now</span>
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <div className="h-1 bg-white/[0.08] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#00d1ff] transition-all duration-300 rounded-full"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <span>{savedNotice || (isRunning ? 'Session in progress' : 'Ready to begin')}</span>
          <button
            type="button"
            onClick={async () => {
              await onLogSession(30, subject || 'General Study', 'manual');
              setSavedNotice('Logged 30 min');
              setTimeout(() => setSavedNotice(null), 3000);
            }}
            className="text-[#00d1ff] hover:text-cyan-300 font-medium cursor-pointer"
          >
            +30m quick log
          </button>
        </div>
      </div>
    </div>
  );
};
