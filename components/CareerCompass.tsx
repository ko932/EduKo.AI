import React, { useState } from 'react';
import {
  Compass,
  MapPin,
  Wallet,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Star,
  Building2,
  GraduationCap,
  RefreshCcw,
  ArrowLeft,
  Sparkles,
  Award,
} from 'lucide-react';
import { evaluateCareerPath } from '../services/geminiService';
import { CareerAnalysis, AppView } from '../types';

interface CareerCompassProps {
  onNavigate: (view: AppView) => void;
}

const CareerCompass: React.FC<CareerCompassProps> = ({ onNavigate }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<CareerAnalysis | null>(null);

  const [stream, setStream] = useState('');
  const [budget, setBudget] = useState('');
  const [location, setLocation] = useState('');
  const [examScore, setExamScore] = useState('');

  const handleSearch = async () => {
    if (!stream.trim() || !budget.trim() || !location.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await evaluateCareerPath({ stream, budget, location, examScore });
      if (!result || !Array.isArray(result.suggestedColleges)) {
        throw new Error('Could not parse college recommendations.');
      }
      setAnalysis(result);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Unable to analyze colleges right now. Please retry.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-6">
        <div className="relative w-28 h-28">
          <div className="absolute inset-0 border-4 border-cyan-500/20 rounded-full" />
          <div className="absolute inset-0 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          <Compass className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-cyan-400" size={40} />
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black uppercase italic">Scanning the Academic Horizon...</h2>
          <p className="text-zinc-400 text-sm max-w-md mx-auto">
            Analyzing placement records, fee ROI, cutoffs, and campus outcomes for {stream}.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto pb-24 px-4">
      <button
        onClick={() => onNavigate(AppView.TOOLS)}
        className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-xs font-black uppercase tracking-widest group mb-8"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Back to Arsenal
      </button>

      {!analysis ? (
        <div className="space-y-10 animate-in fade-in duration-500">
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <div className="w-16 h-16 bg-cyan-500/10 text-cyan-400 rounded-2xl flex items-center justify-center mx-auto border border-cyan-500/20">
              <Compass size={34} />
            </div>
            <h1 className="text-4xl font-black tracking-tight uppercase italic">Career Compass</h1>
            <p className="text-zinc-400 text-base">
              Match colleges and career trajectories with AI-driven ROI insights, fees, and placement data.
            </p>
          </div>

          {error && (
            <div className="max-w-4xl mx-auto p-4 bg-red-950/50 border border-red-500/40 rounded-2xl flex items-center gap-3 text-red-200 text-xs font-bold">
              <AlertCircle size={18} className="text-red-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <div className="card-glass p-7 rounded-3xl border border-zinc-800 space-y-5 shadow-2xl">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  <GraduationCap size={14} className="text-cyan-400" /> Academic Stream
                </label>
                <input
                  value={stream}
                  onChange={(e) => setStream(e.target.value)}
                  placeholder="e.g. Computer Science Engineering, MBBS, BBA..."
                  className="w-full bg-zinc-900/70 border border-zinc-800 rounded-2xl px-5 py-3.5 text-sm text-white outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  <Wallet size={14} className="text-cyan-400" /> Annual Budget (INR)
                </label>
                <input
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="e.g. 2-5 Lakhs per year"
                  className="w-full bg-zinc-900/70 border border-zinc-800 rounded-2xl px-5 py-3.5 text-sm text-white outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="card-glass p-7 rounded-3xl border border-zinc-800 space-y-5 shadow-2xl">
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  <MapPin size={14} className="text-cyan-400" /> Preferred Location
                </label>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Bangalore, Pune, Delhi NCR, Pan-India..."
                  className="w-full bg-zinc-900/70 border border-zinc-800 rounded-2xl px-5 py-3.5 text-sm text-white outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[11px] font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                  <Star size={14} className="text-cyan-400" /> Entrance Score (Optional)
                </label>
                <input
                  value={examScore}
                  onChange={(e) => setExamScore(e.target.value)}
                  placeholder="e.g. 96 percentile in JEE, 620 in NEET..."
                  className="w-full bg-zinc-900/70 border border-zinc-800 rounded-2xl px-5 py-3.5 text-sm text-white outline-none focus:border-cyan-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-center">
            <button
              onClick={handleSearch}
              disabled={!stream.trim() || !budget.trim() || !location.trim()}
              className="px-10 py-4 bg-cyan-500 hover:bg-cyan-400 text-black font-black uppercase tracking-wider text-xs rounded-2xl transition-all shadow-xl disabled:opacity-40 flex items-center gap-3 group"
            >
              Discover Best Colleges{' '}
              <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8 animate-in slide-in-from-bottom-6 duration-500">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-6">
            <div>
              <h2 className="text-3xl font-black uppercase italic">{stream} Matches</h2>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="px-3 py-1 bg-zinc-900 rounded-lg text-[10px] font-bold text-zinc-300 uppercase tracking-wider border border-zinc-800">
                  Budget: {budget}
                </span>
                <span className="px-3 py-1 bg-zinc-900 rounded-lg text-[10px] font-bold text-zinc-300 uppercase tracking-wider border border-zinc-800">
                  Location: {location}
                </span>
                {examScore && (
                  <span className="px-3 py-1 bg-cyan-500/10 rounded-lg text-[10px] font-bold text-cyan-300 uppercase tracking-wider border border-cyan-500/20">
                    Score: {examScore}
                  </span>
                )}
              </div>
            </div>
            <button
              onClick={() => setAnalysis(null)}
              className="flex items-center gap-2 px-5 py-3 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-bold uppercase tracking-wider text-zinc-200 transition-all w-fit"
            >
              <RefreshCcw size={15} /> New Search
            </button>
          </div>

          {/* MARKET OUTLOOK & STRATEGY */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-glass p-6 rounded-3xl border border-zinc-800 space-y-3">
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-black uppercase tracking-widest">
                <TrendingUp size={16} /> Market & Industry Outlook
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">{analysis.marketOutlook}</p>
            </div>
            <div className="card-glass p-6 rounded-3xl border border-emerald-500/25 bg-emerald-500/5 space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-black uppercase tracking-widest">
                <Sparkles size={16} /> Strategic Career Advice
              </div>
              <p className="text-sm text-zinc-200 leading-relaxed">{analysis.strategicAdvice}</p>
            </div>
          </div>

          {/* SUGGESTED COLLEGES */}
          <div className="space-y-4">
            <h3 className="text-lg font-black uppercase tracking-wider flex items-center gap-2">
              <Building2 size={18} className="text-cyan-400" /> Recommended Institutions (
              {analysis.suggestedColleges.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {analysis.suggestedColleges.map((col, idx) => (
                <div
                  key={idx}
                  className="card-glass p-6 rounded-3xl border border-zinc-800 hover:border-cyan-500/40 transition-all space-y-5 flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-xl font-black text-white leading-tight">{col.name}</h4>
                        <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-1">
                          <MapPin size={12} className="text-cyan-400" /> {col.location}
                        </p>
                      </div>
                      <div className="px-3 py-1.5 bg-amber-500/15 border border-amber-500/30 rounded-xl flex items-center gap-1.5 text-amber-300 text-xs font-black shrink-0">
                        <Award size={14} /> {col.rating}/10
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 bg-zinc-900/80 border border-zinc-800 rounded-xl">
                        <span className="text-[10px] font-bold uppercase text-zinc-500 block">
                          Estimated Fees
                        </span>
                        <span className="font-bold text-white">{col.estimatedFees}</span>
                      </div>
                      <div className="p-3 bg-zinc-900/80 border border-zinc-800 rounded-xl">
                        <span className="text-[10px] font-bold uppercase text-zinc-500 block">
                          Placements
                        </span>
                        <span className="font-bold text-emerald-400">{col.placementHighlights}</span>
                      </div>
                    </div>

                    <div className="p-3.5 bg-zinc-950/70 border border-zinc-800/80 rounded-xl">
                      <span className="text-[10px] font-bold uppercase text-zinc-500 block mb-1">
                        Admission Pathway
                      </span>
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {col.admissionProcess}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-black uppercase text-emerald-400">
                          Key Strengths
                        </span>
                        {(col.pros || []).map((pro, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-zinc-300">
                            <CheckCircle size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                            <span>{pro}</span>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1.5">
                        <span className="text-[10px] font-black uppercase text-amber-400">
                          Trade-offs
                        </span>
                        {(col.cons || []).map((con, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs text-zinc-400">
                            <AlertCircle size={13} className="text-amber-400 shrink-0 mt-0.5" />
                            <span>{con}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CareerCompass;
