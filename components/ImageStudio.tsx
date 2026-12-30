import React, { useState } from 'react';
import {
  ImageIcon,
  Wand2,
  Download,
  Loader2,
  Layout,
  Sparkles,
  AlertCircle,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { generateDiagramSvg } from '../services/geminiService';
import { AppView } from '../types';

interface ImageStudioProps {
  onNavigate?: (view: AppView) => void;
}

const ASPECT_RATIOS = ['1:1', '4:3', '16:9', '3:4'];

interface DiagramResult {
  title: string;
  caption: string;
  svgCode: string;
  keyLabels: string[];
}

const ImageStudio: React.FC<ImageStudioProps> = ({ onNavigate }) => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [diagram, setDiagram] = useState<DiagramResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError(null);
    setDiagram(null);

    try {
      const res: DiagramResult = await generateDiagramSvg(prompt, aspectRatio);
      if (!res?.svgCode || !res.svgCode.includes('<svg')) {
        throw new Error('Invalid vector diagram returned by server.');
      }
      setDiagram(res);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to generate visual diagram.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadSvg = () => {
    if (!diagram) return;
    const blob = new Blob([diagram.svgCode], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${diagram.title.replace(/\s+/g, '_').toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadPng = () => {
    if (!diagram) return;
    const svgBlob = new Blob([diagram.svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width || 1200;
      canvas.height = img.height || 800;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#07101f';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const pngUrl = canvas.toDataURL('image/png');
        const a = document.createElement('a');
        a.href = pngUrl;
        a.download = `${diagram.title.replace(/\s+/g, '_').toLowerCase()}.png`;
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-24 px-4">
      {onNavigate && (
        <button
          onClick={() => onNavigate(AppView.TOOLS)}
          className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-black uppercase tracking-widest"
        >
          <ArrowLeft size={16} /> Back to Arsenal
        </button>
      )}

      <header className="space-y-2">
        <span className="px-2.5 py-1 bg-cyan-500/15 text-cyan-400 text-[10px] font-black uppercase tracking-widest border border-cyan-500/25 rounded inline-block">
          Vector Concept Studio
        </span>
        <h1 className="text-4xl font-black italic uppercase tracking-tighter">
          Diagram & Image Studio
        </h1>
        <p className="text-zinc-400 text-base">
          Create labeled scientific diagrams, circuit schematics, and study visuals exportable in SVG
          & PNG.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          <div className="card-glass p-7 rounded-3xl border border-zinc-800 space-y-6 shadow-2xl">
            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Sparkles size={14} className="text-cyan-400" /> Concept Prompt
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g. Cross-section of a human nephron with labeled Bowman's capsule, Carnot heat engine P-V diagram, or TCP 3-way handshake..."
                className="w-full bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-white placeholder-zinc-600 text-sm outline-none focus:border-cyan-500 min-h-[140px] resize-none"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Layout size={14} className="text-cyan-400" /> Canvas Aspect Ratio
              </label>
              <div className="grid grid-cols-4 gap-2">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio}
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-2.5 rounded-xl text-xs font-black border transition-all ${
                      aspectRatio === ratio
                        ? 'bg-cyan-500 border-cyan-400 text-black'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt.trim()}
              className="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 disabled:opacity-40"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={18} /> Synthesizing SVG...
                </>
              ) : (
                <>
                  <Wand2 size={18} /> Generate Diagram
                </>
              )}
            </button>
          </div>

          {error && (
            <div className="p-4 bg-red-950/50 border border-red-500/40 rounded-2xl flex items-center gap-3 text-red-200 text-xs font-bold">
              <AlertCircle size={17} /> {error}
            </div>
          )}

          <div className="p-5 bg-cyan-500/5 border border-cyan-500/20 rounded-2xl flex items-start gap-3">
            <Info className="text-cyan-400 shrink-0 mt-0.5" size={17} />
            <p className="text-xs text-zinc-400 leading-relaxed">
              Generates crisp resolution-independent vector diagrams using Gemini server synthesis.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="card-glass rounded-3xl border border-zinc-800 min-h-[480px] h-full flex flex-col justify-between bg-[#050811] p-6">
            {isGenerating ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="text-cyan-400 animate-spin" size={40} />
                <h3 className="text-lg font-black uppercase italic">Drawing Vector Labels...</h3>
              </div>
            ) : diagram ? (
              <div className="space-y-5 flex-1 flex flex-col justify-between">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-black text-white">{diagram.title}</h3>
                    <p className="text-xs text-zinc-400">{diagram.caption}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={downloadSvg}
                      className="px-4 py-2 bg-zinc-900 border border-zinc-700 hover:border-cyan-400 rounded-xl text-xs font-bold flex items-center gap-1.5"
                    >
                      <Download size={14} /> SVG
                    </button>
                    <button
                      onClick={downloadPng}
                      className="px-4 py-2 bg-[#00d1ff] text-black rounded-xl text-xs font-black flex items-center gap-1.5"
                    >
                      <Download size={14} /> PNG
                    </button>
                  </div>
                </div>

                <div
                  className="w-full rounded-2xl overflow-hidden border border-zinc-800 bg-[#07101f] flex items-center justify-center"
                  dangerouslySetInnerHTML={{ __html: diagram.svgCode }}
                />

                {diagram.keyLabels?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {diagram.keyLabels.map((lbl, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-[11px] font-bold text-cyan-300"
                      >
                        {lbl}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 text-zinc-600">
                <ImageIcon size={64} strokeWidth={1.25} />
                <p className="text-xs font-black uppercase tracking-widest">
                  Diagram Stage Ready
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ImageStudio;
