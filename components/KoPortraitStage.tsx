import React, { useState, useEffect, useCallback } from 'react';
import { AvatarLook, InterfaceTheme } from '../types';
import { KO_LOOKS, resolveKoLook } from '../constants/koLooks';
import KoAvatarImage from './KoAvatarImage';
import AmbientEffects from './AmbientEffects';
import { getThemeMeta } from '../constants/themes';
import type { AvatarExpression } from './three/TutorAvatar3D';

interface KoPortraitStageProps {
  look?: AvatarLook;
  expression?: AvatarExpression;
  isSpeaking?: boolean;
  isThinking?: boolean;
  isListening?: boolean;
  audioLevel?: number;
  cameraAngle?: 'close' | 'mid' | 'wide';
  environment?: InterfaceTheme;
  onSelectLook?: (look: 'executive' | 'professor' | 'casual') => void;
  className?: string;
}

const EXPRESSION_META: Record<
  AvatarExpression,
  { label: string; glowClass: string; badgeClass: string; ringClass: string }
> = {
  neutral: {
    label: 'Ready',
    glowClass: 'bg-cyan-500/20',
    badgeClass: 'text-cyan-200 border-cyan-400/35 bg-[#070d18]/90',
    ringClass: 'border-cyan-400/30',
  },
  happy: {
    label: 'Smiling',
    glowClass: 'bg-amber-400/22',
    badgeClass: 'text-amber-200 border-amber-400/40 bg-[#141008]/90',
    ringClass: 'border-amber-400/40',
  },
  shy: {
    label: 'Blushing',
    glowClass: 'bg-rose-400/25',
    badgeClass: 'text-rose-200 border-rose-400/40 bg-[#180a10]/90',
    ringClass: 'border-rose-400/45',
  },
  thinking: {
    label: 'Thinking',
    glowClass: 'bg-sky-400/22',
    badgeClass: 'text-sky-200 border-sky-400/40 bg-[#07111c]/90',
    ringClass: 'border-sky-400/40',
  },
  pout: {
    label: 'Pouting',
    glowClass: 'bg-orange-400/22',
    badgeClass: 'text-orange-200 border-orange-400/40 bg-[#170e07]/90',
    ringClass: 'border-orange-400/40',
  },
  wink: {
    label: 'Winking',
    glowClass: 'bg-violet-400/22',
    badgeClass: 'text-violet-200 border-violet-400/40 bg-[#110b1c]/90',
    ringClass: 'border-violet-400/40',
  },
  surprised: {
    label: 'Surprised',
    glowClass: 'bg-cyan-300/28',
    badgeClass: 'text-cyan-100 border-cyan-300/50 bg-[#06141d]/90',
    ringClass: 'border-cyan-300/50',
  },
  focused: {
    label: 'Focused',
    glowClass: 'bg-emerald-400/22',
    badgeClass: 'text-emerald-200 border-emerald-400/40 bg-[#061712]/90',
    ringClass: 'border-emerald-400/40',
  },
  smug: {
    label: 'Confident',
    glowClass: 'bg-indigo-400/22',
    badgeClass: 'text-indigo-200 border-indigo-400/40 bg-[#0d0d1d]/90',
    ringClass: 'border-indigo-400/40',
  },
};

