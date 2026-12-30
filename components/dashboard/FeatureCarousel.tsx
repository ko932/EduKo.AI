import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  motion,
  animate,
  useMotionValue,
  useTransform,
  useSpring,
  useReducedMotion,
  MotionValue,
  AnimationPlaybackControls,
} from 'motion/react';
import { AppTheme, AppView } from '../../types';
import { ChevronLeft, ChevronRight, ArrowRight, Pause, Play } from 'lucide-react';
import heroExamsImg from '../../src/assets/images/dashboard_hero_exams_1798395664203.jpg';
import heroLiveImg from '../../src/assets/images/dashboard_hero_live_1798395667071.jpg';
import heroNotesImg from '../../src/assets/images/dashboard_hero_notes_1798395667098.jpg';
import { SlideAtmosphere, CarouselSlideId } from './SlideAtmospheres';

interface FeatureCarouselProps {
  onNavigate: (view: AppView, params?: any) => void;
  appTheme?: AppTheme;
}

interface SlideItem {
  id: CarouselSlideId;
  kicker: string;
  headline: string;
  subtitle: string;
  actionLabel: string;
  view: AppView;
  image?: string;
  imageAlt?: string;
}

const SLIDES: SlideItem[] = [
  {
    id: 'mock_exams',
    kicker: 'Practice Exams',
    headline: 'Simulate real exam pressure before test day.',
    subtitle:
      'Time-bound mock papers with instant per-subject mastery breakdowns and clear step-by-step solutions.',
    actionLabel: 'Start Mock Exam',
    view: AppView.MOCK_EXAMS,
    image: heroExamsImg,
    imageAlt: 'Optical glass prism refracting cyan light on dark slate',
  },
  {
    id: 'live_mentor',
    kicker: 'Live Voice Mentor',
    headline: 'Talk through tough concepts out loud with Ko AI.',
    subtitle:
      'Switch into a full-screen 3D voice session with natural speech replies, live captions, and ambient study themes.',
    actionLabel: 'Go Live Now',
    view: AppView.LIVE_TUTOR,
    image: heroLiveImg,
    imageAlt: 'Minimalist acoustic studio fins lit with cool cyan light',
  },
  {
    id: 'smart_notes',
    kicker: 'Smart AI Notes',
    headline: 'Turn dense syllabus chapters into crisp study guides.',
    subtitle:
      'Generate structured notes, mind maps, key formulas, and rapid-fire revision drills for any topic in seconds.',
    actionLabel: 'Create Smart Notes',
    view: AppView.SMART_NOTES,
    image: heroNotesImg,
    imageAlt: 'Layered smoked glass plates with amber and cyan edge lighting',
  },
  {
    id: 'study_room',
    kicker: 'Interactive Study Room',
    headline: 'Collaborate on a shared live chalkboard with mentors.',
    subtitle:
      'Move effortlessly between guided learning, doubt solving, and exam prep inside one focused workspace.',
    actionLabel: 'Enter Study Room',
    view: AppView.STUDY_BATTLE,
    image: heroLiveImg,
    imageAlt: 'Minimalist dark glass acoustic workspace',
  },
  {
    id: 'ai_video',
    kicker: 'AI Video Studio',
    headline: 'Convert hard questions into guided visual lessons.',
    subtitle:
      'Break down multi-step derivations and conceptual mechanisms into clean, replayable video explanations.',
    actionLabel: 'Open Video Studio',
    view: AppView.VIDEO_LECTURE,
    image: heroExamsImg,
    imageAlt: 'Architectural glass prism lighting study',
  },
  {
    id: 'flashcards',
    kicker: 'Flashcards',
    headline: 'Turn every revision moment into lasting knowledge.',
    subtitle:
      'Strengthen your memory with focused question-and-answer flashcards designed to make revision faster, smarter, and more effective.',
    actionLabel: 'Explore Flashcards',
    view: AppView.FLASHCARDS,
  },
];

const SLIDE_COUNT = SLIDES.length; // 6
const AUTOPLAY_MS = 7600;
const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
const TRANSITION_DURATION_S = 0.72;
const WHEEL_COOLDOWN_MS = 600;

interface PosterGalleryLayout {
  cardWidth: number;
  cardHeight: number;
  offset1: number;
  offset2: number;
  sideScale: number;
  farScale: number;
  sideRotateY: number;
  farRotateY: number;
  sideZ: number;
  farZ: number;
  perspective: number;
}

/**
 * Panoramic 5-card side-by-side motion poster layout inspired by the reference video:
 * tall vertical portrait glass posters fanning cleanly across the full width.
 */
