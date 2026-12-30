import React, { useState, useRef, useEffect } from 'react';
import {
  BookOpen,
  FileText,
  Sparkles,
  Loader2,
  Download,
  Printer,
  Copy,
  Check,
  Target,
  Network,
  ListChecks,
  RotateCcw,
  Upload,
  X,
  FileUp,
  AlertCircle,
  Bookmark,
  Lightbulb,
  ArrowLeft,
  Layers,
  Brain,
  ChevronRight,
} from 'lucide-react';
import { generateSmartNotes } from '../services/geminiService';
import { NoteContent, AppView } from '../types';
import { getExamConfig, getPapersForAcademy } from '../constants/examRegistry';

interface SmartNotesProps {
  selectedExam: string;
  onNavigate: (view: AppView, params?: any) => void;
  initialTopic?: string;
  initialContext?: string;
}

type NoteTheme = 'obsidian' | 'paper' | 'notebook' | 'slate' | 'chalkboard';
type ViewTab = 'all' | 'concepts' | 'terms' | 'strategy' | 'mindmap' | 'practice';

const THEME_STYLES: Record<
  NoteTheme,
  {
    label: string;
    swatch: string;
    container: string;
    text: string;
    muted: string;
    accentBorder: string;
    card: string;
    badge: string;
    heading: string;
    callout: string;
    font: string;
  }
> = {
  obsidian: {
    label: 'Obsidian',
    swatch: 'bg-[#08101d] border-cyan-400/60',
    container: 'bg-[#060b14]/90 border border-white/10',
    text: 'text-zinc-100',
    muted: 'text-zinc-400',
    accentBorder: 'border-cyan-400/40',
    card: 'bg-white/[0.04] border border-white/10',
    badge: 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30',
    heading: 'text-cyan-300',
    callout: 'bg-cyan-500/10 border-cyan-400/30 text-cyan-100',
    font: 'font-sans',
  },
  paper: {
    label: 'Clean Paper',
    swatch: 'bg-white border-zinc-400',
    container: 'bg-white border border-zinc-200',
    text: 'text-zinc-900',
    muted: 'text-zinc-600',
    accentBorder: 'border-zinc-900',
    card: 'bg-zinc-50 border border-zinc-200',
    badge: 'bg-zinc-900 text-white border border-zinc-900',
    heading: 'text-zinc-900',
    callout: 'bg-sky-50 border-sky-300 text-sky-950',
    font: 'font-sans',
  },
  notebook: {
    label: 'Warm Notebook',
    swatch: 'bg-[#f6f1e6] border-amber-600/60',
    container: 'bg-[#f6f1e6] border border-[#e0d6c2]',
    text: 'text-[#2c251c]',
    muted: 'text-[#6c5d49]',
    accentBorder: 'border-amber-700',
    card: 'bg-white/75 border border-[#e0d6c2]',
    badge: 'bg-amber-800/15 text-amber-900 border border-amber-700/30',
    heading: 'text-amber-900',
    callout: 'bg-amber-50 border-amber-400/60 text-amber-950',
    font: 'font-serif',
  },
  slate: {
    label: 'Slate Academic',
    swatch: 'bg-[#eef4f8] border-sky-600/60',
    container: 'bg-[#f3f7fa] border border-slate-200',
    text: 'text-slate-900',
    muted: 'text-slate-600',
    accentBorder: 'border-sky-600',
    card: 'bg-white border border-slate-200',
    badge: 'bg-sky-600/10 text-sky-800 border border-sky-500/30',
    heading: 'text-sky-800',
    callout: 'bg-sky-50 border-sky-400 text-sky-950',
    font: 'font-sans',
  },
  chalkboard: {
    label: 'Chalkboard',
    swatch: 'bg-[#172c21] border-emerald-400/60',
    container: 'bg-[#15281f] border border-emerald-400/20',
    text: 'text-emerald-50',
    muted: 'text-emerald-200/70',
    accentBorder: 'border-emerald-300/60',
    card: 'bg-white/[0.06] border border-emerald-200/15',
    badge: 'bg-emerald-400/15 text-emerald-200 border border-emerald-300/30',
    heading: 'text-emerald-300',
    callout: 'bg-emerald-400/10 border-emerald-300/40 text-emerald-50',
    font: 'font-serif',
  },
};