export const KoPortraitStage: React.FC<KoPortraitStageProps> = ({
  look,
  expression = 'neutral',
  isSpeaking = false,
  isThinking = false,
  isListening = false,
  audioLevel = 0,
  cameraAngle = 'mid',
  environment = 'minimal-focus',
  onSelectLook,
  className = 'w-full h-full',
}) => {
  const activeLook = resolveKoLook(look);
  const exprMeta = EXPRESSION_META[expression] || EXPRESSION_META.neutral;
  const backdrop = getThemeMeta(environment).stageBg;

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [breathPhase, setBreathPhase] = useState(0);

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      setBreathPhase(Math.sin(t * 1.45));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  }, []);

  const handlePointerLeave = useCallback(() => {
    setTilt({ x: 0, y: 0 });
  }, []);

  // Switch between primary and secondary character sheet pose based on mood/state
  const useAltPose =
    (activeLook.id === 'professor' && (isThinking || expression === 'thinking')) ||
    (activeLook.id === 'casual' &&
      (expression === 'shy' || expression === 'happy' || expression === 'wink' || expression === 'pout'));

  const baseScale =
    cameraAngle === 'close' ? 1.12 : cameraAngle === 'wide' ? 1.0 : 1.04;
  const speakBoost = isSpeaking ? 0.015 + Math.min(0.03, audioLevel * 0.04) : 0;
  const totalScale = baseScale + breathPhase * 0.008 + speakBoost;
  const shiftY = breathPhase * -3 + tilt.y * -4;
  const shiftX = tilt.x * -5;
  const rotY = tilt.x * 4.5;
  const rotX = tilt.y * -3.5;

  const statusText = isSpeaking
    ? 'Speaking'
    : isListening
    ? 'Listening'
    : isThinking
    ? 'Thinking'
    : exprMeta.label;

  const activeRingClass = isSpeaking
    ? 'border-[#00d1ff]/75 shadow-[0_0_55px_rgba(0,209,255,0.38)]'
    : isListening
    ? 'border-emerald-400/65 shadow-[0_0_45px_rgba(52,211,153,0.30)]'
    : isThinking
    ? 'border-sky-400/60 shadow-[0_0_45px_rgba(56,189,248,0.28)]'
    : `${exprMeta.ringClass} shadow-[0_24px_80px_rgba(0,0,0,0.65)]`;

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative overflow-hidden bg-gradient-to-b ${backdrop} flex flex-col items-center justify-center select-none ${className}`}
    >
      {/* Live ambient atmosphere particles (Snow, Space Stars, Rain, Petals, Sparks) */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <AmbientEffects theme={environment} intensity="normal" />
      </div>

      {/* Ambient studio radial glow */}
      <div
        className={`pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[min(92vw,580px)] h-[min(92vw,580px)] rounded-full blur-3xl transition-colors duration-700 ${exprMeta.glowClass}`}
      />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,transparent_24%,rgba(3,5,10,0.82)_100%)]" />

      {/* Main locked stage portrait centered cleanly between top header and bottom controls */}
      <div className="relative z-10 flex flex-col items-center justify-center w-full h-full px-4 pt-16 pb-36 sm:pt-20 sm:pb-40 min-h-0">
        <div
          className={`relative flex-1 min-h-0 max-h-[600px] sm:max-h-[680px] aspect-[3/4] max-w-full rounded-[2rem] sm:rounded-[2.5rem] border-2 bg-white overflow-hidden transition-all duration-500 ${activeRingClass}`}
        >
          {/* Animated speaking halo frame */}
          {isSpeaking && (
            <div className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] border-2 border-[#00d1ff]/60 opacity-80" />
          )}

          {/* Subtle living motion inside the locked frame */}
          <div
            className="w-full h-full origin-center transition-transform duration-150 ease-out"
            style={{
              transform: `perspective(900px) translate3d(${shiftX.toFixed(1)}px, ${shiftY.toFixed(1)}px, 0) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${totalScale.toFixed(3)})`,
            }}
          >
            <KoAvatarImage
              look={activeLook}
              variant={useAltPose ? 'alt' : 'portrait'}
              alt={`Ko AI (${activeLook.label})`}
              className="w-full h-full"
            />
          </div>

          {/* Gentle bottom gradient inside frame for name & state legibility */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#04070e]/92 via-[#04070e]/45 to-transparent" />

          {/* Clean nameplate at bottom edge of portrait */}
          <div className="absolute inset-x-3.5 bottom-3.5 z-20 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-base sm:text-lg font-black tracking-tight text-white leading-none drop-shadow">
                Ko AI
              </p>
              <p className="text-[11px] font-semibold text-zinc-200/90 mt-1 truncate">
                {activeLook.label} • {activeLook.subtitle}
              </p>
            </div>
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider ${exprMeta.badgeClass}`}
            >
              {statusText}
            </span>
          </div>
        </div>

        {/* Compact quick look switcher tucked cleanly beneath the portrait */}
        {onSelectLook && (
          <div className="mt-2.5 sm:mt-4 shrink-0 flex items-center gap-1.5 sm:gap-2 bg-[#070d18]/88 border border-white/15 rounded-2xl p-1 sm:p-1.5 shadow-xl max-w-full overflow-x-auto">
            {KO_LOOKS.map((item) => {
              const selected = activeLook.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectLook(item.id)}
                  className={`flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-xl border transition-all cursor-pointer ${
                    selected
                      ? `${item.badgeClass} shadow-sm`
                      : 'border-transparent text-zinc-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                  title={`Switch Ko AI to ${item.label}`}
                >
                  <span className="w-7 h-7 rounded-lg overflow-hidden border border-white/15 shrink-0 block">
                    <KoAvatarImage look={item} variant="avatar" alt={item.label} />
                  </span>
                  <span className="text-[11px] font-semibold">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default KoPortraitStage;
