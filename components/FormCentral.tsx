import React, { useState, useRef, useEffect } from 'react';
import {
  FileText,
  ExternalLink,
  Info,
  CheckCircle,
  Search,
  Send,
  X,
  Bot,
  CalendarClock,
  Ban,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  Check,
  MessageSquare,
} from 'lucide-react';
import { EXAM_FORMS } from '../constants';
import { ExamFormInfo, ChatMessage, ChatSession, AppView } from '../types';
import { chatWithKo } from '../services/geminiService';

interface FormCentralProps {
  session?: ChatSession;
  onUpdateSession: (id: string, messages: ChatMessage[]) => void;
  onNavigate: (view: AppView) => void;
}

const DOC_CHECK_KEY = 'eduko_form_docs_v1';

const FormCentral: React.FC<FormCentralProps> = ({ session, onUpdateSession, onNavigate }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'All' | 'Open' | 'Upcoming' | 'Closed'>('All');
  const [selectedForm, setSelectedForm] = useState<ExamFormInfo | null>(EXAM_FORMS[0] || null);
  const [checkedDocs, setCheckedDocs] = useState<Record<string, boolean>>({});
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(session?.messages || []);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [currentId, setCurrentId] = useState(session?.id || `form_${Date.now()}`);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(DOC_CHECK_KEY);
      if (saved) setCheckedDocs(JSON.parse(saved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (session) {
      setMessages(session.messages);
      setCurrentId(session.id);
      setIsAiOpen(true);
    }
  }, [session]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const toggleDoc = (formId: string, doc: string) => {
    const key = `${formId}::${doc}`;
    const next = { ...checkedDocs, [key]: !checkedDocs[key] };
    setCheckedDocs(next);
    try {
      localStorage.setItem(DOC_CHECK_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const filteredForms = EXAM_FORMS.filter((f) => {
    const matchesSearch =
      f.name.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'All' || f.status === filter;
    return matchesSearch && matchesFilter;
  });

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const promptText = input.trim();
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: promptText,
      timestamp: Date.now(),
    };
    const priorHistory = messages
      .filter((m) => m.role !== 'system')
      .map((m) => ({ role: m.role as 'user' | 'model', text: m.text }));
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setIsLoading(true);

    try {
      const context = selectedForm
        ? `Context: User is asking about the application form for ${selectedForm.name} (Status: ${selectedForm.status}, Deadline: ${selectedForm.deadline}). Required documents: ${selectedForm.keyDocuments.join(', ')}.`
        : 'Context: General Indian competitive exam application form query.';
      const result = await chatWithKo(
        `${context}\nGive a clear, concise answer with bullet points where helpful.\nQuestion: ${promptText}`,
        priorHistory
      );
      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: result.text,
        timestamp: Date.now(),
      };
      const finalMessages = [...updatedMessages, botMsg];
      setMessages(finalMessages);
      onUpdateSession(currentId, finalMessages);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 2).toString(),
          role: 'model',
          text: 'Could not reach the assistant right now. Please try again in a moment.',
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const getStatusBadge = (status: ExamFormInfo['status']) => {
    if (status === 'Open')
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    if (status === 'Upcoming')
      return 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30';
    return 'bg-white/[0.06] text-zinc-400 border-white/10';
  };

  return (
    <div className="relative pb-24 max-w-6xl mx-auto px-4 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} /> Back to Dashboard
        </button>

        <span className="text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-3.5 py-2 rounded-xl font-medium">
          2026–2027 Exam Cycle Tracker
        </span>
      </div>

      {/* Header */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">Form Central</h1>
            <p className="text-sm sm:text-base text-zinc-400">
              Track active and upcoming application deadlines, official portals, and check off required documents.
            </p>
          </div>
          <button
            onClick={() => setIsAiOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-xs flex items-center justify-center gap-2 shrink-0 transition-all"
          >
            <MessageSquare size={15} /> Ask Form Assistant
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={17} />
            <input
              type="text"
              placeholder="Search exam forms or categories…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none"
            />
          </div>
          <div className="flex bg-white/[0.04] p-1 rounded-xl border border-white/10">
            {(['All', 'Open', 'Upcoming', 'Closed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 sm:flex-none px-4 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  filter === f ? 'bg-[#00d1ff] text-slate-950 font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Forms List */}
        <div className="lg:col-span-6 space-y-3">
          {filteredForms.length === 0 ? (
            <div className="bg-[#070d18]/65 border border-dashed border-white/15 rounded-2xl p-12 text-center space-y-2 text-zinc-400">
              <Ban size={32} className="mx-auto opacity-50" />
              <p className="text-sm">No exam forms match your search or filter.</p>
            </div>
          ) : (
            filteredForms.map((form) => {
              const isSelected = selectedForm?.id === form.id;
              const docsDone = form.keyDocuments.filter((d) => checkedDocs[`${form.id}::${d}`]).length;
              return (
                <button
                  key={form.id}
                  onClick={() => setSelectedForm(form)}
                  className={`w-full text-left p-5 rounded-2xl border backdrop-blur-xl transition-all ${
                    isSelected
                      ? 'bg-cyan-500/12 border-cyan-400/60'
                      : 'bg-[#070d18]/80 border-white/10 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${getStatusBadge(form.status)}`}>
                          {form.status}
                        </span>
                        <span className="text-[11px] text-zinc-400">{form.category}</span>
                      </div>
                      <h3 className="text-base font-bold text-white truncate">{form.name}</h3>
                      <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                        <CalendarClock size={13} className="text-[#00d1ff]" />
                        {form.status === 'Upcoming' ? `Target: ${form.deadline}` : `Deadline: ${form.deadline}`}
                      </p>
                    </div>
                    <span className="text-[11px] text-zinc-400 bg-white/[0.04] border border-white/10 px-2.5 py-1 rounded-lg shrink-0">
                      {docsDone}/{form.keyDocuments.length} docs
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Checklist Dossier */}
        <div className="lg:col-span-6 lg:sticky lg:top-6">
          {selectedForm ? (
            <div className="bg-[#070d18]/85 backdrop-blur-xl p-6 rounded-3xl border border-white/10 space-y-5">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(selectedForm.status)}`}>
                    {selectedForm.status}
                  </span>
                  <span className="text-xs text-zinc-400">{selectedForm.category}</span>
                </div>
                <h2 className="text-2xl font-bold text-white">{selectedForm.name}</h2>
                <p className="text-sm text-zinc-300 leading-relaxed flex items-start gap-2">
                  <Info size={15} className="text-[#00d1ff] shrink-0 mt-1" />
                  <span>{selectedForm.description}</span>
                </p>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between text-xs">
                  <h4 className="font-semibold text-white flex items-center gap-1.5">
                    <ShieldCheck size={15} className="text-emerald-400" /> Document Checklist
                  </h4>
                  <span className="text-zinc-400">Tap to mark ready</span>
                </div>

                <div className="space-y-2">
                  {selectedForm.keyDocuments.map((doc) => {
                    const checked = !!checkedDocs[`${selectedForm.id}::${doc}`];
                    return (
                      <button
                        key={doc}
                        onClick={() => toggleDoc(selectedForm.id, doc)}
                        className={`w-full flex items-center gap-3 p-3.5 rounded-xl border text-left transition-all ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-100'
                            : 'bg-white/[0.03] border-white/10 text-zinc-200 hover:border-white/20'
                        }`}
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                              : 'border-white/25 text-transparent'
                          }`}
                        >
                          <Check size={12} strokeWidth={3} />
                        </div>
                        <span className={`text-sm ${checked ? 'line-through opacity-75' : ''}`}>{doc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-white/10">
                <a
                  href={selectedForm.officialLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
                    selectedForm.status === 'Closed'
                      ? 'bg-white/[0.06] text-zinc-300 border border-white/10 hover:bg-white/10'
                      : 'bg-[#00d1ff] hover:bg-cyan-300 text-slate-950'
                  }`}
                >
                  <ExternalLink size={16} />
                  <span>
                    {selectedForm.status === 'Open'
                      ? 'Open Official Portal'
                      : selectedForm.status === 'Upcoming'
                      ? 'Visit Official Website'
                      : 'View Official Archive'}
                  </span>
                </a>
                <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-400/20 rounded-xl p-3 flex items-start gap-2">
                  <AlertCircle size={14} className="shrink-0 mt-0.5" />
                  <span>Always double-check exact notification dates on the official exam website before applying. Keep scans under 200 KB.</span>
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-[#070d18]/70 border border-dashed border-white/15 rounded-3xl p-12 text-center space-y-2 text-zinc-400">
              <FileText size={32} className="mx-auto opacity-50" />
              <p className="text-sm">Select an exam form to inspect documents and deadlines.</p>
            </div>
          )}
        </div>
      </div>

      {/* Floating Ask Assistant Button */}
      <button
        onClick={() => setIsAiOpen(true)}
        className="fixed bottom-6 right-6 z-40 px-4 py-3 rounded-full bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 shadow-2xl shadow-cyan-500/30 flex items-center gap-2 font-semibold text-xs transition-all"
      >
        <Bot size={18} />
        <span>Ask Ko</span>
      </button>

      {/* Assistant Modal */}
      {isAiOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-[#08101c] border border-white/15 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[72vh]">
            <header className="p-5 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-cyan-500/15 border border-cyan-400/25 rounded-xl flex items-center justify-center text-[#00d1ff]">
                  <Bot size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Form Assistant</h3>
                  <p className="text-[11px] text-cyan-300">
                    {selectedForm ? `Context: ${selectedForm.name}` : 'Ask about documents or eligibility'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAiOpen(false)}
                className="p-2 rounded-xl bg-white/[0.05] text-zinc-400 hover:text-white"
              >
                <X size={18} />
              </button>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
              {messages.length === 0 && (
                <div className="py-12 text-center space-y-2 text-zinc-400">
                  <CheckCircle size={28} className="mx-auto text-[#00d1ff]/70" />
                  <p className="text-sm font-medium text-zinc-200">Have a question about application forms?</p>
                  <p className="text-xs max-w-xs mx-auto">
                    Ask about EWS certificates, photo dimensions, gap affidavits, or eligibility rules.
                  </p>
                </div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] px-4 py-3 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#00d1ff] text-slate-950 font-medium rounded-tr-sm'
                        : 'bg-white/[0.06] border border-white/10 text-zinc-100 rounded-tl-sm'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="text-xs text-cyan-300 animate-pulse px-2">Thinking…</div>
              )}
            </div>

            <div className="p-4 border-t border-white/10 flex gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Ask about form documents or deadlines…"
                className="flex-1 bg-white/[0.05] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
              />
              <button
                onClick={handleSend}
                disabled={isLoading || !input.trim()}
                className="px-4 py-2.5 bg-[#00d1ff] hover:bg-cyan-300 disabled:opacity-40 text-slate-950 rounded-xl flex items-center justify-center"
              >
                <Send size={17} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FormCentral;
