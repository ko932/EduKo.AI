import React, { useState, useRef, useEffect } from 'react';
import {
  Video,
  Upload,
  Sparkles,
  Loader2,
  Play,
  Pause,
  FileText,
  PlayCircle,
  Search,
  ArrowLeft,
  Volume2,
  SkipForward,
  SkipBack,
  AlertCircle,
  CheckCircle2,
  Clock,
  VolumeX,
} from 'lucide-react';
import { generateVideoLectureStoryboard, playTutorSpeech } from '../services/geminiService';
import { AppView } from '../types';

interface VideoLectureProps {
  onNavigate: (view: AppView) => void;
}

interface LectureScene {
  sceneNumber: number;
  title: string;
  narration: string;
  visualFormula: string;
  bulletPoints: string[];
  accentColor: string;
  svgVisual: string;
  durationSeconds: number;
}

interface ReadyMadeLesson {
  id: string;
  title: string;
  subject: string;
  subtitle: string;
  duration: string;
  accent: string;
  scenes: LectureScene[];
}

const sanitizeSvg = (raw: string): string => {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().includes('<svg')) return '';
  return trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*"[^"]*"/gi, '')
    .replace(/\son[a-z]+\s*=\s*'[^']*'/gi, '')
    .replace(/javascript:/gi, '');
};

