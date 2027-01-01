import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { AvatarConfig, AvatarLook } from '../../types';

export type AvatarExpression =
  | 'neutral'
  | 'happy'
  | 'thinking'
  | 'wink'
  | 'surprised'
  | 'focused'
  | 'smug'
  | 'shy'
  | 'pout';

export interface TutorAvatar3DProps {
  tutorId?: string;
  tutorName?: string;
  subject?: string;
  isSpeaking?: boolean;
  isThinking?: boolean;
  isListening?: boolean;
  audioLevel?: number; // 0..1
  expression?: AvatarExpression;
  blinkTrigger?: number;
  avatarConfig?: AvatarConfig;
  compact?: boolean;
  interactive?: boolean;
  className?: string;
}

interface TutorPalette {
  primary: number;
  accent: number;
  outfit: number;
  outfitSecondary: number;
  skin: number;
  hair: number;
  hairHighlight: number;
  lip: number;
  irisOuter: string;
  irisMid: string;
  irisInner: string;
  earringColor: number;
  earringStyle: 'star' | 'round' | 'stud' | 'crystal-drop';
  hairLength: 'bob' | 'long';
  hairStyle?: 'straight-long' | 'wavy-medium' | 'fluffy-bob' | 'bob' | 'long';
  hasGlasses?: boolean;
  glassesColor?: number;
  glassesStyle?: 'round-silver' | 'round-dark' | 'stem';
  gender: 'female' | 'male';
  motif: 'ko' | 'math' | 'chem' | 'physics' | 'code' | 'bio' | 'english' | 'history';
}

const TUTOR_PALETTES: Record<string, TutorPalette> = {
  // Default Ko AI: Executive sleek jet-black straight hair, silver-grey eyes, tailored blazer & crimson striped tie
  ko: {
    primary: 0x38bdf8,
    accent: 0xe2e8f0,
    outfit: 0x191b22,
    outfitSecondary: 0x991b24,
    skin: 0xfbe6dc,
    hair: 0x131319,
    hairHighlight: 0x3c4657,
    lip: 0xd96e7d,
    irisOuter: '#222833',
    irisMid: '#687484',
    irisInner: '#c8d2df',
    earringColor: 0xe2e8f0,
    earringStyle: 'stud',
    hairLength: 'long',
    hairStyle: 'straight-long',
    hasGlasses: false,
    gender: 'female',
    motif: 'ko',
  },
  sanjivani: {
    primary: 0xf43f5e,
    accent: 0xfda4af,
    outfit: 0xf1f5f9,
    outfitSecondary: 0xf43f5e,
    skin: 0xf3cbb4,
    hair: 0x241411,
    hairHighlight: 0x59342a,
    lip: 0xcc5c71,
    irisOuter: '#1c120e',
    irisMid: '#452b21',
    irisInner: '#7d5039',
    earringColor: 0xfda4af,
    earringStyle: 'stud',
    hairLength: 'long',
    gender: 'female',
    motif: 'bio',
  },
  kiki: {
    primary: 0xa855f7,
    accent: 0xe879f9,
    outfit: 0x7c3aed,
    outfitSecondary: 0xc084fc,
    skin: 0xf8d9c8,
    hair: 0x3a1c2e,
    hairHighlight: 0x7a3f5e,
    lip: 0xd9688a,
    irisOuter: '#2a183b',
    irisMid: '#57347a',
    irisInner: '#9b6bc7',
    earringColor: 0xf5d0fe,
    earringStyle: 'star',
    hairLength: 'bob',
    gender: 'female',
    motif: 'english',
  },
  beth: {
    primary: 0xf59e0b,
    accent: 0xfde68a,
    outfit: 0xd97706,
    outfitSecondary: 0xfbbf24,
    skin: 0xf2cab1,
    hair: 0x4f2816,
    hairHighlight: 0x8f5432,
    lip: 0xcf656a,
    irisOuter: '#2b180d',
    irisMid: '#5e381c',
    irisInner: '#9c6334',
    earringColor: 0xfde68a,
    earringStyle: 'round',
    hairLength: 'long',
    gender: 'female',
    motif: 'history',
  },
  vasu: {
    primary: 0x06b6d4,
    accent: 0xfbbf24,
    outfit: 0x16243b,
    outfitSecondary: 0x06b6d4,
    skin: 0xdba98a,
    hair: 0x18181b,
    hairHighlight: 0x3f3f46,
    lip: 0x8f5246,
    irisOuter: '#141418',
    irisMid: '#30251f',
    irisInner: '#594235',
    earringColor: 0x94a3b8,
    earringStyle: 'stud',
    hairLength: 'bob',
    gender: 'male',
    motif: 'math',
  },
  bondz: {
    primary: 0x10b981,
    accent: 0x34d399,
    outfit: 0x1e293b,
    outfitSecondary: 0x10b981,
    skin: 0xe8c1a2,
    hair: 0x27272a,
    hairHighlight: 0x52525b,
    lip: 0x99584d,
    irisOuter: '#12241d',
    irisMid: '#234a3b',
    irisInner: '#3e7d63',
    earringColor: 0x94a3b8,
    earringStyle: 'stud',
    hairLength: 'bob',
    gender: 'male',
    motif: 'chem',
  },
  ohm: {
    primary: 0xf97316,
    accent: 0xfacc15,
    outfit: 0x271e1b,
    outfitSecondary: 0xf97316,
    skin: 0xdcb290,
    hair: 0x292524,
    hairHighlight: 0x57534e,
    lip: 0x915346,
    irisOuter: '#1b1411',
    irisMid: '#3d2a1d',
    irisInner: '#6e4b32',
    earringColor: 0x94a3b8,
    earringStyle: 'stud',
    hairLength: 'bob',
    gender: 'male',
    motif: 'physics',
  },
  aryan: {
    primary: 0x6366f1,
    accent: 0x22d3ee,
    outfit: 0x13162b,
    outfitSecondary: 0x6366f1,
    skin: 0xe2b89a,
    hair: 0x09090b,
    hairHighlight: 0x27272a,
    lip: 0x91554a,
    irisOuter: '#141936',
    irisMid: '#26316b',
    irisInner: '#485ab8',
    earringColor: 0x94a3b8,
    earringStyle: 'stud',
    hairLength: 'bob',
    gender: 'male',
    motif: 'code',
  },
};

const ENV_THEMES: Record<string, { bg: number; fog: number; grid: number; light: number; accent: number }> = {
  'plain-dark': { bg: 0x050507, fog: 0x050507, grid: 0x18181b, light: 0xe4e4e7, accent: 0x52525b },
  'minimal-focus': { bg: 0x0b1220, fog: 0x0b1220, grid: 0x1e293b, light: 0xdbeafe, accent: 0x00d1ff },
  'winter-snow': { bg: 0x0b1729, fog: 0x0b1729, grid: 0x1e3a5f, light: 0xdbeafe, accent: 0xbae6fd },
  'dark-scholar': { bg: 0x100e10, fog: 0x100e10, grid: 0x3f3f46, light: 0xfde68a, accent: 0xfbbf24 },
  'cosmic-focus': { bg: 0x0b0720, fog: 0x0b0720, grid: 0x312e81, light: 0xc4b5fd, accent: 0xa78bfa },
  'motivator-mode': { bg: 0x1a0d07, fog: 0x1a0d07, grid: 0x451a03, light: 0xfdba74, accent: 0xfb923c },
  'soft-pookie': { bg: 0x1f0e1c, fog: 0x1f0e1c, grid: 0x500724, light: 0xfbcfe8, accent: 0xf472b6 },
  'lovey-dovey': { bg: 0x200c16, fog: 0x200c16, grid: 0x881337, light: 0xfecdd3, accent: 0xfb7185 },
  'silent-monk': { bg: 0x071712, fog: 0x071712, grid: 0x064e3b, light: 0xa7f3d0, accent: 0x34d399 },
  'neon-gamer': { bg: 0x061224, fog: 0x061224, grid: 0x0e7490, light: 0x7dd3fc, accent: 0x22d3ee },
  'light-academia': { bg: 0x211912, fog: 0x211912, grid: 0x44403c, light: 0xfde68a, accent: 0xf59e0b },
  'midnight-rain': { bg: 0x071222, fog: 0x071222, grid: 0x1e3a5f, light: 0xbfdbfe, accent: 0x60a5fa },
  'black-cosmos': { bg: 0x050810, fog: 0x050810, grid: 0x164e63, light: 0xbae6fd, accent: 0x22d3ee },
};

function resolveLookPalette(base: TutorPalette, look?: AvatarLook): TutorPalette {
  if (!look || base.gender !== 'female') return base;
  if (look === 'executive') {
    return {
      ...base,
      primary: 0x38bdf8,
      accent: 0xe2e8f0,
      outfit: 0x191b22,
      outfitSecondary: 0x991b24,
      skin: 0xfbe6dc,
      hair: 0x131319,
      hairHighlight: 0x3c4657,
      lip: 0xd96e7d,
      irisOuter: '#222833',
      irisMid: '#687484',
      irisInner: '#c8d2df',
      earringColor: 0xe2e8f0,
      earringStyle: 'stud',
      hairLength: 'long',
      hairStyle: 'straight-long',
      hasGlasses: false,
    };
  }
  if (look === 'professor' || look === 'yellow-sundress') {
    return {
      ...base,
      primary: 0x34d399,
      accent: 0xd9ebe8,
      outfit: 0x4f787b,
      outfitSecondary: 0xeee4d2,
      skin: 0xf9e0d2,
      hair: 0x5c3728,
      hairHighlight: 0x9e6a4f,
      lip: 0xd87a82,
      irisOuter: '#243a30',
      irisMid: '#568068',
      irisInner: '#a4c7a9',
      earringColor: 0xd9f2ff,
      earringStyle: 'crystal-drop',
      hairLength: 'long',
      hairStyle: 'wavy-medium',
      hasGlasses: true,
      glassesColor: 0xdbe2ea,
      glassesStyle: 'round-silver',
    };
  }
  if (look === 'casual') {
    return {
      ...base,
      primary: 0xfbbf24,
      accent: 0xfde68a,
      outfit: 0x7d6a5c,
      outfitSecondary: 0xede5d7,
      skin: 0xfbe2d4,
      hair: 0x241d1a,
      hairHighlight: 0x594840,
      lip: 0xdb747f,
      irisOuter: '#4c2c06',
      irisMid: '#be7d18',
      irisInner: '#f4c553',
      earringColor: 0xe6c15c,
      earringStyle: 'stud',
      hairLength: 'bob',
      hairStyle: 'fluffy-bob',
      hasGlasses: true,
      glassesColor: 0x2c221d,
      glassesStyle: 'round-dark',
    };
  }
  return {
    ...base,
    primary: 0x0ea5e9,
    accent: 0xbae6fd,
    outfit: 0x86ccf2,
    outfitSecondary: 0x56ace8,
    skin: 0xfbe2d4,
    hair: 0x3b1f1b,
    hairHighlight: 0x7d4639,
    lip: 0xd96e84,
    irisOuter: '#2d1c1e',
    irisMid: '#5a3933',
    irisInner: '#9e6b58',
    earringColor: 0xf6b9d5,
    earringStyle: 'star',
    hairLength: 'bob',
    hairStyle: 'bob',
    hasGlasses: false,
  };
}

function detectSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|WARP|Software/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Builds a smooth tapered curve mesh (elliptical cross-section) for silky hair ribbons,
 * delicate winged eyelashes, sculpted eyebrows, and Cupid's-bow lips with pointed/soft ends.
 */
function createTaperedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  segments: number,
  radialSegments: number,
  radiusFn: (t: number) => number,
  scaleX = 1,
  scaleZ = 1
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(segments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pt = new THREE.Vector3();
  const v = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, pt);
    const r = Math.max(0.0005, radiusFn(t));
    const N = frames.normals[i];
    const B = frames.binormals[i];

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2;
      const sin = Math.sin(theta) * scaleZ;
      const cos = -Math.cos(theta) * scaleX;

      v.copy(pt)
        .addScaledVector(N, r * cos)
        .addScaledVector(B, r * sin);
      positions.push(v.x, v.y, v.z);
      uvs.push(u, t);
    }
  }

  const row = radialSegments + 1;
  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Smooth 5-point star earring shape matching the sky-blue bob reference */
