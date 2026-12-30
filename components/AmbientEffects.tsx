import React, { useEffect, useRef } from 'react';
import { InterfaceTheme } from '../types';

interface AmbientEffectsProps {
  theme?: InterfaceTheme | string;
  intensity?: 'subtle' | 'normal' | 'rich';
  className?: string;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  speed: number;
  color: string;
  depth: number;
  rot: number;
  rotSpeed: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  length: number;
  color: string;
}

interface NebulaBlob {
  x: number;
  y: number;
  r: number;
  color: string;
  vx: number;
  vy: number;
  phase: number;
}

function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  const s = size * 0.6;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.45);
  ctx.bezierCurveTo(-s * 1.3, -s * 0.45, -s * 0.75, -s * 1.4, 0, -s * 0.65);
  ctx.bezierCurveTo(s * 0.75, -s * 1.4, s * 1.3, -s * 0.45, 0, s * 0.45);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPetal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.55, size, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSnowflake(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number, detailed: boolean) {
  ctx.save();
  ctx.translate(x, y);
  if (detailed) {
    ctx.rotate(rot);
    ctx.lineWidth = Math.max(0.8, size * 0.16);
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.58);
      ctx.lineTo(-size * 0.28, -size * 0.8);
      ctx.moveTo(0, -size * 0.58);
      ctx.lineTo(size * 0.28, -size * 0.8);
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Lightweight, DPR-aware HTML5 Canvas engine rendering live ambient atmosphere
 * effects for every Eduko InterfaceTheme (Winter Snow, Cosmic Space, Deep Space,
 * Midnight Rain, Rose Petals, Hearts, Cyber Sparks, Scholar Dust, Embers, Fireflies).
 */
export const AmbientEffects: React.FC<AmbientEffectsProps> = ({
  theme = 'minimal-focus',
  intensity = 'normal',
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (theme === 'plain-dark') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = Math.max(1, canvas.clientWidth || window.innerWidth);
    let height = Math.max(1, canvas.clientHeight || window.innerHeight);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      const parent = canvas.parentElement;
      width = Math.max(1, parent?.clientWidth || canvas.clientWidth || window.innerWidth);
      height = Math.max(1, parent?.clientHeight || canvas.clientHeight || window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const mult = intensity === 'subtle' ? 0.6 : intensity === 'rich' ? 1.35 : 1;
    const particles: Particle[] = [];
    const shootingStars: ShootingStar[] = [];
    const nebulas: NebulaBlob[] = [];

    const seed = () => {
      particles.length = 0;
      shootingStars.length = 0;
      nebulas.length = 0;

      if (theme === 'winter-snow') {
        const count = Math.round(95 * mult);
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 14,
            vy: 18 + depth * 46,
            size: 1.4 + depth * 4.6,
            alpha: 0.25 + depth * 0.68,
            phase: Math.random() * Math.PI * 2,
            speed: 0.6 + Math.random() * 1.4,
            color: i % 5 === 0 ? '#bae6fd' : '#f8fafc',
            depth,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.9,
          });
        }
        nebulas.push(
          { x: width * 0.22, y: height * 0.12, r: Math.max(width, height) * 0.34, color: 'rgba(125, 211, 252, 0.10)', vx: 4, vy: 1.5, phase: 0 },
          { x: width * 0.78, y: height * 0.28, r: Math.max(width, height) * 0.3, color: 'rgba(186, 230, 253, 0.08)', vx: -3.5, vy: 1, phase: 2.1 }
        );
      } else if (theme === 'cosmic-focus' || theme === 'black-cosmos') {
        const isCosmic = theme === 'cosmic-focus';
        const count = Math.round((isCosmic ? 130 : 160) * mult);
        const palette = isCosmic
          ? ['#ffffff', '#e0e7ff', '#c4b5fd', '#7dd3fc', '#f5d0fe']
          : ['#ffffff', '#e0f2fe', '#67e8f9', '#cbd5e1'];
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: -depth * (isCosmic ? 3.5 : 5.5),
            vy: depth * (isCosmic ? 1.5 : 2.5),
            size: 0.6 + Math.pow(depth, 1.8) * 2.4,
            alpha: 0.22 + depth * 0.78,
            phase: Math.random() * Math.PI * 2,
            speed: 0.9 + Math.random() * 2.4,
            color: palette[i % palette.length],
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        if (isCosmic) {
          nebulas.push(
            { x: width * 0.25, y: height * 0.28, r: Math.max(width, height) * 0.42, color: 'rgba(99, 102, 241, 0.16)', vx: 3.5, vy: 2, phase: 0 },
            { x: width * 0.78, y: height * 0.35, r: Math.max(width, height) * 0.38, color: 'rgba(168, 85, 247, 0.14)', vx: -3, vy: 1.5, phase: 1.7 },
            { x: width * 0.5, y: height * 0.72, r: Math.max(width, height) * 0.32, color: 'rgba(56, 189, 248, 0.09)', vx: 2.2, vy: -1.8, phase: 3.4 }
          );
        } else {
          nebulas.push(
            { x: width * 0.72, y: height * 0.22, r: Math.max(width, height) * 0.3, color: 'rgba(6, 182, 212, 0.10)', vx: -2.2, vy: 1.2, phase: 0.8 },
            { x: width * 0.2, y: height * 0.7, r: Math.max(width, height) * 0.28, color: 'rgba(59, 130, 246, 0.08)', vx: 2, vy: -1.1, phase: 2.9 }
          );
        }
      } else if (theme === 'midnight-rain') {
        const count = Math.round(95 * mult);
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: -75 - depth * 45,
            vy: 380 + depth * 320,
            size: 11 + depth * 18,
            alpha: 0.14 + depth * 0.36,
            phase: 0,
            speed: 1,
            color: i % 3 === 0 ? '#bae6fd' : '#60a5fa',
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        nebulas.push(
          { x: width * 0.3, y: height * 0.15, r: Math.max(width, height) * 0.38, color: 'rgba(30, 58, 138, 0.14)', vx: 2.5, vy: 0, phase: 0 }
        );
      } else if (theme === 'soft-pookie') {
        const count = Math.round(38 * mult);
        const palette = ['#fbcfe8', '#f9a8d4', '#f5d0fe', '#fde2e4'];
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: 8 + Math.random() * 14,
            vy: 14 + depth * 22,
            size: 3.5 + depth * 6,
            alpha: 0.18 + depth * 0.42,
            phase: Math.random() * Math.PI * 2,
            speed: 0.8 + Math.random() * 1.1,
            color: palette[i % palette.length],
            depth,
            rot: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 1.4,
          });
        }
        nebulas.push(
          { x: width * 0.25, y: height * 0.3, r: Math.max(width, height) * 0.32, color: 'rgba(244, 114, 182, 0.11)', vx: 3, vy: 1.5, phase: 0 },
          { x: width * 0.8, y: height * 0.65, r: Math.max(width, height) * 0.28, color: 'rgba(217, 70, 239, 0.08)', vx: -2.5, vy: -1, phase: 2 }
        );
      } else if (theme === 'lovey-dovey') {
        const count = Math.round(34 * mult);
        const palette = ['#fda4af', '#fb7185', '#f9a8d4', '#fecdd3'];
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 10,
            vy: -(16 + depth * 26),
            size: 5 + depth * 8,
            alpha: 0.16 + depth * 0.38,
            phase: Math.random() * Math.PI * 2,
            speed: 0.9 + Math.random() * 1.2,
            color: palette[i % palette.length],
            depth,
            rot: (Math.random() - 0.5) * 0.4,
            rotSpeed: (Math.random() - 0.5) * 0.5,
          });
        }
        nebulas.push(
          { x: width * 0.5, y: height * 0.5, r: Math.max(width, height) * 0.38, color: 'rgba(244, 63, 94, 0.11)', vx: 2, vy: 1, phase: 0 }
        );
      } else if (theme === 'neon-gamer') {
        const count = Math.round(52 * mult);
        const palette = ['#00d1ff', '#22d3ee', '#a855f7', '#38bdf8'];
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 14,
            vy: -(24 + depth * 45),
            size: 1.5 + depth * 2.8,
            alpha: 0.22 + depth * 0.65,
            phase: Math.random() * Math.PI * 2,
            speed: 1.3 + Math.random() * 2,
            color: palette[i % palette.length],
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        nebulas.push(
          { x: width * 0.2, y: height * 0.78, r: Math.max(width, height) * 0.32, color: 'rgba(0, 209, 255, 0.12)', vx: 4, vy: -1, phase: 0 },
          { x: width * 0.85, y: height * 0.25, r: Math.max(width, height) * 0.28, color: 'rgba(168, 85, 247, 0.10)', vx: -3, vy: 1, phase: 1.5 }
        );
      } else if (theme === 'light-academia' || theme === 'dark-scholar') {
        const count = Math.round(44 * mult);
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: 4 + Math.random() * 8,
            vy: -(4 + Math.random() * 10),
            size: 1.2 + depth * 2.8,
            alpha: 0.18 + depth * 0.48,
            phase: Math.random() * Math.PI * 2,
            speed: 0.7 + Math.random() * 1.1,
            color: theme === 'light-academia' ? '#fde68a' : '#fbbf24',
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        nebulas.push(
          { x: width * 0.72, y: height * 0.16, r: Math.max(width, height) * 0.36, color: 'rgba(245, 158, 11, 0.10)', vx: -1.5, vy: 1, phase: 0 }
        );
      } else if (theme === 'motivator-mode') {
        const count = Math.round(54 * mult);
        const palette = ['#fb923c', '#f59e0b', '#fde047', '#f97316'];
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 18,
            vy: -(32 + depth * 52),
            size: 1.2 + depth * 3.0,
            alpha: 0.28 + depth * 0.65,
            phase: Math.random() * Math.PI * 2,
            speed: 1.4 + Math.random() * 2.2,
            color: palette[i % palette.length],
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        nebulas.push(
          { x: width * 0.5, y: height * 0.9, r: Math.max(width, height) * 0.38, color: 'rgba(249, 115, 22, 0.12)', vx: 2, vy: 0, phase: 0 }
        );
      } else if (theme === 'silent-monk') {
        const count = Math.round(36 * mult);
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 12,
            vy: (Math.random() - 0.5) * 10,
            size: 1.5 + depth * 2.8,
            alpha: 0.18 + depth * 0.58,
            phase: Math.random() * Math.PI * 2,
            speed: 0.8 + Math.random() * 1.4,
            color: i % 2 === 0 ? '#6ee7b7' : '#a7f3d0',
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        nebulas.push(
          { x: width * 0.5, y: height * 0.38, r: Math.max(width, height) * 0.35, color: 'rgba(16, 185, 129, 0.09)', vx: 1.8, vy: 0.8, phase: 0 }
        );
      } else {
        // minimal-focus default: crisp ambient cyan-white studio motes
        const count = Math.round(34 * mult);
        for (let i = 0; i < count; i++) {
          const depth = Math.random();
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 8,
            vy: -(6 + depth * 12),
            size: 1.0 + depth * 2.1,
            alpha: 0.12 + depth * 0.34,
            phase: Math.random() * Math.PI * 2,
            speed: 0.7 + Math.random() * 1.2,
            color: i % 3 === 0 ? '#00d1ff' : '#e0f2fe',
            depth,
            rot: 0,
            rotSpeed: 0,
          });
        }
        nebulas.push(
          { x: width * 0.5, y: height * 0.25, r: Math.max(width, height) * 0.35, color: 'rgba(0, 209, 255, 0.06)', vx: 1.5, vy: 0.5, phase: 0 }
        );
      }
    };

    seed();

    const spawnShootingStar = () => {
      const startX = Math.random() * width * 0.9 + width * 0.05;
      const startY = Math.random() * height * 0.42;
      const angle = Math.PI * 0.72 + (Math.random() - 0.5) * 0.25;
      const speed = 480 + Math.random() * 280;
      shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed * 0.65,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.45,
        length: 80 + Math.random() * 90,
        color: theme === 'cosmic-focus' ? '#e0e7ff' : '#bae6fd',
      });
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let nextMeteorAt = 1.4 + Math.random() * 2.5;

    const renderFrame = (dt: number) => {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      // Soft nebula / aurora / atmosphere glow clouds
      for (const blob of nebulas) {
        const bx = blob.x + Math.sin(elapsed * 0.16 + blob.phase) * 32;
        const by = blob.y + Math.cos(elapsed * 0.13 + blob.phase) * 20;
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, blob.r);
        g.addColorStop(0, blob.color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, blob.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle cyber horizon grid for Cyber Lab
      if (theme === 'neon-gamer') {
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 209, 255, 0.08)';
        ctx.lineWidth = 1;
        const horizon = height * 0.68;
        const lines = 8;
        for (let i = 0; i <= lines; i++) {
          const p = (i + ((elapsed * 0.28) % 1)) / lines;
          const y = horizon + Math.pow(p, 2.0) * (height - horizon);
          ctx.globalAlpha = 0.06 + p * 0.14;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Shooting stars / meteors for Cosmic Space & Deep Space
      if ((theme === 'cosmic-focus' || theme === 'black-cosmos') && !prefersReduced) {
        if (elapsed >= nextMeteorAt) {
          spawnShootingStar();
          nextMeteorAt = elapsed + 2.4 + Math.random() * 4.2;
        }
        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const st = shootingStars[i];
          st.life += dt;
          st.x += st.vx * dt;
          st.y += st.vy * dt;
          if (st.life >= st.maxLife) {
            shootingStars.splice(i, 1);
            continue;
          }
          const t = st.life / st.maxLife;
          const fade = Math.sin(t * Math.PI);
          const mag = Math.hypot(st.vx, st.vy) || 1;
          const tx = st.x - (st.vx / mag) * st.length;
          const ty = st.y - (st.vy / mag) * st.length;
          const grad = ctx.createLinearGradient(st.x, st.y, tx, ty);
          grad.addColorStop(0, `rgba(255,255,255,${(fade * 0.95).toFixed(3)})`);
          grad.addColorStop(0.25, st.color);
          grad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.save();
          ctx.globalAlpha = fade;
          ctx.strokeStyle = grad;
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(st.x, st.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Main particles
      for (const p of particles) {
        if (!prefersReduced) {
          if (theme === 'winter-snow') {
            const sway = Math.sin(elapsed * p.speed + p.phase) * (14 + p.depth * 20);
            p.x += (p.vx + sway) * dt;
            p.y += p.vy * dt;
            p.rot += p.rotSpeed * dt;
          } else if (theme === 'soft-pookie') {
            p.x += (p.vx + Math.sin(elapsed * p.speed + p.phase) * 18) * dt;
            p.y += p.vy * dt;
            p.rot += p.rotSpeed * dt;
          } else if (theme === 'lovey-dovey') {
            p.x += Math.sin(elapsed * p.speed + p.phase) * 16 * dt;
            p.y += p.vy * dt;
            p.rot += p.rotSpeed * dt;
          } else {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          }

          // Wrap around cleanly
          if (p.y > height + 24) {
            p.y = -20;
            p.x = Math.random() * width;
          } else if (p.y < -24) {
            p.y = height + 20;
            p.x = Math.random() * width;
          }
          if (p.x > width + 24) p.x = -20;
          else if (p.x < -24) p.x = width + 20;
        }

        if (theme === 'midnight-rain') {
          ctx.save();
          ctx.strokeStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.lineWidth = 1 + p.depth * 0.9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.size * 0.24, p.y + p.size);
          ctx.stroke();
          ctx.restore();
        } else if (theme === 'winter-snow') {
          const twinkle = 0.85 + 0.15 * Math.sin(elapsed * p.speed * 1.4 + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.strokeStyle = p.color;
          if (p.depth > 0.78 && p.size > 4.2) {
            ctx.shadowColor = '#bae6fd';
            ctx.shadowBlur = 6;
            drawSnowflake(ctx, p.x, p.y, p.size * 1.15, p.rot, true);
          } else {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = p.depth > 0.5 ? 7 : 3;
            drawSnowflake(ctx, p.x, p.y, p.size * 0.55, p.rot, false);
          }
          ctx.restore();
        } else if (theme === 'cosmic-focus' || theme === 'black-cosmos') {
          const twinkle = 0.45 + 0.55 * Math.sin(elapsed * p.speed + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          if (p.size > 1.8) {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          // Tiny cross-sparkle on brightest foreground stars
          if (p.depth > 0.9 && twinkle > 0.85) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(p.x - p.size * 2.6, p.y);
            ctx.lineTo(p.x + p.size * 2.6, p.y);
            ctx.moveTo(p.x, p.y - p.size * 2.6);
            ctx.lineTo(p.x, p.y + p.size * 2.6);
            ctx.stroke();
          }
          ctx.restore();
        } else if (theme === 'soft-pookie') {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          drawPetal(ctx, p.x, p.y, p.size, p.rot);
          ctx.restore();
        } else if (theme === 'lovey-dovey') {
          const pulse = 0.85 + 0.15 * Math.sin(elapsed * p.speed + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * pulse;
          ctx.fillStyle = p.color;
          if (p.depth > 0.45) {
            drawHeart(ctx, p.x, p.y, p.size * 1.1, p.rot);
          } else {
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * 0.35, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else {
          // Glowing bokeh/firefly/ember/dust motes
          const twinkle = 0.55 + 0.45 * Math.sin(elapsed * p.speed + p.phase);
          ctx.save();
          ctx.globalAlpha = p.alpha * twinkle;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = theme === 'silent-monk' || theme === 'motivator-mode' || theme === 'neon-gamer' ? 12 : 6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    };

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      renderFrame(dt);
      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    };

    const ro = new ResizeObserver(() => {
      resize();
      if (prefersReduced) renderFrame(0);
    });
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    if (prefersReduced) {
      renderFrame(0);
    } else {
      rafId = requestAnimationFrame(animate);
    }

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [theme, intensity]);

  if (theme === 'plain-dark') return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none select-none w-full h-full block ${className}`}
    />
  );
};

export default AmbientEffects;