const READY_MADE_LESSONS: ReadyMadeLesson[] = [
  {
    id: 'newtons-laws',
    title: "Newton's Laws of Motion",
    subject: 'Physics',
    subtitle: 'Interactive visual guide to inertia, F = ma, and action-reaction pairs.',
    duration: '01:05',
    accent: '#00d1ff',
    scenes: [
      {
        sceneNumber: 1,
        title: 'First Law — Inertia',
        narration:
          'An object at rest stays at rest, and an object in motion keeps moving at a constant velocity unless a net external force acts on it.',
        visualFormula: 'ΣF = 0  ⇒  v = constant',
        bulletPoints: ['Mass measures inertia', 'Balanced forces cause zero acceleration', 'Explains seatbelts in braking cars'],
        accentColor: '#00d1ff',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><line x1="60" y1="250" x2="580" y2="250" stroke="#334155" stroke-width="4"/><rect x="120" y="170" width="90" height="80" rx="12" fill="#0ea5e9" fill-opacity="0.25" stroke="#00d1ff" stroke-width="3"/><text x="165" y="217" fill="#e0f2fe" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">m</text><line x1="220" y1="210" x2="360" y2="210" stroke="#00d1ff" stroke-width="5" stroke-linecap="round"/><polygon points="360,200 385,210 360,220" fill="#00d1ff"/><text x="300" y="192" fill="#7dd3fc" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">Constant v</text><text x="320" y="75" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">Law of Inertia</text><text x="320" y="108" fill="#94a3b8" font-family="sans-serif" font-size="15" text-anchor="middle">No net external force → no change in motion</text><text x="480" y="216" fill="#10b981" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">ΣF = 0</text></svg>`,
      },
      {
        sceneNumber: 2,
        title: 'Second Law — Force & Acceleration',
        narration:
          'Net force equals mass multiplied by acceleration. Pushing the same force onto a lighter object gives a much bigger acceleration.',
        visualFormula: 'F_net = m · a',
        bulletPoints: ['1 Newton accelerates 1 kg by 1 m/s²', 'Force and acceleration share direction', 'Rate of change of momentum: dp/dt'],
        accentColor: '#10b981',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">F = m × a</text><rect x="90" y="130" width="120" height="90" rx="12" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="3"/><text x="150" y="182" fill="#a7f3d0" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">2 kg</text><line x1="220" y1="175" x2="340" y2="175" stroke="#10b981" stroke-width="5"/><polygon points="340,165 365,175 340,185" fill="#10b981"/><text x="465" y="182" fill="#34d399" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">a = 5 m/s²</text><rect x="90" y="245" width="160" height="75" rx="12" fill="#f59e0b" fill-opacity="0.2" stroke="#f59e0b" stroke-width="3"/><text x="170" y="290" fill="#fde68a" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">10 kg</text><line x1="260" y1="282" x2="310" y2="282" stroke="#f59e0b" stroke-width="5"/><polygon points="310,272 335,282 310,292" fill="#f59e0b"/><text x="465" y="288" fill="#fbbf24" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">a = 1 m/s²</text></svg>`,
      },
      {
        sceneNumber: 3,
        title: 'Third Law — Action & Reaction',
        narration:
          'Every force has an equal and opposite reaction force acting on the other interacting body, just like rocket exhaust pushing a spacecraft upward.',
        visualFormula: 'F₁₂ = −F₂₁',
        bulletPoints: ['Forces always come in pairs', 'Equal magnitude, opposite direction', 'Act on two different objects'],
        accentColor: '#f59e0b',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#ffffff" font-family="sans-serif" font-size="26" font-weight="bold" text-anchor="middle">Equal &amp; Opposite Pairs</text><circle cx="230" cy="200" r="46" fill="#0ea5e9" fill-opacity="0.25" stroke="#00d1ff" stroke-width="3"/><text x="230" y="207" fill="#fff" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">A</text><circle cx="410" cy="200" r="46" fill="#f59e0b" fill-opacity="0.25" stroke="#f59e0b" stroke-width="3"/><text x="410" y="207" fill="#fff" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">B</text><line x1="280" y1="200" x2="360" y2="200" stroke="#94a3b8" stroke-dasharray="6,6" stroke-width="2"/><line x1="175" y1="200" x2="95" y2="200" stroke="#00d1ff" stroke-width="5"/><polygon points="95,190 70,200 95,210" fill="#00d1ff"/><text x="125" y="176" fill="#7dd3fc" font-family="monospace" font-size="16" font-weight="bold" text-anchor="middle">−F</text><line x1="465" y1="200" x2="545" y2="200" stroke="#f59e0b" stroke-width="5"/><polygon points="545,190 570,200 545,210" fill="#f59e0b"/><text x="515" y="176" fill="#fde68a" font-family="monospace" font-size="16" font-weight="bold" text-anchor="middle">+F</text><text x="320" y="305" fill="#cbd5e1" font-family="sans-serif" font-size="15" text-anchor="middle">Pairs act on different bodies, so they never cancel internally</text></svg>`,
      },
      {
        sceneNumber: 4,
        title: 'Exam Problem Strategy',
        narration:
          'When solving mechanics problems, always draw a free-body diagram first, resolve forces along axes, and apply F equals m a separately on each axis.',
        visualFormula: 'ΣFₓ = maₓ ,  ΣFᵧ = maᵧ',
        bulletPoints: ['Isolate the object in a clean FBD', 'Break angled forces into cos θ and sin θ', 'Check units before final calculation'],
        accentColor: '#a855f7',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#ffffff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Free-Body Diagram Blueprint</text><rect x="275" y="150" width="90" height="90" rx="14" fill="#a855f7" fill-opacity="0.2" stroke="#c084fc" stroke-width="3"/><text x="320" y="202" fill="#fff" font-family="sans-serif" font-size="20" font-weight="bold" text-anchor="middle">m</text><line x1="320" y1="150" x2="320" y2="95" stroke="#10b981" stroke-width="4"/><polygon points="312,98 320,82 328,98" fill="#10b981"/><text x="342" y="106" fill="#34d399" font-family="monospace" font-size="15" font-weight="bold">Normal (N)</text><line x1="320" y1="240" x2="320" y2="300" stroke="#fb7185" stroke-width="4"/><polygon points="312,297 320,313 328,297" fill="#fb7185"/><text x="342" y="295" fill="#fda4af" font-family="monospace" font-size="15" font-weight="bold">Weight (mg)</text><line x1="365" y1="195" x2="465" y2="195" stroke="#00d1ff" stroke-width="4"/><polygon points="462,187 478,195 462,203" fill="#00d1ff"/><text x="515" y="200" fill="#7dd3fc" font-family="monospace" font-size="15" font-weight="bold">Applied F</text><line x1="275" y1="195" x2="180" y2="195" stroke="#f59e0b" stroke-width="4"/><polygon points="183,187 167,195 183,203" fill="#f59e0b"/><text x="120" y="200" fill="#fcd34d" font-family="monospace" font-size="15" font-weight="bold">Friction (f)</text></svg>`,
      },
    ],
  },
  {
    id: 'sn2-mechanism',
    title: 'SN2 Reaction Mechanism',
    subject: 'Chemistry',
    subtitle: 'Backside nucleophilic attack, single transition state, and Walden inversion.',
    duration: '00:55',
    accent: '#10b981',
    scenes: [
      {
        sceneNumber: 1,
        title: 'One-Step Concerted Attack',
        narration:
          'In an SN2 reaction, the nucleophile attacks the carbon from the exact opposite side of the leaving group while the old bond breaks simultaneously.',
        visualFormula: 'Rate = k [Substrate][Nucleophile]',
        bulletPoints: ['Bimolecular second-order kinetics', 'No carbocation intermediate forms', 'Favored by primary alkyl halides'],
        accentColor: '#10b981',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="25" font-weight="bold" text-anchor="middle">Backside Nucleophilic Attack</text><circle cx="135" cy="195" r="34" fill="#00d1ff" fill-opacity="0.2" stroke="#00d1ff" stroke-width="3"/><text x="135" y="202" fill="#7dd3fc" font-family="monospace" font-size="17" font-weight="bold" text-anchor="middle">Nu⁻</text><path d="M 175 195 Q 230 150 280 190" fill="none" stroke="#00d1ff" stroke-width="4" stroke-dasharray="6,5"/><polygon points="274,195 288,195 282,181" fill="#00d1ff"/><circle cx="325" cy="195" r="38" fill="#10b981" fill-opacity="0.22" stroke="#10b981" stroke-width="3"/><text x="325" y="203" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">C</text><line x1="363" y1="195" x2="465" y2="195" stroke="#fb7185" stroke-width="4" stroke-dasharray="6,5"/><circle cx="505" cy="195" r="34" fill="#fb7185" fill-opacity="0.2" stroke="#fb7185" stroke-width="3"/><text x="505" y="202" fill="#fda4af" font-family="monospace" font-size="18" font-weight="bold" text-anchor="middle">X</text><text x="320" y="295" fill="#94a3b8" font-family="sans-serif" font-size="15" text-anchor="middle">180° backside approach minimizes repulsion</text></svg>`,
      },
      {
        sceneNumber: 2,
        title: 'Walden Inversion',
        narration:
          'Just like an umbrella flipping inside out in strong wind, the three groups attached to carbon invert completely to produce the opposite stereochemistry.',
        visualFormula: 'R-configuration  →  S-configuration',
        bulletPoints: ['100% inversion at chiral carbon', 'Trigonal bipyramidal transition state', 'Polar aprotic solvents boost speed'],
        accentColor: '#00d1ff',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Stereochemical Inversion</text><polygon points="165,130 220,255 110,255" fill="#0ea5e9" fill-opacity="0.18" stroke="#00d1ff" stroke-width="3"/><text x="165" y="285" fill="#7dd3fc" font-family="sans-serif" font-size="15" text-anchor="middle">Before (R)</text><text x="320" y="200" fill="#10b981" font-family="sans-serif" font-size="36" font-weight="bold" text-anchor="middle">→</text><polygon points="475,260 530,135 420,135" fill="#10b981" fill-opacity="0.18" stroke="#10b981" stroke-width="3"/><text x="475" y="285" fill="#6ee7b7" font-family="sans-serif" font-size="15" text-anchor="middle">After (S)</text><text x="320" y="325" fill="#94a3b8" font-family="sans-serif" font-size="14" text-anchor="middle">Best solvents: Acetone, DMSO, DMF, Acetonitrile</text></svg>`,
      },
      {
        sceneNumber: 3,
        title: 'Reactivity Order Shortcut',
        narration:
          'Less steric crowding means faster SN2 reactions. Methyl halides react fastest, while bulky tertiary halides practically never undergo SN2.',
        visualFormula: 'CH₃X > 1° > 2° >> 3° (no SN2)',
        bulletPoints: ['Weak base = good leaving group (I⁻ > Br⁻ > Cl⁻)', 'Strong nucleophiles accelerate rate', 'Single energy hump on reaction curve'],
        accentColor: '#f59e0b',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Single Transition State Curve</text><line x1="80" y1="280" x2="560" y2="280" stroke="#475569" stroke-width="3"/><line x1="80" y1="280" x2="80" y2="100" stroke="#475569" stroke-width="3"/><path d="M 110 220 Q 220 220 290 120 Q 360 120 420 245 L 530 245" fill="none" stroke="#10b981" stroke-width="5"/><circle cx="295" cy="122" r="8" fill="#f59e0b"/><text x="305" y="108" fill="#fcd34d" font-family="sans-serif" font-size="14" font-weight="bold">Transition State ‡</text><text x="120" y="252" fill="#cbd5e1" font-family="sans-serif" font-size="14">Reactants</text><text x="455" y="270" fill="#6ee7b7" font-family="sans-serif" font-size="14">Products</text></svg>`,
      },
    ],
  },
  {
    id: 'dna-replication',
    title: 'DNA Replication Explained',
    subject: 'Biology',
    subtitle: 'Semi-conservative copying, enzymes, and leading vs lagging strands.',
    duration: '00:55',
    accent: '#fb7185',
    scenes: [
      {
        sceneNumber: 1,
        title: 'Unzipping the Double Helix',
        narration:
          'Helicase breaks hydrogen bonds between complementary base pairs to open the replication fork, preparing both parent strands as templates.',
        visualFormula: 'A = T (2 H-bonds)  |  G ≡ C (3 H-bonds)',
        bulletPoints: ['Occurs in S-phase of cell cycle', 'Semi-conservative model (Meselson & Stahl)', 'Single-strand binding proteins stabilize DNA'],
        accentColor: '#fb7185',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="60" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Replication Fork Unzipping</text><path d="M 100 185 L 270 185 Q 350 185 410 120 L 540 120" fill="none" stroke="#00d1ff" stroke-width="6"/><path d="M 100 215 L 270 215 Q 350 215 410 280 L 540 280" fill="none" stroke="#fb7185" stroke-width="6"/><circle cx="305" cy="200" r="28" fill="#f59e0b" fill-opacity="0.28" stroke="#f59e0b" stroke-width="3"/><text x="305" y="206" fill="#fde68a" font-family="sans-serif" font-size="11" font-weight="bold" text-anchor="middle">Helicase</text><text x="480" y="104" fill="#7dd3fc" font-family="monospace" font-size="14">3′ → 5′ Template</text><text x="480" y="310" fill="#fda4af" font-family="monospace" font-size="14">5′ → 3′ Template</text></svg>`,
      },
      {
        sceneNumber: 2,
        title: 'Leading vs Lagging Strand',
        narration:
          'DNA polymerase only builds in the 5 prime to 3 prime direction, so one strand grows continuously while the other forms short Okazaki fragments.',
        visualFormula: 'DNA Polymerase: 5′ → 3′ only',
        bulletPoints: ['Leading strand: continuous synthesis', 'Lagging strand: Okazaki fragments', 'DNA ligase seals sugar-phosphate nicks'],
        accentColor: '#10b981',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Two Synthesis Directions</text><line x1="100" y1="150" x2="520" y2="150" stroke="#10b981" stroke-width="8" stroke-linecap="round"/><polygon points="520,138 548,150 520,162" fill="#10b981"/><text x="320" y="128" fill="#6ee7b7" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">Leading Strand (Continuous)</text><line x1="120" y1="240" x2="230" y2="240" stroke="#00d1ff" stroke-width="8" stroke-linecap="round"/><line x1="265" y1="240" x2="375" y2="240" stroke="#00d1ff" stroke-width="8" stroke-linecap="round"/><line x1="410" y1="240" x2="520" y2="240" stroke="#00d1ff" stroke-width="8" stroke-linecap="round"/><text x="320" y="290" fill="#7dd3fc" font-family="sans-serif" font-size="16" font-weight="bold" text-anchor="middle">Lagging Strand (Okazaki Fragments + Ligase)</text></svg>`,
      },
      {
        sceneNumber: 3,
        title: 'Key Enzymes Checklist',
        narration:
          'Remember the core enzyme team: helicase unwinds, primase lays RNA primers, polymerase synthesizes DNA, and ligase glues the gaps together.',
        visualFormula: 'Helicase → Primase → Pol III → Ligase',
        bulletPoints: ['Topoisomerase relieves supercoiling tension', 'Proofreading cuts error rate drastically', 'Each daughter DNA keeps one old strand'],
        accentColor: '#a855f7',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">DNA Enzyme Pipeline</text><rect x="50" y="150" width="120" height="80" rx="14" fill="#fb7185" fill-opacity="0.2" stroke="#fb7185" stroke-width="2.5"/><text x="110" y="188" fill="#fff" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">Helicase</text><text x="110" y="210" fill="#fda4af" font-family="sans-serif" font-size="12" text-anchor="middle">Unzips</text><rect x="190" y="150" width="120" height="80" rx="14" fill="#f59e0b" fill-opacity="0.2" stroke="#f59e0b" stroke-width="2.5"/><text x="250" y="188" fill="#fff" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">Primase</text><text x="250" y="210" fill="#fde68a" font-family="sans-serif" font-size="12" text-anchor="middle">Starts</text><rect x="330" y="150" width="120" height="80" rx="14" fill="#00d1ff" fill-opacity="0.2" stroke="#00d1ff" stroke-width="2.5"/><text x="390" y="188" fill="#fff" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">Pol III</text><text x="390" y="210" fill="#7dd3fc" font-family="sans-serif" font-size="12" text-anchor="middle">Builds</text><rect x="470" y="150" width="120" height="80" rx="14" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="2.5"/><text x="530" y="188" fill="#fff" font-family="sans-serif" font-size="15" font-weight="bold" text-anchor="middle">Ligase</text><text x="530" y="210" fill="#6ee7b7" font-family="sans-serif" font-size="12" text-anchor="middle">Seals</text></svg>`,
      },
    ],
  },
  {
    id: 'binary-trees',
    title: 'Binary Trees & Traversals',
    subject: 'Computer Science',
    subtitle: 'Master BFS, DFS, Inorder, Preorder, and Postorder visually.',
    duration: '00:55',
    accent: '#a855f7',
    scenes: [
      {
        sceneNumber: 1,
        title: 'Tree Anatomy',
        narration:
          'A binary tree stores data hierarchically where each node has at most two children: left and right. Balanced trees keep lookup super fast.',
        visualFormula: 'Height = O(log n) for balanced tree',
        bulletPoints: ['Root sits at the top (depth 0)', 'Leaf nodes have zero children', 'BST rule: Left < Node < Right'],
        accentColor: '#a855f7',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><line x1="320" y1="90" x2="210" y2="180" stroke="#64748b" stroke-width="3"/><line x1="320" y1="90" x2="430" y2="180" stroke="#64748b" stroke-width="3"/><line x1="210" y1="180" x2="150" y2="275" stroke="#64748b" stroke-width="3"/><line x1="210" y1="180" x2="270" y2="275" stroke="#64748b" stroke-width="3"/><line x1="430" y1="180" x2="490" y2="275" stroke="#64748b" stroke-width="3"/><circle cx="320" cy="90" r="28" fill="#a855f7" fill-opacity="0.3" stroke="#c084fc" stroke-width="3"/><text x="320" y="96" fill="#fff" font-family="monospace" font-size="18" font-weight="bold" text-anchor="middle">10</text><circle cx="210" cy="180" r="25" fill="#00d1ff" fill-opacity="0.25" stroke="#00d1ff" stroke-width="3"/><text x="210" y="186" fill="#fff" font-family="monospace" font-size="16" font-weight="bold" text-anchor="middle">5</text><circle cx="430" cy="180" r="25" fill="#00d1ff" fill-opacity="0.25" stroke="#00d1ff" stroke-width="3"/><text x="430" y="186" fill="#fff" font-family="monospace" font-size="16" font-weight="bold" text-anchor="middle">15</text><circle cx="150" cy="275" r="22" fill="#10b981" fill-opacity="0.25" stroke="#10b981" stroke-width="3"/><text x="150" y="281" fill="#fff" font-family="monospace" font-size="15" text-anchor="middle">2</text><circle cx="270" cy="275" r="22" fill="#10b981" fill-opacity="0.25" stroke="#10b981" stroke-width="3"/><text x="270" y="281" fill="#fff" font-family="monospace" font-size="15" text-anchor="middle">7</text><circle cx="490" cy="275" r="22" fill="#10b981" fill-opacity="0.25" stroke="#10b981" stroke-width="3"/><text x="490" y="281" fill="#fff" font-family="monospace" font-size="15" text-anchor="middle">20</text></svg>`,
      },
      {
        sceneNumber: 2,
        title: 'DFS Traversal Orders',
        narration:
          'Depth-first traversals differ only in when you visit the root. Inorder on a binary search tree gives all values in sorted order.',
        visualFormula: 'In: L-N-R  |  Pre: N-L-R  |  Post: L-R-N',
        bulletPoints: ['Inorder produces sorted BST output', 'Preorder helps serialize/clone trees', 'Postorder helps delete trees safely'],
        accentColor: '#00d1ff',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Inorder Result (Sorted!)</text><rect x="65" y="150" width="76" height="64" rx="14" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="2.5"/><text x="103" y="190" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">2</text><rect x="155" y="150" width="76" height="64" rx="14" fill="#00d1ff" fill-opacity="0.2" stroke="#00d1ff" stroke-width="2.5"/><text x="193" y="190" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">5</text><rect x="245" y="150" width="76" height="64" rx="14" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="2.5"/><text x="283" y="190" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">7</text><rect x="335" y="150" width="76" height="64" rx="14" fill="#a855f7" fill-opacity="0.25" stroke="#c084fc" stroke-width="2.5"/><text x="373" y="190" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">10</text><rect x="425" y="150" width="76" height="64" rx="14" fill="#00d1ff" fill-opacity="0.2" stroke="#00d1ff" stroke-width="2.5"/><text x="463" y="190" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">15</text><rect x="515" y="150" width="76" height="64" rx="14" fill="#10b981" fill-opacity="0.2" stroke="#10b981" stroke-width="2.5"/><text x="553" y="190" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">20</text><text x="320" y="275" fill="#94a3b8" font-family="sans-serif" font-size="16" text-anchor="middle">Time Complexity: O(n) • Space Complexity: O(h)</text></svg>`,
      },
      {
        sceneNumber: 3,
        title: 'BFS Level Order',
        narration:
          'Breadth-first search uses a queue to explore every level from top to bottom, making it ideal for shortest-path problems on unweighted graphs.',
        visualFormula: 'BFS → Queue (FIFO)  |  DFS → Stack / Recursion',
        bulletPoints: ['Visits nodes level by level', 'Finds shortest path in unweighted graphs', 'Space grows with widest tree level'],
        accentColor: '#f59e0b',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="65" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">BFS Level-by-Level Scan</text><rect x="130" y="105" width="380" height="46" rx="12" fill="#a855f7" fill-opacity="0.16" stroke="#c084fc" stroke-width="2"/><text x="320" y="134" fill="#e9d5ff" font-family="monospace" font-size="16" text-anchor="middle">Level 0: [10]</text><rect x="130" y="170" width="380" height="46" rx="12" fill="#00d1ff" fill-opacity="0.16" stroke="#00d1ff" stroke-width="2"/><text x="320" y="199" fill="#bae6fd" font-family="monospace" font-size="16" text-anchor="middle">Level 1: [5, 15]</text><rect x="130" y="235" width="380" height="46" rx="12" fill="#10b981" fill-opacity="0.16" stroke="#10b981" stroke-width="2"/><text x="320" y="264" fill="#a7f3d0" font-family="monospace" font-size="16" text-anchor="middle">Level 2: [2, 7, 20]</text><text x="320" y="320" fill="#fcd34d" font-family="sans-serif" font-size="14" text-anchor="middle">Powered by a First-In First-Out Queue</text></svg>`,
      },
    ],
  },
  {
    id: 'fundamental-theorem',
    title: 'Calculus: Fundamental Theorem',
    subject: 'Mathematics',
    subtitle: 'How derivatives and definite integrals unlock each other cleanly.',
    duration: '00:50',
    accent: '#f59e0b',
    scenes: [
      {
        sceneNumber: 1,
        title: 'Area Under a Curve',
        narration:
          'Integration adds up infinitely thin rectangles under a curve to find exact accumulated area between limits a and b.',
        visualFormula: 'Area = ∫ₐᵇ f(x) dx',
        bulletPoints: ['Riemann sums approach exact area', 'Region below x-axis is signed negative', 'Core tool for distance from velocity'],
        accentColor: '#f59e0b',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="60" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Accumulated Area Under f(x)</text><line x1="80" y1="275" x2="560" y2="275" stroke="#475569" stroke-width="3"/><line x1="110" y1="295" x2="110" y2="95" stroke="#475569" stroke-width="3"/><path d="M 180 275 L 180 215 Q 310 100 460 155 L 460 275 Z" fill="#f59e0b" fill-opacity="0.22"/><path d="M 120 250 Q 310 85 520 175" fill="none" stroke="#f59e0b" stroke-width="5"/><text x="180" y="302" fill="#fcd34d" font-family="monospace" font-size="16" text-anchor="middle">a</text><text x="460" y="302" fill="#fcd34d" font-family="monospace" font-size="16" text-anchor="middle">b</text><text x="320" y="220" fill="#fff" font-family="monospace" font-size="22" font-weight="bold" text-anchor="middle">∫ f(x) dx</text></svg>`,
      },
      {
        sceneNumber: 2,
        title: 'Two Inverse Operations',
        narration:
          'The Fundamental Theorem connects differentiation and integration: to evaluate a definite integral, just subtract the antiderivative at the endpoints.',
        visualFormula: '∫ₐᵇ f(x) dx = F(b) − F(a)',
        bulletPoints: ["Where F'(x) = f(x)", 'No need to sum infinite rectangles manually', 'Works on every continuous function'],
        accentColor: '#00d1ff',
        durationSeconds: 8,
        svgVisual: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360" width="100%" height="100%"><rect width="640" height="360" rx="16" fill="#07101f"/><text x="320" y="75" fill="#fff" font-family="sans-serif" font-size="24" font-weight="bold" text-anchor="middle">Bridge Between Slope &amp; Area</text><rect x="85" y="140" width="190" height="100" rx="16" fill="#00d1ff" fill-opacity="0.18" stroke="#00d1ff" stroke-width="3"/><text x="180" y="185" fill="#fff" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">Derivative</text><text x="180" y="212" fill="#7dd3fc" font-family="monospace" font-size="15" text-anchor="middle">d/dx F(x) = f(x)</text><rect x="365" y="140" width="190" height="100" rx="16" fill="#10b981" fill-opacity="0.18" stroke="#10b981" stroke-width="3"/><text x="460" y="185" fill="#fff" font-family="sans-serif" font-size="18" font-weight="bold" text-anchor="middle">Integral</text><text x="460" y="212" fill="#6ee7b7" font-family="monospace" font-size="15" text-anchor="middle">∫ f(x) dx = F(b)−F(a)</text><text x="320" y="198" fill="#f59e0b" font-family="sans-serif" font-size="30" font-weight="bold" text-anchor="middle">⇄</text></svg>`,
      },
    ],
  },
];

