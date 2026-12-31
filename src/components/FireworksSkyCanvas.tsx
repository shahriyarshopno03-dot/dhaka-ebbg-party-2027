'use client';

import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { audioEngine } from '@/lib/audio-engine';

export interface FireworksSkyHandle {
  launchAt: (clientX: number, clientY: number) => void;
  launchTextFirework: (word: string) => void;
  startMidnightShow: (durationMs?: number) => void;
  stopShow: () => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
}

interface Ember {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
}

const PALETTES = [
  ['#FFCA62', '#FCEAB0', '#FF9F43'],
  ['#FF692D', '#FFB347', '#FFF2D7'],
  ['#38BDF8', '#FFF2D7', '#FFCA62'],
  ['#FB7185', '#FDE047', '#FFF2D7'],
  ['#4ADE80', '#FCEAB0', '#FFF2D7'],
];

interface FireworksSkyCanvasProps {
  onShowChange?: (active: boolean) => void;
  sparklerMode?: boolean;
}

export const FireworksSkyCanvas = forwardRef<FireworksSkyHandle, FireworksSkyCanvasProps>(
  function FireworksSkyCanvas({ onShowChange, sparklerMode = false }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const embersRef = useRef<Ember[]>([]);
    const showTimerRef = useRef<number | null>(null);
    const showStopRef = useRef<number | null>(null);
    const sparklerRef = useRef(sparklerMode);

    useEffect(() => {
      sparklerRef.current = sparklerMode;
    }, [sparklerMode]);

    const explode = (x: number, y: number, palette: string[], count = 60) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.2;
        const speed = 1.6 + Math.random() * 5.2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.011 + Math.random() * 0.014,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: 1.8 + Math.random() * 2.6,
          gravity: 0.055,
        });
      }
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * 1.6;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          alpha: 1,
          decay: 0.04,
          color: '#FFF9E8',
          size: 2.5,
          gravity: 0.01,
        });
      }
      audioEngine.playFireworkBurst();
    };

    const launchTextFirework = (rawWord: string) => {
      const word = (rawWord || '2027').trim().toUpperCase().slice(0, 12);
      if (!word) return;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const off = document.createElement('canvas');
      const ow = 520;
      const oh = 130;
      off.width = ow;
      off.height = oh;
      const octx = off.getContext('2d');
      if (!octx) return;

      octx.clearRect(0, 0, ow, oh);
      octx.fillStyle = '#FFFFFF';
      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      const spaced = word.length <= 6 ? word.split('').join(' ') : word;
      const fontSize = word.length <= 4 ? 92 : word.length <= 7 ? 68 : 50;
      octx.font = `900 ${fontSize}px 'Barlow Condensed', Impact, sans-serif`;
      octx.fillText(spaced, ow / 2, oh / 2 + 4);

      const pixels = octx.getImageData(0, 0, ow, oh).data;
      const pts: { x: number; y: number }[] = [];
      const step = 4;
      for (let y = 0; y < oh; y += step) {
        for (let x = 0; x < ow; x += step) {
          const alpha = pixels[(y * ow + x) * 4 + 3];
          if (alpha > 150) {
            pts.push({ x, y });
          }
        }
      }

      const stride = Math.max(1, Math.ceil(pts.length / 320));
      const scale = Math.min((w * 0.9) / ow, w < 500 ? 0.85 : 1.55);
      const centerX = w / 2;
      const centerY = Math.max(150, h * 0.34);
      const palette = ['#FFF9E8', '#FCEAB0', '#FFCA62'];

      for (let i = 0; i < pts.length; i += stride) {
        const pt = pts[i];
        const tx = centerX + (pt.x - ow / 2) * scale;
        const ty = centerY + (pt.y - oh / 2) * scale;
        particlesRef.current.push({
          x: tx,
          y: ty,
          vx: (Math.random() - 0.5) * 0.08,
          vy: (Math.random() - 0.5) * 0.06,
          alpha: 1,
          decay: 0.0055 + Math.random() * 0.0025,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: w < 500 ? 1.8 : 2.3,
          gravity: 0.003,
        });
      }

      explode(w * 0.14, centerY - 24, PALETTES[0], 26);
      explode(w * 0.86, centerY - 24, PALETTES[1], 26);
      audioEngine.playFireworkBurst();
    };

    const stopShow = () => {
      if (showTimerRef.current) {
        window.clearInterval(showTimerRef.current);
        showTimerRef.current = null;
      }
      if (showStopRef.current) {
        window.clearTimeout(showStopRef.current);
        showStopRef.current = null;
      }
      onShowChange?.(false);
    };

    const startMidnightShow = (durationMs = 20000) => {
      stopShow();
      onShowChange?.(true);
      const launchSalvo = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const bursts = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < bursts; i++) {
          const tx = w * (0.12 + Math.random() * 0.76);
          const ty = h * (0.12 + Math.random() * 0.36);
          const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
          explode(tx, ty, palette, 54);
        }
      };
      launchSalvo();
      showTimerRef.current = window.setInterval(launchSalvo, 920);
      showStopRef.current = window.setTimeout(() => {
        stopShow();
      }, durationMs);
    };

    useImperativeHandle(ref, () => ({
      launchAt: (clientX: number, clientY: number) => {
        const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        explode(clientX, clientY, palette, 58);
      },
      launchTextFirework,
      startMidnightShow,
      stopShow,
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      embersRef.current = Array.from({ length: 24 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vy: 0.25 + Math.random() * 0.5,
        vx: (Math.random() - 0.5) * 0.28,
        size: 1.2 + Math.random() * 2,
        alpha: 0.16 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
      }));

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;
        const interactive = target.closest(
          'button, a, input, textarea, select, label, [role="dialog"], [data-no-firework="true"]'
        );
        if (interactive) return;
        const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        explode(e.clientX, e.clientY, palette, 48);
      };
      window.addEventListener('pointerdown', onPointerDown);

      const onPointerMove = (e: PointerEvent) => {
        if (!sparklerRef.current) return;
        const colors = ['#FFF9E8', '#FFCA62', '#FF9442', '#FFE8A3'];
        for (let i = 0; i < 4; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.6 + Math.random() * 2.4;
          particlesRef.current.push({
            x: e.clientX + (Math.random() - 0.5) * 4,
            y: e.clientY + (Math.random() - 0.5) * 4,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.4,
            alpha: 1,
            decay: 0.032 + Math.random() * 0.025,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 1.5 + Math.random() * 2.4,
            gravity: 0.045,
          });
        }
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      let rafId = 0;
      const tick = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        for (const em of embersRef.current) {
          em.phase += 0.025;
          em.y -= em.vy;
          em.x += em.vx + Math.sin(em.phase) * 0.22;
          if (em.y < -12) {
            em.y = h + 12;
            em.x = Math.random() * w;
          }
          ctx.beginPath();
          ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, ${130 + Math.floor(Math.sin(em.phase) * 35)}, 52, ${em.alpha})`;
          ctx.fill();
        }

        particlesRef.current = particlesRef.current.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= 0.985;
          p.alpha -= p.decay;
          if (p.alpha <= 0.02) return false;
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          ctx.globalAlpha = 1;
          return true;
        });

        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        stopShow();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 z-[45] pointer-events-none"
      />
    );
  }
);
