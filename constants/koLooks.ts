import { AvatarLook } from '../types';

export interface KoLookMeta {
  id: 'executive' | 'professor' | 'casual';
  label: string;
  subtitle: string;
  image: string;
  naturalWidth: number;
  naturalHeight: number;
  avatarViewBox: string;
  portraitViewBox: string;
  altPortraitViewBox: string;
  accentHex: string;
  ringClass: string;
  badgeClass: string;
  glowRgba: string;
}

export const KO_LOOKS: KoLookMeta[] = [
  {
    id: 'executive',
    label: 'Executive',
    subtitle: 'Blazer, red tie & sleek hair',
    image: '/assets/aistudio/Leyla_cdf49d53.jpeg',
    naturalWidth: 735,
    naturalHeight: 973,
    avatarViewBox: '85 35 565 565',
    portraitViewBox: '0 0 735 973',
    altPortraitViewBox: '35 20 665 886',
    accentHex: '#38bdf8',
    ringClass: 'border-sky-400/70',
    badgeClass: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
    glowRgba: 'rgba(56, 189, 248, 0.34)',
  },
  {
    id: 'professor',
    label: 'Professor',
    subtitle: 'Glasses, teal coat & wavy hair',
    image: '/assets/aistudio/download_4bc003d8.jpeg',
    naturalWidth: 736,
    naturalHeight: 1313,
    // Bottom-right straight-on bust cropped cleanly out of the character sheet
    avatarViewBox: '378 725 320 320',
    portraitViewBox: '342 680 394 526',
    // Top-right reading portrait when thinking / studying
    altPortraitViewBox: '352 10 384 512',
    accentHex: '#34d399',
    ringClass: 'border-emerald-400/70',
    badgeClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    glowRgba: 'rgba(52, 211, 153, 0.32)',
  },
  {
    id: 'casual',
    label: 'Casual',
    subtitle: 'Short bob, glasses & golden eyes',
    image: '/assets/aistudio/Jujutsu_kaisen_oc_c2a61491.jpeg',
    naturalWidth: 736,
    naturalHeight: 977,
    // Top-right crisp straight-on bust with golden-amber eyes
    avatarViewBox: '368 24 338 338',
    portraitViewBox: '338 14 398 424',
    // Bottom-right sweet tilted close-up portrait when smiling / shy
    altPortraitViewBox: '330 455 406 522',
    accentHex: '#fbbf24',
    ringClass: 'border-amber-400/70',
    badgeClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    glowRgba: 'rgba(251, 191, 36, 0.34)',
  },
];

export function resolveKoLook(look?: AvatarLook): KoLookMeta {
  if (look === 'professor' || look === 'yellow-sundress') return KO_LOOKS[1];
  if (look === 'casual') return KO_LOOKS[2];
  return KO_LOOKS[0];
}