const VideoLecture: React.FC<VideoLectureProps> = ({ onNavigate }) => {
  const [notes, setNotes] = useState('');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Start immediately with the first ready-made lesson loaded (paused so user clicks Play cleanly)
  const [activeLesson, setActiveLesson] = useState<{
    id?: string;
    title: string;
    subtitle: string;
    scenes: LectureScene[];
  }>(READY_MADE_LESSONS[0]);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(true);

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
    };
  }, []);

  useEffect(() => {
    if (!isPlaying || !activeLesson?.scenes?.length) {
      stopAudioRef.current?.();
      return;
    }

    const currentScene = activeLesson.scenes[activeSceneIndex];
    if (!currentScene) return;

    stopAudioRef.current?.();
    if (voiceEnabled && currentScene.narration) {
      playTutorSpeech(currentScene.narration, 'ko')
        .then((stopFn) => {
          stopAudioRef.current = stopFn;
        })
        .catch(() => {
          // Silent fallback if TTS unavailable
        });
    }

    const durationMs = Math.max(6000, (currentScene.durationSeconds || 8) * 1000);
    const timer = setTimeout(() => {
      if (activeSceneIndex < activeLesson.scenes.length - 1) {
        setActiveSceneIndex((i) => i + 1);
      } else {
        setIsPlaying(false);
      }
    }, durationMs);

    return () => {
      clearTimeout(timer);
      stopAudioRef.current?.();
    };
  }, [activeLesson, activeSceneIndex, isPlaying, voiceEnabled]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setPreviewImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const launchReadyLesson = (lesson: ReadyMadeLesson) => {
    stopAudioRef.current?.();
    setActiveLesson(lesson);
    setActiveSceneIndex(0);
    setIsPlaying(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const generateLecture = async () => {
    if (!notes.trim() && !previewImage) return;
    stopAudioRef.current?.();
    setIsGenerating(true);
    setError(null);
    setIsPlaying(false);

    try {
      const imgPayload = previewImage ? previewImage.split(',')[1] : undefined;
      const result = await generateVideoLectureStoryboard(
        notes || 'Visual academic breakdown of the attached study slide.',
        aspectRatio,
        imgPayload
      );
      if (!result || !Array.isArray(result.scenes) || result.scenes.length === 0) {
        throw new Error('Could not generate lesson scenes. Please try again.');
      }
      setActiveLesson({
        id: 'custom-' + Date.now(),
        title: result.title || 'Custom AI Lesson',
        subtitle: result.subtitle || 'Generated interactive storyboard',
        scenes: result.scenes,
      });
      setActiveSceneIndex(0);
      setIsPlaying(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to generate AI video lesson.');
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredLessons = READY_MADE_LESSONS.filter(
    (v) =>
      v.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentScene = activeLesson.scenes[activeSceneIndex] || activeLesson.scenes[0];
  const safeSvg = sanitizeSvg(currentScene?.svgVisual || '');

  return (
    <div className="max-w-7xl mx-auto pb-20 px-4 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pl-12 lg:pl-0">
        <button
          onClick={() => onNavigate(AppView.HOME)}
          className="flex items-center gap-2 text-zinc-300 hover:text-white bg-[#0a101d]/80 backdrop-blur-xl border border-white/10 hover:border-cyan-400/40 px-4 py-2 rounded-xl text-xs font-medium transition-all"
        >
          <ArrowLeft size={15} /> Back to Dashboard
        </button>
        <span className="text-xs text-cyan-300 bg-cyan-500/10 border border-cyan-400/25 px-3.5 py-2 rounded-xl font-medium">
          {READY_MADE_LESSONS.length} Ready-Made Lessons + AI Generator
        </span>
      </div>

      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-4xl font-bold text-white tracking-tight">AI Video Studio</h1>
        <p className="text-sm sm:text-base text-zinc-400">
          Watch ready-made narrated animated lessons right away, or turn your own notes into a multi-scene video lesson.
        </p>
      </div>

      {/* Main Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Stage Player */}
        <div className="lg:col-span-8 bg-[#070d18]/85 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden flex flex-col justify-between shadow-2xl">
          {isGenerating ? (
            <div className="flex-1 min-h-[430px] flex flex-col items-center justify-center p-10 space-y-4 text-center">
              <Loader2 className="text-[#00d1ff] animate-spin" size={44} />
              <h3 className="text-xl font-semibold text-white">Creating your animated lesson…</h3>
              <p className="text-xs text-zinc-400">Building vector scenes, key formulas, and spoken script.</p>
            </div>
          ) : currentScene ? (
            <div className="flex flex-col h-full p-5 sm:p-6 space-y-5">
              {/* Top Title + Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-cyan-300 truncate">
                    {activeLesson.title} • Scene {activeSceneIndex + 1} of {activeLesson.scenes.length}
                  </p>
                  <h2 className="text-lg sm:text-xl font-bold text-white truncate">{currentScene.title}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setVoiceEnabled((v) => !v)}
                    className={`p-2 rounded-xl border transition-all ${
                      voiceEnabled
                        ? 'bg-cyan-500/15 border-cyan-400/30 text-cyan-300'
                        : 'bg-white/[0.04] border-white/10 text-zinc-500'
                    }`}
                    title={voiceEnabled ? 'Mute narration' : 'Enable narration'}
                  >
                    {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                  </button>
                  <button
                    onClick={() =>
                      setActiveSceneIndex((i) => (i - 1 + activeLesson.scenes.length) % activeLesson.scenes.length)
                    }
                    className="p-2 bg-white/[0.05] hover:bg-white/10 border border-white/10 rounded-xl text-zinc-300"
                    title="Previous Scene"
                  >
                    <SkipBack size={16} />
                  </button>
                  <button
                    onClick={() => setIsPlaying((p) => !p)}
                    className="px-4 py-2 bg-[#00d1ff] hover:bg-cyan-300 text-slate-950 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    {isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>
                  <button
                    onClick={() => setActiveSceneIndex((i) => (i + 1) % activeLesson.scenes.length)}
                    className="p-2 bg-white/[0.05] hover:bg-white/10 border border-white/10 rounded-xl text-zinc-300"
                    title="Next Scene"
                  >
                    <SkipForward size={16} />
                  </button>
                </div>
              </div>

              {/* Animated Visual Stage */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                <div className="md:col-span-8 rounded-2xl bg-[#040914] border border-white/10 p-2 flex items-center justify-center min-h-[240px] overflow-hidden">
                  {safeSvg ? (
                    <div
                      className="w-full h-full flex items-center justify-center [&_svg]:w-full [&_svg]:h-auto [&_svg]:max-h-[290px]"
                      dangerouslySetInnerHTML={{ __html: safeSvg }}
                    />
                  ) : (
                    <div className="text-center p-6 space-y-2">
                      <Video size={36} className="text-zinc-600 mx-auto" />
                      <p className="text-xs text-zinc-400">Formula focus: {currentScene.visualFormula}</p>
                    </div>
                  )}
                </div>

                <div className="md:col-span-4 space-y-3">
                  <div className="p-3.5 rounded-2xl bg-cyan-500/10 border border-cyan-400/25">
                    <span className="text-[11px] font-medium text-cyan-300 block mb-1">Key Formula</span>
                    <p className="text-sm font-mono font-bold text-white break-words">
                      {currentScene.visualFormula}
                    </p>
                  </div>
                  <ul className="space-y-2">
                    {(currentScene.bulletPoints || []).map((bp, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-zinc-200 leading-relaxed">
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                        <span>{bp}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Narration Caption */}
              <div className="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-start gap-3">
                <Volume2 size={16} className="text-[#00d1ff] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-zinc-100 leading-relaxed">{currentScene.narration}</p>
              </div>

              {/* Scene Timeline */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeLesson.scenes.map((sc, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveSceneIndex(idx);
                      setIsPlaying(true);
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      idx === activeSceneIndex
                        ? 'bg-cyan-500/20 border-cyan-400/60 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase block opacity-75">
                      Scene {idx + 1}
                    </span>
                    <span className="text-xs font-medium truncate block mt-0.5">{sc.title}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Custom AI Generator */}
        <div className="lg:col-span-4 bg-[#070d18]/80 backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex flex-col gap-4 shadow-2xl">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Sparkles size={16} className="text-[#00d1ff]" /> Create Custom Video Lesson
            </h2>
            <p className="text-xs text-zinc-400">
              Turn any topic or uploaded slide into a 4-scene narrated lesson.
            </p>
          </div>

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Faraday's Law of Induction, Photosynthesis light reaction, TCP 3-way handshake…"
            className="flex-1 min-h-[150px] w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-2xl p-4 text-sm text-white placeholder-zinc-500 outline-none resize-none"
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-zinc-400">Aspect Ratio</label>
              <div className="flex gap-1.5">
                {(['16:9', '9:16'] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setAspectRatio(r)}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${
                      aspectRatio === r
                        ? 'bg-[#00d1ff] border-cyan-300 text-slate-950'
                        : 'bg-white/[0.04] border-white/10 text-zinc-400'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-medium text-zinc-400">Reference Slide</label>
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`w-full py-2 rounded-xl text-xs font-medium border flex items-center justify-center gap-1.5 transition-all ${
                  previewImage
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Upload size={13} /> {previewImage ? 'Attached' : 'Upload'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            onClick={generateLecture}
            disabled={isGenerating || (!notes.trim() && !previewImage)}
            className="w-full py-3.5 rounded-xl font-semibold text-sm bg-[#00d1ff] hover:bg-cyan-300 disabled:bg-white/10 disabled:text-zinc-500 text-slate-950 flex items-center justify-center gap-2 transition-all"
          >
            {isGenerating ? (
              <>
                <Loader2 className="animate-spin" size={16} /> Generating…
              </>
            ) : (
              <>
                <FileText size={16} /> Generate Lesson
              </>
            )}
          </button>
        </div>
      </div>

      {/* Ready-Made Library */}
      <section className="space-y-5 pt-4 border-t border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Ready-Made Interactive Lessons</h2>
            <p className="text-xs text-zinc-400 mt-0.5">Click any lesson to play instantly with diagrams and voice narration.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
            <input
              type="text"
              placeholder="Filter by subject or topic…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/[0.04] border border-white/10 focus:border-cyan-400/50 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-zinc-500 outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredLessons.map((lesson) => {
            const isActive = activeLesson.id === lesson.id;
            return (
              <div
                key={lesson.id}
                onClick={() => launchReadyLesson(lesson)}
                className={`cursor-pointer rounded-2xl p-5 border backdrop-blur-xl transition-all flex flex-col justify-between gap-4 group ${
                  isActive
                    ? 'bg-cyan-500/10 border-cyan-400/50'
                    : 'bg-[#070d18]/75 border-white/10 hover:border-cyan-400/40'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full border border-white/15"
                      style={{ color: lesson.accent, backgroundColor: `${lesson.accent}1a` }}
                    >
                      {lesson.subject}
                    </span>
                    <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                      <Clock size={12} /> {lesson.duration}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {lesson.title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">{lesson.subtitle}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs">
                  <span className="text-zinc-400">{lesson.scenes.length} animated scenes</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-cyan-300">
                    <PlayCircle size={18} /> {isActive && isPlaying ? 'Playing' : 'Watch'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default VideoLecture;