function createStarGeometry(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.45,
    bevelSize: outerR * 0.14,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

/**
 * Helper: smooth cubic hermitic falloff (0 outside radius, 1 at center).
 */
function smoothFalloff(dist: number, radius: number): number {
  if (dist >= radius) return 0;
  const t = 1 - dist / radius;
  return t * t * (3 - 2 * t);
}

/**
 * Helper: symmetric anisotropic 2D Gaussian for anatomical face sculpting.
 */
function gauss2D(x: number, y: number, cx: number, cy: number, rx: number, ry: number): number {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return Math.exp(-(dx * dx + dy * dy));
}

/**
 * Builds ONE unified, high-resolution, razor-sculpted 3D head mesh (zero overlapping sphere seams!):
 * - Crisp V-line mandibular jawline with subtle gonial angle corner
 * - Chiseled small editorial V-chin with labiomental hollow above
 * - High sculpted cheekbones (zygomatic arch) with sleek buccal hollow taper below
 * - Recessed concave orbital eye sockets so almond eyes nest realistically inside the skull
 * - Subtle temple plane taper, delicate brow ridge & glabella dip, and fine philtrum groove
 * - Seam strictly at the back (-Z), with dead-center front (+Z) at u = 0.5
 */
function createSculptedHeadGeometry(isFemale: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 88, 68, Math.PI * 1.5, Math.PI * 2, 0, Math.PI);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const absX = Math.abs(ux);

    // Base cranial dimensions
    let x = ux * (isFemale ? 0.228 : 0.238);
    let y = uy * (isFemale ? 0.256 : 0.264) + 0.022;
    let z = uz * (isFemale ? 0.238 : 0.244);

    const frontMask = THREE.MathUtils.smoothstep(uz, -0.15, 0.45);
    const lowerMask = THREE.MathUtils.smoothstep(-uy, 0.0, 0.92);
    const sideMask = THREE.MathUtils.smoothstep(absX, 0.12, 0.85);

    if (isFemale) {
      // 1. Sleek youthful skull/temple taper (refined oval crown, soft forehead)
      const templeBand = Math.exp(-Math.pow((uy - 0.34) / 0.34, 2));
      x *= 1 - templeBand * 0.038 * sideMask;
      if (uz > 0.25 && uy > 0.18) {
        z -= Math.pow(uz - 0.25, 1.5) * THREE.MathUtils.smoothstep(uy, 0.18, 0.65) * 0.011;
      }
      // Subtle fuller back-crown (occiput)
      if (uz < -0.1 && uy > -0.15) {
        z -= THREE.MathUtils.smoothstep(-uz, 0.1, 0.9) * Math.exp(-Math.pow((uy - 0.28) / 0.55, 2)) * 0.018;
      }

      // 2. Clean sculpted cheekbones + gentle youthful apple-cheek warmth (cute yet structured!)
      const zygoma = gauss2D(absX, uy, 0.5, -0.18, 0.29, 0.19) * frontMask;
      z += zygoma * 0.021;
      x += Math.sign(ux) * zygoma * 0.014;
      const appleCheek = gauss2D(absX, uy, 0.44, -0.26, 0.24, 0.17) * frontMask;
      z += appleCheek * 0.008;

      // 3. Refined subtle cheek taper below cheekbones (keeps clean sharp angles without gaunt hollowness!)
      const buccal = gauss2D(absX, uy, 0.56, -0.48, 0.25, 0.21) * THREE.MathUtils.smoothstep(uz, 0.02, 0.65);
      z -= buccal * 0.009;
      x -= Math.sign(ux) * buccal * 0.014;

      // 4. Clean sculpted V-line jawline & delicate mandibular angle
      const chinPull = THREE.MathUtils.smoothstep(-uy, 0.2, 0.98);
      if (uy < -0.05) {
        // Taper smoothly into a pretty youthful heart/V-silhouette
        const vTaper = Math.pow(Math.max(0, (-uy - 0.05) / 0.95), 1.38);
        const keepAtGonion = gauss2D(absX, uy, 0.72, -0.44, 0.2, 0.15) * 0.016;
        x *= 1 - vTaper * (uz > -0.05 ? 0.5 : 0.34);
        x += Math.sign(ux) * keepAtGonion * THREE.MathUtils.smoothstep(uz, -0.25, 0.35);

        // Extend chin length delicately downward while sharpening front jaw plane
        const centerChin = Math.exp(-Math.pow(absX / 0.38, 2));
        y -= chinPull * centerChin * (0.012 + frontMask * 0.018);

        // Sharp straight jaw projection forward (eliminates double-chin roundness!)
        z += frontMask * vTaper * (0.028 * centerChin + 0.016 * (1 - centerChin));

        // Crisp submental undercut: pull the very underside behind the chin strictly upward & flat
        const underJaw = THREE.MathUtils.smoothstep(-uy, 0.68, 0.99) * THREE.MathUtils.smoothstep(0.42 - uz, -0.2, 0.65);
        y += underJaw * 0.052;
        z -= underJaw * 0.015 * (1 - frontMask * 0.8);
      }

      // 5. Delicate small cute V-chin & soft labiomental dimple below lower lip
      const chinPoint = gauss2D(absX, uy, 0.0, -0.84, 0.19, 0.14) * frontMask;
      z += chinPoint * 0.021;
      y -= chinPoint * 0.008;
      const chinCrease = gauss2D(absX, uy, 0.0, -0.66, 0.26, 0.075) * frontMask;
      z -= chinCrease * 0.008;

      // 6. Concave orbital eye sockets (eyes nest cleanly & naturally inside the skull)
      const eyeSocket = gauss2D(absX, uy, 0.4, 0.0, 0.25, 0.19) * frontMask;
      z -= eyeSocket * 0.026;

      // 7. Crisp delicate brow ridge & glabella (between brows)
      const browArch = gauss2D(absX, uy, 0.38, 0.23, 0.25, 0.085) * frontMask;
      z += browArch * 0.016;
      const glabellaDip = gauss2D(absX, uy, 0.0, 0.14, 0.11, 0.09) * frontMask;
      z -= glabellaDip * 0.008;

      // 8. Midline muzzle/mouth subtle forward barrel curve & crisp philtrum dimple
      const muzzle = gauss2D(absX, uy, 0.0, -0.49, 0.3, 0.16) * frontMask;
      z += muzzle * 0.014;
      const philtrum = gauss2D(absX, uy, 0.0, -0.35, 0.055, 0.09) * frontMask;
      z -= philtrum * 0.007;
      // Subtle lower jaw corner crisp ridge on outer 3/4 sides
      const jawEdge = gauss2D(absX, uy, 0.62, -0.58, 0.22, 0.16) * lowerMask * THREE.MathUtils.smoothstep(uz, -0.1, 0.45);
      z += jawEdge * 0.01;
    } else {
      // Refined sharper masculine jawline for male STEM tutors
      if (uy < -0.05) {
        const vTaper = Math.pow(Math.max(0, (-uy - 0.05) / 0.95), 1.6);
        x *= 1 - vTaper * 0.22;
        const gonion = gauss2D(absX, uy, 0.72, -0.52, 0.24, 0.16) * 0.022;
        x += Math.sign(ux) * gonion;
        const chinSq = gauss2D(absX, uy, 0.0, -0.82, 0.26, 0.15) * frontMask;
        z += chinSq * 0.032;
        y -= chinSq * 0.016;
      }
      const eyeSocket = gauss2D(absX, uy, 0.38, 0.02, 0.24, 0.16) * frontMask;
      z -= eyeSocket * 0.028;
      const brow = gauss2D(absX, uy, 0.32, 0.22, 0.3, 0.085) * frontMask;
      z += brow * 0.02;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a sleek, tapered sculpted neck with subtle throat/SCM plane curvature
 * entering crisply behind the sharp chin line (creates clean jawline undercut shadow).
 */
function createSculptedNeckGeometry(isFemale: boolean): THREE.BufferGeometry {
  const pts = isFemale
    ? [
        new THREE.Vector2(0.088, -0.105),
        new THREE.Vector2(0.068, -0.065),
        new THREE.Vector2(0.055, -0.018),
        new THREE.Vector2(0.052, 0.03),
        new THREE.Vector2(0.054, 0.072),
        new THREE.Vector2(0.058, 0.115),
      ]
    : [
        new THREE.Vector2(0.112, -0.105),
        new THREE.Vector2(0.088, -0.065),
        new THREE.Vector2(0.076, -0.01),
        new THREE.Vector2(0.074, 0.045),
        new THREE.Vector2(0.076, 0.115),
      ];
  const geo = new THREE.LatheGeometry(pts, 36);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle oval cross-section + graceful forward lean into head base
    const leanZ = ((y + 0.1) / 0.22) * -0.012;
    const sterno = z > 0 ? Math.exp(-Math.pow((Math.abs(x) - 0.028) / 0.018, 2)) * 0.004 : 0;
    pos.setXYZ(i, x * 0.96, y, z * 1.06 + leanZ + sterno);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a continuous, graceful hourglass female torso/bodice mesh
 * (sloped shoulders, natural balanced bust contour, slender waist, softly flared hips & subtle back curve).
 */
function createSculptedFemaleTorsoGeometry(
  yBottom = 0.51,
  yTop = 0.965,
  waistR = 0.132,
  chestR = 0.172,
  hipR = 0.178,
  bustProj = 0.042
): THREE.BufferGeometry {
  const segU = 52;
  const segV = 36;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= segV; j++) {
    const v = j / segV; // 0 = waist seam, 1 = top neck base
    const y = THREE.MathUtils.lerp(yBottom, yTop, v);

    // Natural feminine hourglass bodice: snug waist -> full sculpted chest -> smooth rounded shoulder shelf -> neck base
    const waistBlend = THREE.MathUtils.smoothstep(v, 0.0, 0.24);
    const chestCurve = Math.exp(-Math.pow((v - 0.54) / 0.26, 2));
    const shoulderShelf = Math.exp(-Math.pow((v - 0.8) / 0.16, 2));
    const neckTaper = THREE.MathUtils.smoothstep(v, 0.84, 1.0);

    let rx = THREE.MathUtils.lerp(waistR, chestR, waistBlend);
    rx += chestCurve * (chestR - waistR) * 0.28;
    // Keep graceful broad rounded shoulders so arms seat seamlessly with zero inward collapse
    rx = Math.max(rx, rx * 0.92 + shoulderShelf * Math.max(0.025, chestR - rx + 0.012));
    rx = THREE.MathUtils.lerp(rx, hipR, (1 - waistBlend) * 0.35);
    // Smooth collar-to-neck transition only at the very top of the torso
    rx = THREE.MathUtils.lerp(rx, 0.088, Math.pow(neckTaper, 1.8));

    // Slightly flatter front-to-back cross section like real feminine torso
    const rzBase = rx * THREE.MathUtils.lerp(0.76, 0.7, v);

    // Subtle elegant spine S-curve (gentle arch inward at lower back)
    const spineOffsetZ =
      -Math.exp(-Math.pow((v - 0.16) / 0.18, 2)) * 0.008 +
      Math.exp(-Math.pow((v - 0.66) / 0.22, 2)) * 0.006;

    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const theta = u * Math.PI * 2;
      const sin = Math.sin(theta);
      const cos = Math.cos(theta); // +1 = front (+Z), -1 = back (-Z)

      const x = sin * rx;
      let z = cos * rzBase + spineOffsetZ;

      // Soft natural balanced feminine bust shaping in upper front
      if (cos > 0) {
        const frontFace = Math.pow(cos, 1.5);
        const vertBust = Math.exp(-Math.pow((v - 0.54) / 0.18, 2));
        const dualLobe = 0.62 + 0.38 * Math.exp(-Math.pow((Math.abs(sin) - 0.44) / 0.26, 2));
        z += frontFace * vertBust * dualLobe * bustProj;
      }

      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a flowing A-line pleated dress skirt with soft vertical fabric pleats,
 * graceful hip-to-hem bell flare, and subtle undulating hem edge.
 */
function createPleatedDressSkirtGeometry(
  yTop = 0.605,
  yBottom = 0.11,
  waistR = 0.128,
  hemR = 0.315,
  pleatCount = 18,
  pleatDepth = 0.019
): THREE.BufferGeometry {
  const segU = 72;
  const segV = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let j = 0; j <= segV; j++) {
    const v = j / segV; // 0 = top waist, 1 = bottom flowing hem
    const flare = Math.pow(v, 1.18);
    const rBase = THREE.MathUtils.lerp(waistR, hemR, flare);
    const pleatAmp = pleatDepth * THREE.MathUtils.smoothstep(v, 0.06, 0.92);
    const yBase = THREE.MathUtils.lerp(yTop, yBottom, v);

    for (let i = 0; i <= segU; i++) {
      const u = i / segU;
      const theta = u * Math.PI * 2;
      const pleatWave = Math.sin(theta * pleatCount) * pleatAmp;
      const gentleRipple = Math.sin(theta * 3 + 0.5) * 0.008 * v;
      const r = rBase + pleatWave + gentleRipple;
      const x = Math.sin(theta) * r * 1.07;
      const z = Math.cos(theta) * r * 0.85;
      const y = yBase + Math.sin(theta * pleatCount) * 0.004 * v;
      positions.push(x, y, z);
      uvs.push(u, v);
    }
  }

  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Smooth tapered LatheGeometry segment for slender graceful arms & forearms */
function createSculptedArmSegmentGeometry(rTop: number, rBottom: number, length: number): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(rBottom * 0.88, -length * 0.5),
    new THREE.Vector2(rBottom, -length * 0.42),
    new THREE.Vector2(THREE.MathUtils.lerp(rBottom, rTop, 0.35), -length * 0.14),
    new THREE.Vector2(THREE.MathUtils.lerp(rBottom, rTop, 0.72), length * 0.2),
    new THREE.Vector2(rTop, length * 0.42),
    new THREE.Vector2(rTop * 0.88, length * 0.5),
  ];
  return new THREE.LatheGeometry(pts, 20);
}

/** Adds a refined slender female hand with sculpted palm and softly curled fingers */
function addSculptedHand(parent: THREE.Group, skinMat: THREE.Material, side: number): void {
  const handGroup = new THREE.Group();
  handGroup.position.set(0, -0.228, 0.108);
  handGroup.rotation.x = -0.22;
  handGroup.rotation.z = side * -0.06;
  parent.add(handGroup);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.032, 16, 16), skinMat);
  palm.scale.set(0.84, 1.05, 0.48);
  handGroup.add(palm);

  const fingerSpecs = [
    { x: -0.017, len: 0.031, curl: 0.26 },
    { x: -0.006, len: 0.038, curl: 0.22 },
    { x: 0.006, len: 0.036, curl: 0.24 },
    { x: 0.017, len: 0.028, curl: 0.3 },
  ];
  fingerSpecs.forEach(({ x, len, curl }) => {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0056, len, 6, 8), skinMat);
    f.position.set(x * side, -0.032 - len * 0.2, 0.004);
    f.rotation.x = curl;
    f.rotation.z = x * side * -1.4;
    handGroup.add(f);
  });
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.0062, 0.023, 6, 8), skinMat);
  thumb.position.set(side * -0.026, -0.009, 0.009);
  thumb.rotation.z = side * 0.52;
  thumb.rotation.x = 0.18;
  handGroup.add(thumb);
}

/** Cute sculpted silk ribbon bow with flowing twin tails & brushed clasp */
function createRibbonBowGroup(ribbonMat: THREE.Material, claspMat: THREE.Material): THREE.Group {
  const bow = new THREE.Group();
  [-1, 1].forEach((side) => {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0085, 10, 22), ribbonMat);
    loop.position.set(side * 0.026, 0.002, 0);
    loop.scale.set(1.25, 0.72, 0.52);
    loop.rotation.z = side * -0.22;
    loop.rotation.y = side * 0.24;
    bow.add(loop);

    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.008, -0.006, 0.002),
      new THREE.Vector3(side * 0.024, -0.055, 0.01),
      new THREE.Vector3(side * 0.036, -0.105, 0.006),
    ]);
    const tail = new THREE.Mesh(
      createTaperedTubeGeometry(tailCurve, 14, 8, (t) => 0.0095 + t * 0.004, 1.3, 0.34),
      ribbonMat
    );
    bow.add(tail);
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 14, 12), ribbonMat);
  knot.scale.set(1.05, 0.85, 0.72);
  bow.add(knot);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.007, 0), claspMat);
  gem.position.set(0, 0, 0.01);
  bow.add(gem);
  return bow;
}

/**
 * Builds a single continuous sculpted 3D nose mesh:
 * straight narrow dorsal bridge tapering from glabella into a crisp slightly upturned tip,
 * flaring cleanly into refined alar wings (nostril sides) with zero ball-nose look!
 */