function computeLayout(containerWidth: number): PosterGalleryLayout {
  if (containerWidth >= 1040) {
    const cardWidth = Math.min(Math.round(containerWidth * 0.258), 304);
    const cardHeight = Math.max(418, Math.round(cardWidth * 1.4));
    return {
      cardWidth,
      cardHeight,
      offset1: Math.round(cardWidth * 0.99),
      offset2: Math.round(cardWidth * 1.88),
      sideScale: 0.89,
      farScale: 0.79,
      sideRotateY: 7.5,
      farRotateY: 13,
      sideZ: -62,
      farZ: -145,
      perspective: 1200,
    };
  }
  if (containerWidth >= 680) {
    const cardWidth = Math.round(containerWidth * 0.38);
    const cardHeight = Math.max(408, Math.min(426, Math.round(cardWidth * 1.42)));
    return {
      cardWidth,
      cardHeight,
      offset1: Math.round(cardWidth * 0.98),
      offset2: Math.round(cardWidth * 1.82),
      sideScale: 0.88,
      farScale: 0.78,
      sideRotateY: 6.5,
      farRotateY: 11,
      sideZ: -56,
      farZ: -120,
      perspective: 1080,
    };
  }
  const cardWidth = Math.max(256, Math.min(292, Math.round(containerWidth * 0.78)));
  const cardHeight = 402;
  return {
    cardWidth,
    cardHeight,
    offset1: Math.round(cardWidth * 0.9),
    offset2: Math.round(cardWidth * 1.66),
    sideScale: 0.86,
    farScale: 0.78,
    sideRotateY: 6,
    farRotateY: 10,
    sideZ: -48,
    farZ: -105,
    perspective: 920,
  };
}

/** Cyclic signed distance from continuous camera position to slide `i` in [-N/2, N/2). */
function cyclicOffset(slideIndex: number, camera: number): number {
  const raw = slideIndex - camera;
  const half = SLIDE_COUNT / 2;
  return (((raw % SLIDE_COUNT) + SLIDE_COUNT + half) % SLIDE_COUNT) - half;
}

function lerpPiecewise(value: number, points: [number, number][]): number {
  if (value <= points[0][0]) return points[0][1];
  const last = points[points.length - 1];
  if (value >= last[0]) return last[1];
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    if (value >= x0 && value <= x1) {
      const t = (value - x0) / (x1 - x0);
      return y0 + (y1 - y0) * t;
    }
  }
  return last[1];
}

const triggerHaptic = () => {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  } catch {
    // Gracefully ignore when unsupported (e.g. iOS Safari / desktop)
  }
};

interface PosterCardProps {
  slide: SlideItem;
  index: number;
  isActive: boolean;
  activationKey: number;
  cameraPos: MotionValue<number>;
  layout: PosterGalleryLayout;
  reducedMotion: boolean;
  isDragging: boolean;
  isLightTheme: boolean;
  onSelectSide: (index: number) => void;
  onActivateCta: (view: AppView) => void;
  shouldSuppressClick: () => boolean;
}

