import { InterfaceTheme } from '../types';

export interface ThemeMeta {
  id: InterfaceTheme;
  name: string;
  subtitle: string;
  preview: string;
  stageBg: string;
  accentColor: string;
  effectLabel: string;
}

export const THEME_GALLERY: ThemeMeta[] = [
  {
    id: 'plain-dark',
    name: 'Plain Dark',
    subtitle: 'Pure matte dark — no particles or glow',
    preview: 'from-zinc-950 via-neutral-950 to-black',
    stageBg: 'from-[#09090b] via-[#050507] to-[#000000]',
    accentColor: '#e4e4e7',
    effectLabel: 'No Effects',
  },
  {
    id: 'minimal-focus',
    name: 'Minimal Studio',
    subtitle: 'Crisp ambient light motes',
    preview: 'from-slate-900 via-cyan-950 to-slate-950',
    stageBg: 'from-[#06111f] via-[#040914] to-[#03050a]',
    accentColor: '#00d1ff',
    effectLabel: 'Studio Motes',
  },
  {
    id: 'winter-snow',
    name: 'Winter Snow',
    subtitle: 'Soft drifting snowfall & frost glow',
    preview: 'from-sky-950 via-slate-900 to-indigo-950',
    stageBg: 'from-[#0d1c30] via-[#081220] to-[#040812]',
    accentColor: '#bae6fd',
    effectLabel: 'Snowfall',
  },
  {
    id: 'cosmic-focus',
    name: 'Cosmic Space',
    subtitle: 'Nebula clouds, stars & shooting stars',
    preview: 'from-indigo-950 via-purple-950 to-slate-950',
    stageBg: 'from-[#160f30] via-[#0a081d] to-[#03040b]',
    accentColor: '#c4b5fd',
    effectLabel: 'Nebula & Stars',
  },
  {
    id: 'black-cosmos',
    name: 'Deep Space',
    subtitle: 'Parallax starfield & meteor streaks',
    preview: 'from-zinc-950 via-slate-950 to-cyan-950',
    stageBg: 'from-[#060d18] via-[#02040a] to-[#000000]',
    accentColor: '#67e8f9',
    effectLabel: 'Deep Starfield',
  },
  {
    id: 'midnight-rain',
    name: 'Midnight Rain',
    subtitle: 'Slanted rainfall & cool night mist',
    preview: 'from-slate-950 via-sky-950 to-zinc-950',
    stageBg: 'from-[#071525] via-[#040c16] to-[#02050a]',
    accentColor: '#93c5fd',
    effectLabel: 'Rainfall',
  },
  {
    id: 'neon-gamer',
    name: 'Cyber Lab',
    subtitle: 'Electric sparks & horizon grid',
    preview: 'from-cyan-950 via-blue-950 to-black',
    stageBg: 'from-[#061c2e] via-[#040d1a] to-[#020409]',
    accentColor: '#22d3ee',
    effectLabel: 'Cyber Sparks',
  },
  {
    id: 'soft-pookie',
    name: 'Serenity Rose',
    subtitle: 'Floating petals & pastel bokeh',
    preview: 'from-rose-950 via-fuchsia-950 to-slate-950',
    stageBg: 'from-[#241022] via-[#120816] to-[#06040a]',
    accentColor: '#f9a8d4',
    effectLabel: 'Rose Petals',
  },
  {
    id: 'lovey-dovey',
    name: 'Warm Hearts',
    subtitle: 'Drifting rose glow & soft hearts',
    preview: 'from-pink-950 via-rose-950 to-zinc-950',
    stageBg: 'from-[#240d18] via-[#13070e] to-[#060307]',
    accentColor: '#fda4af',
    effectLabel: 'Hearts & Glow',
  },
  {
    id: 'light-academia',
    name: 'Classic Scholar',
    subtitle: 'Golden dust in warm study light',
    preview: 'from-amber-950 via-stone-900 to-zinc-950',
    stageBg: 'from-[#211810] via-[#100c08] to-[#060504]',
    accentColor: '#fcd34d',
    effectLabel: 'Golden Dust',
  },
  {
    id: 'dark-scholar',
    name: 'Dark Scholar',
    subtitle: 'Quiet ember motes in amber shade',
    preview: 'from-stone-950 via-zinc-900 to-amber-950',
    stageBg: 'from-[#141210] via-[#0b0a09] to-[#050404]',
    accentColor: '#fbbf24',
    effectLabel: 'Amber Motes',
  },
  {
    id: 'motivator-mode',
    name: 'Motivator Sparks',
    subtitle: 'Rising high-energy amber embers',
    preview: 'from-orange-950 via-amber-950 to-zinc-950',
    stageBg: 'from-[#1f1008] via-[#100804] to-[#060302]',
    accentColor: '#fb923c',
    effectLabel: 'Rising Embers',
  },
  {
    id: 'silent-monk',
    name: 'Zen Forest',
    subtitle: 'Calm emerald fireflies in dusk',
    preview: 'from-emerald-950 via-teal-950 to-zinc-950',
    stageBg: 'from-[#071913] via-[#040e0b] to-[#020605]',
    accentColor: '#6ee7b7',
    effectLabel: 'Fireflies',
  },
];

export const getThemeMeta = (theme?: InterfaceTheme | string): ThemeMeta => {
  return THEME_GALLERY.find((t) => t.id === theme) || THEME_GALLERY[0];
};

/**
 * Removes markdown symbols, URLs, stage actions, and Unicode emojis so TTS
 * reads replies naturally without pronouncing emoji names.
 */
export function stripForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' code snippet omitted. ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*[^*\n]{1,40}\*/g, (match) => match.slice(1, -1))
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[#`*_~>]/g, ' ')
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}
