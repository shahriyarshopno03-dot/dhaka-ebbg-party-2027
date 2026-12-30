'use client';

import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { audioEngine } from '@/lib/audio-engine';

export interface FireworksSkyHandle {
  launchAt: (clientX: number, clientY: number) => void;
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

interface Rocket {
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  color: string;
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
  ['#F8C146', '#FCEAB0', '#FF9F43'],
  ['#FF6428', '#FFB347', '#FFF4DC'],
  ['#38BDF8', '#FFF4DC', '#F8C146'],
  ['#FB7185', '#FDE047', '#FFF4DC'],
  ['#4ADE80', '#F8DC88', '#FFF4DC'],
];

interface FireworksSkyCanvasProps {
  onShowChange?: (active: boolean) => void;
}

export const FireworksSkyCanvas = forwardRef<FireworksSkyHandle, FireworksSkyCanvasProps>(
  function FireworksSkyCanvas({ onShowChange }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const rocketsRef = useRef<Rocket[]>([]);
    const particlesRef = useRef<Particle[]>([]);
    const embersRef = useRef<Ember[]>([]);
    const showTimerRef = useRef<number | null>(null);
    const showStopRef = useRef<number | null>(null);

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
      // Bright inner core flash
      for (let i = 0; i < 14; i++) {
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

    const spawnRocket = (targetX: number, targetY: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const startX = targetX + (Math.random() - 0.5) * Math.min(200, w * 0.25);
      const startY = h + 16;
      const frames = 22 + Math.random() * 12;
      const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      rocketsRef.current.push({
        x: Math.max(20, Math.min(w - 20, startX)),
        y: startY,
        tx: targetX,
        ty: targetY,
        vx: (targetX - startX) / frames,
        vy: (targetY - startY) / frames,
        color: palette[0],
      });
      // Immediately pop a subtle spark ring if tapped near top so mobile feedback feels instant
      if (targetY < h * 0.72) {
        setTimeout(() => {
          explode(targetX, targetY, palette, 54);
        }, Math.max(180, frames * 12));
      }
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

    const startMidnightShow = (durationMs = 10000) => {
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
          explode(tx, ty, palette, 62);
        }
      };
      launchSalvo();
      showTimerRef.current = window.setInterval(launchSalvo, 680);
      showStopRef.current = window.setTimeout(() => {
        stopShow();
      }, durationMs);
    };

    useImperativeHandle(ref, () => ({
      launchAt: (clientX: number, clientY: number) => {
        const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        explode(clientX, clientY, palette, 58);
      },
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

      // Seed ambient floating Dhaka rooftop embers
      embersRef.current = Array.from({ length: 28 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vy: 0.25 + Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.3,
        size: 1.2 + Math.random() * 2.2,
        alpha: 0.18 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
      }));

      // Global tap-to-fireworks on non-interactive sky / backdrop areas
      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;
        const interactive = target.closest(
          'button, a, input, textarea, select, label, [role="dialog"], [data-no-firework="true"]'
        );
        if (interactive) return;
        const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        explode(e.clientX, e.clientY, palette, 50);
      };
      window.addEventListener('pointerdown', onPointerDown);

      let rafId = 0;
      const tick = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        ctx.clearRect(0, 0, w, h);

        // Draw floating rooftop charcoal embers
        for (const em of embersRef.current) {
          em.phase += 0.025;
          em.y -= em.vy;
          em.x += em.vx + Math.sin(em.phase) * 0.25;
          if (em.y < -12) {
            em.y = h + 12;
            em.x = Math.random() * w;
          }
          ctx.beginPath();
          ctx.arc(em.x, em.y, em.size, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, ${130 + Math.floor(Math.sin(em.phase) * 40)}, 52, ${em.alpha})`;
          ctx.fill();
        }

        // Update rockets
        rocketsRef.current = rocketsRef.current.filter((r) => {
          r.x += r.vx;
          r.y += r.vy;
          ctx.beginPath();
          ctx.arc(r.x, r.y, 2.5, 0, Math.PI * 2);
          ctx.fillStyle = r.color;
          ctx.fill();
          return r.y > r.ty + 8;
        });

        // Update firework particles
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

      // Keep spawnRocket referenced cleanly for future triggers
      void spawnRocket;

      return () => {
        window.cancelAnimationFrame(rafId);
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointerdown', onPointerDown);
        stopShow();
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-40"
      />
    );
  }
);