function buildExamQuickTopics(selectedExam?: string): { topic: string; subject: string }[] {
  const isAll = !selectedExam || selectedExam.trim().toLowerCase() === 'all exams';
  if (isAll) {
    return [
      { topic: 'Electrostatics & Gauss Law', subject: 'Physics' },
      { topic: 'SN1 vs SN2 Reaction Mechanisms', subject: 'Chemistry' },
      { topic: 'Cell Cycle & Mitosis', subject: 'Biology' },
      { topic: 'Indian Constitution Preamble', subject: 'Polity' },
      { topic: 'Modern Indian History Timeline', subject: 'History' },
      { topic: 'Definite Integrals & Properties', subject: 'Mathematics' },
    ];
  }
  const config = getExamConfig(selectedExam);
  const papers = getPapersForAcademy(config);
  const items: { topic: string; subject: string }[] = [];
  for (const paper of papers) {
    const subj = paper.shortLabel || paper.label;
    for (const t of (paper.topics || []).slice(0, 3)) {
      if (items.length < 6) items.push({ topic: t, subject: subj });
    }
  }
  if (items.length === 0) {
    return config.subjects.slice(0, 6).map((s) => ({
      topic: `${s.label} Essentials`,
      subject: s.label,
    }));
  }
  return items;
}

const VIEW_TABS: { id: ViewTab; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'concepts', label: 'Concepts' },
  { id: 'terms', label: 'Key Terms' },
  { id: 'strategy', label: 'Exam Tips' },
  { id: 'mindmap', label: 'Mind Map' },
  { id: 'practice', label: 'Practice' },
];

