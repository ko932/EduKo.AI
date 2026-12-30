import React, { useState } from 'react';
import {
  Search,
  Youtube,
  FileText,
  Loader2,
  Sparkles,
  Video,
  Bot,
  ArrowRight,
  Brain,
  ExternalLink,
  ArrowLeft,
  AlertCircle,
} from 'lucide-react';
import { analyzeVideoLecture } from '../services/geminiService';
import { AppView } from '../types';

interface VideoAnalysisProps {
  onNavigate?: (view: AppView, params?: any) => void;
}

const VideoAnalysis: React.FC<VideoAnalysisProps> = ({ onNavigate }) => {
  const [videoUrl, setVideoUrl] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [sources, setSources] = useState<any[]>([]);

  const handleAnalyze = async () => {
    if (!videoUrl.trim()) return;
    setIsAnalyzing(true);
    setError(null);
    setAnalysis(null);
    setSources([]);

    try {
      const res = await analyzeVideoLecture(videoUrl);
      setAnalysis(res.analysis || 'No breakdown returned.');
      setSources(res.sources || []);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Could not analyze video reference.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500 pb-24 px-4">
      {onNavigate && (
        <button
          onClick={() => onNavigate(AppView.TOOLS)}
          className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-black uppercase tracking-widest"
        >
          <ArrowLeft size={16} /> Back to Arsenal
        </button>
      )}

      <header className="space-y-2">
        <span className="px-2.5 py-1 bg-red-500/15 text-red-400 text-[10px] font-black uppercase tracking-widest border border-red-500/25 rounded inline-block">
          Lecture Intelligence Parser
        </span>
        <h1 className="text-4xl font-black italic uppercase tracking-tighter">Video Analyzer</h1>
        <p className="text-zinc-400 text-base">
          Extract core concepts, exam-relevant points, and revision prompts from any video URL or
          lecture title.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 space-y-6">
          <div className="card-glass p-7 rounded-3xl border border-zinc-800 space-y-6 shadow-2xl">
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Youtube size={14} className="text-red-400" /> Video URL or Topic Reference
              </label>
              <input
                type="text"
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAnalyze()}
                placeholder="Paste YouTube URL or lecture title..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl px-4 py-3.5 text-white outline-none focus:border-red-500 text-sm"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl flex items-center gap-2 text-xs text-red-200">
                <AlertCircle size={15} /> {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !videoUrl.trim()}
              className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-2 disabled:opacity-40"
            >
              {isAnalyzing ? <Loader2 className="animate-spin" size={18} /> : <Search size={18} />}
              {isAnalyzing ? 'Analyzing...' : 'Extract Study Brief'}
            </button>

            <div className="p-5 bg-zinc-900/80 border border-zinc-800 rounded-2xl space-y-3">
              <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">
                Capabilities
              </h4>
              {[
                { icon: <FileText size={13} />, label: 'Core Concept Breakdown' },
                { icon: <Brain size={13} />, label: 'Exam High-Yield Highlights' },
                { icon: <Bot size={13} />, label: 'One-Click Smart Notes Export' },
              ].map((c) => (
                <div
                  key={c.label}
                  className="flex items-center gap-2.5 text-xs font-bold text-zinc-300"
                >
                  {c.icon} {c.label}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="card-glass rounded-3xl border border-zinc-800 min-h-[480px] flex flex-col bg-[#050811]">
            {isAnalyzing ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 p-10">
                <Loader2 className="text-red-400 animate-spin" size={42} />
                <h3 className="text-lg font-black italic uppercase">
                  Extracting Structured Lecture Notes...
                </h3>
              </div>
            ) : analysis ? (
              <div className="p-7 space-y-6 overflow-y-auto max-h-[650px] custom-scrollbar">
                <div className="flex items-center gap-3 border-b border-zinc-800 pb-4">
                  <div className="w-10 h-10 bg-red-500/15 rounded-xl flex items-center justify-center text-red-400">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black italic uppercase">Lecture Study Brief</h2>
                    <p className="text-[11px] text-zinc-400">Structured Academic Breakdown</p>
                  </div>
                </div>

                <div className="whitespace-pre-wrap text-zinc-200 leading-relaxed text-sm">
                  {analysis}
                </div>

                {sources.length > 0 && (
                  <div className="pt-5 border-t border-zinc-800 space-y-3">
                    <p className="text-[10px] font-black uppercase text-red-400 tracking-widest flex items-center gap-2">
                      <Search size={12} /> Grounded Sources
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {sources.map(
                        (source: any, idx: number) =>
                          source.uri && (
                            <a
                              key={idx}
                              href={source.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 px-3 py-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 hover:text-white"
                            >
                              {source.title || source.uri} <ExternalLink size={11} />
                            </a>
                          )
                      )}
                    </div>
                  </div>
                )}

                {onNavigate && (
                  <div className="pt-5 border-t border-zinc-800 flex justify-center">
                    <button
                      onClick={() =>
                        onNavigate(AppView.SMART_NOTES, {
                          initialTopic: videoUrl,
                          initialContext: analysis,
                        })
                      }
                      className="flex items-center gap-2 bg-red-600 hover:bg-red-500 text-white font-black rounded-2xl px-8 py-3.5 uppercase tracking-wider text-xs transition-all"
                    >
                      Convert to Master Notes <ArrowRight size={15} />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 text-zinc-600 p-10">
                <Video size={64} strokeWidth={1.25} />
                <p className="text-xs font-black uppercase tracking-widest">
                  Paste a video link or topic to analyze
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoAnalysis;
