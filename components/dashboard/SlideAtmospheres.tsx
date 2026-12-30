import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence, MotionValue } from 'motion/react';

export type CarouselSlideId =
  | 'mock_exams'
  | 'live_mentor'
  | 'smart_notes'
  | 'study_room'
  | 'ai_video'
  | 'flashcards';

export interface SlideAtmosphereProps {
  slideId: CarouselSlideId;
  isActive: boolean;
  activationKey: number;
  reducedMotion: boolean;
  isLightTheme?: boolean;
  image?: string;
  imageAlt?: string;
  imgTranslateX: MotionValue<string>;
}

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

/** Shared crisp pointer cursor SVG inspired by the Practice Exams reference video. */
const AnimatedCursor: React.FC<{ isLightTheme: boolean; clicking?: boolean }> = ({
  isLightTheme,
  clicking = false,
}) => (
  <motion.div
    animate={{ scale: clicking ? 0.78 : 1 }}
    transition={{ duration: 0.14, ease: 'easeOut' }}
    className="relative drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
  >
    {clicking && (
      <motion.span
        initial={{ scale: 0.4, opacity: 0.9 }}
        animate={{ scale: 2.4, opacity: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className={`absolute -top-1 -left-1 w-4 h-4 rounded-full border-2 ${
          isLightTheme ? 'border-sky-500' : 'border-[#00d1ff]'
        }`}
      />
    )}
    <svg width="16" height="18" viewBox="0 0 18 20" fill="none">
      <path
        d="M2 1.5L15.5 10.5L9.2 11.7L6.5 17.8L2 1.5Z"
        fill={isLightTheme ? '#0f172a' : '#ffffff'}
        stroke={isLightTheme ? '#ffffff' : '#00d1ff'}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  </motion.div>
);

/**
 * Slide 01 — Practice Exams
 * Live interactive exam-to-mastery UI sequence directly inspired by the uploaded reference video:
 * Question 01 appears -> timer ticks -> cursor glides over options -> clicks A -> glows cyan w/ check
 * -> sidebar palette checks off -> morphs smoothly into 92% Mastery ring + sparkline chart!
 */
const PracticeExamsScene: React.FC<Omit<SlideAtmosphereProps, 'slideId'>> = ({
  isActive,
  reducedMotion,
  isLightTheme = false,
}) => {
  // Phase loop: 0 = idle/enter, 1 = cursor on C, 2 = cursor on B, 3 = click A (cyan glow), 4 = Mastery Dashboard
  const [phase, setPhase] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(59);

  useEffect(() => {
    if (!isActive || reducedMotion) {
      setPhase(3);
      setSecondsLeft(54);
      return;
    }

    setPhase(0);
    setSecondsLeft(59);

    const schedule: Array<[number, () => void]> = [
      [550, () => setPhase(1)],
      [1250, () => setPhase(2)],
      [2000, () => setPhase(3)],
      [3500, () => setPhase(4)],
      [6200, () => setPhase(0)],
    ];

    let timers: number[] = [];
    const runCycle = () => {
      setPhase(0);
      setSecondsLeft(59);
      timers = schedule.map(([ms, fn]) => window.setTimeout(fn, ms));
    };

    runCycle();
    const cycleInterval = window.setInterval(runCycle, 6500);
    const tickInterval = window.setInterval(() => {
      setSecondsLeft((s) => (s > 45 ? s - 1 : 59));
    }, 1000);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearInterval(cycleInterval);
      window.clearInterval(tickInterval);
    };
  }, [isActive, reducedMotion]);

  const options = [
    { key: 'A', label: '3x² − 6x + 2' },
    { key: 'B', label: '3x² − 3x + 2' },
    { key: 'C', label: '3x² − 6x − 5' },
  ];

  const cursorPos =
    phase === 0
      ? { x: 165, y: 122, opacity: 0 }
      : phase === 1
      ? { x: 112, y: 112, opacity: 1 }
      : phase === 2
      ? { x: 112, y: 84, opacity: 1 }
      : phase === 3
      ? { x: 96, y: 56, opacity: 1 }
      : { x: 140, y: 80, opacity: 0 };

  const paletteItems = [1, 2, 3, 4, 5, 6];

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 overflow-hidden">
      {/* Subtle ambient glow behind UI frame */}
      <motion.div
        animate={
          isActive && !reducedMotion
            ? { opacity: [0.35, 0.72, 0.35], scale: [0.96, 1.05, 0.96] }
            : { opacity: 0.32 }
        }
        transition={{ duration: 4.5, repeat: isActive && !reducedMotion ? Infinity : 0, ease: 'easeInOut' }}
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isLightTheme
            ? 'radial-gradient(circle at 50% 48%, rgba(14,165,233,0.22), transparent 68%)'
            : 'radial-gradient(circle at 50% 48%, rgba(0,209,255,0.24), transparent 68%)',
        }}
      />

      {/* Mini Digital Exam Frame */}
      <div
        className={`relative w-full h-full rounded-xl border overflow-hidden backdrop-blur-md p-2.5 flex flex-col justify-between ${
          isLightTheme
            ? 'bg-white/94 border-sky-200/90 shadow-[0_14px_30px_-14px_rgba(2,132,199,0.24)]'
            : 'bg-[#07111a]/92 border-cyan-400/25 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.92),inset_0_1px_0_rgba(255,255,255,0.08)]'
        }`}
      >
        <AnimatePresence mode="wait">
          {phase < 4 ? (
            <motion.div
              key="exam-view"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
              className="relative flex-1 flex flex-col justify-between gap-2"
            >
              {/* Top Question + Timer Bar */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[8.5px] font-mono font-bold uppercase tracking-wider ${
                        isLightTheme ? 'text-sky-600' : 'text-[#00d1ff]'
                      }`}
                    >
                      Question 01
                    </span>
                  </div>
                  <p
                    className={`text-[9.5px] font-semibold leading-tight mt-0.5 truncate ${
                      isLightTheme ? 'text-slate-800' : 'text-white'
                    }`}
                  >
                    d/dx (x³ − 3x² + 2x − 5)
                  </p>
                </div>
                <span
                  className={`shrink-0 px-1.5 py-0.5 rounded-md font-mono text-[9.5px] font-bold tabular-nums ${
                    isLightTheme
                      ? 'bg-sky-500 text-white'
                      : 'bg-[#00d1ff] text-[#041018]'
                  }`}
                >
                  14:{String(secondsLeft).padStart(2, '0')}
                </span>
              </div>

              {/* Options + Sidebar Palette */}
              <div className="flex gap-2 flex-1 items-center min-h-0">
                <div className="flex-1 space-y-1.5">
                  {options.map((opt, idx) => {
                    const isSelected = phase === 3 && opt.key === 'A';
                    const isHovered =
                      (phase === 1 && opt.key === 'C') || (phase === 2 && opt.key === 'B');
                    return (
                      <motion.div
                        key={opt.key}
                        initial={reducedMotion ? false : { opacity: 0, x: -8 }}
                        animate={{
                          opacity: 1,
                          x: 0,
                          scale: isSelected ? 1.02 : 1,
                        }}
                        transition={{
                          opacity: { duration: 0.28, delay: idx * 0.08 },
                          x: { duration: 0.28, delay: idx * 0.08 },
                          scale: { duration: 0.2 },
                        }}
                        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border text-[9px] font-mono transition-colors ${
                          isSelected
                            ? isLightTheme
                              ? 'bg-sky-500 border-sky-500 text-white shadow-[0_6px_16px_-4px_rgba(2,132,199,0.55)]'
                              : 'bg-[#00d1ff] border-[#00d1ff] text-[#041018] font-bold shadow-[0_0_18px_-3px_rgba(0,209,255,0.75)]'
                            : isHovered
                            ? isLightTheme
                              ? 'bg-sky-50 border-sky-400 text-slate-800'
                              : 'bg-cyan-400/12 border-cyan-300/60 text-white'
                            : isLightTheme
                            ? 'bg-slate-50 border-slate-200 text-slate-700'
                            : 'bg-white/[0.04] border-white/10 text-zinc-300'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded-full flex items-center justify-center text-[8px] font-bold shrink-0 ${
                            isSelected
                              ? isLightTheme
                                ? 'bg-white text-sky-600'
                                : 'bg-white text-[#041018]'
                              : isLightTheme
                              ? 'bg-white border border-slate-300 text-slate-600'
                              : 'bg-white/10 text-white/80'
                          }`}
                        >
                          {isSelected ? '✓' : opt.key}
                        </span>
                        <span className="truncate">{opt.label}</span>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Mini Question Palette + Progress Ring */}
                <div
                  className={`w-[56px] shrink-0 rounded-lg border p-1.5 flex flex-col items-center gap-1.5 ${
                    isLightTheme
                      ? 'bg-slate-50/90 border-slate-200'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="grid grid-cols-3 gap-0.5 w-full">
                    {paletteItems.map((n) => {
                      const done = n === 1 && phase >= 3;
                      return (
                        <span
                          key={n}
                          className={`h-3.5 rounded-[3px] text-[7px] font-mono flex items-center justify-center transition-colors ${
                            done
                              ? isLightTheme
                                ? 'bg-sky-500 text-white font-bold'
                                : 'bg-[#00d1ff] text-[#041018] font-bold'
                              : n === 1
                              ? isLightTheme
                                ? 'border border-sky-500 text-sky-600'
                                : 'border border-cyan-300 text-cyan-200'
                              : isLightTheme
                              ? 'bg-slate-200/70 text-slate-500'
                              : 'bg-white/10 text-zinc-400'
                          }`}
                        >
                          {done ? '✓' : n}
                        </span>
                      );
                    })}
                  </div>
                  <div className="relative w-9 h-9 flex items-center justify-center">
                    <svg viewBox="0 0 36 36" className="w-full h-full -rotate-90">
                      <circle
                        cx="18"
                        cy="18"
                        r="14"
                        stroke={isLightTheme ? '#e2e8f0' : 'rgba(255,255,255,0.12)'}
                        strokeWidth="3.5"
                        fill="none"
                      />
                      <motion.circle
                        cx="18"
                        cy="18"
                        r="14"
                        stroke={isLightTheme ? '#0284c7' : '#00d1ff'}
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={88}
                        animate={{ strokeDashoffset: phase >= 3 ? 64 : 84 }}
                        transition={{ duration: 0.45, ease: EASE_EDITORIAL }}
                      />
                    </svg>
                    <span
                      className={`absolute text-[8px] font-mono font-bold tabular-nums ${
                        isLightTheme ? 'text-slate-800' : 'text-white'
                      }`}
                    >
                      {phase >= 3 ? '4%' : '0%'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Animated Cursor */}
              {!reducedMotion && isActive && (
                <motion.div
                  animate={cursorPos}
                  transition={{ duration: 0.52, ease: EASE_EDITORIAL }}
                  className="absolute top-0 left-0 pointer-events-none z-20"
                >
                  <AnimatedCursor isLightTheme={isLightTheme} clicking={phase === 3} />
                </motion.div>
              )}
            </motion.div>
          ) : (
            /* Phase 4 — Instant Mastery Analytics Reveal (from Reference Video end frame!) */
            <motion.div
              key="mastery-view"
              initial={{ opacity: 0, scale: 0.94, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.42, ease: EASE_EDITORIAL }}
              className="flex-1 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
                    <svg viewBox="0 0 44 44" className="w-full h-full -rotate-90">
                      <circle
                        cx="22"
                        cy="22"
                        r="18"
                        stroke={isLightTheme ? '#e2e8f0' : 'rgba(255,255,255,0.12)'}
                        strokeWidth="4"
                        fill="none"
                      />
                      <motion.circle
                        cx="22"
                        cy="22"
                        r="18"
                        stroke={isLightTheme ? '#0284c7' : '#00d1ff'}
                        strokeWidth="4"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={113}
                        initial={{ strokeDashoffset: 113 }}
                        animate={{ strokeDashoffset: 9 }}
                        transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
                      />
                    </svg>
                    <span
                      className={`absolute text-[10px] font-mono font-extrabold ${
                        isLightTheme ? 'text-slate-900' : 'text-white'
                      }`}
                    >
                      92%
                    </span>
                  </div>
                  <div>
                    <div
                      className={`text-[9px] font-mono uppercase tracking-wider font-bold ${
                        isLightTheme ? 'text-sky-600' : 'text-[#00d1ff]'
                      }`}
                    >
                      Mastery Score
                    </div>
                    <div
                      className={`text-[10px] font-bold ${
                        isLightTheme ? 'text-slate-800' : 'text-white'
                      }`}
                    >
                      Calculus · 92% Acc
                    </div>
                    <div
                      className={`text-[8.5px] font-mono ${
                        isLightTheme ? 'text-slate-500' : 'text-zinc-400'
                      }`}
                    >
                      Time 14m 05s
                    </div>
                  </div>
                </div>
              </div>

              {/* Animated Live Sparkline Chart */}
              <div
                className={`rounded-lg border p-1.5 ${
                  isLightTheme ? 'bg-sky-50/70 border-sky-200/70' : 'bg-white/[0.03] border-cyan-300/18'
                }`}
              >
                <svg viewBox="0 0 180 38" fill="none" className="w-full h-9">
                  <motion.path
                    d="M4 32 L34 25 L62 28 L94 14 L126 17 L154 7 L176 5"
                    stroke={isLightTheme ? '#0284c7' : '#00d1ff'}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.9, ease: EASE_EDITORIAL }}
                  />
                  {[
                    [34, 25],
                    [94, 14],
                    [154, 7],
                    [176, 5],
                  ].map(([cx, cy], i) => (
                    <motion.circle
                      key={i}
                      cx={cx}
                      cy={cy}
                      r="2.6"
                      fill={isLightTheme ? '#0284c7' : '#67e8f9'}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.16, duration: 0.25 }}
                    />
                  ))}
                </svg>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

/**
 * Slide 02 — Live Voice Mentor
 * Live 3D voice studio UI: pulsing Ko AI voice orb, expanding vocal rings,
 * dynamic equalizer bars, and cycling live speech captions.
 */
const LiveMentorScene: React.FC<Omit<SlideAtmosphereProps, 'slideId'>> = ({
  isActive,
  reducedMotion,
  isLightTheme = false,
}) => {
  const captions = [
    '“Let’s break down this theorem...”',
    '“Step 2: factor out the common term”',
    '“Spot on! Ready for the next drill?”',
  ];
  const [capIdx, setCapIdx] = useState(0);

  useEffect(() => {
    if (!isActive || reducedMotion) {
      setCapIdx(0);
      return;
    }
    const id = window.setInterval(() => setCapIdx((i) => (i + 1) % captions.length), 2400);
    return () => window.clearInterval(id);
  }, [isActive, reducedMotion]);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 overflow-hidden">
      <div
        className={`relative w-full h-full rounded-xl border overflow-hidden backdrop-blur-md p-2.5 flex flex-col items-center justify-between ${
          isLightTheme
            ? 'bg-white/94 border-sky-200/90 shadow-[0_14px_30px_-14px_rgba(2,132,199,0.22)]'
            : 'bg-[#060f1c]/92 border-cyan-400/25 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.9)]'
        }`}
      >
        <div className="w-full flex items-center justify-between">
          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
            <motion.span
              animate={isActive && !reducedMotion ? { opacity: [0.4, 1, 0.4] } : { opacity: 1 }}
              transition={{ duration: 1.2, repeat: isActive && !reducedMotion ? Infinity : 0 }}
              className="w-1.5 h-1.5 rounded-full bg-emerald-400"
            />
            LIVE VOICE
          </span>
          <span className={`text-[8px] font-mono ${isLightTheme ? 'text-slate-500' : 'text-zinc-400'}`}>
            Ko AI · 3D
          </span>
        </div>

        {/* Pulsing Voice Core + Rings */}
        <div className="relative flex items-center justify-center my-auto w-20 h-20">
          {!reducedMotion && isActive && (
            <>
              <motion.span
                animate={{ scale: [0.65, 1.45], opacity: [0.7, 0] }}
                transition={{ duration: 2.0, repeat: Infinity, ease: 'easeOut' }}
                className={`absolute w-14 h-14 rounded-full border ${
                  isLightTheme ? 'border-sky-400/60' : 'border-cyan-300/60'
                }`}
              />
              <motion.span
                animate={{ scale: [0.65, 1.45], opacity: [0.6, 0] }}
                transition={{ duration: 2.0, delay: 0.85, repeat: Infinity, ease: 'easeOut' }}
                className={`absolute w-14 h-14 rounded-full border ${
                  isLightTheme ? 'border-sky-500/50' : 'border-[#00d1ff]/50'
                }`}
              />
            </>
          )}
          <motion.div
            animate={isActive && !reducedMotion ? { scale: [1, 1.12, 0.96, 1.08, 1] } : { scale: 1 }}
            transition={{ duration: 2.6, repeat: isActive && !reducedMotion ? Infinity : 0, ease: 'easeInOut' }}
            className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center gap-[2.5px] ${
              isLightTheme
                ? 'bg-gradient-to-br from-sky-400 to-blue-600 shadow-[0_8px_24px_-4px_rgba(2,132,199,0.55)]'
                : 'bg-gradient-to-br from-cyan-300 via-[#00d1ff] to-blue-600 shadow-[0_0_28px_-2px_rgba(0,209,255,0.68)]'
            }`}
          >
            {[0.45, 0.9, 1, 0.72, 0.5].map((h, i) => (
              <motion.span
                key={i}
                animate={
                  isActive && !reducedMotion
                    ? { scaleY: [0.35, h * 1.15, 0.45, h, 0.35] }
                    : { scaleY: h }
                }
                transition={{
                  duration: 0.9 + (i % 2) * 0.22,
                  delay: i * 0.1,
                  repeat: isActive && !reducedMotion ? Infinity : 0,
                  ease: 'easeInOut',
                }}
                className="w-[2.5px] h-5 rounded-full bg-white origin-center"
              />
            ))}
          </motion.div>
        </div>

        {/* Live Animated Caption Strip */}
        <div
          className={`w-full rounded-lg border px-2 py-1.5 text-center min-h-[26px] flex items-center justify-center overflow-hidden ${
            isLightTheme
              ? 'bg-slate-50 border-slate-200 text-slate-700'
              : 'bg-white/[0.04] border-white/10 text-zinc-200'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={capIdx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.3, ease: EASE_EDITORIAL }}
              className="text-[8.5px] font-medium truncate"
            >
              {captions[capIdx]}
            </motion.span>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 03 — Smart AI Notes
 * Live note generation sequence: prompt pill -> structured lines drawing smoothly
 * -> connected mini mind-map nodes lighting up -> formula chip shimmer.
 */
const SmartNotesScene: React.FC<Omit<SlideAtmosphereProps, 'slideId'>> = ({
  isActive,
  reducedMotion,
  isLightTheme = false,
}) => {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!isActive || reducedMotion) {
      setStep(3);
      return;
    }
    const run = () => {
      setStep(0);
      const t1 = window.setTimeout(() => setStep(1), 500);
      const t2 = window.setTimeout(() => setStep(2), 1400);
      const t3 = window.setTimeout(() => setStep(3), 2300);
      return [t1, t2, t3];
    };
    let ts = run();
    const loop = window.setInterval(() => {
      ts.forEach((t) => window.clearTimeout(t));
      ts = run();
    }, 5000);
    return () => {
      ts.forEach((t) => window.clearTimeout(t));
      window.clearInterval(loop);
    };
  }, [isActive, reducedMotion]);

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 overflow-hidden">
      <div
        className={`relative w-full h-full rounded-xl border overflow-hidden backdrop-blur-md p-2.5 flex flex-col justify-between gap-2 ${
          isLightTheme
            ? 'bg-white/94 border-amber-200/90 shadow-[0_14px_30px_-14px_rgba(245,158,11,0.18)]'
            : 'bg-[#110e15]/92 border-amber-300/25 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.9)]'
        }`}
      >
        {/* Prompt Chip */}
        <div
          className={`flex items-center justify-between px-2 py-1 rounded-lg border text-[8.5px] font-mono ${
            isLightTheme
              ? 'bg-amber-50 border-amber-200 text-amber-800'
              : 'bg-amber-400/10 border-amber-300/25 text-amber-200'
          }`}
        >
          <span className="truncate">✦ Summarize Chapter 04</span>
          {!reducedMotion && isActive && (
            <motion.span
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.9, repeat: Infinity }}
              className="w-1 h-2.5 bg-current rounded-sm shrink-0 ml-1"
            />
          )}
        </div>

        {/* Structured Generated Bullet Bars */}
        <div className="space-y-1.5">
          {[
            { w: '92%', tag: 'Core Idea', color: 'cyan' },
            { w: '78%', tag: 'Key Rule', color: 'amber' },
            { w: '85%', tag: 'Recall Drill', color: 'cyan' },
          ].map((row, idx) => (
            <motion.div
              key={row.tag}
              animate={{ opacity: step >= idx + 1 ? 1 : 0.2, x: step >= idx + 1 ? 0 : -6 }}
              transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
              className="flex items-center gap-1.5"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  row.color === 'amber'
                    ? isLightTheme
                      ? 'bg-amber-500'
                      : 'bg-amber-300'
                    : isLightTheme
                    ? 'bg-sky-500'
                    : 'bg-[#00d1ff]'
                }`}
              />
              <div className="flex-1 h-2 rounded-full overflow-hidden bg-slate-500/15">
                <motion.div
                  animate={{ width: step >= idx + 1 ? row.w : '12%' }}
                  transition={{ duration: 0.55, ease: EASE_EDITORIAL }}
                  className={`h-full rounded-full ${
                    row.color === 'amber'
                      ? isLightTheme
                        ? 'bg-amber-400/85'
                        : 'bg-amber-300/65'
                      : isLightTheme
                      ? 'bg-sky-500/80'
                      : 'bg-[#00d1ff]/70'
                  }`}
                />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Connected Mini Mind Map */}
        <div
          className={`relative rounded-lg border px-2 py-1.5 flex items-center justify-between ${
            isLightTheme ? 'bg-slate-50 border-slate-200' : 'bg-white/[0.03] border-white/10'
          }`}
        >
          <span
            className={`px-1.5 py-0.5 rounded text-[7.5px] font-mono font-bold ${
              isLightTheme ? 'bg-sky-100 text-sky-700' : 'bg-cyan-400/20 text-cyan-200'
            }`}
          >
            Topic
          </span>
          <svg viewBox="0 0 46 14" fill="none" className="w-10 h-3.5">
            <motion.path
              d="M0 7 L46 7"
              stroke={isLightTheme ? '#0284c7' : '#00d1ff'}
              strokeWidth="1.4"
              strokeDasharray="3 3"
              animate={isActive && !reducedMotion ? { pathLength: [0, 1] } : { pathLength: 1 }}
              transition={{ duration: 1.4, repeat: isActive && !reducedMotion ? Infinity : 0 }}
            />
          </svg>
          <span
            className={`px-1.5 py-0.5 rounded text-[7.5px] font-mono font-bold ${
              isLightTheme ? 'bg-amber-100 text-amber-800' : 'bg-amber-400/20 text-amber-200'
            }`}
          >
            Formula
          </span>
          <svg viewBox="0 0 46 14" fill="none" className="w-10 h-3.5">
            <motion.path
              d="M0 7 L46 7"
              stroke={isLightTheme ? '#d97706' : '#fbbf24'}
              strokeWidth="1.4"
              strokeDasharray="3 3"
              animate={isActive && !reducedMotion ? { pathLength: [0, 1] } : { pathLength: 1 }}
              transition={{ duration: 1.4, delay: 0.4, repeat: isActive && !reducedMotion ? Infinity : 0 }}
            />
          </svg>
          <span
            className={`px-1.5 py-0.5 rounded text-[7.5px] font-mono font-bold ${
              isLightTheme ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-400/20 text-emerald-200'
            }`}
          >
            Quiz
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 04 — Interactive Study Room
 * Live shared chalkboard drawing a parabola + formula reveal + moving mentor cursor badge.
 */