const PosterCard: React.FC<PosterCardProps> = React.memo(
  ({
    slide,
    index,
    isActive,
    activationKey,
    cameraPos,
    layout,
    reducedMotion,
    isDragging,
    isLightTheme,
    onSelectSide,
    onActivateCta,
    shouldSuppressClick,
  }) => {
    const [isSideHovered, setIsSideHovered] = useState(false);

    const tiltTargetX = useMotionValue(0);
    const tiltTargetY = useMotionValue(0);
    const tiltX = useSpring(tiltTargetX, { stiffness: 220, damping: 26, mass: 0.5 });
    const tiltY = useSpring(tiltTargetY, { stiffness: 220, damping: 26, mass: 0.5 });

    const transform = useTransform(cameraPos, (cam) => {
      const pos = cyclicOffset(index, cam);
      const x = lerpPiecewise(pos, [
        [-2.3, -layout.offset2 * 1.18],
        [-2, -layout.offset2],
        [-1, -layout.offset1],
        [0, 0],
        [1, layout.offset1],
        [2, layout.offset2],
        [2.3, layout.offset2 * 1.18],
      ]);
      const z = reducedMotion
        ? 0
        : lerpPiecewise(pos, [
            [-2, layout.farZ],
            [-1, layout.sideZ],
            [0, 0],
            [1, layout.sideZ],
            [2, layout.farZ],
          ]);
      const ry = reducedMotion
        ? 0
        : lerpPiecewise(pos, [
            [-2, layout.farRotateY],
            [-1, layout.sideRotateY],
            [0, 0],
            [1, -layout.sideRotateY],
            [2, -layout.farRotateY],
          ]);
      const scale = reducedMotion
        ? lerpPiecewise(pos, [
            [-2, 0.92],
            [-1, 0.95],
            [0, 1],
            [1, 0.95],
            [2, 0.92],
          ])
        : lerpPiecewise(pos, [
            [-2, layout.farScale],
            [-1, layout.sideScale],
            [0, 1],
            [1, layout.sideScale],
            [2, layout.farScale],
          ]);

      return `translate3d(calc(-50% + ${x.toFixed(2)}px), -50%, ${z.toFixed(2)}px) rotateY(${ry.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
    });

    const opacity = useTransform(cameraPos, (cam) => {
      const absPos = Math.abs(cyclicOffset(index, cam));
      return lerpPiecewise(absPos, [
        [0, 1],
        [1, 0.72],
        [2, 0.36],
        [2.45, 0],
      ]);
    });

    const zIndex = useTransform(cameraPos, (cam) => {
      const absPos = Math.abs(cyclicOffset(index, cam));
      return Math.round(40 - absPos * 12);
    });

    const veilOpacity = useTransform(cameraPos, (cam) => {
      const absPos = Math.abs(cyclicOffset(index, cam));
      return lerpPiecewise(absPos, [
        [0, 0],
        [1, isLightTheme ? 0.2 : 0.32],
        [2, isLightTheme ? 0.4 : 0.56],
      ]);
    });

    const imgTranslateX = useTransform(cameraPos, (cam) => {
      if (reducedMotion) return '0%';
      const pos = cyclicOffset(index, cam);
      const shift = lerpPiecewise(pos, [
        [-2, -5],
        [-1, -2.5],
        [0, 0],
        [1, 2.5],
        [2, 5],
      ]);
      return `${shift.toFixed(2)}%`;
    });

    const handleActivePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isActive || reducedMotion || isDragging || e.pointerType !== 'mouse') return;
      const rect = e.currentTarget.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      tiltTargetY.set(nx * 4.2);
      tiltTargetX.set(-ny * 3.4);
    };

    const resetTilt = () => {
      tiltTargetX.set(0);
      tiltTargetY.set(0);
    };

    useEffect(() => {
      if (!isActive || isDragging) {
        tiltTargetX.set(0);
        tiltTargetY.set(0);
      }
      if (isActive) setIsSideHovered(false);
    }, [isActive, isDragging, tiltTargetX, tiltTargetY]);

    const handleCardClick = (e: React.MouseEvent<HTMLDivElement>) => {
      if (shouldSuppressClick()) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (!isActive) {
        e.stopPropagation();
        onSelectSide(index);
      }
    };

    return (
      <motion.div
        style={{
          width: layout.cardWidth,
          height: layout.cardHeight,
          transform,
          opacity,
          zIndex,
          transformStyle: 'preserve-3d',
        }}
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${SLIDE_COUNT}: ${slide.kicker}`}
        aria-hidden={!isActive}
        onClick={handleCardClick}
        onPointerEnter={(e) => {
          if (!isActive && e.pointerType === 'mouse') setIsSideHovered(true);
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse') setIsSideHovered(false);
          resetTilt();
        }}
        onPointerMove={handleActivePointerMove}
        className={`absolute top-1/2 left-1/2 will-change-transform origin-center ${
          isActive
            ? isDragging
              ? 'cursor-grabbing'
              : 'cursor-grab'
            : 'cursor-pointer'
        }`}
      >
        <motion.div
          style={
            reducedMotion
              ? undefined
              : {
                  rotateX: tiltX,
                  rotateY: tiltY,
                  transformPerspective: 1000,
                }
          }
          animate={{
            scale: !isActive && isSideHovered && !isDragging && !reducedMotion ? 1.03 : 1,
            y: isActive && !reducedMotion && !isDragging ? [0, -6, 0] : 0,
          }}
          transition={{
            scale: { duration: 0.28, ease: EASE_EDITORIAL },
            y: isActive && !reducedMotion && !isDragging
              ? { duration: 5.2, repeat: Infinity, ease: 'easeInOut' }
              : { duration: 0.35, ease: EASE_EDITORIAL },
          }}
          className={`carousel-poster-card relative w-full h-full overflow-hidden rounded-[22px] border flex flex-col justify-between transition-[border-color,box-shadow] duration-300 ${
            isLightTheme
              ? isActive
                ? 'bg-white border-slate-900/25 shadow-[0_30px_60px_-20px_rgba(15,23,42,0.22),0_0_0_1px_rgba(15,23,42,0.06)]'
                : isSideHovered
                ? 'bg-white border-slate-300 shadow-[0_20px_42px_-18px_rgba(15,23,42,0.16)]'
                : 'bg-white border-slate-200/90 shadow-[0_14px_30px_-18px_rgba(15,23,42,0.12)]'
              : isActive
              ? 'bg-[#080b12] border-white/55 shadow-[0_34px_72px_-18px_rgba(0,0,0,0.95),0_0_28px_-6px_rgba(255,255,255,0.22)]'
              : isSideHovered
              ? 'bg-[#080b12] border-white/28 shadow-[0_24px_50px_-18px_rgba(0,0,0,0.88)]'
              : 'bg-[#080b12] border-white/12 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.84)]'
          }`}
        >
          {/* Animated orbiting rim highlight on the active poster */}
          {isActive && !reducedMotion && (
            <div className="poster-active-rim pointer-events-none" aria-hidden="true" />
          )}

          {/* Diagonal optical glass sheen sweep on active poster */}
          {isActive && !reducedMotion && (
            <motion.div
              key={`${slide.id}-sheen-${activationKey}`}
              initial={{ x: '-130%', opacity: 0 }}
              animate={{ x: ['-130%', '220%'], opacity: [0, isLightTheme ? 0.36 : 0.16, 0] }}
              transition={{ duration: 2.2, delay: 0.45, repeat: Infinity, repeatDelay: 4.2, ease: EASE_EDITORIAL }}
              style={{
                background: isLightTheme
                  ? 'linear-gradient(112deg, transparent 36%, rgba(255,255,255,0.75) 50%, transparent 64%)'
                  : 'linear-gradient(112deg, transparent 36%, rgba(255,255,255,0.28) 50%, transparent 64%)',
              }}
              className="absolute inset-0 pointer-events-none will-change-transform z-[5]"
              aria-hidden="true"
            />
          )}

          {/* Top specular rim */}
          <div
            className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent ${
              isLightTheme ? 'via-white' : isActive ? 'via-white/65' : 'via-white/25'
            } to-transparent pointer-events-none`}
            aria-hidden="true"
          />

          {/* Soft inactive neighbor veil */}
          <motion.div
            animate={{
              opacity: !isActive && isSideHovered && !isDragging ? 0.35 : 1,
            }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
            className="absolute inset-0 pointer-events-none z-20"
            aria-hidden="true"
          >
            <motion.div
              style={{ opacity: veilOpacity }}
              className={`w-full h-full ${isLightTheme ? 'bg-[#f4f5f7]' : 'bg-[#04060a]'}`}
            />
          </motion.div>

          {/* Editorial Poster Header (Counter Top-Left + Pulsing Active Dot Right) */}
          <div className="relative z-10 flex items-center justify-between px-4 pt-3.5 pb-1 shrink-0">
            <motion.span
              key={isActive ? `${slide.id}-idx-${activationKey}` : `${slide.id}-idx-idle`}
              initial={reducedMotion || !isActive ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, ease: EASE_EDITORIAL }}
              className={`font-mono text-[10.5px] font-semibold tracking-wider tabular-nums px-2 py-0.5 rounded-md border ${
                isLightTheme
                  ? 'bg-slate-50 text-slate-800 border-slate-200'
                  : 'bg-white/[0.06] text-white/90 border-white/15'
              }`}
            >
              {String(index + 1).padStart(2, '0')} / {String(SLIDE_COUNT).padStart(2, '0')}
            </motion.span>
            <span
              className={`inline-flex items-center gap-1.5 text-[9.5px] font-mono uppercase tracking-[0.14em] ${
                isLightTheme
                  ? isActive
                    ? 'text-[#0284c7]'
                    : 'text-slate-500'
                  : isActive
                  ? 'text-[#00d1ff]'
                  : 'text-zinc-400'
              }`}
            >
              {isActive && (
                <motion.span
                  animate={reducedMotion ? undefined : { scale: [1, 1.5, 1], opacity: [0.65, 1, 0.65] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                  className={`w-1.5 h-1.5 rounded-full ${
                    isLightTheme ? 'bg-[#0284c7]' : 'bg-[#00d1ff] shadow-[0_0_8px_#00d1ff]'
                  }`}
                />
              )}
              {isActive ? 'ACTIVE' : 'PREVIEW'}
            </span>
          </div>

          {/* Dedicated Live Interactive Mini-UI Showcase Window */}
          <div className="relative z-10 w-full h-[182px] sm:h-[192px] px-1.5 shrink-0">
            <SlideAtmosphere
              slideId={slide.id}
              isActive={isActive}
              activationKey={activationKey}
              reducedMotion={reducedMotion}
              isLightTheme={isLightTheme}
              image={slide.image}
              imageAlt={slide.imageAlt}
              imgTranslateX={imgTranslateX}
            />
          </div>

          {/* Lower Editorial Poster Content Block */}
          <div className="relative z-10 mt-auto px-4 pb-4 pt-1 flex flex-col gap-2">
            <div className="space-y-1">
              <motion.h2
                key={isActive ? `${slide.id}-k-${activationKey}` : `${slide.id}-k-idle`}
                initial={reducedMotion || !isActive ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, delay: 0.08, ease: EASE_EDITORIAL }}
                className={`text-[18px] sm:text-[19px] font-extrabold uppercase tracking-[-0.02em] leading-[1.05] ${
                  isLightTheme ? 'text-slate-900' : 'text-white'
                }`}
              >
                {slide.kicker}
              </motion.h2>
              <motion.p
                key={isActive ? `${slide.id}-h-${activationKey}` : `${slide.id}-h-idle`}
                initial={reducedMotion || !isActive ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, delay: 0.16, ease: EASE_EDITORIAL }}
                className={`text-[11.5px] font-semibold leading-snug line-clamp-2 ${
                  isLightTheme ? 'text-slate-700' : 'text-zinc-200'
                }`}
              >
                {slide.headline}
              </motion.p>
            </div>

            <motion.p
              key={isActive ? `${slide.id}-d-${activationKey}` : `${slide.id}-d-idle`}
              initial={reducedMotion || !isActive ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.22, ease: EASE_EDITORIAL }}
              className={`text-[11px] leading-[1.4] line-clamp-2 ${
                isLightTheme ? 'text-slate-500' : 'text-zinc-400'
              }`}
            >
              {slide.subtitle}
            </motion.p>

            <motion.div
              key={isActive ? `${slide.id}-cta-${activationKey}` : `${slide.id}-cta-idle`}
              initial={reducedMotion || !isActive ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.32, ease: EASE_EDITORIAL }}
              className={`pt-1 ${isActive ? '' : 'pointer-events-none'}`}
            >
              <motion.button
                type="button"
                tabIndex={isActive ? 0 : -1}
                whileHover={reducedMotion || !isActive ? undefined : { scale: 1.03 }}
                whileTap={reducedMotion || !isActive ? undefined : { scale: 0.96 }}
                transition={{ duration: 0.16, ease: EASE_EDITORIAL }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (shouldSuppressClick() || !isActive) return;
                  onActivateCta(slide.view);
                }}
                className={`carousel-poster-cta relative overflow-hidden group/cta w-full h-9 sm:h-10 px-4 rounded-full font-semibold text-xs inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                  isLightTheme
                    ? isActive
                      ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-[0_8px_20px_-8px_rgba(15,23,42,0.38)] focus-visible:ring-sky-500'
                      : 'bg-slate-100 text-slate-700 border border-slate-200'
                    : isActive
                    ? 'bg-white hover:bg-zinc-100 text-black shadow-[0_10px_24px_-8px_rgba(255,255,255,0.35)] focus-visible:ring-[#00d1ff]'
                    : 'bg-white/[0.06] text-zinc-200 border border-white/20'
                }`}
              >
                {isActive && !reducedMotion && (
                  <span className="poster-cta-sheen pointer-events-none" aria-hidden="true" />
                )}
                <span className="relative z-10">{slide.actionLabel}</span>
                <ArrowRight
                  size={13}
                  className="relative z-10 transition-transform duration-200 group-hover/cta:translate-x-0.5"
                />
              </motion.button>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    );
  }
);
PosterCard.displayName = 'PosterCard';

export const FeatureCarousel: React.FC<FeatureCarouselProps> = ({
  onNavigate,
  appTheme = 'obsidian',
}) => {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const isLightTheme = appTheme === 'light';

  const [virtualIndex, setVirtualIndex] = useState(0);
  const [activationSeq, setActivationSeq] = useState(0);
  const [lastNavWasManual, setLastNavWasManual] = useState(false);
  const [containerWidth, setContainerWidth] = useState(1040);

  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );
  const [isUserPaused, setIsUserPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const containerRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cameraPos = useMotionValue(0);
  const animControlsRef = useRef<AnimationPlaybackControls | null>(null);
  const virtualIndexRef = useRef(0);
  virtualIndexRef.current = virtualIndex;

  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const lastWheelAtRef = useRef(0);
  const suppressClickUntilRef = useRef(0);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastTime: number;
    startCamera: number;
    axis: 'none' | 'x' | 'y';
    moved: boolean;
  } | null>(null);

  const currentSlide = ((virtualIndex % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;
  const activeSlide = SLIDES[currentSlide];

  const layout = useMemo(() => computeLayout(containerWidth), [containerWidth]);

  const isAutoplayPaused =
    prefersReducedMotion ||
    isUserPaused ||
    isHovered ||
    isDragging ||
    isFocused ||
    isTabHidden;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateWidth = () => {
      const next = el.clientWidth;
      if (next > 0) setContainerWidth(next);
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry?.contentRect?.width) {
          setContainerWidth(Math.round(entry.contentRect.width));
        }
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    const seen = new Set<string>();
    SLIDES.forEach((item) => {
      if (item.image && !seen.has(item.image)) {
        seen.add(item.image);
        const img = new Image();
        img.src = item.image;
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      animControlsRef.current?.stop();
    };
  }, []);

  const animateToVirtual = useCallback(
    (target: number, manual: boolean, velocityCardsPerSec = 0) => {
      const prevVirtual = virtualIndexRef.current;
      const prevNormalized = ((prevVirtual % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;
      const nextNormalized = ((target % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;

      virtualIndexRef.current = target;
      setVirtualIndex(target);
      if (nextNormalized !== prevNormalized) {
        setActivationSeq((s) => s + 1);
      }
      setLastNavWasManual(manual);

      elapsedRef.current = 0;
      lastFrameRef.current = null;
      setProgress(0);

      animControlsRef.current?.stop();

      if (prefersReducedMotion) {
        animControlsRef.current = animate(cameraPos, target, {
          duration: 0.22,
          ease: 'easeOut',
        });
      } else if (Math.abs(velocityCardsPerSec) > 1.2) {
        animControlsRef.current = animate(cameraPos, target, {
          type: 'spring',
          stiffness: 210,
          damping: 30,
          mass: 0.95,
          velocity: velocityCardsPerSec,
        });
      } else {
        animControlsRef.current = animate(cameraPos, target, {
          duration: TRANSITION_DURATION_S,
          ease: EASE_EDITORIAL,
        });
      }

      if (manual && nextNormalized !== prevNormalized) {
        triggerHaptic();
      }
    },
    [cameraPos, prefersReducedMotion]
  );

  const goToSlide = useCallback(
    (targetSlideIndex: number, manual = true) => {
      const normalized = ((targetSlideIndex % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;
      const currentCam = cameraPos.get();
      const nearestCurrent = Math.round(currentCam);
      const offset = cyclicOffset(normalized, nearestCurrent);
      if (offset === 0 && Math.abs(currentCam - nearestCurrent) < 0.01) return;
      animateToVirtual(nearestCurrent + offset, manual);
    },
    [cameraPos, animateToVirtual]
  );

  const handleNext = useCallback(
    (manual = true) => {
      animateToVirtual(virtualIndexRef.current + 1, manual);
    },
    [animateToVirtual]
  );

  const handlePrev = useCallback(
    (manual = true) => {
      animateToVirtual(virtualIndexRef.current - 1, manual);
    },
    [animateToVirtual]
  );

  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.hidden);
      lastFrameRef.current = null;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (isAutoplayPaused) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const dt = Math.min(200, now - lastFrameRef.current);
      lastFrameRef.current = now;
      elapsedRef.current += dt;

      const pct = Math.min(1, elapsedRef.current / AUTOPLAY_MS);
      setProgress(pct);

      if (elapsedRef.current >= AUTOPLAY_MS) {
        elapsedRef.current = 0;
        lastFrameRef.current = now;
        setProgress(0);
        animateToVirtual(virtualIndexRef.current + 1, false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isAutoplayPaused, virtualIndex, animateToVirtual]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) return;
      const now = Date.now();
      if (now - lastWheelAtRef.current < WHEEL_COOLDOWN_MS) return;
      e.preventDefault();
      lastWheelAtRef.current = now;
      if (e.deltaX > 0) handleNext(true);
      else handlePrev(true);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [handleNext, handlePrev]);

  const shouldSuppressClick = useCallback(() => {
    return performance.now() < suppressClickUntilRef.current;
  }, []);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastTime: performance.now(),
      startCamera: cameraPos.get(),
      axis: 'none',
      moved: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;

    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;

    if (d.axis === 'none') {
      if (Math.hypot(dx, dy) < 7) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.1) {
        d.axis = 'x';
        d.moved = true;
        animControlsRef.current?.stop();
        d.startCamera = cameraPos.get();
        d.startX = e.clientX;
        d.lastX = e.clientX;
        d.lastTime = performance.now();
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      } else {
        d.axis = 'y';
        return;
      }
    }

    if (d.axis === 'x') {
      const stepPx = Math.max(190, layout.offset1 * 0.9);
      const rawDeltaCards = -(e.clientX - d.startX) / stepPx;
      const clampedDelta =
        Math.abs(rawDeltaCards) <= 1.5
          ? rawDeltaCards
          : Math.sign(rawDeltaCards) * (1.5 + (Math.abs(rawDeltaCards) - 1.5) * 0.3);

      cameraPos.set(d.startCamera + clampedDelta);
      d.lastX = e.clientX;
      d.lastTime = performance.now();
    }
  };

  const finishStageDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    dragRef.current = null;

    if (d.axis === 'x' && d.moved) {
      suppressClickUntilRef.current = performance.now() + 260;

      const dx = e.clientX - d.startX;
      const dt = Math.max(16, performance.now() - d.lastTime);
      const velocityPxPerMs = (e.clientX - d.lastX) / dt;
      const stepPx = Math.max(190, layout.offset1 * 0.9);
      const velocityCardsPerSec = (-velocityPxPerMs * 1000) / stepPx;

      const startIndex = Math.round(d.startCamera);
      const dragRatio = -dx / stepPx;

      let target = Math.round(cameraPos.get());
      if (target === startIndex) {
        if (dragRatio > 0.2 || velocityCardsPerSec > 1.15) {
          target = startIndex + 1;
        } else if (dragRatio < -0.2 || velocityCardsPerSec < -1.15) {
          target = startIndex - 1;
        }
      }

      animateToVirtual(target, target !== startIndex, velocityCardsPerSec);
    }

    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext(true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev(true);
    }
  };

  return (
    <section
      ref={containerRef}
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured study modes"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setIsHovered(false);
      }}
      onFocusCapture={() => setIsFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocused(false);
        }
      }}
      className={`relative w-full overflow-hidden rounded-3xl outline-none focus-visible:ring-2 ${
        isLightTheme
          ? 'focus-visible:ring-sky-500/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#f4f5f7]'
          : 'focus-visible:ring-[#00d1ff]/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#04070e]'
      }`}
    >
      <div
        aria-live={lastNavWasManual ? 'polite' : 'off'}
        aria-atomic="true"
        className="sr-only"
      >
        Slide {currentSlide + 1} of {SLIDE_COUNT}: {activeSlide.kicker}. {activeSlide.headline}
      </div>

      {/* Panoramic 5-Card Motion Poster Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={finishStageDrag}
        onPointerCancel={finishStageDrag}
        style={{
          height: layout.cardHeight + 36,
          perspective: `${layout.perspective}px`,
          perspectiveOrigin: '50% 50%',
          transformStyle: 'preserve-3d',
        }}
        className={`relative w-full overflow-hidden touch-pan-y select-none ${
          isDragging ? 'cursor-grabbing' : ''
        }`}
      >
        {/* Subtle centered radial backdrop illumination */}
        <div
          className={`absolute inset-0 pointer-events-none ${
            isLightTheme
              ? 'bg-[radial-gradient(ellipse_55%_68%_at_50%_50%,rgba(14,165,233,0.08),transparent_72%)]'
              : 'bg-[radial-gradient(ellipse_55%_68%_at_50%_50%,rgba(255,255,255,0.045),transparent_72%)]'
          }`}
          aria-hidden="true"
        />

        {/* 6-Slide Side-by-Side Poster Stack */}
        <div style={{ transformStyle: 'preserve-3d' }} className="relative w-full h-full">
          {SLIDES.map((item, idx) => (
            <PosterCard
              key={item.id}
              slide={item}
              index={idx}
              isActive={currentSlide === idx}
              activationKey={currentSlide === idx ? activationSeq : 0}
              cameraPos={cameraPos}
              layout={layout}
              reducedMotion={prefersReducedMotion}
              isDragging={isDragging}
              isLightTheme={isLightTheme}
              onSelectSide={(targetIdx) => goToSlide(targetIdx, true)}
              onActivateCta={(view) => onNavigate(view)}
              shouldSuppressClick={shouldSuppressClick}
            />
          ))}
        </div>

        {/* Soft panoramic edge fades */}
        <div
          className={`carousel-edge-fade-l hidden sm:block absolute inset-y-0 left-0 w-12 md:w-20 bg-gradient-to-r ${
            isLightTheme ? 'from-[#f4f5f7]' : 'from-[#080808]'
          } to-transparent pointer-events-none z-40`}
          aria-hidden="true"
        />
        <div
          className={`carousel-edge-fade-r hidden sm:block absolute inset-y-0 right-0 w-12 md:w-20 bg-gradient-to-l ${
            isLightTheme ? 'from-[#f4f5f7]' : 'from-[#080808]'
          } to-transparent pointer-events-none z-40`}
          aria-hidden="true"
        />

        {/* Flanking sleek side chevrons (reference gallery style) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handlePrev(true);
          }}
          aria-label="Previous poster"
          className={`hidden sm:flex absolute left-3 md:left-4 top-1/2 -translate-y-1/2 z-50 w-9 h-9 rounded-full items-center justify-center backdrop-blur-md border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
            isLightTheme
              ? 'bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm focus-visible:ring-sky-500'
              : 'bg-black/45 hover:bg-black/75 border-white/15 text-white/75 hover:text-white focus-visible:ring-white/70'
          }`}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleNext(true);
          }}
          aria-label="Next poster"
          className={`hidden sm:flex absolute right-3 md:right-4 top-1/2 -translate-y-1/2 z-50 w-9 h-9 rounded-full items-center justify-center backdrop-blur-md border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
            isLightTheme
              ? 'bg-white/85 hover:bg-white border-slate-200 text-slate-700 hover:text-slate-950 shadow-sm focus-visible:ring-sky-500'
              : 'bg-black/45 hover:bg-black/75 border-white/15 text-white/75 hover:text-white focus-visible:ring-white/70'
          }`}
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Minimalist Gallery Footer: Centered Poster Title + Progress Bar + Pause/Mobile Arrows */}
      <div className="carousel-controls relative z-40 mt-1 px-2 sm:px-4 flex flex-col items-center gap-2">
        <div className="flex items-center justify-center gap-3 w-full max-w-[420px]">
          {SLIDES.map((item, idx) => {
            const isActive = currentSlide === idx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToSlide(idx, true)}
                aria-label={`Show ${item.kicker}`}
                aria-current={isActive ? 'true' : undefined}
                className={`group flex-1 py-2 cursor-pointer focus-visible:outline-none focus-visible:ring-1 rounded-sm ${
                  isLightTheme ? 'focus-visible:ring-sky-500' : 'focus-visible:ring-[#00d1ff]'
                }`}
              >
                <span
                  className={`relative block h-[2px] w-full rounded-full overflow-hidden transition-colors ${
                    isLightTheme
                      ? 'bg-slate-900/14 group-hover:bg-slate-900/26'
                      : 'bg-white/16 group-hover:bg-white/30'
                  }`}
                >
                  <span
                    className={`absolute inset-0 origin-left rounded-full will-change-transform ${
                      isLightTheme ? 'bg-slate-900' : 'bg-white'
                    }`}
                    style={{
                      transform: `scaleX(${
                        isActive ? (prefersReducedMotion ? 1 : progress) : 0
                      })`,
                      transition: isActive
                        ? 'none'
                        : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  />
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => handlePrev(true)}
            className={`sm:hidden w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isLightTheme
                ? 'bg-white border-slate-200 text-slate-700'
                : 'bg-white/[0.05] border-white/15 text-zinc-200'
            }`}
            aria-label="Previous poster"
          >
            <ChevronLeft size={14} />
          </button>

          <span
            className={`text-[10.5px] font-mono uppercase tracking-[0.2em] ${
              isLightTheme ? 'text-slate-500' : 'text-zinc-400'
            }`}
          >
            {activeSlide.kicker}
          </span>

          {!prefersReducedMotion && (
            <button
              type="button"
              onClick={() => setIsUserPaused((p) => !p)}
              className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isLightTheme
                  ? 'bg-white hover:bg-slate-50 border-slate-200 text-slate-600'
                  : 'bg-white/[0.05] hover:bg-white/12 border-white/15 text-zinc-300'
              }`}
              aria-label={isUserPaused ? 'Resume slideshow' : 'Pause slideshow'}
              aria-pressed={isUserPaused}
            >
              {isUserPaused ? (
                <Play size={10} className="translate-x-[0.5px]" />
              ) : (
                <Pause size={10} />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => handleNext(true)}
            className={`sm:hidden w-7 h-7 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isLightTheme
                ? 'bg-white border-slate-200 text-slate-700'
                : 'bg-white/[0.05] border-white/15 text-zinc-200'
            }`}
            aria-label="Next poster"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </section>
  );
};