function createSculptedNoseGeometry(isFemale: boolean): THREE.BufferGeometry {
  const segU = 22;
  const segV = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const tipWidth = isFemale ? 0.014 : 0.019;
  const baseWidth = isFemale ? 0.0205 : 0.0265;
  const height = isFemale ? 0.062 : 0.078;

  for (let j = 0; j <= segV; j++) {
    const v = j / segV; // 0 = top bridge root, 1 = underside/septum
    // Vertical curve of the nose profile
    const y = (0.5 - v) * height;

    // Dorsal ridge projection curve (sleek crisp straight bridge peaking sharply near tip v = 0.72)
    let ridgeZ = 0;
    if (v <= 0.72) {
      const t = v / 0.72;
      // Sleek editorial straight-to-subtly-concave slope
      ridgeZ = THREE.MathUtils.lerp(0.002, isFemale ? 0.032 : 0.036, Math.pow(t, 1.08));
    } else {
      // Crisp underside tuck returning smoothly into philtrum base
      const t = (v - 0.72) / 0.28;
      ridgeZ = THREE.MathUtils.lerp(isFemale ? 0.032 : 0.036, -0.003, Math.pow(t, 0.78));
    }

    // Half-width flaring slightly at alar wings near v = 0.76
    const bridgeW = THREE.MathUtils.lerp(isFemale ? 0.0095 : 0.0125, tipWidth, THREE.MathUtils.smoothstep(v, 0.0, 0.65));
    const alarFlare = Math.exp(-Math.pow((v - 0.77) / 0.13, 2)) * (baseWidth - tipWidth);
    const bottomTaper = 1 - THREE.MathUtils.smoothstep(v, 0.84, 1.0) * 0.45;
    const halfW = (bridgeW + alarFlare) * bottomTaper;

    for (let i = 0; i <= segU; i++) {
      const u = i / segU; // 0 = left cheek attach, 0.5 = center dorsal ridge, 1 = right cheek attach
      const s = (u - 0.5) * 2; // -1..1
      const absS = Math.abs(s);

      const x = s * halfW;

      // Cross-section shape: sharper flat-beveled dorsal ridge, flaring softly at wings
      const sharpness = THREE.MathUtils.lerp(1.4, 2.1, smoothFalloff(Math.abs(v - 0.68), 0.28));
      let z = ridgeZ * Math.pow(Math.max(0, 1 - absS * absS), 0.68 / Math.max(0.7, sharpness * 0.62));

      // Define distinct subtle alar wing curl near outer nostril sides
      const wingBulge =
        Math.exp(-Math.pow((v - 0.77) / 0.11, 2)) *
        Math.exp(-Math.pow((absS - 0.62) / 0.25, 2)) *
        (isFemale ? 0.006 : 0.0075);
      z += wingBulge;

      // Slight crisp tip plane highlight peak
      const tipPeak = gauss2D(absS, v, 0.0, 0.72, 0.28, 0.1) * (isFemale ? 0.003 : 0.0035);
      z += tipPeak;

      // Pull outer rim subtly back so it merges invisibly into the head face plane
      if (absS > 0.82) {
        z -= ((absS - 0.82) / 0.18) * 0.009;
      }

      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }

  const row = segU + 1;
  for (let j = 0; j < segV; j++) {
    for (let i = 0; i < segU; i++) {
      const a = j * row + i;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates high-res porcelain skin texture with anatomically aligned beauty contour & AO
 * (cheekbone glow, subtle hollow cheek sculpting, soft jawline undercut, eye socket depth,
 * rosy editorial blush — zero floating blush planes! — plus a paired facial roughness map so
 * cheekbone highs, forehead center, and nose catch crisp studio specular highlights).
 */
function createSculptedFaceTextures(
  baseHex: number,
  isFemale: boolean,
  maxAnisotropy: number
): { faceMap: THREE.CanvasTexture; faceRoughnessMap: THREE.CanvasTexture } {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const ctx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const c = new THREE.Color(baseHex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, size, size);

  // Base satin-matte roughness (~0.52 = 133/255)
  rCtx.fillStyle = 'rgb(138,138,138)';
  rCtx.fillRect(0, 0, size, size);

  // Helper to paint soft elliptical radial tint mapped directly to face UV coords
  // (dead front nose = cx 0.5, left/right eyes ≈ 0.428 / 0.572, eye Y ≈ 0.51)
  const paintGlow = (
    target: CanvasRenderingContext2D,
    u: number,
    vTop: number,
    rx: number,
    ry: number,
    innerColor: string,
    outerColor: string
  ) => {
    target.save();
    target.translate(u * size, vTop * size);
    target.scale(1, ry / rx);
    const rad = rx * size;
    const grad = target.createRadialGradient(0, 0, 0, 0, 0, rad);
    grad.addColorStop(0, innerColor);
    grad.addColorStop(1, outerColor);
    target.fillStyle = grad;
    target.beginPath();
    target.arc(0, 0, rad, 0, Math.PI * 2);
    target.fill();
    target.restore();
  };

  // Warm forehead, nose bridge & chin specular center highlights (sharper editorial planes!)
  paintGlow(ctx, 0.5, 0.34, 0.11, 0.08, 'rgba(255, 244, 236, 0.24)', 'rgba(255, 244, 236, 0)');
  paintGlow(ctx, 0.5, 0.56, 0.025, 0.065, 'rgba(255, 246, 238, 0.28)', 'rgba(255, 246, 238, 0)');
  paintGlow(ctx, 0.5, 0.85, 0.042, 0.032, 'rgba(255, 242, 234, 0.2)', 'rgba(255, 242, 234, 0)');

  // Dewy lower roughness on T-zone & cheekbone highs for crisp sculptural highlights
  paintGlow(rCtx, 0.5, 0.35, 0.095, 0.065, 'rgba(84, 84, 84, 0.85)', 'rgba(138, 138, 138, 0)');
  paintGlow(rCtx, 0.5, 0.56, 0.026, 0.06, 'rgba(72, 72, 72, 0.9)', 'rgba(138, 138, 138, 0)');
  paintGlow(rCtx, 0.5, 0.85, 0.035, 0.026, 'rgba(92, 92, 92, 0.7)', 'rgba(138, 138, 138, 0)');

  // Soft natural subsurface warmth & contour across temples, eye sockets, cheekbones & jawline
  if (isFemale) {
    [-1, 1].forEach((side) => {
      const uEye = 0.5 + side * 0.065;
      const uCheekHi = 0.5 + side * 0.088;
      const uHollow = 0.5 + side * 0.118;
      const uTemple = 0.5 + side * 0.135;
      const uJaw = 0.5 + side * 0.095;

      // Soft peachy-rose eyeshadow / gentle orbital depth (fresh & cute!)
      paintGlow(ctx, uEye, 0.485, 0.046, 0.04, 'rgba(182, 118, 114, 0.18)', 'rgba(182, 118, 114, 0)');
      // Delicate rose-petal upper-lid tint
      paintGlow(ctx, uEye + side * 0.006, 0.472, 0.038, 0.02, 'rgba(220, 128, 134, 0.2)', 'rgba(220, 128, 134, 0)');
      // Sweet luminous under-eye aegyo-sal smile highlight cushion
      paintGlow(ctx, uEye, 0.562, 0.042, 0.019, 'rgba(255, 245, 238, 0.3)', 'rgba(255, 245, 238, 0)');

      // Fresh rosy-peach apple cheek blush blended seamlessly onto sculpted cheeks
      paintGlow(ctx, uCheekHi - side * 0.008, 0.598, 0.072, 0.048, 'rgba(246, 132, 146, 0.38)', 'rgba(246, 132, 146, 0)');
      // Dewy cheekbone top highlight (catches studio key light!)
      paintGlow(ctx, uCheekHi + side * 0.004, 0.575, 0.044, 0.024, 'rgba(255, 246, 240, 0.28)', 'rgba(255, 246, 240, 0)');
      paintGlow(rCtx, uCheekHi + side * 0.004, 0.575, 0.046, 0.025, 'rgba(76, 76, 76, 0.85)', 'rgba(138, 138, 138, 0)');

      // Light tasteful cheek contour (keeps sharp silhouette without looking harsh or gaunt)
      paintGlow(ctx, uHollow, 0.7, 0.064, 0.072, 'rgba(170, 118, 108, 0.13)', 'rgba(170, 118, 108, 0)');
      paintGlow(rCtx, uHollow, 0.7, 0.064, 0.072, 'rgba(164, 164, 164, 0.65)', 'rgba(138, 138, 138, 0)');

      // Subtle temple perimeter sculpting shadow
      paintGlow(ctx, uTemple, 0.39, 0.064, 0.085, 'rgba(166, 118, 108, 0.1)', 'rgba(166, 118, 108, 0)');
      // Clean mandibular jawline edge definition
      paintGlow(ctx, uJaw, 0.835, 0.085, 0.06, 'rgba(146, 98, 90, 0.18)', 'rgba(146, 98, 90, 0)');
    });

    // Subtle delicate nose-side contour + adorable tiny rosy nose-tip blush!
    [-1, 1].forEach((side) => {
      paintGlow(ctx, 0.5 + side * 0.027, 0.545, 0.017, 0.056, 'rgba(168, 118, 108, 0.16)', 'rgba(168, 118, 108, 0)');
    });
    paintGlow(ctx, 0.5, 0.618, 0.024, 0.018, 'rgba(244, 146, 152, 0.22)', 'rgba(244, 146, 152, 0)');
    // Soft underside shadow beneath nose tip & philtrum
    paintGlow(ctx, 0.5, 0.642, 0.028, 0.02, 'rgba(162, 108, 100, 0.18)', 'rgba(162, 108, 100, 0)');
    // Subtle labiomental shadow below lower lip
    paintGlow(ctx, 0.5, 0.778, 0.032, 0.022, 'rgba(158, 106, 100, 0.18)', 'rgba(158, 106, 100, 0)');
    // Clean submental chin/jawline undercut gradient
    const underGrad = ctx.createLinearGradient(0, size * 0.87, 0, size);
    underGrad.addColorStop(0, 'rgba(130, 86, 78, 0)');
    underGrad.addColorStop(0.55, 'rgba(122, 78, 72, 0.18)');
    underGrad.addColorStop(1, 'rgba(104, 66, 60, 0.28)');
    ctx.fillStyle = underGrad;
    ctx.fillRect(0, size * 0.87, size, size * 0.13);
  }

  // Ultra-fine porcelain skin micro-grain (soft satin, never noisy)
  for (let i = 0; i < 3600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.014;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,248,242,${alpha})` : `rgba(175,112,96,${alpha})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const faceMap = new THREE.CanvasTexture(cCanvas);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.anisotropy = maxAnisotropy;

  const faceRoughnessMap = new THREE.CanvasTexture(rCanvas);
  faceRoughnessMap.colorSpace = THREE.NoColorSpace;
  faceRoughnessMap.anisotropy = maxAnisotropy;

  return { faceMap, faceRoughnessMap };
}

// High-res porcelain-peach skin texture with soft subsurface glow & fine pore grain
function createSkinTexture(baseHex: number, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = new THREE.Color(baseHex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, size, size);

  // Luminous subsurface warmth glow
  const warmGrad = ctx.createRadialGradient(size * 0.5, size * 0.44, 18, size * 0.5, size * 0.5, size * 0.58);
  warmGrad.addColorStop(0, 'rgba(255, 224, 212, 0.24)');
  warmGrad.addColorStop(0.55, 'rgba(244, 178, 158, 0.08)');
  warmGrad.addColorStop(1, 'rgba(195, 125, 108, 0.12)');
  ctx.fillStyle = warmGrad;
  ctx.fillRect(0, 0, size, size);

  // Subtle natural micro-texture (soft satin finish, never grainy)
  for (let i = 0; i < 2200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const alpha = Math.random() * 0.018;
    ctx.fillStyle = i % 2 === 0 ? `rgba(255,248,242,${alpha})` : `rgba(175,112,96,${alpha})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

// Rich silky anisotropic hair strands + soft halo sheen band
function createHairTextures(baseHex: number, highlightHex: number, maxAnisotropy: number) {
  const w = 512;
  const h = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = w;
  colorCanvas.height = h;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const base = new THREE.Color(baseHex);
  const hi = new THREE.Color(highlightHex);
  cCtx.fillStyle = `#${base.getHexString()}`;
  cCtx.fillRect(0, 0, w, h);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);

  for (let x = 0; x < w; x += 2) {
    const t = Math.sin(x * 0.19) * 0.5 + 0.5;
    const jitter = (Math.random() - 0.5) * 0.3;
    const mix = Math.max(0, Math.min(1, t * 0.7 + jitter + 0.12));
    const strand = base.clone().lerp(hi, mix * 0.78);
    cCtx.strokeStyle = `#${strand.getHexString()}`;
    cCtx.lineWidth = 1.4 + Math.random() * 1.6;
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    for (let y = 0; y <= h; y += 64) {
      cCtx.lineTo(x + Math.sin(y * 0.025 + x * 0.04) * 2.2, y);
    }
    cCtx.stroke();

    const bumpVal = Math.round(80 + mix * 145);
    bCtx.strokeStyle = `rgb(${bumpVal},${bumpVal},${bumpVal})`;
    bCtx.lineWidth = 1.4;
    bCtx.beginPath();
    bCtx.moveTo(x, 0);
    bCtx.lineTo(x, h);
    bCtx.stroke();
  }

  // Soft glossy anime/Pixar crown halo highlight band
  const sheenGrad = cCtx.createLinearGradient(0, h * 0.14, 0, h * 0.65);
  sheenGrad.addColorStop(0, 'rgba(255,235,222,0)');
  sheenGrad.addColorStop(0.38, 'rgba(255,230,218,0.16)');
  sheenGrad.addColorStop(0.5, 'rgba(255,246,238,0.28)');
  sheenGrad.addColorStop(0.64, 'rgba(255,230,218,0.12)');
  sheenGrad.addColorStop(1, 'rgba(255,235,222,0)');
  cCtx.fillStyle = sheenGrad;
  cCtx.fillRect(0, 0, w, h);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 1);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 1);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

function createFabricTexture(baseHex: number, eyelet: boolean, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = new THREE.Color(baseHex);
  ctx.fillStyle = `#${c.getHexString()}`;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1;
  for (let i = 0; i < size; i += 6) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  if (eyelet) {
    ctx.strokeStyle = 'rgba(180, 140, 20, 0.28)';
    ctx.fillStyle = 'rgba(255, 250, 210, 0.26)';
    for (let y = 20; y < size; y += 36) {
      for (let x = 20; x < size; x += 36) {
        const ox = (y / 36) % 2 === 0 ? 0 : 18;
        ctx.beginPath();
        ctx.arc(x + ox, y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createStripedTieTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8b151e';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 4);
  for (let i = -size * 1.5; i < size * 1.5; i += 44) {
    ctx.fillStyle = '#14151a';
    ctx.fillRect(i, -size * 1.5, 18, size * 3);
    ctx.fillStyle = 'rgba(255,215,215,0.14)';
    ctx.fillRect(i + 18, -size * 1.5, 3, size * 3);
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createRibbedKnitTexture(baseHex: number, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = new THREE.Color(baseHex);
  ctx.fillStyle = `#${c.getHexString()}`;
  ctx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 12) {
    ctx.fillStyle = 'rgba(80, 62, 48, 0.14)';
    ctx.fillRect(x, 0, 4, size);
    ctx.fillStyle = 'rgba(255, 252, 245, 0.22)';
    ctx.fillRect(x + 4, 0, 3, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Pixar-grade luminous high-res iris texture:
 * Deep velvety limbal ring, layered radial fibers, glowing warm lower crescent bounce light,
 * crisp pupil, and soft curved upper-eyelid shadow.
 */
function createIrisTexture(
  outerHex: string,
  midHex: string,
  innerHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  // Base gradient from pupil through warm inner ring to rich outer limbal band
  const grad = ctx.createRadialGradient(cx, cy, r * 0.16, cx, cy, r * 0.99);
  grad.addColorStop(0.0, '#070507');
  grad.addColorStop(0.32, '#070507');
  grad.addColorStop(0.37, innerHex);
  grad.addColorStop(0.56, midHex);
  grad.addColorStop(0.8, outerHex);
  grad.addColorStop(0.92, '#140c0e');
  grad.addColorStop(1.0, '#0b0708');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Luminous lower-iris jewel crescent bounce light (super sparkling & cute!)
  const lowerGlow = ctx.createRadialGradient(cx, cy + r * 0.36, r * 0.04, cx, cy + r * 0.3, r * 0.6);
  lowerGlow.addColorStop(0, 'rgba(255, 240, 228, 0.62)');
  lowerGlow.addColorStop(0.45, 'rgba(246, 206, 196, 0.28)');
  lowerGlow.addColorStop(1, 'rgba(246, 206, 196, 0)');
  ctx.fillStyle = lowerGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.88, 0, Math.PI * 2);
  ctx.fill();

  // Crisp radial silk fibers + razor-sharp limbal ring + crystalline iris depth
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 240; i++) {
    ctx.rotate((Math.PI * 2) / 240);
    const bright = i % 4 === 0;
    const crisp = i % 7 === 0;
    ctx.strokeStyle = bright
      ? 'rgba(255, 240, 226, 0.3)'
      : crisp
      ? 'rgba(12, 10, 14, 0.32)'
      : 'rgba(180, 150, 148, 0.16)';
    ctx.lineWidth = crisp ? 2.1 : 1.05;
    ctx.beginPath();
    ctx.moveTo(r * (0.31 + (i % 3) * 0.016), 0);
    ctx.lineTo(r * (0.84 + (i % 5) * 0.015), 0);
    ctx.stroke();
  }
  ctx.restore();

  // Sharp fine crystalline inner collarette star-ring around the pupil
  ctx.strokeStyle = 'rgba(255, 232, 214, 0.5)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.4, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp deep obsidian pupil core
  ctx.fillStyle = '#060406';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.31, 0, Math.PI * 2);
  ctx.fill();

  // Soft curved top eyelid ambient occlusion shadow across the upper iris
  const lidShadow = ctx.createLinearGradient(0, 0, 0, size * 0.42);
  lidShadow.addColorStop(0, 'rgba(18, 10, 16, 0.62)');
  lidShadow.addColorStop(0.58, 'rgba(18, 10, 16, 0.22)');
  lidShadow.addColorStop(1, 'rgba(18, 10, 16, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(0, 0, size, size * 0.42);

  // Sharp high-definition dark velvety limbal rim
  ctx.strokeStyle = 'rgba(10, 8, 12, 0.88)';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.935, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createScleraTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#cfc3c9'); // Gentle upper lid AO cast
  grad.addColorStop(0.24, '#f8f5f6');
  grad.addColorStop(0.76, '#fffdfd');
  grad.addColorStop(1, '#f2dde0'); // Subtle rosy lower waterline
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftParticleTexture(mode: 'glow' | 'snow' | 'heart' = 'glow'): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  if (mode === 'heart') {
    ctx.translate(c, c + 4);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-22, -6, -16, -24, 0, -11);
    ctx.bezierCurveTo(16, -24, 22, -6, 0, 10);
    ctx.closePath();
    ctx.fill();
  } else if (mode === 'snow') {
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c * 0.9);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.35, 'rgba(224,242,254,0.88)');
    grad.addColorStop(0.7, 'rgba(186,230,253,0.28)');
    grad.addColorStop(1, 'rgba(186,230,253,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    // Tiny crystalline star core
    ctx.save();
    ctx.translate(c, c);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -16);
      ctx.stroke();
    }
    ctx.restore();
  } else {
    const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,255,255,0.78)');
    grad.addColorStop(0.62, 'rgba(255,255,255,0.18)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStudioBackdropTexture(bgHex: number, lightHex: number, envKey: string): THREE.CanvasTexture {
  const w = 768;
  const h = 768;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const bg = new THREE.Color(bgHex);
  const accent = new THREE.Color(lightHex);

  const rBg = Math.round(bg.r * 255);
  const gBg = Math.round(bg.g * 255);
  const bBg = Math.round(bg.b * 255);

  const rHi = Math.round(accent.r * 255);
  const gHi = Math.round(accent.g * 255);
  const bHi = Math.round(accent.b * 255);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0, `rgb(${Math.max(4, rBg - 3)},${Math.max(5, gBg - 2)},${Math.max(10, bBg + 2)})`);
  baseGrad.addColorStop(0.55, `rgb(${rBg},${gBg},${bBg})`);
  baseGrad.addColorStop(1, `rgb(${Math.max(3, rBg - 6)},${Math.max(4, gBg - 6)},${Math.max(8, bBg - 5)})`);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  // Theme-specific atmospheric depth layers
  if (envKey === 'cosmic-focus') {
    const neb1 = ctx.createRadialGradient(w * 0.25, h * 0.28, 20, w * 0.25, h * 0.28, w * 0.48);
    neb1.addColorStop(0, 'rgba(99, 102, 241, 0.34)');
    neb1.addColorStop(0.5, 'rgba(67, 56, 202, 0.14)');
    neb1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h);

    const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.36, 20, w * 0.78, h * 0.36, w * 0.45);
    neb2.addColorStop(0, 'rgba(168, 85, 247, 0.30)');
    neb2.addColorStop(0.55, 'rgba(192, 132, 252, 0.10)');
    neb2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h);
  } else if (envKey === 'black-cosmos') {
    const orb = ctx.createRadialGradient(w * 0.72, h * 0.22, 12, w * 0.72, h * 0.22, w * 0.44);
    orb.addColorStop(0, 'rgba(6, 182, 212, 0.24)');
    orb.addColorStop(0.55, 'rgba(30, 58, 138, 0.10)');
    orb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, w, h);
  } else if (envKey === 'winter-snow') {
    const frost1 = ctx.createRadialGradient(w * 0.22, h * 0.18, 20, w * 0.22, h * 0.18, w * 0.52);
    frost1.addColorStop(0, 'rgba(186, 230, 253, 0.26)');
    frost1.addColorStop(0.5, 'rgba(56, 189, 248, 0.10)');
    frost1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = frost1;
    ctx.fillRect(0, 0, w, h);

    const frost2 = ctx.createRadialGradient(w * 0.8, h * 0.24, 15, w * 0.8, h * 0.24, w * 0.42);
    frost2.addColorStop(0, 'rgba(224, 242, 254, 0.20)');
    frost2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = frost2;
    ctx.fillRect(0, 0, w, h);
  } else if (envKey === 'midnight-rain') {
    const mist = ctx.createLinearGradient(0, 0, 0, h);
    mist.addColorStop(0, 'rgba(30, 58, 138, 0.28)');
    mist.addColorStop(0.48, 'rgba(15, 23, 42, 0.08)');
    mist.addColorStop(1, 'rgba(2, 6, 23, 0.35)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, h);
  }

  // Soft beauty studio halo behind her silhouette so hair edges glow cleanly
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.43, 22, w * 0.5, h * 0.45, w * 0.52);
  grad.addColorStop(0, `rgba(${rHi}, ${gHi}, ${bHi}, 0.34)`);
  grad.addColorStop(0.42, `rgba(${Math.round((rBg + rHi) * 0.5)}, ${Math.round((gBg + gHi) * 0.5)}, ${Math.round((bBg + bHi) * 0.5)}, 0.16)`);
  grad.addColorStop(1, `rgba(${Math.max(4, rBg - 3)}, ${Math.max(6, gBg - 3)}, ${Math.max(11, bBg - 2)}, 0)`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle distant stars baked into space skies for rich depth behind 3D parallax stars
  if (envKey === 'cosmic-focus' || envKey === 'black-cosmos') {
    for (let i = 0; i < 160; i++) {
      const sx = Math.random() * w;
      const sy = Math.random() * h;
      const sr = 0.6 + Math.random() * 1.4;
      ctx.fillStyle = `rgba(255,255,255,${(0.18 + Math.random() * 0.55).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBlushTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size * 0.47);
  grad.addColorStop(0, 'rgba(244, 118, 140, 0.56)');
  grad.addColorStop(0.5, 'rgba(244, 126, 148, 0.24)');
  grad.addColorStop(1, 'rgba(244, 126, 148, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const TutorAvatar3D: React.FC<TutorAvatar3DProps> = ({
  tutorId = 'ko',
  isSpeaking = false,
  isThinking = false,
  isListening = false,
  audioLevel = 0,
  expression = 'neutral',
  blinkTrigger = 0,
  avatarConfig,
  compact = false,
  interactive = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [contextLost, setContextLost] = useState(false);

  const stateRef = useRef({
    isSpeaking,
    isThinking,
    isListening,
    audioLevel,
    expression,
    blinkTrigger,
    personality: avatarConfig?.personality || 'Friendly',
    emotionLevel: avatarConfig?.emotionLevel ?? 1,
    cameraAngle: avatarConfig?.cameraAngle || 'mid',
  });

  useEffect(() => {
    stateRef.current = {
      isSpeaking,
      isThinking,
      isListening,
      audioLevel,
      expression,
      blinkTrigger,
      personality: avatarConfig?.personality || 'Friendly',
      emotionLevel: avatarConfig?.emotionLevel ?? 1,
      cameraAngle: avatarConfig?.cameraAngle || 'mid',
    };
  }, [isSpeaking, isThinking, isListening, audioLevel, expression, blinkTrigger, avatarConfig]);

  const style = avatarConfig?.style || 'anime';
  const look = avatarConfig?.look || 'executive';
  const envKey = avatarConfig?.environment || 'minimal-focus';

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const basePalette = TUTOR_PALETTES[tutorId] || TUTOR_PALETTES.ko;
    const palette = resolveLookPalette(basePalette, look);
    const envTheme = ENV_THEMES[envKey] || ENV_THEMES['minimal-focus'];
    const isFemale = palette.gender === 'female';
    const isExecutiveLook = isFemale && look === 'executive';
    const isProfessorLook = isFemale && (look === 'professor' || look === 'yellow-sundress');
    const isCasualLook = isFemale && look === 'casual';
    const isLongHair = palette.hairLength === 'long';
    const isYellowLook = isProfessorLook;

    const width = Math.max(container.clientWidth, 160);
    const height = Math.max(container.clientHeight, 160);
    let currentAspect = width / height;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareRenderer(gl);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const backdropTexture = createStudioBackdropTexture(envTheme.bg, envTheme.light, envKey);
    scene.background = backdropTexture;
    scene.fog = new THREE.FogExp2(envTheme.fog, 0.085);

    // Subtle glowing studio rim halo behind avatar shoulders (pulses gently when speaking)
    const haloGeo = new THREE.RingGeometry(0.62, 0.635, 64);
    const haloMat = new THREE.MeshBasicMaterial({
      color: envTheme.accent,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const speakingHalo = new THREE.Mesh(haloGeo, haloMat);
    speakingHalo.position.set(0, 1.16, -0.82);
    scene.add(speakingHalo);

    const haloOuterGeo = new THREE.RingGeometry(0.84, 0.85, 64);
    const haloOuterMat = new THREE.MeshBasicMaterial({
      color: envTheme.light,
      transparent: true,
      opacity: 0.11,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const speakingHaloOuter = new THREE.Mesh(haloOuterGeo, haloOuterMat);
    speakingHaloOuter.position.set(0, 1.16, -0.88);
    scene.add(speakingHaloOuter);

    // =====================================================
    // Live 3D Environment Particles (Snow / Space Stars / Shooting Stars / Rain / Petals / Sparks)
    // =====================================================
    const particleMode: 'snow' | 'heart' | 'glow' =
      envKey === 'winter-snow' ? 'snow' : envKey === 'lovey-dovey' ? 'heart' : 'glow';
    const particleSpriteTex = createSoftParticleTexture(particleMode);

    const particleCount = isSoftwareGl
      ? 90
      : envKey === 'cosmic-focus' || envKey === 'black-cosmos'
      ? 300
      : envKey === 'winter-snow'
      ? 220
      : envKey === 'midnight-rain'
      ? 140
      : 110;

    let envPoints: THREE.Points | null = null;
    let envRainLines: THREE.LineSegments | null = null;
    let envShootingStar: THREE.Line | null = null;
    let envGridHelper: THREE.GridHelper | null = null;
    const pVelocities = new Float32Array(particleCount * 3);
    const pPhases = new Float32Array(particleCount);

    let meteorTimer = 1.6 + Math.random() * 2.5;
    let meteorActive = false;
    let meteorLife = 0;
    let meteorMaxLife = 0.7;
    const meteorPos = new THREE.Vector3();
    const meteorVel = new THREE.Vector3();

    if (envKey === 'plain-dark') {
      // Plain Dark keeps the 3D stage clean with zero floating particles
    } else if (envKey === 'midnight-rain') {
      const rainPositions = new Float32Array(particleCount * 6);
      for (let i = 0; i < particleCount; i++) {
        const x = (Math.random() - 0.5) * 6.5;
        const y = Math.random() * 5.0 - 0.8;
        const z = (Math.random() - 0.5) * 5.2 - 0.8;
        const len = 0.16 + Math.random() * 0.22;
        const i6 = i * 6;
        rainPositions[i6] = x;
        rainPositions[i6 + 1] = y;
        rainPositions[i6 + 2] = z;
        rainPositions[i6 + 3] = x - len * 0.22;
        rainPositions[i6 + 4] = y + len;
        rainPositions[i6 + 5] = z;
        pVelocities[i * 3] = -(0.5 + Math.random() * 0.4);
        pVelocities[i * 3 + 1] = -(3.2 + Math.random() * 2.2);
        pVelocities[i * 3 + 2] = len;
      }
      const rainGeo = new THREE.BufferGeometry();
      rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
      const rainMat = new THREE.LineBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      envRainLines = new THREE.LineSegments(rainGeo, rainMat);
      scene.add(envRainLines);
    } else {
      const positions = new Float32Array(particleCount * 3);
      const colors = new Float32Array(particleCount * 3);
      const cA = new THREE.Color(envTheme.accent);
      const cB = new THREE.Color(envTheme.light);
      const cW = new THREE.Color(0xffffff);
      const tmpC = new THREE.Color();

      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        if (envKey === 'cosmic-focus' || envKey === 'black-cosmos') {
          positions[i3] = (Math.random() - 0.5) * 14;
          positions[i3 + 1] = (Math.random() - 0.5) * 8 + 1.2;
          positions[i3 + 2] = -1.6 - Math.random() * 10;
          pVelocities[i3] = -0.02 - Math.random() * 0.04;
          pVelocities[i3 + 1] = (Math.random() - 0.5) * 0.015;
          pVelocities[i3 + 2] = 0;
          tmpC.copy(i % 3 === 0 ? cW : i % 3 === 1 ? cA : cB);
        } else if (envKey === 'winter-snow') {
          positions[i3] = (Math.random() - 0.5) * 7.0;
          positions[i3 + 1] = Math.random() * 5.2 - 0.8;
          positions[i3 + 2] = (Math.random() - 0.5) * 5.5 - 0.5;
          pVelocities[i3] = (Math.random() - 0.5) * 0.14;
          pVelocities[i3 + 1] = -(0.28 + Math.random() * 0.44);
          pVelocities[i3 + 2] = (Math.random() - 0.5) * 0.08;
          tmpC.copy(i % 4 === 0 ? cA : cW);
        } else if (envKey === 'motivator-mode' || envKey === 'neon-gamer' || envKey === 'lovey-dovey') {
          positions[i3] = (Math.random() - 0.5) * 5.8;
          positions[i3 + 1] = Math.random() * 4.4 - 0.9;
          positions[i3 + 2] = (Math.random() - 0.5) * 4.2 - 0.9;
          pVelocities[i3] = (Math.random() - 0.5) * 0.12;
          pVelocities[i3 + 1] = 0.22 + Math.random() * 0.42;
          pVelocities[i3 + 2] = (Math.random() - 0.5) * 0.08;
          tmpC.copy(i % 2 === 0 ? cA : cB);
        } else if (envKey === 'soft-pookie') {
          positions[i3] = (Math.random() - 0.5) * 6.0;
          positions[i3 + 1] = Math.random() * 4.6 - 0.8;
          positions[i3 + 2] = (Math.random() - 0.5) * 4.2 - 0.7;
          pVelocities[i3] = 0.06 + Math.random() * 0.12;
          pVelocities[i3 + 1] = -(0.16 + Math.random() * 0.22);
          pVelocities[i3 + 2] = (Math.random() - 0.5) * 0.05;
          tmpC.copy(i % 2 === 0 ? cA : cB);
        } else {
          positions[i3] = (Math.random() - 0.5) * 6.2;
          positions[i3 + 1] = Math.random() * 4.2 - 0.5;
          positions[i3 + 2] = (Math.random() - 0.5) * 4.6 - 0.9;
          pVelocities[i3] = (Math.random() - 0.5) * 0.06;
          pVelocities[i3 + 1] = 0.03 + Math.random() * 0.08;
          pVelocities[i3 + 2] = (Math.random() - 0.5) * 0.04;
          tmpC.copy(i % 3 === 0 ? cA : cB);
        }
        colors[i3] = tmpC.r;
        colors[i3 + 1] = tmpC.g;
        colors[i3 + 2] = tmpC.b;
        pPhases[i] = Math.random() * Math.PI * 2;
      }

      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      const pSize =
        envKey === 'winter-snow'
          ? 0.095
          : envKey === 'lovey-dovey'
          ? 0.13
          : envKey === 'cosmic-focus' || envKey === 'black-cosmos'
          ? 0.12
          : 0.075;

      const pMat = new THREE.PointsMaterial({
        size: pSize,
        map: particleSpriteTex,
        vertexColors: true,
        transparent: true,
        opacity: envKey === 'minimal-focus' ? 0.45 : 0.85,
        depthWrite: false,
        blending: envKey === 'winter-snow' ? THREE.NormalBlending : THREE.AdditiveBlending,
        sizeAttenuation: true,
      });
      envPoints = new THREE.Points(pGeo, pMat);
      scene.add(envPoints);
    }

    // 3D shooting star streak for Cosmic & Deep Space
    if (envKey === 'cosmic-focus' || envKey === 'black-cosmos') {
      const mGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, -4),
        new THREE.Vector3(0.8, 0.35, -4),
      ]);
      const mMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      envShootingStar = new THREE.Line(mGeo, mMat);
      scene.add(envShootingStar);
    }

    // Subtle cyberpunk floor horizon grid for Cyber Lab
    if (envKey === 'neon-gamer') {
      envGridHelper = new THREE.GridHelper(12, 24, envTheme.accent, envTheme.grid);
      envGridHelper.position.set(0, -0.02, -0.5);
      (envGridHelper.material as THREE.Material).transparent = true;
      (envGridHelper.material as THREE.Material).opacity = 0.25;
      scene.add(envGridHelper);
    }

    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      envTarget = pmremGenerator.fromScene(envScene, 0.04);
      scene.environment = envTarget.texture;
      envScene.dispose();
      pmremGenerator.dispose();
    } catch {
      envTarget = null;
    }

    // Responsive portrait framing so her face, full wavy hair, and shoulders look perfect on phones AND desktops
    const computeCameraTargetZ = (angle: string, aspect: number) => {
      const base =
        angle === 'close' ? (compact ? 1.56 : 1.72) : angle === 'wide' ? 2.68 : compact ? 1.94 : 2.28;
      // On narrow portrait phones (aspect < 0.95), pull camera smoothly back so hair & dress silhouette are never cropped
      const portraitScale = aspect < 0.95 ? THREE.MathUtils.clamp(0.96 / Math.pow(aspect, 0.56), 1.0, 1.52) : 1.0;
      return base * portraitScale;
    };

    const computeCameraLookY = (aspect: number) => (aspect < 0.85 ? 1.09 : 1.14);

    const camera = new THREE.PerspectiveCamera(27, currentAspect, 0.1, 40);
    const initialZ = computeCameraTargetZ(stateRef.current.cameraAngle, currentAspect);
    camera.position.set(0, 1.22, initialZ);
    camera.lookAt(0, computeCameraLookY(currentAspect), 0);

    // Warm, flattering beauty-studio portrait lighting rig: crisp 3D planes + luminous cute glow
    const hemiLight = new THREE.HemisphereLight(0xfffaf6, 0x20273a, 0.94);
    scene.add(hemiLight);

    // Sculpting 3/4 key light for clean cheekbones, jawline & nose bridge definition
    const keyLight = new THREE.DirectionalLight(0xfff6ee, 2.15);
    keyLight.position.set(2.25, 2.65, 2.95);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 9;
      keyLight.shadow.camera.left = -0.95;
      keyLight.shadow.camera.right = 0.95;
      keyLight.shadow.camera.top = 1.95;
      keyLight.shadow.camera.bottom = 0.25;
      keyLight.shadow.bias = -0.00035;
      keyLight.shadow.normalBias = 0.014;
    }
    scene.add(keyLight);

    // Soft bright fill light keeps cheeks rosy, youthful and glowing without harsh hollows
    const fillLight = new THREE.DirectionalLight(envTheme.light, 0.88);
    fillLight.position.set(-2.35, 1.55, 2.35);
    scene.add(fillLight);

    // Clean sculpting left rim light tracing jawline edge, cheekbone & silky hair silhouette
    const hairRimLight = new THREE.DirectionalLight(0xeef4ff, 1.72);
    hairRimLight.position.set(-1.95, 2.15, -1.65);
    scene.add(hairRimLight);

    // Accent right back rim separating hair & jaw from studio backdrop
    const backRimLight = new THREE.DirectionalLight(palette.accent, 1.12);
    backRimLight.position.set(1.9, 1.75, -1.85);
    scene.add(backRimLight);

    // Soft lower beauty bounce reflector softens under-chin while preserving clean jawline
    const chinBounceLight = new THREE.DirectionalLight(0xffece4, 0.54);
    chinBounceLight.position.set(0.0, 0.6, 2.2);
    scene.add(chinBounceLight);

    // Luminous beauty front catchlight slightly above eye line
    const beautyLight = new THREE.PointLight(0xfff9f6, 1.24, 4.8);
    beautyLight.position.set(0.24, 1.44, 1.98);
    scene.add(beautyLight);

    // =====================================================
    // Procedural PBR Textures & Materials
    // =====================================================
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const skinTexture = createSkinTexture(palette.skin, maxAnisotropy);
    const { faceMap, faceRoughnessMap } = createSculptedFaceTextures(
      palette.skin,
      isFemale,
      maxAnisotropy
    );
    const { map: hairMap, bumpMap: hairBump } = createHairTextures(
      palette.hair,
      palette.hairHighlight,
      maxAnisotropy
    );
    const fabricTexture = createFabricTexture(palette.outfit, false, maxAnisotropy);
    const tieTexture = createStripedTieTexture(maxAnisotropy);
    const knitTexture = createRibbedKnitTexture(palette.outfitSecondary, maxAnisotropy);
    const irisTexture = createIrisTexture(
      palette.irisOuter,
      palette.irisMid,
      palette.irisInner,
      maxAnisotropy
    );
    const scleraTexture = createScleraTexture();
    const blushTexture = createBlushTexture();

    const isGameMech = style === 'game';

    const skinMat = new THREE.MeshPhysicalMaterial({
      map: skinTexture,
      roughness: 0.48,
      metalness: 0.0,
      sheen: 0.42,
      sheenRoughness: 0.56,
      sheenColor: new THREE.Color(0xffd7cc),
      clearcoat: 0.1,
      clearcoatRoughness: 0.62,
    });

    // Dedicated sculpted facial material with paired T-zone/cheekbone dewy roughness map
    const faceMat = new THREE.MeshPhysicalMaterial({
      map: faceMap,
      roughness: 1.0,
      roughnessMap: faceRoughnessMap,
      metalness: 0.0,
      sheen: 0.36,
      sheenRoughness: 0.54,
      sheenColor: new THREE.Color(0xffdfd6),
      clearcoat: 0.14,
      clearcoatRoughness: 0.42,
    });

    const hairMat = new THREE.MeshPhysicalMaterial({
      map: hairMap,
      bumpMap: hairBump,
      bumpScale: 0.016,
      roughness: 0.34,
      metalness: 0.06,
      clearcoat: 0.44,
      clearcoatRoughness: 0.38,
      sheen: 0.65,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(palette.hairHighlight),
    });

    const outfitMat = new THREE.MeshPhysicalMaterial({
      map: fabricTexture,
      roughness: isGameMech ? 0.28 : 0.6,
      metalness: isGameMech ? 0.45 : 0.02,
      sheen: isFemale ? 0.5 : 0.12,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color(palette.accent),
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: palette.primary,
      emissive: palette.primary,
      emissiveIntensity: 0.65,
      metalness: 0.45,
      roughness: 0.22,
    });

    const lipMat = new THREE.MeshPhysicalMaterial({
      color: palette.lip,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 0.88,
      clearcoatRoughness: 0.14,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xffbfd0),
    });

    const lipUpperMat = lipMat.clone();
    lipUpperMat.color = new THREE.Color(palette.lip).multiplyScalar(0.92);

    // =====================================================
    // Character Hierarchy
    // =====================================================
    const avatarRoot = new THREE.Group();
    scene.add(avatarRoot);

    const bodyGroup = new THREE.Group();
    avatarRoot.add(bodyGroup);

    const armGroups: THREE.Group[] = [];
    const forearmGroups: THREE.Group[] = [];

    if (isExecutiveLook) {
      // EXECUTIVE: Chic tailored midnight-obsidian hourglass dress with crisp white silk blouse insert,
      // crimson silk ribbon bow, cinched champagne-gold waist belt & flowing pleated A-line skirt
      const whiteShirtMat = new THREE.MeshPhysicalMaterial({
        color: 0xf8f9fc,
        roughness: 0.42,
        metalness: 0.0,
        sheen: 0.42,
        sheenColor: new THREE.Color(0xffffff),
      });
      const tieMat = new THREE.MeshPhysicalMaterial({
        map: tieTexture,
        color: 0xa61c28,
        roughness: 0.24,
        metalness: 0.06,
        clearcoat: 0.52,
        clearcoatRoughness: 0.24,
        sheen: 0.45,
        sheenColor: new THREE.Color(0xfca5a5),
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe6c87a,
        metalness: 0.92,
        roughness: 0.18,
      });
      const dressMat = new THREE.MeshPhysicalMaterial({
        map: fabricTexture,
        color: 0x171922,
        roughness: 0.5,
        metalness: 0.05,
        sheen: 0.52,
        sheenRoughness: 0.56,
        sheenColor: new THREE.Color(0x64748b),
        side: THREE.DoubleSide,
      });

      // Flowing pleated A-line dress skirt meeting waist belt cleanly with zero hip poke-through
      const pleatedSkirt = new THREE.Mesh(
        createPleatedDressSkirtGeometry(0.632, 0.1, 0.124, 0.318, 20, 0.02),
        dressMat
      );
      pleatedSkirt.castShadow = !isSoftwareGl;
      pleatedSkirt.receiveShadow = !isSoftwareGl;
      bodyGroup.add(pleatedSkirt);

      // Graceful hourglass sculpted dress bodice terminating flush inside the waist belt
      const dressBodice = new THREE.Mesh(
        createSculptedFemaleTorsoGeometry(0.618, 0.96, 0.124, 0.172, 0.126, 0.046),
        dressMat
      );
      dressBodice.castShadow = !isSoftwareGl;
      dressBodice.receiveShadow = !isSoftwareGl;
      bodyGroup.add(dressBodice);

      // Delicate upper chest skin transition above sweetheart/V blouse neckline
      const upperChest = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.124, 0.082, 28),
        skinMat
      );
      upperChest.scale.set(1.16, 1, 0.72);
      upperChest.position.set(0, 0.96, 0.01);
      bodyGroup.add(upperChest);

      // Crisp tailored white silk blouse V-insert contoured over bodice
      const shirtShape = new THREE.Shape();
      shirtShape.moveTo(-0.072, 0.155);
      shirtShape.lineTo(0.072, 0.155);
      shirtShape.lineTo(0.026, -0.095);
      shirtShape.lineTo(-0.026, -0.095);
      shirtShape.closePath();
      const shirtPanel = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shirtShape, {
          depth: 0.022,
          bevelEnabled: true,
          bevelThickness: 0.005,
          bevelSize: 0.004,
          bevelSegments: 2,
        }),
        whiteShirtMat
      );
      shirtPanel.position.set(0, 0.818, 0.136);
      shirtPanel.rotation.x = -0.15;
      bodyGroup.add(shirtPanel);

      // Curved scalloped white collar petals wrapping neck base gracefully
      [-1, 1].forEach((side) => {
        const collarCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.016, 0.968, 0.088),
          new THREE.Vector3(side * 0.056, 0.96, 0.064),
          new THREE.Vector3(side * 0.072, 0.952, 0.0),
          new THREE.Vector3(side * 0.042, 0.96, -0.058),
        ]);
        bodyGroup.add(
          new THREE.Mesh(createTaperedTubeGeometry(collarCurve, 18, 8, (t) => 0.015 * (1 - t * 0.35), 1.35, 0.45), whiteShirtMat)
        );
      });

      // Signature cute crimson silk ribbon bow + clasp at collar center
      const ribbonBow = createRibbonBowGroup(tieMat, goldMat);
      ribbonBow.position.set(0, 0.946, 0.125);
      ribbonBow.rotation.x = -0.14;
      bodyGroup.add(ribbonBow);

      // Curved tailored blazer lapels contouring the chest cleanly
      [-1, 1].forEach((side) => {
        const lapelCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.058, 0.952, 0.082),
          new THREE.Vector3(side * 0.078, 0.87, 0.145),
          new THREE.Vector3(side * 0.05, 0.77, 0.156),
          new THREE.Vector3(side * 0.022, 0.67, 0.128),
        ]);
        bodyGroup.add(
          new THREE.Mesh(createTaperedTubeGeometry(lapelCurve, 22, 8, (t) => 0.018 * (0.7 + 0.4 * Math.sin(t * Math.PI)), 1.3, 0.45), dressMat)
        );
      });

      // Sleek cinched waist belt with brushed champagne-gold center buckle
      const waistBelt = new THREE.Mesh(
        new THREE.TorusGeometry(0.124, 0.013, 12, 40),
        dressMat
      );
      waistBelt.scale.set(1.06, 0.76, 1.0);
      waistBelt.rotation.x = Math.PI / 2;
      waistBelt.position.set(0, 0.635, -0.002);
      bodyGroup.add(waistBelt);

      const beltBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0038, 8, 24), goldMat);
      beltBuckle.scale.set(1.25, 0.9, 0.8);
      beltBuckle.position.set(0, 0.635, 0.098);
      bodyGroup.add(beltBuckle);

      // Refined sculpted dress sleeves + crisp white French cuffs + pearl buttons + slender hands
      [-1, 1].forEach((side) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.178, 0.902, -0.008);
        bodyGroup.add(armPivot);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 20), dressMat);
        shoulder.scale.set(1.08, 0.95, 0.92);
        shoulder.castShadow = !isSoftwareGl;
        armPivot.add(shoulder);

        const upperArm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.047, 0.036, 0.27), dressMat);
        upperArm.position.set(side * 0.02, -0.138, 0.01);
        upperArm.rotation.z = side * -0.11;
        upperArm.castShadow = !isSoftwareGl;
        armPivot.add(upperArm);

        const forearmPivot = new THREE.Group();
        forearmPivot.position.set(side * 0.04, -0.268, 0.02);
        armPivot.add(forearmPivot);

        const forearm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.036, 0.027, 0.23), dressMat);
        forearm.position.set(0, -0.106, 0.036);
        forearm.rotation.x = -0.35;
        forearmPivot.add(forearm);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.029, 0.026, 20), whiteShirtMat);
        cuff.position.set(0, -0.206, 0.088);
        cuff.rotation.x = -0.35;
        forearmPivot.add(cuff);

        const cuffPearl = new THREE.Mesh(new THREE.SphereGeometry(0.0055, 10, 10), goldMat);
        cuffPearl.position.set(side * 0.027, -0.204, 0.086);
        forearmPivot.add(cuffPearl);

        addSculptedHand(forearmPivot, skinMat, side);
        armGroups.push(armPivot);
        forearmGroups.push(forearmPivot);
      });
    } else if (isProfessorLook) {
      // PROFESSOR: Sculpted hourglass sage-teal pleated wrap dress with cream knit neckline & twisted gold waist sash
      const turtleneckMat = new THREE.MeshPhysicalMaterial({
        map: knitTexture,
        roughness: 0.78,
        metalness: 0.0,
        sheen: 0.55,
        sheenRoughness: 0.7,
        sheenColor: new THREE.Color(0xfff8ec),
      });
      const dressMat = new THREE.MeshPhysicalMaterial({
        map: fabricTexture,
        color: 0x457377,
        roughness: 0.54,
        metalness: 0.02,
        sheen: 0.48,
        sheenRoughness: 0.62,
        sheenColor: new THREE.Color(0xa6cece),
        side: THREE.DoubleSide,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe6c15c,
        metalness: 0.9,
        roughness: 0.18,
      });

      const pleatedSkirt = new THREE.Mesh(
        createPleatedDressSkirtGeometry(0.632, 0.09, 0.126, 0.34, 22, 0.022),
        dressMat
      );
      pleatedSkirt.castShadow = !isSoftwareGl;
      pleatedSkirt.receiveShadow = !isSoftwareGl;
      bodyGroup.add(pleatedSkirt);

      // Sculpted hourglass sage-teal dress bodice flush at waist belt
      const dressBodice = new THREE.Mesh(
        createSculptedFemaleTorsoGeometry(0.618, 0.955, 0.126, 0.172, 0.128, 0.045),
        dressMat
      );
      dressBodice.castShadow = !isSoftwareGl;
      bodyGroup.add(dressBodice);

      // Soft cream knit turtleneck peek hugging neck cleanly
      const turtleCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.088, 0.086, 28),
        turtleneckMat
      );
      turtleCollar.position.set(0, 0.976, 0.002);
      bodyGroup.add(turtleCollar);

      // Fine gold pendant necklace draped neatly over chest
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.003, 8, 32, Math.PI), goldMat);
      chain.rotation.x = Math.PI / 2 + 0.56;
      chain.rotation.z = Math.PI;
      chain.position.set(0, 0.922, 0.066);
      bodyGroup.add(chain);
      const pendant = new THREE.Mesh(new THREE.OctahedronGeometry(0.014, 0), goldMat);
      pendant.scale.set(0.85, 1.3, 0.55);
      pendant.position.set(0, 0.856, 0.156);
      bodyGroup.add(pendant);

      // Curved wrap-dress crossover neckline trim
      [-1, 1].forEach((side) => {
        const wrapCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.09, 0.935, 0.072),
          new THREE.Vector3(side * 0.056, 0.835, 0.154),
          new THREE.Vector3(side * 0.008, 0.708, 0.132),
          new THREE.Vector3(side * -0.024, 0.635, 0.104),
        ]);
        bodyGroup.add(
          new THREE.Mesh(createTaperedTubeGeometry(wrapCurve, 22, 8, () => 0.012, 1.25, 0.45), dressMat)
        );
      });

      // Twisted cream & gold waist sash accenting slender waist
      const waistSash = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.014, 12, 40), turtleneckMat);
      waistSash.scale.set(1.06, 0.76, 1.0);
      waistSash.rotation.x = Math.PI / 2;
      waistSash.position.set(0, 0.635, -0.002);
      bodyGroup.add(waistSash);
      const sashRing = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0036, 8, 22), goldMat);
      sashRing.position.set(0.022, 0.635, 0.096);
      bodyGroup.add(sashRing);

      [-1, 1].forEach((side) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.178, 0.902, -0.008);
        bodyGroup.add(armPivot);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 20), dressMat);
        shoulder.scale.set(1.08, 0.95, 0.92);
        armPivot.add(shoulder);

        const upperArm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.047, 0.036, 0.27), dressMat);
        upperArm.position.set(side * 0.02, -0.138, 0.01);
        upperArm.rotation.z = side * -0.11;
        armPivot.add(upperArm);

        const forearmPivot = new THREE.Group();
        forearmPivot.position.set(side * 0.04, -0.268, 0.02);
        armPivot.add(forearmPivot);

        const forearm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.036, 0.027, 0.23), dressMat);
        forearm.position.set(0, -0.106, 0.036);
        forearm.rotation.x = -0.35;
        forearmPivot.add(forearm);

        const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.029, 0.032, 18), turtleneckMat);
        cuff.position.set(0, -0.204, 0.088);
        cuff.rotation.x = -0.35;
        forearmPivot.add(cuff);

        addSculptedHand(forearmPivot, skinMat, side);
        armGroups.push(armPivot);
        forearmGroups.push(forearmPivot);
      });
    } else if (isCasualLook) {
      // CASUAL: Romantic taupe-rose fitted sweetheart dress with flowing pleated cream chiffon skirt & bare sculpted shoulders
      const creamSkirtMat = new THREE.MeshPhysicalMaterial({
        color: 0xf2e9dc,
        roughness: 0.56,
        metalness: 0.0,
        sheen: 0.55,
        sheenRoughness: 0.58,
        sheenColor: new THREE.Color(0xffffff),
        side: THREE.DoubleSide,
      });
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xe6c15c,
        metalness: 0.92,
        roughness: 0.16,
      });

      const pleatedSkirt = new THREE.Mesh(
        createPleatedDressSkirtGeometry(0.632, 0.09, 0.124, 0.34, 24, 0.024),
        creamSkirtMat
      );
      pleatedSkirt.castShadow = !isSoftwareGl;
      pleatedSkirt.receiveShadow = !isSoftwareGl;
      bodyGroup.add(pleatedSkirt);

      // Sculpted hourglass fitted dress bodice flush at waist sash
      const dressBodice = new THREE.Mesh(
        createSculptedFemaleTorsoGeometry(0.62, 0.858, 0.124, 0.168, 0.125, 0.046),
        outfitMat
      );
      dressBodice.castShadow = !isSoftwareGl;
      bodyGroup.add(dressBodice);

      // Delicate scalloped sweetheart neckline trim
      [-1, 1].forEach((side) => {
        const sweetCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.842, 0.146),
          new THREE.Vector3(side * 0.068, 0.868, 0.148),
          new THREE.Vector3(side * 0.132, 0.846, 0.096),
          new THREE.Vector3(side * 0.148, 0.838, 0.0),
        ]);
        bodyGroup.add(
          new THREE.Mesh(createTaperedTubeGeometry(sweetCurve, 20, 8, () => 0.008, 1.1, 0.8), outfitMat)
        );
      });

      // Soft satin ribbon waist sash with cute dainty center bow
      const waistRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.013, 12, 40), creamSkirtMat);
      waistRibbon.scale.set(1.06, 0.76, 1.0);
      waistRibbon.rotation.x = Math.PI / 2;
      waistRibbon.position.set(0, 0.635, -0.002);
      bodyGroup.add(waistRibbon);
      const waistBow = createRibbonBowGroup(creamSkirtMat, goldMat);
      waistBow.scale.setScalar(0.85);
      waistBow.position.set(0, 0.635, 0.098);
      bodyGroup.add(waistBow);

      // Graceful bare upper chest & delicate sculpted collarbones
      const chestSkin = new THREE.Mesh(
        createSculptedFemaleTorsoGeometry(0.82, 0.968, 0.132, 0.164, 0.132, 0.016),
        skinMat
      );
      bodyGroup.add(chestSkin);

      [-1, 1].forEach((side) => {
        const collar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.088, 6, 10), skinMat);
        collar.rotation.z = side * 1.44;
        collar.rotation.y = side * -0.18;
        collar.position.set(side * 0.078, 0.946, 0.078);
        bodyGroup.add(collar);

        // Delicate curved dress straps
        const strapCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.118, 0.848, 0.11),
          new THREE.Vector3(side * 0.126, 0.948, 0.025),
          new THREE.Vector3(side * 0.118, 0.922, -0.082),
        ]);
        bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 16, 0.0065, 8, false), outfitMat));
      });

      // Delicate gold chain necklace with shimmering amber pendant
      const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.0026, 8, 28, Math.PI), goldMat);
      goldChain.rotation.x = Math.PI / 2 + 0.62;
      goldChain.rotation.z = Math.PI;
      goldChain.position.set(0, 0.946, 0.056);
      bodyGroup.add(goldChain);
      const pendantGem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.011, 0),
        new THREE.MeshPhysicalMaterial({ color: 0xfcd34d, emissive: 0xd97706, emissiveIntensity: 0.25, metalness: 0.35, roughness: 0.1, clearcoat: 1 })
      );
      pendantGem.position.set(0, 0.89, 0.122);
      bodyGroup.add(pendantGem);

      // Graceful bare sculpted shoulders, tapered arms & slender hands
      [-1, 1].forEach((side) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.174, 0.902, -0.008);
        bodyGroup.add(armPivot);
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 20), skinMat);
        shoulder.scale.set(1.06, 0.96, 0.92);
        armPivot.add(shoulder);
        const upperArm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.042, 0.032, 0.27), skinMat);
        upperArm.position.set(side * 0.02, -0.138, 0.01);
        upperArm.rotation.z = side * -0.11;
        armPivot.add(upperArm);
        const forearmPivot = new THREE.Group();
        forearmPivot.position.set(side * 0.04, -0.268, 0.02);
        armPivot.add(forearmPivot);
        const forearm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.032, 0.024, 0.23), skinMat);
        forearm.position.set(0, -0.106, 0.036);
        forearm.rotation.x = -0.35;
        forearmPivot.add(forearm);
        addSculptedHand(forearmPivot, skinMat, side);
        armGroups.push(armPivot);
        forearmGroups.push(forearmPivot);
      });
    } else if (isFemale) {
      // Default / Legacy Sky-Blue Pleated Halter Dress with sculpted hourglass silhouette
      const silverMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.9,
        roughness: 0.18,
      });
      const pleatedSkirt = new THREE.Mesh(
        createPleatedDressSkirtGeometry(0.632, 0.09, 0.124, isYellowLook ? 0.35 : 0.32, 22, 0.022),
        outfitMat
      );
      pleatedSkirt.castShadow = !isSoftwareGl;
      bodyGroup.add(pleatedSkirt);

      const dressBodice = new THREE.Mesh(
        createSculptedFemaleTorsoGeometry(0.618, 0.858, 0.124, 0.17, 0.125, 0.046),
        outfitMat
      );
      dressBodice.castShadow = !isSoftwareGl;
      bodyGroup.add(dressBodice);

      const waistSash = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.012, 12, 40), silverMat);
      waistSash.scale.set(1.06, 0.76, 1.0);
      waistSash.rotation.x = Math.PI / 2;
      waistSash.position.set(0, 0.635, -0.002);
      bodyGroup.add(waistSash);

      const chestSkin = new THREE.Mesh(
        createSculptedFemaleTorsoGeometry(0.82, 0.968, 0.132, 0.164, 0.132, 0.016),
        skinMat
      );
      bodyGroup.add(chestSkin);

      [-1, 1].forEach((side) => {
        const collar = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.088, 6, 10), skinMat);
        collar.rotation.z = side * 1.44;
        collar.rotation.y = side * -0.18;
        collar.position.set(side * 0.078, 0.946, 0.078);
        bodyGroup.add(collar);

        const strapCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.09, 0.844, 0.132),
          new THREE.Vector3(side * 0.076, 0.948, 0.068),
          new THREE.Vector3(side * 0.044, 1.0, -0.056),
        ]);
        bodyGroup.add(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 16, 0.011, 8, false), outfitMat));

        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.174, 0.902, -0.008);
        bodyGroup.add(armPivot);
        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.052, 20, 20), skinMat);
        armPivot.add(shoulder);
        const upperArm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.042, 0.032, 0.27), skinMat);
        upperArm.position.set(side * 0.02, -0.138, 0.01);
        upperArm.rotation.z = side * -0.11;
        armPivot.add(upperArm);
        const forearmPivot = new THREE.Group();
        forearmPivot.position.set(side * 0.04, -0.268, 0.02);
        armPivot.add(forearmPivot);
        const forearm = new THREE.Mesh(createSculptedArmSegmentGeometry(0.032, 0.024, 0.23), skinMat);
        forearm.position.set(0, -0.106, 0.036);
        forearm.rotation.x = -0.35;
        forearmPivot.add(forearm);
        addSculptedHand(forearmPivot, skinMat, side);
        armGroups.push(armPivot);
        forearmGroups.push(forearmPivot);
      });
    } else {
      const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.72, 32), outfitMat);
      torso.scale.set(1.06, 1, 0.82);
      torso.position.y = 0.62;
      torso.castShadow = !isSoftwareGl;
      bodyGroup.add(torso);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 12, 32), accentMat);
      collar.rotation.x = Math.PI / 2 + 0.12;
      collar.position.set(0, 0.96, 0.01);
      bodyGroup.add(collar);

      [-1, 1].forEach((side) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.36, 0.9, 0);
        bodyGroup.add(armPivot);

        const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 18), outfitMat);
        armPivot.add(shoulder);

        const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.32, 8, 14), outfitMat);
        arm.position.set(side * 0.035, -0.2, 0.02);
        arm.rotation.z = side * -0.1;
        armPivot.add(arm);

        const forearmPivot = new THREE.Group();
        forearmPivot.position.set(side * 0.05, -0.38, 0.04);
        armPivot.add(forearmPivot);

        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 14), skinMat);
        hand.position.set(0, -0.05, 0.03);
        forearmPivot.add(hand);

        armGroups.push(armPivot);
        forearmGroups.push(forearmPivot);
      });
    }

    // Slender sculpted tapered neck with subtle SCM plane curvature behind chin line
    const neck = new THREE.Mesh(createSculptedNeckGeometry(isFemale), skinMat);
    neck.position.set(0, 1.042, -0.012);
    neck.castShadow = !isSoftwareGl;
    neck.receiveShadow = !isSoftwareGl;
    bodyGroup.add(neck);

    // Subtle crisp dark jawline cast shadow ring around upper neck throat
    if (isFemale) {
      const throatShadow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.057, 0.055, 28, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x3b1f1a,
          transparent: true,
          opacity: 0.16,
          depthWrite: false,
        })
      );
      throatShadow.position.set(0, 1.11, -0.018);
      bodyGroup.add(throatShadow);
    }

    // =====================================================
    // HEAD GROUP (Unified High-Res Sculpted Editorial Face)
    // =====================================================
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.325, 0);
    bodyGroup.add(headGroup);

    const headGeo = createSculptedHeadGeometry(isFemale);
    const headMesh = new THREE.Mesh(headGeo, faceMat);
    headMesh.castShadow = !isSoftwareGl;
    headMesh.receiveShadow = !isSoftwareGl;
    headGroup.add(headMesh);

    // Skin-conforming feathered dynamic blush shell (reacts smoothly to shy/happy/wink with ZERO floating plane!)
    const blushMat = new THREE.MeshBasicMaterial({
      map: blushTexture,
      transparent: true,
      opacity: isFemale ? 0.24 : 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    if (isFemale) {
      [-1, 1].forEach((side) => {
        const blushPatch = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.068, 8, 6), blushMat);
        // Wrap patch vertices gently backward around sculpted cheekbone curve
        const bp = blushPatch.geometry.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < bp.count; k++) {
          const px = bp.getX(k);
          const py = bp.getY(k);
          bp.setZ(k, -(px * px * 2.2 + py * py * 1.4));
        }
        blushPatch.geometry.computeVertexNormals();
        blushPatch.position.set(side * 0.118, -0.044, 0.219);
        blushPatch.rotation.y = side * 0.56;
        blushPatch.rotation.x = 0.08;
        headGroup.add(blushPatch);
      });
    }

    // Sculpted Helix Ears + Inner Concha Recess + Signature Earrings
    const earInnerMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.skin).multiplyScalar(0.8),
      roughness: 0.7,
    });
    const earringMat = new THREE.MeshPhysicalMaterial({
      color: palette.earringColor,
      emissive: palette.earringColor,
      emissiveIntensity: 0.22,
      metalness: palette.earringStyle === 'round' ? 0.35 : 0.55,
      roughness: palette.earringStyle === 'round' ? 0.42 : 0.16,
      clearcoat: 0.92,
      clearcoatRoughness: 0.1,
    });
    const earringWireMat = new THREE.MeshStandardMaterial({
      color: palette.earringStyle === 'round' ? 0xf3d060 : 0xf4dce8,
      metalness: 0.85,
      roughness: 0.18,
    });

    const earringPivots: THREE.Group[] = [];

    [-1, 1].forEach((side) => {
      const earGroup = new THREE.Group();
      earGroup.position.set(side * 0.224, -0.024, -0.012);
      earGroup.rotation.y = side * -0.18;
      earGroup.rotation.z = side * -0.08;
      headGroup.add(earGroup);

      const earShell = new THREE.Mesh(new THREE.SphereGeometry(0.042, 18, 18), skinMat);
      earShell.scale.set(0.36, 1.12, 0.72);
      earGroup.add(earShell);

      // Defined outer helix rim curve for refined 3/4 silhouette
      const helix = new THREE.Mesh(
        new THREE.TorusGeometry(0.029, 0.0065, 10, 22, Math.PI * 1.45),
        skinMat
      );
      helix.rotation.y = side * Math.PI * 0.48;
      helix.rotation.z = -0.35;
      helix.scale.set(0.85, 1.15, 0.8);
      helix.position.set(side * 0.006, 0.006, -0.004);
      earGroup.add(helix);

      // Soft inner concha shadow cavity
      const concha = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 12), earInnerMat);
      concha.scale.set(0.32, 0.95, 0.65);
      concha.position.set(side * 0.009, -0.002, 0.002);
      earGroup.add(concha);

      if (isFemale) {
        const earPivot = new THREE.Group();
        earPivot.position.set(side * 0.244, -0.058, 0.008);
        headGroup.add(earPivot);
        earringPivots.push(earPivot);

        if (palette.earringStyle === 'crystal-drop') {
          const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.032, 8), earringWireMat);
          hook.position.set(0, -0.014, 0.002);
          earPivot.add(hook);
          const crystalMat = new THREE.MeshPhysicalMaterial({
            color: 0xe6f6ff,
            roughness: 0.05,
            metalness: 0.1,
            clearcoat: 1.0,
            clearcoatRoughness: 0.02,
            transparent: true,
            opacity: 0.85,
          });
          const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 0), crystalMat);
          gem.scale.set(0.75, 1.45, 0.65);
          gem.position.set(0.002 * side, -0.046, 0.002);
          earPivot.add(gem);
        } else if (palette.earringStyle === 'round') {
          const hook = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0022, 8, 16), earringWireMat);
          hook.position.set(0.002 * side, -0.01, -0.002);
          earPivot.add(hook);
          const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.01, 24), earringMat);
          disc.rotation.z = Math.PI / 2;
          disc.rotation.y = side * 0.18;
          disc.position.set(0.006 * side, -0.046, 0);
          earPivot.add(disc);
        } else if (palette.earringStyle === 'stud') {
          const stud = new THREE.Mesh(new THREE.SphereGeometry(0.009, 14, 14), earringMat);
          earPivot.add(stud);
        } else {
          // Real sculpted 5-point star charm drop matching the sky-blue bob look
          const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.026, 8), earringWireMat);
          hook.position.set(0, -0.014, 0.002);
          earPivot.add(hook);
          const star = new THREE.Mesh(createStarGeometry(0.022, 0.01, 0.006), earringMat);
          star.position.set(0.002 * side, -0.039, 0.002);
          star.rotation.y = side * 0.45;
          earPivot.add(star);
        }
      }
    });

    // =====================================================
    // SILKY TAPERED WAVY HAIR (Side-Parted Sweeping Bangs + Layered Flow)
    // =====================================================
    const hairBackGroup = new THREE.Group();
    headGroup.add(hairBackGroup);

    if (isFemale) {
      // Sculpted crown cap with a clean, lifted forehead hairline clearly ABOVE brows & eyes!
      const crownGeo = new THREE.SphereGeometry(0.272, 48, 36, 0, Math.PI * 2, 0, Math.PI * 0.62);
      const cPos = crownGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cPos.count; i++) {
        const lx = cPos.getX(i) * 1.03;
        let ly = cPos.getY(i) * 1.04 + 0.056;
        let lz = cPos.getZ(i) * 1.02 - 0.024;
        // Lift the entire front hairline into a cute gentle arch well above eyebrows (y >= 0.136..0.168)
        if (lz > 0.015) {
          const frontFactor = THREE.MathUtils.smoothstep(lz, 0.015, 0.15);
          const centerArch = Math.exp(-Math.pow(lx / 0.175, 2));
          const minHairlineY = 0.136 + centerArch * 0.032;
          if (ly < minHairlineY) {
            const lift = minHairlineY - ly;
            ly += lift * frontFactor;
            // Tuck gently inward along forehead slope so hair sits flush with zero visor overhang
            lz -= lift * frontFactor * 0.18;
          }
        }
        cPos.setXYZ(i, lx, ly, lz);
      }
      crownGeo.computeVertexNormals();
      const crown = new THREE.Mesh(crownGeo, hairMat);
      crown.castShadow = !isSoftwareGl;
      headGroup.add(crown);

      // Airy cute forehead wisps stopping cleanly ABOVE eyebrows so brows & eyes are 100% open!
      const fringeSpecs = isExecutiveLook
        ? [
            { fx: -0.136, drop: 0.128, w: 0.014, curl: -0.01 },
            { fx: -0.088, drop: 0.142, w: 0.011, curl: -0.005 },
            { fx: -0.042, drop: 0.148, w: 0.01, curl: -0.002 },
            { fx: 0.014, drop: 0.15, w: 0.01, curl: 0.003 },
            { fx: 0.064, drop: 0.144, w: 0.011, curl: 0.006 },
            { fx: 0.122, drop: 0.13, w: 0.014, curl: 0.01 },
          ]
        : [
            { fx: -0.118, drop: 0.136, w: 0.014, curl: -0.012 },
            { fx: -0.062, drop: 0.152, w: 0.011, curl: -0.008 },
            { fx: 0.028, drop: 0.152, w: 0.012, curl: 0.012 },
            { fx: 0.095, drop: 0.138, w: 0.014, curl: 0.016 },
          ];
      fringeSpecs.forEach(({ fx, drop, w, curl }) => {
        const fCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(fx * 0.72, 0.272, 0.088),
          new THREE.Vector3(fx * 0.92, 0.214, 0.194),
          new THREE.Vector3(fx + curl * 0.5, drop + 0.024, 0.222),
          new THREE.Vector3(fx + curl, drop, 0.214),
        ]);
        const strand = new THREE.Mesh(
          createTaperedTubeGeometry(
            fCurve,
            24,
            10,
            (t) => w * (1 - t * 0.78) * (0.85 + 0.22 * Math.sin(t * Math.PI)),
            1.28,
            0.34
          ),
          hairMat
        );
        strand.castShadow = !isSoftwareGl;
        headGroup.add(strand);
      });

      if (isExecutiveLook) {
        // Sleek cheek-framing hime locks positioned cleanly OUTSIDE her eyes, tracing her V-jawline
        [-1, 1].forEach((side) => {
          const frameCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.184, 0.172, 0.154),
            new THREE.Vector3(side * 0.218, 0.032, 0.134),
            new THREE.Vector3(side * 0.204, -0.095, 0.114),
            new THREE.Vector3(side * 0.178, -0.19, 0.102),
            new THREE.Vector3(side * 0.156, -0.248, 0.094),
          ]);
          headGroup.add(
            new THREE.Mesh(
              createTaperedTubeGeometry(frameCurve, 26, 10, (t) => 0.023 * (1 - t * 0.78), 1.12, 0.46),
              hairMat
            )
          );
        });
      }

      // Side-part sweeping forehead fringe routed cleanly over high forehead & OUTSIDE the right eye!
      const frontSweepR = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.078, 0.268, 0.106),
        new THREE.Vector3(0.055, 0.238, 0.2),
        new THREE.Vector3(0.192, 0.16, 0.196),
        new THREE.Vector3(0.244, 0.022, 0.146),
        new THREE.Vector3(0.248, -0.155, 0.082),
        new THREE.Vector3(0.232, -0.27, 0.045),
      ]);
      const bangR = new THREE.Mesh(
        createTaperedTubeGeometry(frontSweepR, 34, 14, (t) => 0.026 + Math.sin(t * Math.PI) * 0.032, 1.12, 0.68),
        hairMat
      );
      bangR.castShadow = !isSoftwareGl;
      headGroup.add(bangR);

      // Secondary airy silk bang layer sweeping neatly behind brow line & around temple
      const frontSweepR2 = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, 0.262, 0.132),
        new THREE.Vector3(0.095, 0.224, 0.21),
        new THREE.Vector3(0.206, 0.142, 0.184),
        new THREE.Vector3(0.242, -0.02, 0.138),
      ]);
      headGroup.add(
        new THREE.Mesh(
          createTaperedTubeGeometry(frontSweepR2, 26, 12, (t) => 0.013 + Math.sin(t * Math.PI) * 0.022, 1.15, 0.6),
          hairMat
        )
      );

      // Left parted volume sweep framing left temple & cheek cleanly outside the left eye
      const frontSweepL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.075, 0.266, 0.106),
        new THREE.Vector3(-0.188, 0.194, 0.178),
        new THREE.Vector3(-0.244, 0.052, 0.138),
        new THREE.Vector3(-0.248, -0.115, 0.088),
        new THREE.Vector3(-0.23, -0.255, 0.048),
      ]);
      headGroup.add(
        new THREE.Mesh(
          createTaperedTubeGeometry(frontSweepL, 30, 14, (t) => 0.025 + Math.sin(t * Math.PI) * 0.031, 1.08, 0.68),
          hairMat
        )
      );

      // Soft side-cheek wispy tendrils framing face delicately outside eyes
      [-1, 1].forEach((side) => {
        const wispCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.188, 0.162, 0.158),
          new THREE.Vector3(side * 0.226, 0.025, 0.148),
          new THREE.Vector3(side * 0.214, -0.115, 0.125),
          new THREE.Vector3(side * 0.224, isLongHair ? -0.35 : -0.24, 0.088),
          new THREE.Vector3(side * 0.208, isLongHair ? -0.46 : -0.31, 0.06),
        ]);
        hairBackGroup.add(
          new THREE.Mesh(
            createTaperedTubeGeometry(wispCurve, 26, 10, (t) => 0.022 * (1 - t * 0.72), 1.0, 0.75),
            hairMat
          )
        );
      });

      // Layered wavy locks with gracefully tapered glossy curls (bob vs long waves)
      const strandCount = isLongHair ? 6 : 5;
      [-1, 1].forEach((side) => {
        for (let strandIdx = 0; strandIdx < strandCount; strandIdx++) {
          const zShift = -0.015 - strandIdx * 0.048;
          const xBase = side * (0.246 - strandIdx * 0.02);
          const pts = isLongHair
            ? [
                new THREE.Vector3(xBase * 0.86, 0.16, zShift),
                new THREE.Vector3(xBase * 1.14, -0.01, zShift + 0.022),
                new THREE.Vector3(xBase * 0.98, -0.19, zShift - 0.018),
                new THREE.Vector3(xBase * 1.15, -0.37, zShift + 0.028),
                new THREE.Vector3(xBase * 0.98, -0.54, zShift + 0.008),
                new THREE.Vector3(xBase * 1.07, -0.7, zShift - 0.02),
              ]
            : [
                new THREE.Vector3(xBase * 0.86, 0.155, zShift),
                new THREE.Vector3(xBase * 1.14, 0.0, zShift + 0.02),
                new THREE.Vector3(xBase * 0.99, -0.145, zShift - 0.018),
                new THREE.Vector3(xBase * 1.18, -0.275, zShift + 0.025),
                new THREE.Vector3(xBase * 0.92, -0.385, zShift - 0.01),
              ];
          const waveCurve = new THREE.CatmullRomCurve3(pts);
          const baseRadius = 0.064 - strandIdx * 0.0045;
          const waveMesh = new THREE.Mesh(
            createTaperedTubeGeometry(
              waveCurve,
              32,
              12,
              (t) => baseRadius * (0.85 + 0.25 * Math.sin(t * Math.PI * 0.88)) * (t > 0.72 ? 1 - (t - 0.72) * 2.1 : 1),
              1.06,
              0.88
            ),
            hairMat
          );
          waveMesh.castShadow = !isSoftwareGl;
          hairBackGroup.add(waveMesh);
        }
      });

      // Full sculpted back drape mass
      const backHeight = isLongHair ? 0.82 : 0.44;
      const backHair = new THREE.Mesh(
        new THREE.CylinderGeometry(
          0.242,
          isLongHair ? 0.325 : 0.3,
          backHeight,
          32,
          1,
          false,
          Math.PI * 0.54,
          Math.PI * 0.92
        ),
        hairMat
      );
      backHair.position.set(0, isLongHair ? -0.3 : -0.11, -0.065);
      backHair.castShadow = !isSoftwareGl;
      hairBackGroup.add(backHair);

      const backCurlRoll = new THREE.Mesh(
        new THREE.TorusGeometry(isLongHair ? 0.22 : 0.215, 0.058, 14, 28, Math.PI * 1.18),
        hairMat
      );
      backCurlRoll.rotation.x = Math.PI / 2;
      backCurlRoll.rotation.z = Math.PI * 0.91;
      backCurlRoll.position.set(0, isLongHair ? -0.68 : -0.315, -0.072);
      hairBackGroup.add(backCurlRoll);
    } else {
      const crown = new THREE.Mesh(
        new THREE.SphereGeometry(0.275, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hairMat
      );
      crown.position.set(0, 0.06, -0.025);
      crown.rotation.x = -0.28;
      headGroup.add(crown);

      const frontCrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.13), hairMat);
      frontCrest.position.set(0, 0.24, 0.1);
      frontCrest.rotation.x = -0.25;
      headGroup.add(frontCrest);
    }

    // Bespoke delicate round wire-rim glasses for Professor & Casual looks (+ STEM male tutors)
    if (palette.hasGlasses) {
      const gColor = palette.glassesColor ?? 0xdbe2ea;
      const frameMat = new THREE.MeshPhysicalMaterial({
        color: gColor,
        metalness: palette.glassesStyle === 'round-silver' ? 0.94 : 0.65,
        roughness: palette.glassesStyle === 'round-silver' ? 0.16 : 0.28,
        clearcoat: 0.7,
      });
      const lensMat = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        roughness: 0.03,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.08,
        depthWrite: false,
      });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.0038, 12, 36), frameMat);
        rim.position.set(side * 0.09, 0.016, 0.268);
        headGroup.add(rim);

        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.07, 28), lensMat);
        lens.position.set(side * 0.09, 0.016, 0.266);
        headGroup.add(lens);

        // Slender temple arm reaching gracefully back to ears
        const templeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.158, 0.02, 0.26),
          new THREE.Vector3(side * 0.228, 0.016, 0.12),
          new THREE.Vector3(side * 0.238, -0.005, -0.015),
        ]);
        headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(templeCurve, 12, 0.003, 6, false), frameMat));
      });
      const bridgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.024, 0.02, 0.266),
        new THREE.Vector3(0, 0.032, 0.272),
        new THREE.Vector3(0.024, 0.02, 0.266),
      ]);
      headGroup.add(new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 10, 0.0032, 6, false), frameMat));
    } else if (palette.motif === 'code' || palette.motif === 'physics' || palette.motif === 'math') {
      const frameMat = new THREE.MeshStandardMaterial({
        color: palette.motif === 'code' ? 0x22d3ee : 0x0f172a,
        emissive: palette.motif === 'code' ? 0x22d3ee : 0x000000,
        emissiveIntensity: palette.motif === 'code' ? 0.45 : 0,
        metalness: 0.85,
        roughness: 0.15,
      });
      [-1, 1].forEach((side) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.007, 10, 24), frameMat);
        rim.position.set(side * 0.088, 0.018, 0.258);
        headGroup.add(rim);
      });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.008, 0.009), frameMat);
      bridge.position.set(0, 0.022, 0.26);
      headGroup.add(bridge);
    }

    // =====================================================
    // SHARP EDITORIAL ALMOND EYES (Recessed Sockets, Sleek Cat-Wing Eyeliner,
    // Crisp Iris Fibers, Layered Softbox Catchlights & Sculpted Arched Brows)
    // =====================================================
    const scleraMat = new THREE.MeshPhysicalMaterial({
      map: scleraTexture,
      roughness: 0.14,
      clearcoat: 0.72,
      clearcoatRoughness: 0.12,
    });
    const irisMat = new THREE.MeshPhysicalMaterial({
      map: irisTexture,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });
    const corneaMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.015,
      metalness: 0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.01,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const lashMat = new THREE.MeshStandardMaterial({
      color: 0x0e0708,
      roughness: 0.28,
    });
    const lowerLashMat = new THREE.MeshStandardMaterial({
      color: 0x2c1615,
      roughness: 0.48,
      transparent: true,
      opacity: 0.78,
    });
    const creaseMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(palette.skin).multiplyScalar(0.66),
      roughness: 0.72,
      transparent: true,
      opacity: 0.68,
    });
    const tearDuctMat = new THREE.MeshStandardMaterial({
      color: 0xe6969a,
      roughness: 0.3,
    });
    const lidMat = new THREE.MeshPhysicalMaterial({
      map: skinTexture,
      roughness: 0.46,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xffd7cc),
      side: THREE.DoubleSide,
    });
    const browMat = new THREE.MeshStandardMaterial({
      color: isExecutiveLook || isCasualLook ? palette.hair : isFemale ? (isYellowLook ? 0x3b2419 : 0x3b1f19) : palette.hair,
      roughness: 0.42,
    });
    const catchlightWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const catchlightSoftMat = new THREE.MeshBasicMaterial({ color: 0xfff3ec, transparent: true, opacity: 0.88 });

    const eyeSockets: THREE.Group[] = [];
    const eyeballRotators: THREE.Group[] = [];
    const upperLids: THREE.Mesh[] = [];
    const lowerLids: THREE.Mesh[] = [];
    const browMeshes: THREE.Mesh[] = [];

    const eyeRadius = isFemale ? 0.061 : 0.041;
    const eyeSpreadX = isFemale ? 0.088 : 0.083;
    const eyePosY = isFemale ? 0.016 : 0.02;
    const eyePosZ = 0.194;

    [-1, 1].forEach((side) => {
      const socket = new THREE.Group();
      socket.position.set(side * eyeSpreadX, eyePosY, eyePosZ);
      socket.rotation.y = side * 0.14; // Follows sculpted cheek plane gently
      socket.rotation.z = side * (isFemale ? 0.032 : 0.015); // Soft friendly sweet eye slant
      headGroup.add(socket);
      eyeSockets.push(socket);

      const eyeball = new THREE.Group();
      eyeball.rotation.order = 'YXZ';
      socket.add(eyeball);
      eyeballRotators.push(eyeball);

      // Brighter, cuter expressive almond-round sclera
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(eyeRadius, 34, 28), scleraMat);
      sclera.scale.set(1.16, 0.96, 0.78);
      eyeball.add(sclera);

      // Larger jewel-like luminous iris catching the camera gaze cleanly
      const irisMesh = new THREE.Mesh(new THREE.CircleGeometry(eyeRadius * 0.69, 48), irisMat);
      irisMesh.scale.set(0.98, 1.02, 1.0);
      irisMesh.position.z = eyeRadius * 0.786;
      eyeball.add(irisMesh);

      // Glossy crystal cornea clearcoat bulge catching real studio specular light
      const corneaDome = new THREE.Mesh(
        new THREE.SphereGeometry(eyeRadius * 1.028, 30, 24),
        corneaMat
      );
      corneaDome.scale.set(1.16, 0.96, 0.81);
      eyeball.add(corneaDome);

      // Sparkling Pixar-cute multi-catchlights (round starlight + soft secondary sparkle + tiny rim dot)
      const catchMain = new THREE.Mesh(
        new THREE.CircleGeometry(eyeRadius * 0.19, 20),
        catchlightWhiteMat
      );
      catchMain.position.set(-eyeRadius * 0.22, eyeRadius * 0.22, eyeRadius * 0.816);
      eyeball.add(catchMain);

      const catchSub = new THREE.Mesh(
        new THREE.CircleGeometry(eyeRadius * 0.088, 16),
        catchlightWhiteMat
      );
      catchSub.position.set(eyeRadius * 0.26, -eyeRadius * 0.18, eyeRadius * 0.816);
      eyeball.add(catchSub);

      const catchTiny = new THREE.Mesh(
        new THREE.CircleGeometry(eyeRadius * 0.048, 12),
        catchlightSoftMat
      );
      catchTiny.position.set(-eyeRadius * 0.02, eyeRadius * 0.34, eyeRadius * 0.814);
      eyeball.add(catchTiny);

      // Crisp inner tear-duct canthus point & sharp double-eyelid fold
      if (isFemale) {
        const tearDuct = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 10), tearDuctMat);
        tearDuct.scale.set(1.4, 0.62, 0.5);
        tearDuct.position.set(-side * eyeRadius * 1.15, -eyeRadius * 0.14, eyeRadius * 0.3);
        socket.add(tearDuct);

        // Razor-crisp upper eyelid double-fold crease shadow arc
        const creaseCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-side * eyeRadius * 1.02, eyeRadius * 0.34, eyeRadius * 0.32),
          new THREE.Vector3(-side * eyeRadius * 0.08, eyeRadius * 0.72, eyeRadius * 0.45),
          new THREE.Vector3(side * eyeRadius * 1.05, eyeRadius * 0.4, eyeRadius * 0.26),
        ]);
        const crease = new THREE.Mesh(
          createTaperedTubeGeometry(creaseCurve, 26, 6, (t) => 0.0019 * Math.sin(t * Math.PI), 1.1, 0.4),
          creaseMat
        );
        socket.add(crease);

        // Crisp subtle lower lashline emphasizing sharp upturned outer corner
        const lowCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-side * eyeRadius * 0.72, -eyeRadius * 0.42, eyeRadius * 0.48),
          new THREE.Vector3(side * eyeRadius * 0.22, -eyeRadius * 0.46, eyeRadius * 0.53),
          new THREE.Vector3(side * eyeRadius * 1.1, -eyeRadius * 0.18, eyeRadius * 0.32),
        ]);
        const lowerLash = new THREE.Mesh(
          createTaperedTubeGeometry(lowCurve, 22, 6, (t) => 0.0014 + t * 0.0021, 1.0, 0.48),
          lowerLashMat
        );
        socket.add(lowerLash);
      }

      // Smooth Upper Eyelid Shell hugged tightly to cute almond-round eye curve
      const upperLid = new THREE.Mesh(
        new THREE.SphereGeometry(eyeRadius * 1.105, 34, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
        lidMat
      );
      upperLid.scale.set(1.168, 0.975, 0.815);
      upperLid.rotation.x = -Math.PI * 0.55;
      socket.add(upperLid);
      upperLids.push(upperLid);

      // Sleek razor-sharp winged eyeliner ribbon hugging upper lid rim
      const lashGroup = new THREE.Group();
      upperLid.add(lashGroup);

      const upperLashCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * eyeRadius * 1.08, 0.0, eyeRadius * 0.26),
        new THREE.Vector3(-side * eyeRadius * 0.5, 0.0, eyeRadius * 0.92),
        new THREE.Vector3(side * eyeRadius * 0.14, 0.0, eyeRadius * 1.01),
        new THREE.Vector3(side * eyeRadius * 0.78, 0.0, eyeRadius * 0.74),
        new THREE.Vector3(side * eyeRadius * 1.32, 0.0, eyeRadius * 0.22),
      ]);
      const upperLashRibbon = new THREE.Mesh(
        createTaperedTubeGeometry(
          upperLashCurve,
          30,
          10,
          (t) =>
            isFemale
              ? 0.0032 + Math.pow(Math.sin(t * Math.PI * 0.92), 0.72) * 0.0064 + (t > 0.7 ? (t - 0.7) * 0.006 : 0)
              : 0.0032 + Math.sin(t * Math.PI) * 0.0028,
          1.35,
          0.62
        ),
        lashMat
      );
      upperLashRibbon.rotation.x = -Math.PI / 2;
      upperLashRibbon.position.y = 0.0015;
      lashGroup.add(upperLashRibbon);

      if (isFemale) {
        // Sleek knife-tapered winged outer lash flicks
        [0, 1, 2].forEach((tipIdx) => {
          const baseX = side * eyeRadius * (1.14 - tipIdx * 0.1);
          const baseZ = eyeRadius * (0.4 + tipIdx * 0.16);
          const len = 0.036 - tipIdx * 0.007;
          const flickCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(baseX, 0.0, baseZ),
            new THREE.Vector3(baseX + side * len * 0.58, 0.006, baseZ + len * 0.08),
            new THREE.Vector3(baseX + side * len * 1.12, 0.016, baseZ - len * 0.2),
          ]);
          const flick = new THREE.Mesh(
            createTaperedTubeGeometry(flickCurve, 14, 6, (t) => 0.0044 * Math.pow(1 - t, 1.35), 1.0, 0.5),
            lashMat
          );
          flick.rotation.x = -Math.PI / 2;
          lashGroup.add(flick);
        });
      }

      // Smooth Lower Eyelid Shell (used during smiling squint & blinking)
      const lowerLid = new THREE.Mesh(
        new THREE.SphereGeometry(
          eyeRadius * 1.09,
          30,
          14,
          0,
          Math.PI * 2,
          Math.PI * 0.52,
          Math.PI * 0.48
        ),
        lidMat
      );
      lowerLid.scale.set(1.165, 0.96, 0.795);
      lowerLid.rotation.x = Math.PI * 0.44;
      socket.add(lowerLid);
      lowerLids.push(lowerLid);

      // Soft, friendly, clean arched eyebrows (cute yet well-structured)
      const browCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-side * 0.048, -0.004, 0.006),
        new THREE.Vector3(-side * 0.012, 0.006, 0.014),
        new THREE.Vector3(side * 0.024, 0.012, 0.009),
        new THREE.Vector3(side * 0.055, -0.004, -0.012),
      ]);
      const browMesh = new THREE.Mesh(
        createTaperedTubeGeometry(
          browCurve,
          26,
          8,
          (t) =>
            isFemale
              ? 0.0068 * (1 - Math.pow(t, 1.35) * 0.65) * Math.min(1, t * 5.2 + 0.52)
              : 0.0105 * (1 - t * 0.35),
          1.25,
          0.46
        ),
        browMat
      );
      browMesh.position.set(side * eyeSpreadX, eyePosY + eyeRadius + 0.025, eyePosZ + 0.036);
      browMesh.rotation.y = side * 0.14;
      headGroup.add(browMesh);
      browMeshes.push(browMesh);
    });

    // Sculpted Continuous Straight Nasal Bridge & Refined Alar Wings (zero ball-nose look!)
    const noseGroup = new THREE.Group();
    noseGroup.position.set(0, -0.022, 0.228);
    headGroup.add(noseGroup);

    const noseMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(palette.skin).lerp(new THREE.Color(0xf4a49c), isFemale ? 0.12 : 0.04),
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.36,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xffccc2),
    });
    const noseMesh = new THREE.Mesh(createSculptedNoseGeometry(isFemale), noseMat);
    noseMesh.castShadow = !isSoftwareGl;
    noseMesh.receiveShadow = !isSoftwareGl;
    noseGroup.add(noseMesh);

    if (isFemale) {
      // Crisp tiny angled teardrop nostril recesses tucked cleanly underneath the tip
      const nostrilMat = new THREE.MeshBasicMaterial({
        color: 0x6e3a34,
        transparent: true,
        opacity: 0.46,
      });
      [-1, 1].forEach((side) => {
        const n = new THREE.Mesh(new THREE.SphereGeometry(0.0044, 10, 8), nostrilMat);
        n.scale.set(1.45, 0.48, 0.9);
        n.position.set(side * 0.008, -0.0195, 0.013);
        n.rotation.z = side * -0.35;
        n.rotation.x = 0.28;
        noseGroup.add(n);
      });
    }

    // =====================================================
    // SCULPTED SHARP CUPID'S-BOW LIPS & CURVED TEETH ARCH
    // =====================================================
    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, -0.114, 0.22);
    headGroup.add(mouthGroup);

    const mouthCavity = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0x3b0814 })
    );
    mouthCavity.scale.set(1.24, 0.22, 0.55);
    mouthCavity.position.z = -0.006;
    mouthGroup.add(mouthCavity);

    // Smooth curved dental arch strip (replaces boxy cube teeth)
    const teethMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 0.009, 24, 1, true, -0.78, 1.56),
      new THREE.MeshStandardMaterial({
        color: 0xfffdfd,
        roughness: 0.14,
        side: THREE.DoubleSide,
      })
    );
    teethMesh.position.set(0, 0.0045, -0.0185);
    mouthGroup.add(teethMesh);

    const tongueMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xe36b7c, roughness: 0.4 })
    );
    tongueMesh.scale.set(1.16, 0.52, 0.86);
    tongueMesh.position.set(0, -0.009, 0.001);
    mouthGroup.add(tongueMesh);

    // Sweet softly smiling Cupid's-bow upper lip with crisp dual peaks & gently upturned corners
    const upperLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.044, 0.0052, -0.009),
      new THREE.Vector3(-0.022, 0.0052, 0.007),
      new THREE.Vector3(-0.0085, 0.0098, 0.0138),
      new THREE.Vector3(0.0, 0.0052, 0.0148),
      new THREE.Vector3(0.0085, 0.0098, 0.0138),
      new THREE.Vector3(0.022, 0.0052, 0.007),
      new THREE.Vector3(0.044, 0.0052, -0.009),
    ]);
    const upperLip = new THREE.Mesh(
      createTaperedTubeGeometry(
        upperLipCurve,
        36,
        12,
        (t) => 0.002 + Math.pow(Math.sin(t * Math.PI), 0.78) * 0.0068,
        1.08,
        0.8
      ),
      lipUpperMat
    );
    mouthGroup.add(upperLip);

    // Plump glossy rosy lower lip cushion tapering into sweet smiling corners
    const lowerLipCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.041, 0.0046, -0.008),
      new THREE.Vector3(-0.018, -0.0068, 0.0115),
      new THREE.Vector3(0.0, -0.0102, 0.0145),
      new THREE.Vector3(0.018, -0.0068, 0.0115),
      new THREE.Vector3(0.041, 0.0046, -0.008),
    ]);
    const lowerLip = new THREE.Mesh(
      createTaperedTubeGeometry(
        lowerLipCurve,
        32,
        12,
        (t) => 0.0018 + Math.pow(Math.sin(t * Math.PI), 0.8) * 0.0086,
        1.1,
        0.86
      ),
      lipMat
    );
    mouthGroup.add(lowerLip);

    // Cute soft smile-corner dimple tucks grounding her lips gently into her cheeks
    const cornerMat = new THREE.MeshBasicMaterial({
      color: 0x8a4648,
      transparent: true,
      opacity: 0.3,
    });
    [-1, 1].forEach((side) => {
      const dimple = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 8, 8), cornerMat);
      dimple.scale.set(1.4, 0.65, 0.5);
      dimple.position.set(side * 0.043, 0.0052, -0.0075);
      mouthGroup.add(dimple);
    });

    // =====================================================
    // Interaction & Expressive Animation Loop (LOCKED camera — only character animates!)
    // =====================================================
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointer.x = THREE.MathUtils.clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointer.y = THREE.MathUtils.clamp(-(((e.clientY - rect.top) / rect.height) * 2 - 1), -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 100);
        const h = Math.max(entry.contentRect.height, 100);
        currentAspect = w / h;
        camera.aspect = currentAspect;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      }
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let nextBlinkAt = 1.4;
    let blinkProgress = 0;
    let doubleBlinkQueued = false;
    let lastBlinkTrigger = stateRef.current.blinkTrigger;
    let smoothMouth = 0;
    let smoothCameraZ = initialZ;
    let smoothLookY = computeCameraLookY(currentAspect);
    let smoothWink = 0;
    let prevHeadY = 0;
    let prevHeadZ = 0;
    let saccadeX = 0;
    let saccadeY = 0;
    let nextSaccadeAt = 1.8;
    const _camLocal = new THREE.Vector3();

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      const s = stateRef.current;
      const energy = Math.max(0.5, Math.min(1.8, s.emotionLevel));
      const expr = s.isThinking && s.expression === 'neutral' ? 'thinking' : s.expression;

      if (s.blinkTrigger !== lastBlinkTrigger) {
        lastBlinkTrigger = s.blinkTrigger;
        blinkProgress = 0.01;
      }

      const targetZ = computeCameraTargetZ(s.cameraAngle, currentAspect);
      const targetLookY = computeCameraLookY(currentAspect);
      smoothCameraZ = THREE.MathUtils.damp(smoothCameraZ, targetZ, 5, dt);
      smoothLookY = THREE.MathUtils.damp(smoothLookY, targetLookY, 5, dt);
      camera.position.set(0, 1.22, smoothCameraZ);
      camera.lookAt(0, smoothLookY, 0);

      // Animate live 3D atmosphere particles (Snow, Space Stars, Rain, Petals, Sparks, Fireflies)
      if (envPoints) {
        const posAttr = envPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const i3 = i * 3;
          const phase = pPhases[i];
          if (envKey === 'winter-snow') {
            arr[i3] += (pVelocities[i3] + Math.sin(elapsed * 0.9 + phase) * 0.22) * dt;
            arr[i3 + 1] += pVelocities[i3 + 1] * dt;
            arr[i3 + 2] += Math.cos(elapsed * 0.7 + phase) * 0.06 * dt;
            if (arr[i3 + 1] < -0.9) {
              arr[i3 + 1] = 4.2;
              arr[i3] = (Math.random() - 0.5) * 7.0;
            }
          } else if (envKey === 'cosmic-focus' || envKey === 'black-cosmos') {
            arr[i3] += pVelocities[i3] * dt;
            arr[i3 + 1] += pVelocities[i3 + 1] * dt;
            if (arr[i3] < -7.2) arr[i3] = 7.2;
          } else if (envKey === 'motivator-mode' || envKey === 'neon-gamer' || envKey === 'lovey-dovey') {
            arr[i3] += (pVelocities[i3] + Math.sin(elapsed * 1.1 + phase) * 0.14) * dt;
            arr[i3 + 1] += pVelocities[i3 + 1] * dt;
            if (arr[i3 + 1] > 3.6) {
              arr[i3 + 1] = -0.8;
              arr[i3] = (Math.random() - 0.5) * 5.8;
            }
          } else if (envKey === 'soft-pookie') {
            arr[i3] += (pVelocities[i3] + Math.sin(elapsed * 0.8 + phase) * 0.18) * dt;
            arr[i3 + 1] += pVelocities[i3 + 1] * dt;
            if (arr[i3 + 1] < -0.9) {
              arr[i3 + 1] = 3.6;
              arr[i3] = (Math.random() - 0.5) * 6.0;
            }
          } else {
            arr[i3] += Math.sin(elapsed * 0.65 + phase) * 0.08 * dt;
            arr[i3 + 1] += Math.cos(elapsed * 0.5 + phase) * 0.06 * dt + pVelocities[i3 + 1] * dt;
            if (arr[i3 + 1] > 3.8) arr[i3 + 1] = -0.6;
          }
        }
        posAttr.needsUpdate = true;
      }

      if (envRainLines) {
        const rainAttr = envRainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = rainAttr.array as Float32Array;
        for (let i = 0; i < particleCount; i++) {
          const i6 = i * 6;
          const vx = pVelocities[i * 3];
          const vy = pVelocities[i * 3 + 1];
          const len = pVelocities[i * 3 + 2];
          arr[i6] += vx * dt;
          arr[i6 + 1] += vy * dt;
          if (arr[i6 + 1] < -1.0) {
            arr[i6] = (Math.random() - 0.5) * 6.5;
            arr[i6 + 1] = 4.2 + Math.random() * 0.6;
          }
          arr[i6 + 3] = arr[i6] - len * 0.22;
          arr[i6 + 4] = arr[i6 + 1] + len;
        }
        rainAttr.needsUpdate = true;
      }

      if (envShootingStar) {
        if (!meteorActive && elapsed >= meteorTimer) {
          meteorActive = true;
          meteorLife = 0;
          meteorMaxLife = 0.55 + Math.random() * 0.4;
          meteorPos.set(3.2 + Math.random() * 1.5, 2.1 + Math.random() * 1.4, -4.5 - Math.random() * 2.5);
          meteorVel.set(-7.5 - Math.random() * 3.0, -(2.4 + Math.random() * 1.6), 0);
        }
        const mMat = envShootingStar.material as THREE.LineBasicMaterial;
        if (meteorActive) {
          meteorLife += dt;
          meteorPos.addScaledVector(meteorVel, dt);
          const mAttr = envShootingStar.geometry.getAttribute('position') as THREE.BufferAttribute;
          mAttr.setXYZ(0, meteorPos.x, meteorPos.y, meteorPos.z);
          mAttr.setXYZ(1, meteorPos.x - meteorVel.x * 0.14, meteorPos.y - meteorVel.y * 0.14, meteorPos.z);
          mAttr.needsUpdate = true;
          const t = meteorLife / meteorMaxLife;
          mMat.opacity = Math.sin(Math.min(1, t) * Math.PI) * 0.92;
          if (meteorLife >= meteorMaxLife) {
            meteorActive = false;
            mMat.opacity = 0;
            meteorTimer = elapsed + 2.6 + Math.random() * 4.0;
          }
        }
      }

      if (envGridHelper) {
        envGridHelper.position.z = -0.5 + ((elapsed * 0.45) % 0.5);
      }

      // Organic breathing, chest expansion & subtle weight shift
      const breathWave = Math.sin(elapsed * 1.9);
      bodyGroup.position.y = breathWave * 0.011;
      bodyGroup.position.x = Math.sin(elapsed * 0.65) * 0.008;
      bodyGroup.rotation.z = Math.sin(elapsed * 0.65) * 0.008;
      bodyGroup.scale.set(1 + breathWave * 0.005, 1 + breathWave * 0.008, 1 + breathWave * 0.006);

      // Subtle speaking / thinking ambient halo & rim pulse behind her shoulders
      const haloIntensity = s.isSpeaking
        ? 0.34 + Math.min(0.45, smoothMouth * 0.42)
        : s.isThinking
        ? 0.28 + Math.sin(elapsed * 3.2) * 0.1
        : 0.18 + Math.sin(elapsed * 1.1) * 0.04;
      haloMat.opacity = THREE.MathUtils.damp(haloMat.opacity, haloIntensity, 6, dt);
      const haloScale = s.isSpeaking ? 1.03 + smoothMouth * 0.06 : 1 + Math.sin(elapsed * 1.1) * 0.018;
      speakingHalo.scale.set(haloScale, haloScale, 1);
      speakingHaloOuter.scale.set(1 + Math.sin(elapsed * 0.7) * 0.025, 1 + Math.sin(elapsed * 0.7) * 0.025, 1);
      beautyLight.intensity = THREE.MathUtils.damp(
        beautyLight.intensity,
        s.isSpeaking ? 1.18 + smoothMouth * 0.25 : 1.0,
        8,
        dt
      );

      // Expressive subtle head poise facing warmly toward the camera person
      const headLookOffsetY =
        expr === 'thinking' ? -0.09 : expr === 'smug' ? 0.07 : expr === 'pout' ? -0.07 : expr === 'shy' ? 0.05 : 0;
      const headLookOffsetX =
        expr === 'thinking' ? -0.04 : expr === 'surprised' ? -0.025 : expr === 'shy' ? 0.035 : 0;
      const targetHeadY = pointer.x * 0.055 + headLookOffsetY + Math.sin(elapsed * 0.55) * 0.018;
      const targetHeadX =
        -pointer.y * 0.03 +
        headLookOffsetX +
        (s.isSpeaking ? Math.sin(elapsed * 4.6) * 0.032 * energy + smoothMouth * 0.02 : Math.sin(elapsed * 0.9) * 0.01);
      const targetHeadZ =
        expr === 'wink'
          ? 0.088
          : expr === 'shy'
          ? -0.085
          : expr === 'smug'
          ? 0.055
          : expr === 'thinking'
          ? -0.075
          : expr === 'pout'
          ? 0.065
          : s.isListening
          ? 0.058
          : Math.sin(elapsed * 1.05) * 0.026;

      headGroup.rotation.y = THREE.MathUtils.damp(headGroup.rotation.y, targetHeadY, 6, dt);
      headGroup.rotation.x = THREE.MathUtils.damp(headGroup.rotation.x, targetHeadX, 6, dt);
      headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, targetHeadZ, 5, dt);

      const headVelY = (headGroup.rotation.y - prevHeadY) / Math.max(dt, 0.008);
      const headVelZ = (headGroup.rotation.z - prevHeadZ) / Math.max(dt, 0.008);
      prevHeadY = headGroup.rotation.y;
      prevHeadZ = headGroup.rotation.z;

      // Velocity-reactive silky hair secondary inertia sway
      hairBackGroup.rotation.z = THREE.MathUtils.damp(
        hairBackGroup.rotation.z,
        -headGroup.rotation.z * 0.36 - headVelY * 0.055 + Math.sin(elapsed * 1.35) * 0.012,
        6,
        dt
      );
      hairBackGroup.rotation.x = THREE.MathUtils.damp(
        hairBackGroup.rotation.x,
        Math.abs(headVelY) * 0.03 + Math.sin(elapsed * 1.8) * 0.008,
        6,
        dt
      );

      // Gentle earring swing reacting to head tilt and motion
      for (let eIdx = 0; eIdx < earringPivots.length; eIdx++) {
        const pivot = earringPivots[eIdx];
        pivot.rotation.z = THREE.MathUtils.damp(
          pivot.rotation.z,
          -headGroup.rotation.z * 0.85 - headVelZ * 0.06 - headVelY * 0.04,
          7,
          dt
        );
      }

      // Ultra-subtle living micro-saccades while keeping warm direct eye contact with the camera
      if (elapsed >= nextSaccadeAt) {
        saccadeX = (Math.random() - 0.5) * 0.018;
        saccadeY = (Math.random() - 0.5) * 0.012;
        nextSaccadeAt = elapsed + 2.4 + Math.random() * 2.8;
      }

      // True 3D camera-lens gaze tracking: updates matrices & locks BOTH eyes directly onto camera.position
      headGroup.updateWorldMatrix(true, true);
      eyeballRotators.forEach((eye, idx) => {
        const socket = eyeSockets[idx];
        socket.worldToLocal(_camLocal.copy(camera.position));
        const camYaw = THREE.MathUtils.clamp(Math.atan2(_camLocal.x, Math.max(_camLocal.z, 0.001)), -0.36, 0.36);
        const distXZ = Math.hypot(_camLocal.x, _camLocal.z);
        const camPitch = THREE.MathUtils.clamp(-Math.atan2(_camLocal.y, Math.max(distXZ, 0.001)), -0.26, 0.26);

        const exprOffsetY = expr === 'thinking' ? 0.09 : expr === 'pout' ? -0.05 : 0;
        const exprOffsetX = expr === 'thinking' ? -0.06 : expr === 'shy' ? 0.035 : 0;
        eye.rotation.y = THREE.MathUtils.damp(eye.rotation.y, camYaw + exprOffsetY + saccadeX, 12, dt);
        eye.rotation.x = THREE.MathUtils.damp(eye.rotation.x, camPitch + exprOffsetX + saccadeY, 12, dt);
      });

      // Natural auto-blinking with occasional double blink
      if (elapsed >= nextBlinkAt && blinkProgress === 0) {
        blinkProgress = 0.001;
        doubleBlinkQueued = Math.random() < 0.2;
      }
      if (blinkProgress > 0) {
        blinkProgress += dt * 11.8;
        if (blinkProgress >= Math.PI) {
          blinkProgress = 0;
          if (doubleBlinkQueued) {
            doubleBlinkQueued = false;
            nextBlinkAt = elapsed + 0.14;
          } else {
            nextBlinkAt = elapsed + 2.4 + Math.random() * 2.4;
          }
        }
      }

      const blinkWave = blinkProgress > 0 ? Math.sin(blinkProgress) : 0;
      smoothWink = THREE.MathUtils.damp(smoothWink, expr === 'wink' ? 1 : 0, 14, dt);

      const smugSquint = expr === 'smug' ? 0.24 : 0;
      const leftClose = Math.min(1, Math.max(blinkWave, smugSquint));
      const rightClose = Math.min(1, Math.max(blinkWave, smoothWink, smugSquint * 0.8));

      const smileLidLift = expr === 'happy' || expr === 'wink' || expr === 'shy' ? 0.14 : 0;
      const openUpperAngle = expr === 'surprised' ? -Math.PI * 0.65 : -Math.PI * 0.54;
      const closedUpperAngle = 0.2;

      upperLids[0].rotation.x = THREE.MathUtils.lerp(openUpperAngle, closedUpperAngle, leftClose);
      upperLids[1].rotation.x = THREE.MathUtils.lerp(openUpperAngle, closedUpperAngle, rightClose);

      lowerLids[0].rotation.x = THREE.MathUtils.lerp(Math.PI * 0.46 - smileLidLift, -0.04, leftClose);
      lowerLids[1].rotation.x = THREE.MathUtils.lerp(Math.PI * 0.46 - smileLidLift, -0.04, rightClose);

      if (isFemale) {
        const targetBlush = expr === 'shy' ? 0.62 : expr === 'happy' || expr === 'wink' ? 0.44 : expr === 'pout' ? 0.38 : 0.26;
        blushMat.opacity = THREE.MathUtils.damp(blushMat.opacity, targetBlush, 5, dt);
      }

      // Clean, cute, softly arched eyebrows
      const baseBrowY = eyePosY + eyeRadius + 0.025;
      let leftBrowY = baseBrowY;
      let rightBrowY = baseBrowY;
      let leftBrowZ = 0.06;
      let rightBrowZ = -0.06;

      if (expr === 'surprised') {
        leftBrowY += 0.023;
        rightBrowY += 0.023;
        leftBrowZ = 0.14;
        rightBrowZ = -0.14;
      } else if (expr === 'smug') {
        leftBrowY += 0.017;
        rightBrowY -= 0.004;
        leftBrowZ = 0.2;
        rightBrowZ = 0.03;
      } else if (expr === 'thinking') {
        leftBrowY += 0.004;
        rightBrowY += 0.015;
        leftBrowZ = -0.08;
        rightBrowZ = 0.18;
      } else if (expr === 'pout') {
        leftBrowY -= 0.006;
        rightBrowY -= 0.006;
        leftBrowZ = -0.18;
        rightBrowZ = 0.18;
      } else if (expr === 'shy') {
        leftBrowY += 0.012;
        rightBrowY += 0.012;
        leftBrowZ = 0.15;
        rightBrowZ = -0.15;
      } else if (expr === 'focused' || s.personality === 'Strict') {
        leftBrowZ = -0.12;
        rightBrowZ = 0.12;
      } else if (s.isSpeaking || s.isListening || expr === 'happy') {
        leftBrowY += 0.008;
        rightBrowY += 0.008;
      }
      if (expr === 'wink') {
        rightBrowY -= 0.007;
      }

      browMeshes[0].position.y = THREE.MathUtils.damp(browMeshes[0].position.y, leftBrowY, 9, dt);
      browMeshes[1].position.y = THREE.MathUtils.damp(browMeshes[1].position.y, rightBrowY, 9, dt);
      browMeshes[0].rotation.z = THREE.MathUtils.damp(browMeshes[0].rotation.z, leftBrowZ, 9, dt);
      browMeshes[1].rotation.z = THREE.MathUtils.damp(browMeshes[1].rotation.z, rightBrowZ, 9, dt);

      // True audio-driven lip-sync (ZERO fake sine flapping during silence or pauses!)
      const gatedLevel = s.audioLevel > 0.03 ? Math.min(1, s.audioLevel * 1.18) : 0;
      const rawMouthTarget = s.isSpeaking
        ? gatedLevel
        : expr === 'surprised'
        ? 0.68
        : 0;

      // Fast attack on vowels, snappy natural closure on consonants & pauses
      const mouthLambda = rawMouthTarget > smoothMouth ? 28 : 20;
      smoothMouth = THREE.MathUtils.damp(smoothMouth, rawMouthTarget, mouthLambda, dt);
      if (smoothMouth < 0.008) smoothMouth = 0;

      const isPouting = expr === 'pout' && !s.isSpeaking;
      const isSmirk = expr === 'smug' && !s.isSpeaking;
      const isSmiling =
        expr === 'happy' || expr === 'wink' || expr === 'shy' || (!s.isSpeaking && !isPouting && expr !== 'surprised' && expr !== 'thinking');

      // Subtle vowel rounding when mouth opens wide vs warm sweet smile when closed
      const vowelNarrow = smoothMouth > 0.25 ? THREE.MathUtils.lerp(1.0, 0.84, (smoothMouth - 0.25) / 0.75) : 1.0;
      const widthScale =
        expr === 'surprised'
          ? 0.68
          : isPouting
          ? 0.66
          : isSmiling
          ? 1.11 * vowelNarrow
          : isSmirk
          ? 1.04
          : 1.0 * vowelNarrow;

      upperLip.position.y = 0.001 + smoothMouth * 0.0095 + (isPouting ? 0.003 : 0);
      lowerLip.position.y = -0.001 - smoothMouth * 0.025 + (isPouting ? 0.004 : 0);
      upperLip.rotation.z = THREE.MathUtils.damp(upperLip.rotation.z, isSmirk ? -0.14 : 0, 8, dt);
      lowerLip.rotation.z = THREE.MathUtils.damp(lowerLip.rotation.z, isSmirk ? -0.12 : 0, 8, dt);
      upperLip.scale.x = THREE.MathUtils.damp(upperLip.scale.x, widthScale, 14, dt);
      lowerLip.scale.x = THREE.MathUtils.damp(lowerLip.scale.x, widthScale, 14, dt);

      mouthCavity.scale.y = 0.08 + smoothMouth * 1.28;
      mouthCavity.visible = smoothMouth > 0.07;
      teethMesh.visible = smoothMouth > 0.13;
      tongueMesh.visible = smoothMouth > 0.28;

      // Expressive articulated arm & hand poses
      if (armGroups.length === 2 && forearmGroups.length === 2) {
        const speakWave = s.isSpeaking ? Math.sin(elapsed * 3.4) * 0.075 : 0;
        if (expr === 'shy') {
          armGroups[0].rotation.x = THREE.MathUtils.damp(armGroups[0].rotation.x, -0.44, 5, dt);
          armGroups[1].rotation.x = THREE.MathUtils.damp(armGroups[1].rotation.x, -0.44, 5, dt);
          armGroups[0].rotation.z = THREE.MathUtils.damp(armGroups[0].rotation.z, 0.22, 5, dt);
          armGroups[1].rotation.z = THREE.MathUtils.damp(armGroups[1].rotation.z, -0.22, 5, dt);
          forearmGroups[0].rotation.x = THREE.MathUtils.damp(forearmGroups[0].rotation.x, -0.95, 5, dt);
          forearmGroups[1].rotation.x = THREE.MathUtils.damp(forearmGroups[1].rotation.x, -0.95, 5, dt);
          forearmGroups[0].rotation.z = THREE.MathUtils.damp(forearmGroups[0].rotation.z, -0.32, 5, dt);
          forearmGroups[1].rotation.z = THREE.MathUtils.damp(forearmGroups[1].rotation.z, 0.32, 5, dt);
        } else if (expr === 'thinking') {
          armGroups[0].rotation.x = THREE.MathUtils.damp(armGroups[0].rotation.x, -0.08, 5, dt);
          armGroups[0].rotation.z = THREE.MathUtils.damp(armGroups[0].rotation.z, 0.06, 5, dt);
          armGroups[1].rotation.x = THREE.MathUtils.damp(armGroups[1].rotation.x, -0.48, 5, dt);
          armGroups[1].rotation.z = THREE.MathUtils.damp(armGroups[1].rotation.z, -0.22, 5, dt);
          forearmGroups[0].rotation.x = THREE.MathUtils.damp(forearmGroups[0].rotation.x, -0.18, 5, dt);
          forearmGroups[0].rotation.z = THREE.MathUtils.damp(forearmGroups[0].rotation.z, 0, 5, dt);
          forearmGroups[1].rotation.x = THREE.MathUtils.damp(forearmGroups[1].rotation.x, -1.05, 5, dt);
          forearmGroups[1].rotation.z = THREE.MathUtils.damp(forearmGroups[1].rotation.z, 0.3, 5, dt);
        } else if (expr === 'surprised') {
          armGroups[0].rotation.x = THREE.MathUtils.damp(armGroups[0].rotation.x, -0.36, 6, dt);
          armGroups[1].rotation.x = THREE.MathUtils.damp(armGroups[1].rotation.x, -0.36, 6, dt);
          armGroups[0].rotation.z = THREE.MathUtils.damp(armGroups[0].rotation.z, 0.28, 6, dt);
          armGroups[1].rotation.z = THREE.MathUtils.damp(armGroups[1].rotation.z, -0.28, 6, dt);
          forearmGroups[0].rotation.x = THREE.MathUtils.damp(forearmGroups[0].rotation.x, -0.82, 6, dt);
          forearmGroups[1].rotation.x = THREE.MathUtils.damp(forearmGroups[1].rotation.x, -0.82, 6, dt);
          forearmGroups[0].rotation.z = THREE.MathUtils.damp(forearmGroups[0].rotation.z, -0.18, 6, dt);
          forearmGroups[1].rotation.z = THREE.MathUtils.damp(forearmGroups[1].rotation.z, 0.18, 6, dt);
        } else {
          armGroups[0].rotation.x = THREE.MathUtils.damp(armGroups[0].rotation.x, -0.05 - speakWave, 5, dt);
          armGroups[1].rotation.x = THREE.MathUtils.damp(armGroups[1].rotation.x, -0.05 + speakWave, 5, dt);
          armGroups[0].rotation.z = THREE.MathUtils.damp(armGroups[0].rotation.z, 0, 5, dt);
          armGroups[1].rotation.z = THREE.MathUtils.damp(armGroups[1].rotation.z, 0, 5, dt);
          forearmGroups[0].rotation.x = THREE.MathUtils.damp(
            forearmGroups[0].rotation.x,
            s.isSpeaking ? -0.36 - Math.abs(speakWave) : -0.12,
            5,
            dt
          );
          forearmGroups[1].rotation.x = THREE.MathUtils.damp(
            forearmGroups[1].rotation.x,
            s.isSpeaking ? -0.36 + speakWave : -0.12,
            5,
            dt
          );
          forearmGroups[0].rotation.z = THREE.MathUtils.damp(forearmGroups[0].rotation.z, 0, 5, dt);
          forearmGroups[1].rotation.z = THREE.MathUtils.damp(forearmGroups[1].rotation.z, 0, 5, dt);
        }
      }

      accentMat.emissiveIntensity = s.isSpeaking
        ? 0.95 + smoothMouth * 0.9
        : s.isThinking
        ? 1.05 + Math.sin(elapsed * 4.5) * 0.35
        : 0.65;

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      backdropTexture.dispose();
      particleSpriteTex.dispose();
      envTarget?.dispose();
      skinTexture.dispose();
      faceMap.dispose();
      faceRoughnessMap.dispose();
      hairMap.dispose();
      hairBump.dispose();
      fabricTexture.dispose();
      tieTexture.dispose();
      knitTexture.dispose();
      irisTexture.dispose();
      scleraTexture.dispose();
      blushTexture.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Points).isPoints || (obj as THREE.Line).isLine) {
          const renderable = obj as THREE.Mesh;
          renderable.geometry?.dispose();
          if (Array.isArray(renderable.material)) {
            renderable.material.forEach((m) => m.dispose());
          } else {
            renderable.material?.dispose();
          }
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [tutorId, style, look, envKey, compact, interactive]);

  if (contextLost) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-slate-950/90 border border-cyan-500/30 rounded-3xl p-6 text-center ${className}`}
      >
        <div className="w-16 h-16 rounded-full bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center mb-3 text-cyan-300 font-bold text-lg">
          3D
        </div>
        <p className="text-xs font-semibold text-zinc-300">
          3D Avatar paused for graphics recovery.
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full min-h-[220px] select-none overflow-hidden ${className}`}
      aria-label="Interactive AI Tutor Avatar"
    />
  );
};

export default TutorAvatar3D;