export default function SmartNotes({
  selectedExam,
  onNavigate,
  initialTopic = '',
  initialContext = '',
}: SmartNotesProps) {
  const [topic, setTopic] = useState(initialTopic);
  const [subject, setSubject] = useState('');
  const [context, setContext] = useState(initialContext);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState<NoteContent | null>(null);
  const [theme, setTheme] = useState<NoteTheme>('obsidian');
  const [activeTab, setActiveTab] = useState<ViewTab>('all');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [fileText, setFileText] = useState<string>('');
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialTopic) setTopic(initialTopic);
    if (initialContext) setContext(initialContext);
  }, [initialTopic, initialContext]);

  const activeTheme = THEME_STYLES[theme];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFile(file);
    setFileNotice(null);
    if (!topic) {
      setTopic(file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '));
    }

    const isPlainText =
      file.type.startsWith('text/') ||
      /\.(txt|md|csv|json)$/i.test(file.name);

    if (isPlainText) {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setFileText(text.slice(0, 14000));
        setFileNotice(`Loaded ${Math.min(text.length, 14000).toLocaleString()} characters from ${file.name}.`);
      };
      reader.onerror = () => {
        setFileText('');
        setFileNotice('Could not read text from this file. Paste key excerpts below if needed.');
      };
      reader.readAsText(file);
    } else {
      setFileText('');
      setFileNotice('File attached as reference. For PDF or DOCX files, paste key excerpts below for deeper notes.');
    }
  };

  const clearFile = () => {
    setUploadedFile(null);
    setFileText('');
    setFileNotice(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleGenerate = async (overrideTopic?: string, overrideSubject?: string) => {
    const finalTopic = (overrideTopic ?? topic).trim();
    const finalSubject = (overrideSubject ?? subject).trim() || 'General';
    if (!finalTopic) {
      setError('Please enter a topic or chapter name to generate notes.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const combinedContext = [
        context.trim(),
        fileText ? `--- Source File (${uploadedFile?.name}) ---\n${fileText}` : '',
        !fileText && uploadedFile ? `Source reference file: ${uploadedFile.name}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const result = await generateSmartNotes(finalTopic, finalSubject, selectedExam, combinedContext);
      if (!result || !result.conceptBreakdown || !Array.isArray(result.conceptBreakdown)) {
        throw new Error('Could not structure the generated notes. Please try again.');
      }
      setNotes(result);
      setActiveTab('all');
    } catch (err: any) {
      setError(err?.message || 'Unable to generate smart notes right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const buildMarkdown = (n: NoteContent): string => {
    const lines: string[] = [
      `# ${n.topic}`,
      `**Subject:** ${n.subject} | **Target Exam:** ${selectedExam}`,
      '',
      `## Summary`,
      n.executiveSummary,
      '',
      `## Core Concepts`,
      ...(n.conceptBreakdown || []).flatMap((c, i) => [
        `### ${i + 1}. ${c.title}`,
        c.description,
        ...(c.keyMechanisms || []).map((m) => `- ${m}`),
        '',
      ]),
      `## Key Terms & Logic`,
      ...(n.mustRemember || []).map((item) => `- **${item.term}:** ${item.logic}`),
      '',
      `## Exam Strategy`,
      n.examStrategicAnalysis?.strategy || '',
      '',
      `### High-Yield Focus Areas`,
      ...(n.examStrategicAnalysis?.highYieldFocusAreas || []).map((f) => `- ${f}`),
      '',
      `### Common Mistakes to Avoid`,
      ...(n.examStrategicAnalysis?.commonMistakes || []).map((m) => `- ${m}`),
      '',
      `## Practice Questions`,
      ...(n.practiceDrills || []).map((d, i) => `${i + 1}. ${d}`),
    ];
    return lines.join('\n');
  };

  const handleCopyMarkdown = async () => {
    if (!notes) return;
    try {
      await navigator.clipboard.writeText(buildMarkdown(notes));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Could not access clipboard. Use Print / Save PDF to export.');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center justify-center text-center space-y-6">
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-cyan-400/20" />
          <Loader2 className="w-20 h-20 text-[#00d1ff] animate-spin" />
          <Sparkles className="text-[#00d1ff] absolute" size={24} />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold text-white">
            Building your study guide…
          </h2>
          <p className="text-sm text-zinc-400 max-w-md">
            Structuring clear concepts, key terms, exam tips, a mind map, and practice prompts for {selectedExam}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 space-y-6 print:max-w-none print:p-0 print:space-y-4">
      {/* Top Bar */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => (notes ? setNotes(null) : onNavigate(AppView.HOME))}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} />
          <span>{notes ? 'New Note' : 'Back to Dashboard'}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-zinc-400 bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 px-3.5 py-2 rounded-xl">
          <BookOpen size={14} className="text-[#00d1ff]" />
          <span>Smart Notes</span>
          <span className="text-white/20">•</span>
          <span className="text-cyan-300 font-medium">{selectedExam}</span>
        </div>
      </div>

      {!notes ? (
        <div className="space-y-6">
          {/* Header */}
          <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5 justify-between">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-3 py-1 rounded-full">
                  <Sparkles size={13} />
                  <span>Structured Study Guides</span>
                </div>
                <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">
                  Turn any topic into crisp exam notes
                </h1>
                <p className="text-sm sm:text-base text-zinc-400">
                  Enter a chapter, upload text notes, or pick a quick topic below to generate summaries, key terms, mind maps, and practice prompts.
                </p>
              </div>
              <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 items-center justify-center text-[#00d1ff] shrink-0">
                <BookOpen size={30} />
              </div>
            </div>

            {/* Quick Start Chips */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <p className="text-xs font-medium text-zinc-400 mb-3">Quick start topics</p>
              <div className="flex flex-wrap gap-2">
                {buildExamQuickTopics(selectedExam).map((item) => (
                  <button
                    key={item.topic}
                    onClick={() => {
                      setTopic(item.topic);
                      setSubject(item.subject);
                      handleGenerate(item.topic, item.subject);
                    }}
                    className="group flex items-center gap-2 text-xs px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-cyan-500/15 border border-white/10 hover:border-cyan-400/40 text-zinc-200 hover:text-white transition-all"
                  >
                    <span className="text-cyan-400/80 font-medium">{item.subject}:</span>
                    <span>{item.topic}</span>
                    <ChevronRight size={13} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Input Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left column: Details + Upload */}
            <div className="lg:col-span-5 bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-5 flex flex-col">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Target size={16} className="text-[#00d1ff]" />
                <span>Topic details</span>
              </h2>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">Topic or chapter *</label>
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Rotational Motion, Photosynthesis"
                    className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/60 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300">Subject *</label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Physics, Biology, Polity, CS"
                    className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/60 rounded-xl px-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Upload */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-medium text-zinc-300">Attach notes (optional)</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`rounded-2xl border border-dashed p-5 transition-all cursor-pointer flex items-center gap-4 ${
                    uploadedFile
                      ? 'bg-emerald-500/10 border-emerald-400/40'
                      : 'bg-white/[0.03] border-white/15 hover:border-cyan-400/40 hover:bg-cyan-500/5'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,.md,.csv,.pdf,.doc,.docx"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      uploadedFile ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {uploadedFile ? <FileUp size={20} /> : <Upload size={20} />}
                  </div>
                  <div className="min-w-0 flex-1">
                    {uploadedFile ? (
                      <>
                        <p className="text-sm font-medium text-white truncate">{uploadedFile.name}</p>
                        <p className="text-xs text-emerald-300/90 mt-0.5">
                          {(uploadedFile.size / 1024).toFixed(1)} KB attached
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-sm font-medium text-zinc-200">Click to upload a file</p>
                        <p className="text-xs text-zinc-500 mt-0.5">Reads TXT, MD, CSV directly</p>
                      </>
                    )}
                  </div>
                  {uploadedFile && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clearFile();
                      }}
                      className="p-2 rounded-lg text-zinc-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                      aria-label="Remove file"
                    >
                      <X size={16} />
                    </button>
                  )}
                </div>
                {fileNotice && <p className="text-xs text-cyan-300/80">{fileNotice}</p>}
              </div>

              <button
                onClick={() => handleGenerate()}
                disabled={!topic.trim() || loading}
                className="mt-auto w-full py-3.5 px-5 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 disabled:bg-white/10 disabled:text-zinc-500 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-500/20 disabled:shadow-none"
              >
                <Sparkles size={17} />
                <span>Generate Smart Notes</span>
              </button>
            </div>

            {/* Right column: Paste context */}
            <div className="lg:col-span-7 bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                  <FileText size={16} className="text-[#00d1ff]" />
                  <span>Extra context or lecture notes (optional)</span>
                </h2>
                {context && (
                  <button
                    onClick={() => setContext('')}
                    className="text-xs text-zinc-400 hover:text-white transition-colors"
                  >
                    Clear
                  </button>
                )}
              </div>
              <textarea
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Paste textbook paragraphs, syllabus bullets, or lecture transcripts here so the notes focus on exactly what you need…"
                className="flex-1 min-h-[240px] w-full bg-white/[0.03] border border-white/10 focus:border-cyan-400/50 rounded-2xl p-4 text-sm text-zinc-100 leading-relaxed placeholder-zinc-500 outline-none resize-none transition-colors"
              />
              {error && (
                <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2.5">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <div className="grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Concepts', sub: 'Step-by-step' },
                  { label: 'Mind Map', sub: 'Visual structure' },
                  { label: 'Exam Tips', sub: 'High-yield focus' },
                ].map((item) => (
                  <div key={item.label} className="rounded-xl bg-white/[0.03] border border-white/10 py-2.5 px-2">
                    <p className="text-xs font-semibold text-white">{item.label}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{item.sub}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Controls Toolbar */}
          <div className="print:hidden bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-2xl p-4 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                    {notes.subject}
                  </span>
                  <span className="text-[11px] text-zinc-400">{selectedExam}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-white mt-1 truncate">{notes.topic}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyMarkdown}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-all"
                >
                  {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{copied ? 'Copied' : 'Copy Notes'}</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-all"
                >
                  <Printer size={14} />
                  <span>Print / PDF</span>
                </button>
                <button
                  onClick={() => onNavigate(AppView.FLASHCARDS)}
                  className="px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-xs font-medium text-cyan-200 flex items-center gap-1.5 transition-all"
                >
                  <Layers size={14} />
                  <span>Flashcards</span>
                </button>
                <button
                  onClick={() => onNavigate(AppView.KO_AI)}
                  className="px-3.5 py-2 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-xs font-semibold text-slate-950 flex items-center gap-1.5 transition-all"
                >
                  <Brain size={14} />
                  <span>Ask Ko AI</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-white/10">
              {/* Section Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                {VIEW_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      activeTab === tab.id
                        ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                        : 'text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Theme Switcher */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[11px] text-zinc-500">Theme:</span>
                <div className="flex items-center gap-1.5">
                  {(Object.keys(THEME_STYLES) as NoteTheme[]).map((t) => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      title={THEME_STYLES[t].label}
                      className={`w-6 h-6 rounded-full border-2 transition-all ${THEME_STYLES[t].swatch} ${
                        theme === t ? 'scale-110 ring-2 ring-[#00d1ff]/60' : 'opacity-70 hover:opacity-100'
                      }`}
                      aria-label={THEME_STYLES[t].label}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Note Document */}
          <article
            className={`rounded-3xl p-6 sm:p-10 transition-colors ${activeTheme.container} ${activeTheme.font} print:bg-white print:text-black print:border-none print:p-4`}
          >
            <div className="max-w-4xl mx-auto space-y-8">
              {/* Title Block */}
              <header className={`border-b-2 pb-6 space-y-3 ${activeTheme.accentBorder}`}>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[11px] font-semibold px-3 py-1 rounded-full ${activeTheme.badge}`}>
                    {notes.subject}
                  </span>
                  <span className={`text-xs ${activeTheme.muted}`}>{selectedExam} Study Guide</span>
                </div>
                <h1 className={`text-3xl sm:text-4xl font-bold tracking-tight ${activeTheme.text}`}>
                  {notes.topic}
                </h1>
                <p className={`text-base sm:text-lg leading-relaxed ${activeTheme.text} opacity-90`}>
                  {notes.executiveSummary}
                </p>
              </header>

              {/* Key Takeaway Quote */}
              {activeTab === 'all' && notes.motivationalQuotes?.[0] && (
                <div className={`rounded-2xl border-l-4 p-4 sm:p-5 flex items-start gap-3 ${activeTheme.callout}`}>
                  <Lightbulb size={18} className="shrink-0 mt-0.5" />
                  <p className="text-sm font-medium leading-relaxed">{notes.motivationalQuotes[0]}</p>
                </div>
              )}

              {/* Concept Breakdown */}
              {(activeTab === 'all' || activeTab === 'concepts') && (notes.conceptBreakdown || []).length > 0 && (
                <section className="space-y-4">
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${activeTheme.heading}`}>
                    <Bookmark size={18} />
                    <span>Core Concepts</span>
                  </h2>
                  <div className="grid grid-cols-1 gap-4">
                    {notes.conceptBreakdown.map((concept, idx) => (
                      <div key={idx} className={`rounded-2xl p-5 sm:p-6 space-y-3 ${activeTheme.card} print:break-inside-avoid`}>
                        <div className="flex items-baseline gap-3">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${activeTheme.badge}`}>
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <h3 className={`text-base sm:text-lg font-bold ${activeTheme.text}`}>{concept.title}</h3>
                        </div>
                        <p className={`text-sm sm:text-base leading-relaxed ${activeTheme.muted}`}>
                          {concept.description}
                        </p>
                        {(concept.keyMechanisms || []).length > 0 && (
                          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                            {concept.keyMechanisms.map((mech, mIdx) => (
                              <li key={mIdx} className={`flex items-start gap-2 text-sm ${activeTheme.text}`}>
                                <span className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 bg-current ${activeTheme.heading}`} />
                                <span>{mech}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Key Terms */}
              {(activeTab === 'all' || activeTab === 'terms') && (notes.mustRemember || []).length > 0 && (
                <section className="space-y-4">
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${activeTheme.heading}`}>
                    <ListChecks size={18} />
                    <span>Key Terms & Definitions</span>
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {notes.mustRemember.map((item, i) => (
                      <div key={i} className={`rounded-2xl p-4 sm:p-5 space-y-1.5 ${activeTheme.card} print:break-inside-avoid`}>
                        <h4 className={`text-sm sm:text-base font-bold ${activeTheme.text}`}>{item.term}</h4>
                        <p className={`text-sm leading-relaxed ${activeTheme.muted}`}>{item.logic}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Exam Strategy */}
              {(activeTab === 'all' || activeTab === 'strategy') && notes.examStrategicAnalysis && (
                <section className="space-y-4">
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${activeTheme.heading}`}>
                    <Target size={18} />
                    <span>Exam Strategy for {selectedExam}</span>
                  </h2>
                  <div className={`rounded-2xl p-5 sm:p-6 space-y-5 ${activeTheme.card} print:break-inside-avoid`}>
                    <p className={`text-sm sm:text-base leading-relaxed font-medium ${activeTheme.text}`}>
                      {notes.examStrategicAnalysis.strategy}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                      <div className="space-y-2.5">
                        <h3 className={`text-xs font-bold uppercase tracking-wider ${activeTheme.heading}`}>
                          High-Yield Topics
                        </h3>
                        <ul className="space-y-2">
                          {(notes.examStrategicAnalysis.highYieldFocusAreas || []).map((area, i) => (
                            <li key={i} className={`text-sm flex items-start gap-2 ${activeTheme.text}`}>
                              <span className="text-emerald-400 font-bold">✓</span>
                              <span>{area}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-2.5">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-rose-400">
                          Common Mistakes to Avoid
                        </h3>
                        <ul className="space-y-2">
                          {(notes.examStrategicAnalysis.commonMistakes || []).map((mistake, i) => (
                            <li key={i} className={`text-sm flex items-start gap-2 ${activeTheme.text}`}>
                              <span className="text-rose-400 font-bold">!</span>
                              <span>{mistake}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* Mind Map */}
              {(activeTab === 'all' || activeTab === 'mindmap') && notes.mindMap && (
                <section className="space-y-4">
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${activeTheme.heading}`}>
                    <Network size={18} />
                    <span>Concept Mind Map</span>
                  </h2>
                  <div className={`rounded-2xl p-6 flex flex-col items-center gap-6 ${activeTheme.card} print:break-inside-avoid`}>
                    <div className={`px-6 py-3 rounded-2xl border-2 text-center font-bold text-base sm:text-lg ${activeTheme.accentBorder} ${activeTheme.text}`}>
                      {notes.mindMap.core || notes.topic}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 w-full">
                      {(notes.mindMap.branches || []).map((branch, i) => (
                        <div
                          key={i}
                          className={`p-3.5 rounded-xl border text-sm font-medium text-center ${activeTheme.callout}`}
                        >
                          {branch}
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* Practice Drills */}
              {(activeTab === 'all' || activeTab === 'practice') && (notes.practiceDrills || []).length > 0 && (
                <section className="space-y-4">
                  <h2 className={`text-lg sm:text-xl font-bold flex items-center gap-2 ${activeTheme.heading}`}>
                    <Sparkles size={18} />
                    <span>Quick Practice Questions</span>
                  </h2>
                  <div className="space-y-3">
                    {notes.practiceDrills.map((drill, i) => (
                      <div key={i} className={`rounded-2xl p-4 sm:p-5 flex items-start gap-3 ${activeTheme.card} print:break-inside-avoid`}>
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${activeTheme.badge}`}>
                          {i + 1}
                        </span>
                        <p className={`text-sm sm:text-base leading-relaxed ${activeTheme.text}`}>{drill}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Footer actions */}
              <div className={`print:hidden pt-6 border-t flex flex-wrap items-center justify-between gap-3 ${activeTheme.accentBorder}`}>
                <button
                  onClick={() => setNotes(null)}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium flex items-center gap-1.5 text-current transition-all"
                >
                  <RotateCcw size={14} />
                  <span>Generate Another Topic</span>
                </button>
                <button
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 text-xs font-semibold flex items-center gap-1.5 transition-all"
                >
                  <Download size={14} />
                  <span>Export PDF</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </div>
  );
}
