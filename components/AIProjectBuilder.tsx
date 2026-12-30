import React, { useState, useEffect } from 'react';
import {
  Hammer,
  Sparkles,
  Loader2,
  ChevronRight,
  CheckCircle2,
  Package,
  Download,
  Code,
  Zap,
  ArrowLeft,
  Bot,
  Award,
  Copy,
  Linkedin,
  Github,
  ShieldCheck,
  Check,
  Globe,
  RefreshCw,
  ExternalLink,
  Terminal,
  FileCode2,
} from 'lucide-react';
import { SuggestedProject, AppView } from '../types';
import { triggerVibrate } from '../services/vibration';
import { suggestAcademicProjects, generateProjectBlueprint } from '../services/geminiService';

interface AIProjectBuilderProps {
  onNavigate: (view: AppView, params?: any) => void;
}

export interface ProjectPhaseStep {
  title: string;
  action: string;
  why: string;
  test: string;
}

export interface FullProjectBlueprint {
  title: string;
  summary: string;
  techStack: { name: string; reason: string }[];
  phases: { id: number; title: string; content: string; steps?: ProjectPhaseStep[] }[];
  resources: { name: string; type: string; source: string }[];
  finalization?: { readme: string; reportFormat: string; pptTips: string };
  scaling?: string[];
  skillsLearned: string[];
  socialPost: string;
}

const DEFAULT_SUGGESTIONS: SuggestedProject[] = [
  {
    title: 'AI Study Planner Engine',
    type: 'Software',
    difficulty: 'Intermediate',
    time: '3 Weeks',
    value: 'High Career Value',
    description: 'Smart scheduling engine balancing spaced repetition, deadlines, and fatigue.',
  },
  {
    title: 'Autonomous Vision Rover',
    type: 'Hybrid',
    difficulty: 'Advanced',
    time: '6 Weeks',
    value: 'Robotics & Edge AI',
    description: 'Real-time lane and obstacle detection using Raspberry Pi / ESP32 and Python.',
  },
  {
    title: 'Smart Precision Irrigation IoT',
    type: 'Hardware',
    difficulty: 'Beginner',
    time: '2 Weeks',
    value: 'AgriTech Impact',
    description: 'Soil moisture telemetry with automated threshold watering and alert logs.',
  },
  {
    title: 'ATS Resume & Portfolio Analyzer',
    type: 'Software',
    difficulty: 'Intermediate',
    time: '3 Weeks',
    value: 'Placement Ready',
    description: 'Semantic skill extraction, JD alignment scoring, and bullet-point upgrades.',
  },
];

const DEFAULT_GITIGNORE = `# Dependencies
node_modules/
__pycache__/
.venv/
venv/

# Environment & Secrets
.env
.env.local
*.pem

# Build Output
dist/
build/
.next/

# IDE & OS
.vscode/
.DS_Store
Thumbs.db
`;

const slugify = (val: string) =>
  val
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48) || 'eduko-project';