const StudyRoomScene: React.FC<Omit<SlideAtmosphereProps, 'slideId'>> = ({
  isActive,
  reducedMotion,
  isLightTheme = false,
}) => {
  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 overflow-hidden">
      <div
        className={`relative w-full h-full rounded-xl border overflow-hidden backdrop-blur-md p-2.5 flex flex-col justify-between ${
          isLightTheme
            ? 'bg-white/94 border-teal-200/90 shadow-[0_14px_30px_-14px_rgba(13,148,136,0.2)]'
            : 'bg-[#051417]/92 border-teal-300/25 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.9)]'
        }`}
      >
        <div
          className={`absolute inset-0 pointer-events-none ${
            isLightTheme
              ? 'bg-[linear-gradient(to_right,rgba(13,148,136,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(13,148,136,0.06)_1px,transparent_1px)] bg-[size:16px_16px]'
              : 'bg-[linear-gradient(to_right,rgba(45,212,191,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(45,212,191,0.06)_1px,transparent_1px)] bg-[size:16px_16px]'
          }`}
        />

        <div className="relative flex items-center justify-between">
          <span
            className={`text-[8px] font-mono font-bold uppercase tracking-wider ${
              isLightTheme ? 'text-teal-700' : 'text-teal-300'
            }`}
          >
            Live Board
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[7.5px] font-mono border ${
              isLightTheme
                ? 'bg-teal-50 border-teal-200 text-teal-700'
                : 'bg-teal-400/12 border-teal-300/25 text-teal-200'
            }`}
          >
            dy/dx = 2x
          </span>
        </div>

        {/* Animated Chalk Drawing Graph */}
        <svg viewBox="0 0 180 76" fill="none" className="relative w-full h-[84px]">
          {/* Axes */}
          <path
            d="M18 66 L166 66 M18 66 L18 10"
            stroke={isLightTheme ? 'rgba(15,23,42,0.2)' : 'rgba(255,255,255,0.22)'}
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          {/* Smooth Parabola */}
          <motion.path
            d="M24 62 Q 92 60, 158 14"
            stroke={isLightTheme ? '#0d9488' : '#5eead4'}
            strokeWidth="2.4"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={
              isActive && !reducedMotion
                ? { pathLength: [0, 1, 1, 0] }
                : { pathLength: 1 }
            }
            transition={{ duration: 4.4, repeat: isActive && !reducedMotion ? Infinity : 0, ease: 'easeInOut' }}
          />
          {/* Tangent Slope Line */}
          <motion.path
            d="M72 56 L146 20"
            stroke={isLightTheme ? '#0284c7' : '#38bdf8'}
            strokeWidth="1.5"
            strokeDasharray="4 3"
            animate={
              isActive && !reducedMotion
                ? { opacity: [0, 0, 1, 0] }
                : { opacity: 0.7 }
            }
            transition={{ duration: 4.4, times: [0, 0.35, 0.75, 1], repeat: isActive && !reducedMotion ? Infinity : 0 }}
          />
          {/* Live Ko Mentor Pointer */}
          {!reducedMotion && isActive && (
            <motion.g
              animate={{
                x: [24, 62, 102, 134, 158, 24],
                y: [62, 57, 46, 30, 14, 62],
              }}
              transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <circle r="3.5" fill={isLightTheme ? '#0d9488' : '#5eead4'} />
              <rect x="5" y="-12" width="18" height="10" rx="3" fill={isLightTheme ? '#0f172a' : '#00d1ff'} />
              <text
                x="14"
                y="-4.5"
                textAnchor="middle"
                fontSize="6.5"
                fontWeight="700"
                fill={isLightTheme ? '#ffffff' : '#041018'}
                fontFamily="monospace"
              >
                Ko
              </text>
            </motion.g>
          )}
        </svg>
      </div>
    </div>
  );
};

/**
 * Slide 05 — AI Video Studio
 * Mini animated video lesson player switching cleanly through Step 1 -> Step 2 -> Step 3
 * with pulsing play ring, animated scrub timeline, and ticking timecode.
 */
const VideoStudioScene: React.FC<Omit<SlideAtmosphereProps, 'slideId'>> = ({
  isActive,
  reducedMotion,
  isLightTheme = false,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const steps = [
    { label: '01 · Setup', eq: 'E = mc²', tc: '00:12' },
    { label: '02 · Derive', eq: 'F = dp / dt', tc: '00:28' },
    { label: '03 · Solve', eq: 'Δx = v₀t + ½at²', tc: '00:44' },
  ];

  useEffect(() => {
    if (!isActive || reducedMotion) {
      setStepIdx(0);
      return;
    }
    const id = window.setInterval(() => setStepIdx((i) => (i + 1) % steps.length), 2000);
    return () => window.clearInterval(id);
  }, [isActive, reducedMotion]);

  const current = steps[stepIdx];

  return (
    <div className="relative w-full h-full flex items-center justify-center p-2.5 overflow-hidden">
      <div
        className={`relative w-full h-full rounded-xl border overflow-hidden backdrop-blur-md flex flex-col justify-between ${
          isLightTheme
            ? 'bg-white/95 border-indigo-200/90 shadow-[0_14px_30px_-14px_rgba(79,70,229,0.22)]'
            : 'bg-[#090918]/92 border-indigo-400/28 shadow-[0_16px_36px_-14px_rgba(0,0,0,0.92)]'
        }`}
      >
        {/* Video Viewport */}
        <div
          className="relative flex-1 flex flex-col items-center justify-center p-2 overflow-hidden"
          style={{
            background: isLightTheme
              ? 'radial-gradient(circle at 50% 45%, rgba(224,231,255,0.85), #f8fafc 78%)'
              : 'radial-gradient(circle at 50% 45%, rgba(99,102,241,0.34), #090918 76%)',
          }}
        >
          <span
            className={`text-[8px] font-mono font-bold uppercase tracking-widest mb-1 ${
              isLightTheme ? 'text-indigo-600' : 'text-indigo-300'
            }`}
          >
            {current.label}
          </span>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.eq}
              initial={{ opacity: 0, scale: 0.9, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.05, y: -6 }}
              transition={{ duration: 0.35, ease: EASE_EDITORIAL }}
              className={`text-[15px] font-mono font-extrabold tracking-tight ${
                isLightTheme ? 'text-slate-900' : 'text-white'
              }`}
            >
              {current.eq}
            </motion.div>
          </AnimatePresence>

          {/* Subtle pulsing play indicator */}
          {!reducedMotion && isActive && (
            <motion.div
              animate={{ scale: [0.9, 1.35], opacity: [0.55, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeOut' }}
              className={`absolute bottom-2 right-2 w-6 h-6 rounded-full border ${
                isLightTheme ? 'border-indigo-500' : 'border-cyan-300'
              }`}
            />
          )}
          <div
            className={`absolute bottom-2 right-2 w-6 h-6 rounded-full flex items-center justify-center ${
              isLightTheme ? 'bg-indigo-600 text-white' : 'bg-white text-black'
            }`}
          >
            <div className="w-0 h-0 border-t-[3.5px] border-t-transparent border-b-[3.5px] border-b-transparent border-l-[6px] translate-x-[1px] border-l-current" />
          </div>
        </div>

        {/* Bottom Scrub Bar */}
        <div
          className={`px-2.5 py-1.5 border-t flex items-center gap-2 ${
            isLightTheme ? 'bg-white border-indigo-100' : 'bg-black/40 border-white/10'
          }`}
        >
          <span className={`text-[8px] font-mono tabular-nums ${isLightTheme ? 'text-slate-600' : 'text-zinc-300'}`}>
            {current.tc}
          </span>
          <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isLightTheme ? 'bg-indigo-100' : 'bg-white/12'}`}>
            <motion.div
              animate={isActive && !reducedMotion ? { scaleX: [0, 1] } : { scaleX: 0.45 }}
              transition={{ duration: 6.0, repeat: isActive && !reducedMotion ? Infinity : 0, ease: 'linear' }}
              className={`h-full w-full origin-left rounded-full ${
                isLightTheme
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-600'
                  : 'bg-gradient-to-r from-[#00d1ff] to-indigo-400'
              }`}
            />
          </div>
          <span className={`text-[8px] font-mono tabular-nums ${isLightTheme ? 'text-slate-400' : 'text-zinc-500'}`}>
            01:00
          </span>
        </div>
      </div>
    </div>
  );
};

