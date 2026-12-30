
import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Search, MessageSquare, Shield, Brain, Zap, ArrowLeft } from 'lucide-react';
import { AppView } from '../types';

interface FAQProps {
  onNavigate: (view: AppView) => void;
}

interface FAQItem {
  question: string;
  answer: string;
  category: 'General' | 'Security' | 'AI Tutors' | 'Exams';
}

const FAQ_DATA: FAQItem[] = [
  { category: 'General', question: "What is Eduko AI?", answer: "Eduko is a high-performance AI Command Center designed for Indian competitive exam aspirants. It provides tactical study tools, personalized AI tutors, and real-time guidance to ensure academic dominance." },
  { category: 'AI Tutors', question: "How do the specialized AI Tutors work?", answer: "Our AI Tutors (like Mr. Vasu and Mr. Bondz) are powered by advanced Gemini models, fine-tuned on specialized domain knowledge for exams like JEE, NEET, and UPSC. They adapt to your learning pace and explain complex concepts through technical logic and shortcuts." },
  { category: 'Security', question: "Is my academic data secure?", answer: "Absolutely. Eduko utilizes end-to-end encrypted sessions and secure Google Cloud infrastructure. Your personal progress, notes, and battle records are stored with tactical-grade security." },
  { category: 'Exams', question: "How accurate are the Mock Exams?", answer: "Mock exams are dynamically curated by Ko AI based on the most recent NTA, UPSC, and SSC trends. They simulate the exact difficulty level and time constraints of the real examinations." },
  { category: 'General', question: "What is the 'Study Battle Room'?", answer: "The Battle Room is a collaborative arena where you can join forces with other aspirants or AI entities. It features a shared whiteboard and a live tactical feed for solving lethal problems in real-time." },
  { category: 'General', question: "Is there a mobile app available?", answer: "Eduko is currently a high-performance progressive web app (PWA), optimized for all desktop and mobile browsers. You can add it to your home screen for a native experience." }
];

const FAQ: React.FC<FAQProps> = ({ onNavigate }) => {
  const [search, setSearch] = useState('');
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [activeCategory, setActiveCategory] = useState<string>('All');

  const filteredFaqs = FAQ_DATA.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(search.toLowerCase()) || 
                         faq.answer.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'All' || faq.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = ['All', 'General', 'AI Tutors', 'Security', 'Exams'];

  return (
    <div className="max-w-4xl mx-auto space-y-8 lg:space-y-12 pb-20 animate-in fade-in duration-700 px-1">
      <button 
        onClick={() => onNavigate(AppView.HOME)}
        className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group mb-4 px-4"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Home
      </button>

      <div className="text-center space-y-4">
        <div className="w-14 h-14 lg:w-16 lg:h-16 bg-cyan-600/10 text-cyan-500 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-cyan-500/20">
          <HelpCircle size={28} />
        </div>
        <h1 className="text-3xl lg:text-4xl font-black tracking-tight uppercase">Intelligence Briefing</h1>
        <p className="text-zinc-500 text-sm lg:text-lg px-4">Your technical manual for navigating the Eduko Command Center.</p>
      </div>

      {/* Rest of the FAQ logic... */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row gap-4 items-center px-2">
          <div className="flex-1 w-full relative"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600" size={18} /><input type="text" placeholder="Search database..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-zinc-900/50 border border-zinc-800 rounded-2xl py-4 pl-12 pr-6 text-white outline-none focus:ring-2 focus:ring-cyan-500/30 transition-all font-bold placeholder-zinc-800 text-sm" /></div>
          <div className="flex bg-zinc-900/50 p-1 rounded-xl border border-zinc-800 w-full lg:w-auto overflow-x-auto no-scrollbar">{categories.map(cat => (<button key={cat} onClick={() => setActiveCategory(cat)} className={`flex-1 lg:flex-none px-4 py-2 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all whitespace-nowrap ${activeCategory === cat ? 'bg-cyan-600 text-white shadow-lg' : 'text-zinc-600 hover:text-zinc-300'}`}>{cat}</button>))}</div>
        </div>
        <div className="space-y-3 px-2">
          {filteredFaqs.map((faq, idx) => (
            <div key={idx} className={`card-glass rounded-[1.5rem] lg:rounded-[2rem] border transition-all overflow-hidden ${openIndex === idx ? 'border-cyan-500/50 bg-cyan-500/5' : 'border-zinc-800 hover:border-zinc-700'}`}>
              <button onClick={() => setOpenIndex(openIndex === idx ? null : idx)} className="w-full p-5 lg:p-6 text-left flex items-center justify-between gap-3 lg:gap-4">
                <div className="flex items-center gap-3 lg:gap-4 min-w-0"><div className={`w-7 h-7 lg:w-8 lg:h-8 rounded-lg flex items-center justify-center shrink-0 ${faq.category === 'Security' ? 'text-red-500' : faq.category === 'AI Tutors' ? 'text-cyan-500' : faq.category === 'Exams' ? 'text-emerald-500' : 'text-zinc-500'}`}>{faq.category === 'Security' ? <Shield size={16} /> : faq.category === 'AI Tutors' ? <Brain size={16} /> : faq.category === 'Exams' ? <Zap size={16} /> : <MessageSquare size={16} />}</div><h3 className="text-sm lg:text-base font-bold text-zinc-100 truncate">{faq.question}</h3></div>
                {openIndex === idx ? <ChevronUp className="text-cyan-500 shrink-0" size={18} /> : <ChevronDown className="text-zinc-600 shrink-0" size={18} />}
              </button>
              {openIndex === idx && (<div className="px-5 lg:px-6 pb-6 pt-0 animate-in slide-in-from-top-2 duration-300"><div className="pl-10 lg:pl-12"><p className="text-zinc-400 text-xs lg:text-sm leading-relaxed font-medium">{faq.answer}</p></div></div>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FAQ;
