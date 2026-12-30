import React, { useState } from 'react';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { DailyMission } from '../../types';

interface TodaysMissionProps {
  missions: DailyMission[];
  onAdd: (title: string, subject: string, minutes: number) => Promise<void>;
  onToggle: (mission: DailyMission) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export const TodaysMission: React.FC<TodaysMissionProps> = ({
  missions,
  onAdd,
  onToggle,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [showInput, setShowInput] = useState(false);

  const completedCount = missions.filter((m) => m.completed).length;
  const progress = missions.length > 0 ? Math.round((completedCount / missions.length) * 100) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const mins = Math.min(240, Math.max(5, Number(minutes) || 30));
    await onAdd(title.trim(), subject.trim() || 'General', mins);
    setTitle('');
    setSubject('');
    setMinutes('30');
    setShowInput(false);
  };

  return (
    <div className="dash-surface rounded-2xl p-5 sm:p-6 space-y-5 flex flex-col h-full">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-white">Today’s Mission</h3>
          <p className="text-xs text-zinc-400 mt-0.5 tabular-nums">
            {completedCount} of {missions.length} completed · {progress}%
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowInput((v) => !v)}
          className="w-8 h-8 rounded-xl bg-white/[0.05] hover:bg-[#00d1ff]/15 border border-white/10 hover:border-[#00d1ff]/40 text-zinc-200 hover:text-[#00d1ff] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          title="Add mission"
          aria-label="Add mission"
        >
          <Plus size={15} />
        </button>
      </div>

      <div className="h-1 bg-white/[0.08] rounded-full overflow-hidden">
        <div
          className="h-full bg-[#00d1ff] transition-all duration-500 rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showInput && (
        <form onSubmit={handleSubmit} className="space-y-2 pb-3 border-b border-white/[0.08]">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Mission title (e.g. Solve Optics set)"
            className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#00d1ff]/60"
            autoFocus
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              className="flex-1 min-w-0 bg-white/[0.04] border border-white/10 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#00d1ff]/60"
            />
            <input
              type="number"
              min={5}
              max={240}
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              placeholder="Min"
              className="w-16 bg-white/[0.04] border border-white/10 rounded-xl px-2 py-1.5 text-xs text-white outline-none focus:border-[#00d1ff]/60 tabular-nums"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 bg-[#00d1ff] hover:bg-cyan-300 text-black font-semibold text-xs rounded-xl transition-colors cursor-pointer"
            >
              Add
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-white/[0.06] flex-1">
        {missions.length === 0 ? (
          <div className="py-10 px-4 text-center flex flex-col items-center justify-center gap-2">
            <p className="text-xs text-zinc-400">No missions queued for today yet.</p>
            <button
              type="button"
              onClick={() => setShowInput(true)}
              className="text-xs font-semibold text-[#00d1ff] hover:text-cyan-300 cursor-pointer"
            >
              Add your first mission
            </button>
          </div>
        ) : (
          missions.map((m) => (
            <div
              key={m.id}
              onClick={() => onToggle(m)}
              className="group flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0 cursor-pointer"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                {m.completed ? (
                  <CheckCircle2 size={17} className="text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Circle size={17} className="text-zinc-600 group-hover:text-[#00d1ff] shrink-0 mt-0.5 transition-colors" />
                )}
                <div className="min-w-0">
                  <p
                    className={`text-sm font-medium leading-snug ${
                      m.completed ? 'line-through text-zinc-500' : 'text-zinc-100'
                    }`}
                  >
                    {m.title}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5 truncate">
                    {m.subject} · {m.minutes} min
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(m.id);
                }}
                className="p-1.5 text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                aria-label="Delete mission"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