/**
 * Slide 06 — Flashcards ("The Knowledge Flip")
 * Live active-recall deck: animated cursor taps the front card -> 3D flip 180° reveals answer
 * -> retention meter jumps 68% -> 94% -> smooth loop!
 */
const FlashcardsScene: React.FC<Omit<SlideAtmosphereProps, 'slideId'>> = ({
  isActive,
  reducedMotion,
  isLightTheme = false,
}) => {
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!isActive || reducedMotion) {
      setFlipped(true);
      return;
    }
    setFlipped(false);
    const run = () => {
      setFlipped(false);
      return window.setTimeout(() => setFlipped(true), 1200);
    };
    let t = run();
    const loop = window.setInterval(() => {
      window.clearTimeout(t);
      t = run();
    }, 4600);
    return () => {
      window.clearTimeout(t);
      window.clearInterval(loop);
    };
  }, [isActive, reducedMotion]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center p-2.5 gap-2 overflow-hidden">
      <div style={{ perspective: '950px' }} className="relative w-full flex-1 flex items-center justify-center">
        {/* Stacked Background Depth Cards */}
        <motion.div
          animate={isActive && !reducedMotion ? { rotateZ: [-9, -12, -9], x: [-22, -26, -22] } : { rotateZ: -10, x: -22 }}
          transition={{ duration: 4.5, repeat: isActive && !reducedMotion ? Infinity : 0, ease: 'easeInOut' }}
          className={`absolute w-[116px] h-[86px] rounded-xl border ${
            isLightTheme
              ? 'bg-slate-50 border-slate-200 shadow-sm'
              : 'bg-[#09111f]/90 border-white/15'
          }`}
        />
        <motion.div
          animate={isActive && !reducedMotion ? { rotateZ: [8, 12, 8], x: [22, 26, 22] } : { rotateZ: 9, x: 22 }}
          transition={{ duration: 4.2, repeat: isActive && !reducedMotion ? Infinity : 0, ease: 'easeInOut' }}
          className={`absolute w-[116px] h-[86px] rounded-xl border ${
            isLightTheme
              ? 'bg-white border-sky-200 shadow-sm'
              : 'bg-[#0a1626]/90 border-[#00d1ff]/28'
          }`}
        />

        {/* Hero Flip Card */}
        <motion.div
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: 0.72, ease: EASE_EDITORIAL }}
          style={{ transformStyle: 'preserve-3d' }}
          className="relative w-[138px] h-[94px] will-change-transform"
        >
          {/* Front Face */}
          <div
            style={{ backfaceVisibility: 'hidden', WebkitBackfaceVisibility: 'hidden' }}
            className={`absolute inset-0 rounded-xl border p-2.5 flex flex-col justify-between ${
              isLightTheme
                ? 'bg-white border-slate-200 shadow-[0_14px_28px_-12px_rgba(15,23,42,0.2)]'
                : 'bg-gradient-to-br from-[#0e192a] to-[#060c16] border-white/28 shadow-[0_16px_32px_-12px_rgba(0,0,0,0.92)]'
            }`}
          >
            <span className={`text-[7.5px] font-mono uppercase tracking-wider font-bold ${isLightTheme ? 'text-sky-600' : 'text-[#00d1ff]'}`}>
              Prompt
            </span>
            <p className={`text-[10px] font-bold leading-snug ${isLightTheme ? 'text-slate-900' : 'text-white'}`}>
              SI unit of electric flux?
            </p>
            <span className={`text-[7.5px] font-mono ${isLightTheme ? 'text-slate-400' : 'text-zinc-500'}`}>
              Tap to reveal →
            </span>
          </div>

          {/* Back Face */}
          <div
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
            }}
            className={`absolute inset-0 rounded-xl border p-2.5 flex flex-col justify-between overflow-hidden ${
              isLightTheme
                ? 'bg-gradient-to-br from-sky-50 to-white border-sky-400 shadow-[0_16px_32px_-12px_rgba(2,132,199,0.28)]'
                : 'bg-gradient-to-br from-[#082438] via-[#071321] to-[#050912] border-[#00d1ff]/70 shadow-[0_16px_36px_-10px_rgba(0,209,255,0.45)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[7.5px] font-mono uppercase tracking-wider font-bold ${isLightTheme ? 'text-sky-600' : 'text-[#00d1ff]'}`}>
                Answer
              </span>
              <span className="text-[9px] font-bold text-emerald-400">✓ Mastered</span>
            </div>
            <p className={`text-[11px] font-extrabold ${isLightTheme ? 'text-slate-900' : 'text-white'}`}>
              Volt-meter (V·m)
            </p>
            <div className="h-1 w-full rounded-full bg-emerald-400/25 overflow-hidden">
              <div className="h-full w-full bg-emerald-400 rounded-full" />
            </div>
          </div>
        </motion.div>

        {/* Animated Cursor Tapping to Flip */}
        {!reducedMotion && isActive && !flipped && (
          <motion.div
            initial={{ x: 56, y: 38, opacity: 0 }}
            animate={{ x: 18, y: 12, opacity: 1 }}
            transition={{ duration: 0.6, ease: EASE_EDITORIAL }}
            className="absolute pointer-events-none z-20"
          >
            <AnimatedCursor isLightTheme={isLightTheme} clicking={false} />
          </motion.div>
        )}
      </div>

      {/* Live Retention Bar */}
      <div
        className={`w-full rounded-lg border px-2.5 py-1 flex items-center justify-between gap-2 ${
          isLightTheme ? 'bg-white/90 border-slate-200' : 'bg-white/[0.04] border-white/10'
        }`}
      >
        <span className={`text-[8px] font-mono uppercase tracking-wider ${isLightTheme ? 'text-slate-500' : 'text-zinc-400'}`}>
          Retention
        </span>
        <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isLightTheme ? 'bg-slate-200' : 'bg-white/12'}`}>
          <motion.div
            animate={{ width: flipped ? '94%' : '68%' }}
            transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
            className={`h-full rounded-full ${isLightTheme ? 'bg-sky-500' : 'bg-[#00d1ff]'}`}
          />
        </div>
        <span className={`text-[8.5px] font-mono font-bold tabular-nums ${isLightTheme ? 'text-sky-700' : 'text-[#00d1ff]'}`}>
          {flipped ? '94%' : '68%'}
        </span>
      </div>
    </div>
  );
};

export const SlideAtmosphere: React.FC<SlideAtmosphereProps> = ({ slideId, ...props }) => {
  switch (slideId) {
    case 'mock_exams':
      return <PracticeExamsScene {...props} />;
    case 'live_mentor':
      return <LiveMentorScene {...props} />;
    case 'smart_notes':
      return <SmartNotesScene {...props} />;
    case 'study_room':
      return <StudyRoomScene {...props} />;
    case 'ai_video':
      return <VideoStudioScene {...props} />;
    case 'flashcards':
      return <FlashcardsScene {...props} />;
    default:
      return null;
  }
};