const ProjectBuilder: React.FC<AIProjectBuilderProps> = ({ onNavigate }) => {
  const [view, setView] = useState<'start' | 'form' | 'blueprint' | 'suggest'>('start');
  const [formData, setFormData] = useState({ idea: '', skills: 'Python, React, TypeScript' });
  const [domainInput, setDomainInput] = useState('AI & Full-Stack Engineering');
  const [suggestions, setSuggestions] = useState<SuggestedProject[]>(DEFAULT_SUGGESTIONS);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const [isGenerating, setIsGenerating] = useState(false);
  const [blueprint, setBlueprint] = useState<FullProjectBlueprint | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'blueprint' | 'github' | 'linkedin' | 'resources' | 'certificate'>('blueprint');
  const [completedPhases, setCompletedPhases] = useState<Record<number, boolean>>({});
  const [certId] = useState(`EDUKO-PRJ-${Math.random().toString(36).substring(2, 8).toUpperCase()}`);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // GitHub & LinkedIn state
  const [githubUser, setGithubUser] = useState('');
  const [repoName, setRepoName] = useState('');
  const [linkedinDraft, setLinkedinDraft] = useState('');

  useEffect(() => {
    if (blueprint) {
      setRepoName(slugify(blueprint.title));
      setLinkedinDraft(
        blueprint.socialPost ||
          `Excited to share my latest project: ${blueprint.title}!\n\n${blueprint.summary}\n\nTech stack: ${(blueprint.techStack || [])
            .map((t) => t.name)
            .join(', ')}\n\n#Engineering #Portfolio #Learning`
      );
    }
  }, [blueprint]);

  const togglePhase = (phaseId: number) => {
    triggerVibrate(20);
    setCompletedPhases((prev) => ({ ...prev, [phaseId]: !prev[phaseId] }));
  };

  const copyToClipboard = (text: string, fieldName: string) => {
    triggerVibrate(25);
    navigator.clipboard?.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2200);
  };

  const downloadFile = (filename: string, content: string) => {
    triggerVibrate(30);
    const element = document.createElement('a');
    const file = new Blob([content], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = filename;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    URL.revokeObjectURL(element.href);
  };

  const fetchCustomSuggestions = async () => {
    if (!domainInput.trim()) return;
    setIsSuggesting(true);
    setError(null);
    try {
      const items = await suggestAcademicProjects(
        domainInput,
        formData.skills || 'Python, JavaScript, Data Analysis',
        'Build an impressive portfolio & hackathon-winning project'
      );
      if (Array.isArray(items) && items.length > 0) {
        setSuggestions(items);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to fetch fresh project ideas.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const generateBlueprint = async (customIdea?: string) => {
    const finalIdea = (customIdea || formData.idea).trim();
    if (!finalIdea) return;
    setIsGenerating(true);
    setError(null);
    setCompletedPhases({});
    setView('blueprint');

    try {
      const result = await generateProjectBlueprint(
        finalIdea,
        domainInput || 'Engineering & Software',
        formData.skills || 'TypeScript, Python, SQL'
      );
      if (!result || !result.title) {
        throw new Error('Incomplete blueprint returned from server.');
      }
      setBlueprint(result);
      setActiveTab('blueprint');
    } catch (err: any) {
      setError(err?.message || 'Failed to generate project blueprint.');
    } finally {
      setIsGenerating(false);
    }
  };

  const readmeText =
    blueprint?.finalization?.readme ||
    (blueprint
      ? `# ${blueprint.title}\n\n## Overview\n${blueprint.summary}\n\n## Tech Stack\n${(blueprint.techStack || [])
          .map((t) => `- **${t.name}**: ${t.reason}`)
          .join('\n')}\n\n## Roadmap\n${(blueprint.phases || [])
          .map((p) => `### Phase ${p.id}: ${p.title}\n${p.content}`)
          .join('\n\n')}`
      : '');

  const cleanUser = githubUser.trim().replace(/^@/, '') || 'your-username';
  const cleanRepo = slugify(repoName || blueprint?.title || 'eduko-project');
  const gitCommands = `git init\ngit add .\ngit commit -m "Initial commit: ${blueprint?.title || 'project'}"\ngit branch -M main\ngit remote add origin https://github.com/${cleanUser}/${cleanRepo}.git\ngit push -u origin main`;
  const githubNewUrl = `https://github.com/new?name=${encodeURIComponent(cleanRepo)}&description=${encodeURIComponent((blueprint?.summary || '').slice(0, 140))}`;
  const linkedinShareUrl = `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(linkedinDraft)}`;

  const totalPhases = blueprint?.phases?.length || 0;
  const doneCount = blueprint?.phases?.filter((p) => completedPhases[p.id]).length || 0;
  const progressPct = totalPhases > 0 ? Math.round((doneCount / totalPhases) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto pb-20 px-4 sm:px-6 space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => (view === 'start' ? onNavigate(AppView.HOME) : setView('start'))}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} />
          <span>{view === 'start' ? 'Back to Dashboard' : 'All Options'}</span>
        </button>

        {blueprint && view === 'blueprint' && (
          <button
            onClick={() => {
              setView('start');
              setBlueprint(null);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-white/[0.05] hover:bg-white/10 border border-white/10 rounded-xl text-xs font-medium text-zinc-200 transition-all"
          >
            <RefreshCw size={14} /> New Project
          </button>
        )}
      </div>

      {/* Header */}
      <div className="bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">AI Project Builder</h1>
          <p className="text-sm sm:text-base text-zinc-400">
            Generate complete project architectures, step-by-step build phases, GitHub repo setup with README, and 1-click LinkedIn posts.
          </p>
        </div>
        <div className="hidden sm:flex w-14 h-14 rounded-2xl bg-cyan-500/10 border border-cyan-400/25 items-center justify-center text-[#00d1ff] shrink-0">
          <Hammer size={28} />
        </div>
      </div>

      {view === 'start' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <button
            onClick={() => {
              triggerVibrate(15);
              setView('form');
            }}
            className="text-left bg-[#070d18]/80 backdrop-blur-xl p-7 rounded-3xl border border-white/10 hover:border-cyan-400/50 transition-all group space-y-4"
          >
            <div className="w-12 h-12 bg-cyan-500/15 border border-cyan-400/25 rounded-2xl flex items-center justify-center text-[#00d1ff]">
              <Code size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-white group-hover:text-cyan-300 transition-colors">
                Build Your Own Idea
              </h3>
              <p className="text-sm text-zinc-400">
                Describe your concept and preferred stack to get a complete architecture, GitHub repo kit, and LinkedIn launch post.
              </p>
            </div>
          </button>

          <button
            onClick={() => {
              triggerVibrate(15);
              setView('suggest');
            }}
            className="text-left bg-[#070d18]/80 backdrop-blur-xl p-7 rounded-3xl border border-white/10 hover:border-emerald-400/50 transition-all group space-y-4"
          >
            <div className="w-12 h-12 bg-emerald-500/15 border border-emerald-400/25 rounded-2xl flex items-center justify-center text-emerald-300">
              <Bot size={24} />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-white group-hover:text-emerald-300 transition-colors">
                Explore Curated Ideas
              </h3>
              <p className="text-sm text-zinc-400">
                Browse high-impact portfolio projects or generate custom ideas tailored to any engineering domain.
              </p>
            </div>
          </button>
        </div>
      )}

      {view === 'suggest' && (
        <div className="space-y-6">
          <div className="bg-[#070d18]/80 backdrop-blur-xl p-5 rounded-2xl border border-white/10 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="Domain (e.g. FinTech, Healthcare AI, Robotics, Cloud…)"
              className="flex-1 bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-3 text-sm text-white outline-none"
            />
            <button
              onClick={fetchCustomSuggestions}
              disabled={isSuggesting}
              className="px-5 py-3 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shrink-0 transition-all"
            >
              {isSuggesting ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
              <span>Generate Ideas</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {suggestions.map((p, idx) => (
              <div
                key={idx}
                onClick={() => generateBlueprint(`${p.title} - ${p.description}`)}
                className="bg-[#070d18]/80 backdrop-blur-xl p-6 rounded-2xl border border-white/10 hover:border-cyan-400/50 transition-all cursor-pointer group flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 bg-cyan-500/15 text-cyan-300 border border-cyan-400/25 text-[11px] font-medium rounded-full">
                      {p.type}
                    </span>
                    <span className="text-[11px] font-medium text-emerald-300">{p.value}</span>
                  </div>
                  <h3 className="text-lg font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {p.title}
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">{p.description}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs text-zinc-400">
                  <span>{p.difficulty} • {p.time}</span>
                  <span className="text-[#00d1ff] font-semibold flex items-center gap-1">
                    Build <ChevronRight size={14} />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {view === 'form' && (
        <div className="max-w-3xl mx-auto bg-[#070d18]/85 backdrop-blur-xl p-6 sm:p-8 rounded-3xl border border-white/10 space-y-5">
          <div>
            <h2 className="text-xl font-bold text-white">Describe your project</h2>
            <p className="text-xs text-zinc-400 mt-1">We'll generate the tech stack, build steps, GitHub setup, and LinkedIn post.</p>
          </div>

          <textarea
            value={formData.idea}
            onChange={(e) => setFormData({ ...formData, idea: e.target.value })}
            placeholder="e.g. An AI code reviewer and complexity analyzer for DSA learners with live GitHub PR integration…"
            className="w-full h-32 bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-2xl p-4 text-sm text-white placeholder-zinc-500 outline-none resize-none"
          />

          <input
            value={formData.skills}
            onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
            placeholder="Preferred Stack (e.g. React, TypeScript, FastAPI, PostgreSQL)"
            className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-3 text-sm text-white outline-none"
          />

          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={() => setView('start')}
              className="px-5 py-3 bg-white/[0.06] text-zinc-300 hover:text-white font-medium text-sm rounded-xl"
            >
              Back
            </button>
            <button
              onClick={() => generateBlueprint()}
              disabled={!formData.idea.trim() || isGenerating}
              className="flex-1 py-3 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 font-semibold text-sm rounded-xl flex items-center justify-center gap-2 disabled:opacity-40 transition-all"
            >
              <Zap size={16} /> Generate Project Blueprint
            </button>
          </div>
        </div>
      )}

      {isGenerating && (
        <div className="max-w-md mx-auto py-16 text-center space-y-4 bg-[#070d18]/80 backdrop-blur-xl p-8 rounded-3xl border border-white/10">
          <Loader2 className="animate-spin text-[#00d1ff] mx-auto" size={38} />
          <h3 className="text-lg font-semibold text-white">Building your project blueprint…</h3>
          <p className="text-xs text-zinc-400">Drafting phases, GitHub README, and LinkedIn post.</p>
        </div>
      )}

      {error && !isGenerating && (
        <div className="max-w-md mx-auto p-6 bg-red-500/10 border border-red-500/30 rounded-2xl text-center space-y-3 text-red-200">
          <p className="text-sm">{error}</p>
          <button
            onClick={() => setView('form')}
            className="px-4 py-2 bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 text-white rounded-xl text-xs font-semibold"
          >
            Try Again
          </button>
        </div>
      )}

      {view === 'blueprint' && blueprint && !isGenerating && (
        <div className="space-y-6">
          {/* Overview Card */}
          <header className="bg-[#070d18]/85 backdrop-blur-xl p-6 sm:p-8 rounded-3xl border border-white/10 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 bg-emerald-500/15 text-emerald-300 text-xs font-medium rounded-full border border-emerald-400/25 flex items-center gap-1.5">
                  <ShieldCheck size={13} /> Architecture Ready
                </span>
                <span className="px-3 py-1 bg-cyan-500/15 text-cyan-300 text-xs font-medium rounded-full border border-cyan-400/25">
                  {doneCount}/{totalPhases} Phases Done ({progressPct}%)
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={githubNewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/15 text-xs font-medium text-white flex items-center gap-1.5 transition-all"
                >
                  <Github size={14} /> GitHub <ExternalLink size={11} className="opacity-60" />
                </a>
                <a
                  href={linkedinShareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-xl bg-[#0077b5]/20 hover:bg-[#0077b5]/35 border border-[#0077b5]/50 text-xs font-medium text-sky-200 flex items-center gap-1.5 transition-all"
                >
                  <Linkedin size={14} /> Share <ExternalLink size={11} className="opacity-60" />
                </a>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold text-white">{blueprint.title}</h2>
              <p className="text-zinc-300 text-sm sm:text-base leading-relaxed max-w-4xl">{blueprint.summary}</p>
            </div>

            <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full bg-emerald-400 rounded-full transition-all duration-500" style={{ width: `${progressPct}%` }} />
            </div>

            {blueprint.skillsLearned?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {blueprint.skillsLearned.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 bg-white/[0.04] border border-white/10 text-zinc-300 text-xs rounded-lg"
                  >
                    #{skill}
                  </span>
                ))}
              </div>
            )}
          </header>

          {/* Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {[
              { id: 'blueprint', label: 'Build Phases', icon: <Package size={15} /> },
              { id: 'github', label: 'GitHub Setup', icon: <Github size={15} /> },
              { id: 'linkedin', label: 'LinkedIn Share', icon: <Linkedin size={15} /> },
              { id: 'resources', label: 'Resources & Tips', icon: <Globe size={15} /> },
              { id: 'certificate', label: 'Credential', icon: <Award size={15} /> },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap flex items-center gap-2 border transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#00d1ff] text-slate-950 border-cyan-300'
                    : 'bg-[#070d18]/75 text-zinc-300 border-white/10 hover:text-white'
                }`}
              >
                {tab.icon} {tab.label}
              </button>
            ))}
          </div>

          {activeTab === 'blueprint' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Code className="text-[#00d1ff]" size={18} /> Tech Stack
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {blueprint.techStack?.map((t, idx) => (
                    <div key={idx} className="bg-[#070d18]/80 border border-white/10 rounded-2xl p-4 space-y-1">
                      <p className="text-sm font-semibold text-cyan-300">{t.name}</p>
                      <p className="text-xs text-zinc-400 leading-relaxed">{t.reason}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Zap className="text-emerald-400" size={18} /> Interactive Build Checklist
                </h3>
                <div className="space-y-3.5">
                  {blueprint.phases?.map((p) => {
                    const isDone = !!completedPhases[p.id];
                    return (
                      <div
                        key={p.id}
                        className={`p-5 rounded-2xl border transition-all space-y-3 ${
                          isDone
                            ? 'bg-emerald-500/10 border-emerald-400/35'
                            : 'bg-[#070d18]/80 border-white/10'
                        }`}
                      >
                        <div onClick={() => togglePhase(p.id)} className="flex items-start gap-3.5 cursor-pointer">
                          <div
                            className={`p-1.5 rounded-lg border shrink-0 mt-0.5 ${
                              isDone
                                ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                : 'bg-white/[0.04] border-white/15 text-zinc-500'
                            }`}
                          >
                            <CheckCircle2 size={16} />
                          </div>
                          <div className="space-y-1">
                            <h4 className={`text-base font-semibold ${isDone ? 'line-through text-zinc-400' : 'text-white'}`}>
                              Phase {p.id}: {p.title}
                            </h4>
                            <p className="text-xs text-zinc-300 leading-relaxed">{p.content}</p>
                          </div>
                        </div>

                        {p.steps && p.steps.length > 0 && (
                          <div className="pl-0 sm:pl-10 grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            {p.steps.map((s, sIdx) => (
                              <div key={sIdx} className="p-3.5 bg-white/[0.03] border border-white/10 rounded-xl space-y-1">
                                <p className="text-xs font-semibold text-cyan-300">{s.title}</p>
                                <p className="text-xs text-zinc-300">{s.action}</p>
                                <p className="text-[11px] text-emerald-300">Verify: {s.test}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'github' && (
            <div className="space-y-5">
              <div className="bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Github size={20} /> Connect & Push to GitHub
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Create your repository, download starter files, and push your code in seconds.
                    </p>
                  </div>
                  <a
                    href={githubNewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-zinc-200 font-semibold text-xs flex items-center justify-center gap-2 shrink-0 transition-all"
                  >
                    <Github size={15} /> Create Repository on GitHub <ExternalLink size={12} />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs text-zinc-400">Your GitHub Username</label>
                    <input
                      value={githubUser}
                      onChange={(e) => setGithubUser(e.target.value)}
                      placeholder="e.g. octocat"
                      className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-zinc-400">Repository Name</label>
                    <input
                      value={repoName}
                      onChange={(e) => setRepoName(e.target.value)}
                      placeholder="my-project"
                      className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-300 flex items-center gap-1.5">
                      <Terminal size={14} className="text-[#00d1ff]" /> Git Push Commands
                    </span>
                    <button
                      onClick={() => copyToClipboard(gitCommands, 'gitCmd')}
                      className="text-xs text-cyan-300 hover:text-cyan-200 flex items-center gap-1"
                    >
                      {copiedField === 'gitCmd' ? <Check size={13} /> : <Copy size={13} />}
                      {copiedField === 'gitCmd' ? 'Copied' : 'Copy Commands'}
                    </button>
                  </div>
                  <pre className="bg-[#030712] border border-white/10 rounded-2xl p-4 text-xs font-mono text-emerald-300 overflow-x-auto leading-relaxed">
                    {gitCommands}
                  </pre>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => downloadFile('README.md', readmeText)}
                    className="px-4 py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/30 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    <Download size={14} /> Download README.md
                  </button>
                  <button
                    onClick={() => downloadFile('.gitignore', DEFAULT_GITIGNORE)}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    <FileCode2 size={14} /> Download .gitignore
                  </button>
                  <button
                    onClick={() => copyToClipboard(readmeText, 'readme')}
                    className="px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-zinc-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    {copiedField === 'readme' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    {copiedField === 'readme' ? 'README Copied' : 'Copy README'}
                  </button>
                </div>
              </div>

              <div className="bg-[#070d18]/85 border border-white/10 rounded-2xl p-5 space-y-2">
                <h4 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">README.md Preview</h4>
                <pre className="text-xs font-mono text-zinc-200 whitespace-pre-wrap leading-relaxed max-h-[360px] overflow-y-auto">
                  {readmeText}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'linkedin' && (
            <div className="bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl p-6 space-y-5 max-w-3xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Linkedin className="text-[#0a66c2]" size={20} /> Publish on LinkedIn
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Edit your announcement post below, then share it straight to your LinkedIn feed.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyToClipboard(linkedinDraft, 'socialPost')}
                    className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-white flex items-center gap-1.5"
                  >
                    {copiedField === 'socialPost' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    {copiedField === 'socialPost' ? 'Copied' : 'Copy'}
                  </button>
                  <a
                    href={linkedinShareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 rounded-xl bg-[#0a66c2] hover:bg-[#08539e] text-white text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    <Linkedin size={14} /> Post to LinkedIn <ExternalLink size={11} />
                  </a>
                </div>
              </div>

              <textarea
                value={linkedinDraft}
                onChange={(e) => setLinkedinDraft(e.target.value)}
                className="w-full min-h-[220px] bg-white/[0.04] border border-white/10 focus:border-[#0a66c2] rounded-2xl p-4 text-sm text-zinc-100 leading-relaxed outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-xs text-zinc-400">
                <span>Tip: Include your GitHub repository link inside the post before publishing.</span>
                <a
                  href="https://www.linkedin.com/in/me/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-300 hover:underline flex items-center gap-1"
                >
                  Open LinkedIn Profile <ExternalLink size={11} />
                </a>
              </div>
            </div>
          )}

          {activeTab === 'resources' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {blueprint.resources?.map((r, idx) => (
                  <div key={idx} className="bg-[#070d18]/80 border border-white/10 rounded-2xl p-5 space-y-1.5">
                    <span className="px-2.5 py-0.5 bg-cyan-500/15 text-cyan-300 text-[11px] font-medium rounded-full">
                      {r.type}
                    </span>
                    <h4 className="text-base font-semibold text-white pt-1">{r.name}</h4>
                    <p className="text-xs text-zinc-400">{r.source}</p>
                  </div>
                ))}
              </div>
              {blueprint.finalization && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#070d18]/80 border border-white/10 rounded-2xl p-5 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Report Format</h4>
                    <p className="text-sm text-zinc-300 leading-relaxed">{blueprint.finalization.reportFormat}</p>
                  </div>
                  <div className="bg-[#070d18]/80 border border-white/10 rounded-2xl p-5 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Demo & Presentation Tips</h4>
                    <p className="text-sm text-zinc-300 leading-relaxed">{blueprint.finalization.pptTips}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'certificate' && (
            <div className="max-w-xl mx-auto bg-[#070d18]/85 backdrop-blur-xl p-8 rounded-3xl border border-cyan-400/35 text-center space-y-5">
              <div className="w-14 h-14 bg-cyan-500/15 text-[#00d1ff] rounded-2xl flex items-center justify-center mx-auto border border-cyan-400/25">
                <Award size={28} />
              </div>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-zinc-400 uppercase tracking-wider">Project Blueprint Credential</p>
                <h3 className="text-2xl font-bold text-white">{blueprint.title}</h3>
                <p className="text-xs text-cyan-300 font-mono">ID: {certId}</p>
              </div>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  onClick={() => copyToClipboard(certId, 'certId')}
                  className="px-4 py-2.5 bg-white/[0.06] border border-white/10 text-xs font-medium text-white rounded-xl flex items-center gap-1.5"
                >
                  {copiedField === 'certId' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  Copy ID
                </button>
                <button
                  onClick={() =>
                    downloadFile(
                      `${cleanRepo}-credential.json`,
                      JSON.stringify(
                        {
                          certId,
                          title: blueprint.title,
                          githubRepo: `https://github.com/${cleanUser}/${cleanRepo}`,
                          skills: blueprint.skillsLearned,
                        },
                        null,
                        2
                      )
                    )
                  }
                  className="px-4 py-2.5 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 text-xs font-semibold rounded-xl flex items-center gap-1.5"
                >
                  <Download size={14} /> Export Credential
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProjectBuilder;
