import React, { useState, useRef, useEffect } from 'react';
import {
  Headphones,
  Send,
  Bot,
  Loader2,
  AlertCircle,
  Phone,
  ArrowLeft,
  Heart,
  Sparkles,
} from 'lucide-react';
import { AppView } from '../types';
import { chatWithCounsellor } from '../services/geminiService';

interface CounsellingProps {
  onNavigate: (view: AppView) => void;
}

interface CounselMsg {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const Counselling: React.FC<CounsellingProps> = ({ onNavigate }) => {
  const [messages, setMessages] = useState<CounselMsg[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Welcome to your calm space. Whether you are facing exam stress, burnout, or tough decisions about your future, you do not have to carry it alone. What is weighing on your mind right now?',
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const counselorPhone = '9359065473';

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (customMsg?: string) => {
    const text = (customMsg || input).trim();
    if (!text || isLoading) return;
    setError(null);

    const userMsg: CounselMsg = { id: Date.now().toString(), role: 'user', text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!customMsg) setInput('');
    setIsLoading(true);

    try {
      const reply = await chatWithCounsellor(
        text,
        nextMessages.map((m) => ({ role: m.role, text: m.text }))
      );
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'model', text: reply },
      ]);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Unable to connect right now. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const quickTalk = [
    {
      label: 'Exam Stress & Overwhelm',
      prompt: 'I am feeling overwhelmed about my upcoming exams. Can you help me reset calmly?',
    },
    {
      label: 'Career Confusion',
      prompt: 'I feel confused about choosing the right stream and college path. How should I decide?',
    },
    {
      label: 'Study Burnout',
      prompt: 'I feel completely exhausted from studying and cannot concentrate today.',
    },
    {
      label: 'Fear of Falling Behind',
      prompt: 'I am anxious about mock scores and falling behind peers. How do I rebuild confidence?',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto pb-24 space-y-8 animate-in fade-in duration-500 px-4">
      <button
        onClick={() => onNavigate(AppView.HOME)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Dashboard
      </button>

      <div className="text-center space-y-3">
        <div className="w-16 h-16 bg-purple-500/10 text-purple-400 rounded-2xl flex items-center justify-center mx-auto border border-purple-500/20">
          <Headphones size={30} />
        </div>
        <h1 className="text-4xl font-black uppercase tracking-tight italic">Counselling Hub</h1>
        <p className="text-zinc-400 text-base max-w-2xl mx-auto">
          A supportive space for exam stress, clarity, and academic balance — talk directly with Ko
          Counselor or call our helpline.
        </p>
      </div>

      {/* QUICK TALK STARTERS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {quickTalk.map((item) => (
          <button
            key={item.label}
            onClick={() => handleSend(item.prompt)}
            disabled={isLoading}
            className="p-4 bg-zinc-900/80 hover:bg-zinc-900 border border-zinc-800 hover:border-purple-500/40 rounded-2xl text-left transition-all space-y-1.5"
          >
            <div className="flex items-center gap-2 text-purple-400 text-[10px] font-black uppercase tracking-wider">
              <Heart size={12} /> Quick Support
            </div>
            <p className="text-xs font-bold text-zinc-200">{item.label}</p>
          </button>
        ))}
      </div>

      {/* COUNSELOR CHAT WINDOW */}
      <div className="card-glass rounded-3xl border border-zinc-800 overflow-hidden flex flex-col h-[460px] shadow-2xl">
        <div className="px-6 py-4 bg-zinc-950/70 border-b border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-purple-500/15 border border-purple-500/30 rounded-xl flex items-center justify-center text-purple-300">
              <Sparkles size={17} />
            </div>
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider">Ko Wellness Mentor</h3>
              <p className="text-[10px] text-zinc-400">Private, judgment-free guidance</p>
            </div>
          </div>
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[82%] p-4 rounded-2xl text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-purple-600 text-white rounded-tr-none font-medium'
                    : 'bg-zinc-900 border border-zinc-800 text-zinc-100 rounded-tl-none'
                }`}
              >
                {m.role === 'model' && (
                  <div className="flex items-center gap-1.5 text-[10px] font-black uppercase text-purple-300 mb-1.5">
                    <Bot size={12} /> Ko Counselor
                  </div>
                )}
                <p className="whitespace-pre-wrap">{m.text}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-purple-300 text-xs">
              <Loader2 size={15} className="animate-spin" /> Listening and reflecting...
            </div>
          )}
        </div>

        {error && (
          <div className="px-6 py-2 bg-red-950/60 border-t border-red-500/30 flex items-center gap-2 text-xs text-red-200">
            <AlertCircle size={14} /> {error}
          </div>
        )}

        <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Share what is on your mind..."
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-2xl px-5 py-3.5 text-sm text-white placeholder-zinc-500 outline-none focus:border-purple-400"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isLoading}
            className="px-6 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-2xl flex items-center gap-2 text-xs uppercase tracking-wider disabled:opacity-40"
          >
            <Send size={16} /> Send
          </button>
        </div>
      </div>

      {/* DIRECT HELPLINE CARD */}
      <div className="card-glass p-7 rounded-3xl border border-cyan-500/30 bg-cyan-500/5 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 bg-cyan-500 text-black rounded-2xl flex items-center justify-center shadow-lg">
            <Phone size={28} />
          </div>
          <div>
            <h3 className="text-xl font-black uppercase italic text-white">
              Speak with a Human Academic Counselor
            </h3>
            <p className="text-cyan-400 font-bold text-lg">Direct Line: +91 {counselorPhone}</p>
          </div>
        </div>
        <a
          href={`tel:+91${counselorPhone}`}
          className="px-7 py-3.5 bg-white text-black font-black uppercase tracking-wider text-xs rounded-2xl hover:bg-cyan-300 transition-all flex items-center gap-2"
        >
          <Phone size={15} /> Call Now
        </a>
      </div>
    </div>
  );
};

export default Counselling;
