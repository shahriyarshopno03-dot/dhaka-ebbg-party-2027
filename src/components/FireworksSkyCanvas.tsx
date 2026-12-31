'use client';

import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';
import { audioEngine } from '@/lib/audio-engine';

export interface FireworksSkyHandle {
  launchAt: (clientX: number, clientY: number) => void;
  launchTextFirework: (word: string) => void;
  launchChocolateBomb: () => void;
  launchChainCrackers: () => void;
  launchFireFalls: (durationMs?: number) => void;
  startMidnightShow: (durationMs?: number) => void;
  stopShow: () => void;
}

interface Particle {
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  vx: number;
  vy: number;
  alpha: number;
  decay: number;
  color: string;
  size: number;
  gravity: number;
  drag: number;
  trail?: boolean;
  strobe?: boolean;
}

interface Rocket {
  x: number;
  y: number;
  targetY: number;
  vx: number;
  vy: number;
  color: string;
  palette: string[];
  style: 'chrysanthemum' | 'willow' | 'ring' | 'crackle';
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
}

interface SmokePuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  decay: number;
}

interface BombFuse {
  x: number;
  y: number;
  bornAt: number;
  detonateAfter: number;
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
  ['#C084FC', '#F472B6', '#FFF2D7'],
];

const SHELL_STYLES: Rocket['style'][] = ['chrysanthemum', 'willow', 'ring', 'crackle'];

interface FireworksSkyCanvasProps {
  onShowChange?: (active: boolean) => void;
  sparklerMode?: boolean;
}

function triggerBodyShake() {
  if (typeof document === 'undefined') return;
  document.body.classList.remove('bomb-shake');
  // force reflow so repeated bomb taps always re-trigger tremor
  void document.body.offsetWidth;
  document.body.classList.add('bomb-shake');
  window.setTimeout(() => {
    document.body.classList.remove('bomb-shake');
  }, 420);
}

export const FireworksSkyCanvas = forwardRef<FireworksSkyHandle, FireworksSkyCanvasProps>(
  function FireworksSkyCanvas({ onShowChange, sparklerMode = false }, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const particlesRef = useRef<Particle[]>([]);
    const rocketsRef = useRef<Rocket[]>([]);
    const shockwavesRef = useRef<Shockwave[]>([]);
    const smokeRef = useRef<SmokePuff[]>([]);
    const fusesRef = useRef<BombFuse[]>([]);
    const flashRef = useRef<{ alpha: number; color: string }>({ alpha: 0, color: '#FFF4D6' });
    const embersRef = useRef<Ember[]>([]);
    const showTimerRef = useRef<number | null>(null);
    const showStopRef = useRef<number | null>(null);
    const fireFallsUntilRef = useRef<number>(0);
    const rafIdRef = useRef<number>(0);
    const runningRef = useRef<boolean>(false);
    const startLoopRef = useRef<(() => void) | null>(null);
    const sparklerRef = useRef(sparklerMode);

    const ensureRunning = () => {
      startLoopRef.current?.();
    };

    useEffect(() => {
      sparklerRef.current = sparklerMode;
      if (sparklerMode) ensureRunning();
    }, [sparklerMode]);

    const addSmokePuff = (x: number, y: number, count = 4, big = false) => {
      for (let i = 0; i < count; i++) {
        smokeRef.current.push({
          x: x + (Math.random() - 0.5) * (big ? 50 : 18),
          y: y + (Math.random() - 0.5) * (big ? 30 : 14),
          vx: (Math.random() - 0.5) * (big ? 1.8 : 0.7),
          vy: -(0.35 + Math.random() * (big ? 1.4 : 0.7)),
          radius: big ? 26 + Math.random() * 28 : 12 + Math.random() * 14,
          alpha: big ? 0.34 : 0.16,
          decay: big ? 0.0048 : 0.006,
        });
      }
    };

    const explode = (
      x: number,
      y: number,
      palette: string[],
      style: Rocket['style'] = 'chrysanthemum',
      count = 66,
      playAudio = true
    ) => {
      flashRef.current = { alpha: 0.16, color: palette[0] };
      shockwavesRef.current.push({
        x,
        y,
        radius: 6,
        maxRadius: style === 'willow' ? 95 : 125,
        alpha: 0.55,
        color: palette[1] || palette[0],
        lineWidth: 2.2,
      });
      addSmokePuff(x, y, 3, false);

      if (style === 'ring') {
        const ringCount = 44;
        for (let i = 0; i < ringCount; i++) {
          const a = (Math.PI * 2 * i) / ringCount;
          const s = 4.6;
          particlesRef.current.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s * 0.72,
            alpha: 1,
            decay: 0.014,
            color: palette[0],
            size: 2.5,
            gravity: 0.032,
            drag: 0.978,
            trail: true,
          });
          if (i % 2 === 0) {
            particlesRef.current.push({
              x,
              y,
              prevX: x,
              prevY: y,
              vx: Math.cos(a) * 2.5,
              vy: Math.sin(a) * 2.5,
              alpha: 1,
              decay: 0.017,
              color: palette[2] || '#FFF9E8',
              size: 1.9,
              gravity: 0.04,
              drag: 0.975,
            });
          }
        }
      } else if (style === 'willow') {
        const willowCount = 72;
        for (let i = 0; i < willowCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1.2 + Math.random() * 4.4;
          particlesRef.current.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.8,
            alpha: 1,
            decay: 0.0082 + Math.random() * 0.006,
            color: i % 3 === 0 ? '#FFF2D7' : '#FFCA62',
            size: 1.9 + Math.random() * 1.4,
            gravity: 0.095,
            drag: 0.972,
            trail: true,
          });
        }
      } else {
        const isCrackle = style === 'crackle';
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.24;
          const speed = 1.5 + Math.random() * 5.8;
          particlesRef.current.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            alpha: 1,
            decay: 0.01 + Math.random() * 0.012,
            color: palette[Math.floor(Math.random() * palette.length)],
            size: 1.9 + Math.random() * 2.4,
            gravity: isCrackle ? 0.068 : 0.052,
            drag: 0.976,
            trail: true,
            strobe: isCrackle && i % 3 === 0,
          });
        }
      }

      // Hot white flash core
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = Math.random() * 1.9;
        particlesRef.current.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(a) * s,
          vy: Math.sin(a) * s,
          alpha: 1,
          decay: 0.042,
          color: '#FFFDF5',
          size: 2.8,
          gravity: 0.01,
          drag: 0.96,
        });
      }

      if (playAudio) {
        audioEngine.playFireworkBurst(style === 'willow' || style === 'crackle');
      }
    };

    const launchRocket = (targetX?: number, targetY?: number) => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const sx = w * (0.14 + Math.random() * 0.72);
      const tx = targetX ?? sx + (Math.random() - 0.5) * 140;
      const ty = targetY ?? h * (0.14 + Math.random() * 0.28);
      const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const style = SHELL_STYLES[Math.floor(Math.random() * SHELL_STYLES.length)];
      const travelY = Math.max(120, h - ty);
      const speed = 13 + Math.random() * 3.5;
      const vx = ((tx - sx) / travelY) * speed * 0.45;
      rocketsRef.current.push({
        x: sx,
        y: h + 10,
        targetY: ty,
        vx,
        vy: -speed,
        color: palette[0],
        palette,
        style,
      });
      audioEngine.playRocketWhistle();
    };

    const detonateChocolateBomb = (x: number, y: number) => {
      triggerBodyShake();
      flashRef.current = { alpha: 0.42, color: '#FFE3B0' };
      shockwavesRef.current.push(
        { x, y, radius: 10, maxRadius: 290, alpha: 0.92, color: '#FFCA62', lineWidth: 5 },
        { x, y, radius: 6, maxRadius: 210, alpha: 0.78, color: '#FF5E28', lineWidth: 3.5 }
      );
      addSmokePuff(x, y, 12, true);

      // Fiery molten burst
      for (let i = 0; i < 120; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.4 + Math.random() * 11.5;
        particlesRef.current.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.6,
          alpha: 1,
          decay: 0.0085 + Math.random() * 0.015,
          color: ['#FFF9E8', '#FFCA62', '#FF692D', '#EF4444'][Math.floor(Math.random() * 4)],
          size: 2.2 + Math.random() * 3.4,
          gravity: 0.14,
          drag: 0.968,
          trail: true,
          strobe: i % 4 === 0,
        });
      }
    };

    const launchChocolateBomb = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const x = w * (0.38 + Math.random() * 0.24);
      const y = h * 0.68;
      fusesRef.current.push({ x, y, bornAt: performance.now(), detonateAfter: 310 });
      audioEngine.playChocolateBombBoom();
    };

    const launchChainCrackers = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const count = 12;
      audioEngine.playChainCrackerBurst(count);
      for (let i = 0; i < count; i++) {
        const delay = i * 98 + Math.random() * 26;
        window.setTimeout(() => {
          const t = i / (count - 1);
          const x = w * (0.14 + t * 0.72 + (Math.random() - 0.5) * 0.05);
          const y = h * (0.72 + (Math.random() - 0.5) * 0.12);
          const isFinal = i === count - 1;
          if (isFinal) triggerBodyShake();
          flashRef.current = { alpha: isFinal ? 0.34 : 0.14, color: '#FFD993' };
          shockwavesRef.current.push({
            x,
            y,
            radius: 4,
            maxRadius: isFinal ? 165 : 70,
            alpha: isFinal ? 0.85 : 0.55,
            color: isFinal ? '#FF692D' : '#FFCA62',
            lineWidth: isFinal ? 3.5 : 2,
          });
          addSmokePuff(x, y, isFinal ? 7 : 2, isFinal);
          const spCount = isFinal ? 68 : 22;
          for (let j = 0; j < spCount; j++) {
            const a = Math.random() * Math.PI * 2;
            const s = (isFinal ? 2.2 : 1.5) + Math.random() * (isFinal ? 7.5 : 4.2);
            particlesRef.current.push({
              x,
              y,
              prevX: x,
              prevY: y,
              vx: Math.cos(a) * s,
              vy: Math.sin(a) * s - 1.2,
              alpha: 1,
              decay: 0.02 + Math.random() * 0.022,
              color: ['#FFF8DC', '#FFCA62', '#FF692D', '#EF4444'][Math.floor(Math.random() * 4)],
              size: isFinal ? 2.4 + Math.random() * 2.2 : 1.8 + Math.random() * 1.4,
              gravity: 0.16,
              drag: 0.96,
              trail: true,
            });
          }
        }, delay);
      }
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
          if (pixels[(y * ow + x) * 4 + 3] > 150) {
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
          prevX: tx,
          prevY: ty,
          vx: (Math.random() - 0.5) * 0.08,
          vy: (Math.random() - 0.5) * 0.06,
          alpha: 1,
          decay: 0.005 + Math.random() * 0.0024,
          color: palette[Math.floor(Math.random() * palette.length)],
          size: w < 500 ? 1.8 : 2.3,
          gravity: 0.003,
          drag: 0.99,
          strobe: i % 6 === 0,
        });
      }

      explode(w * 0.14, centerY - 24, PALETTES[0], 'chrysanthemum', 36, true);
      explode(w * 0.86, centerY - 24, PALETTES[1], 'ring', 36, false);
    };

    const launchFireFalls = (durationMs = 4500) => {
      fireFallsUntilRef.current = Math.max(fireFallsUntilRef.current, performance.now() + durationMs);
      audioEngine.playFireFallsSound(durationMs);
      ensureRunning();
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
      launchFireFalls(4200);
      const launchSalvo = () => {
        const bursts = 2 + Math.floor(Math.random() * 2);
        for (let i = 0; i < bursts; i++) {
          launchRocket();
        }
        if (Math.random() > 0.58) {
          const w = window.innerWidth;
          const h = window.innerHeight;
          const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
          const style = SHELL_STYLES[Math.floor(Math.random() * SHELL_STYLES.length)];
          explode(w * (0.14 + Math.random() * 0.72), h * (0.14 + Math.random() * 0.34), palette, style, 52, true);
        }
        ensureRunning();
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
        const style = SHELL_STYLES[Math.floor(Math.random() * SHELL_STYLES.length)];
        explode(clientX, clientY, palette, style, 60, true);
        ensureRunning();
      },
      launchTextFirework: (word: string) => {
        launchTextFirework(word);
        ensureRunning();
      },
      launchChocolateBomb: () => {
        launchChocolateBomb();
        ensureRunning();
      },
      launchChainCrackers: () => {
        launchChainCrackers();
        ensureRunning();
      },
      launchFireFalls,
      startMidnightShow,
      stopShow,
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const isMobile = () => window.innerWidth < 768;

      const resize = () => {
        const dpr = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.5 : 2);
        canvas.width = window.innerWidth * dpr;
        canvas.height = window.innerHeight * dpr;
        canvas.style.width = `${window.innerWidth}px`;
        canvas.style.height = `${window.innerHeight}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      resize();
      window.addEventListener('resize', resize);

      embersRef.current = Array.from({ length: isMobile() ? 8 : 16 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        vy: 0.35 + Math.random() * 0.55,
        vx: (Math.random() - 0.5) * 0.25,
        size: 1.2 + Math.random() * 1.8,
        alpha: 0.2 + Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
      }));

      let lastFireFallsTick = 0;

      const tick = (now: number) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const maxParticles = isMobile() ? 300 : 650;
        ctx.clearRect(0, 0, w, h);

        // Emit molten-gold Fire Falls curtain particles from top sky bar
        if (now < fireFallsUntilRef.current && now - lastFireFallsTick > 42) {
          lastFireFallsTick = now;
          const streams = isMobile() ? 12 : 24;
          for (let i = 0; i < streams; i++) {
            const bx = ((i + 0.5) / streams) * w + (Math.random() - 0.5) * 26;
            const sway = Math.sin(now * 0.004 + i * 0.5) * 0.65;
            particlesRef.current.push({
              x: bx,
              y: -4 + Math.random() * 18,
              prevX: bx,
              prevY: -8,
              vx: sway + (Math.random() - 0.5) * 0.5,
              vy: 2.2 + Math.random() * 4.4,
              alpha: 0.96,
              decay: 0.008 + Math.random() * 0.008,
              color: ['#FFFDF0', '#FDE68A', '#FFCA62', '#F59E0B', '#FF8C42'][Math.floor(Math.random() * 5)],
              size: 1.6 + Math.random() * 2.1,
              gravity: 0.095,
              drag: 0.985,
              trail: true,
              strobe: i % 3 === 0,
            });
          }
        }

        // Brief realistic sky illumination flash
        if (flashRef.current.alpha > 0.008) {
          ctx.save();
          ctx.globalAlpha = flashRef.current.alpha;
          ctx.fillStyle = flashRef.current.color;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
          flashRef.current.alpha *= 0.87;
        } else {
          flashRef.current.alpha = 0;
        }

        // Rising smoke puffs
        smokeRef.current = smokeRef.current.filter((sm) => {
          sm.x += sm.vx;
          sm.y += sm.vy;
          sm.radius += 0.38;
          sm.alpha -= sm.decay;
          if (sm.alpha <= 0.01) return false;
          const grad = ctx.createRadialGradient(sm.x, sm.y, 1, sm.x, sm.y, sm.radius);
          grad.addColorStop(0, `rgba(215, 200, 185, ${sm.alpha})`);
          grad.addColorStop(1, 'rgba(90, 80, 75, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sm.x, sm.y, sm.radius, 0, Math.PI * 2);
          ctx.fill();
          return true;
        });

        // Sizzling Chocolate Bomb fuses waiting to detonate
        fusesRef.current = fusesRef.current.filter((f) => {
          if (now - f.bornAt >= f.detonateAfter) {
            detonateChocolateBomb(f.x, f.y);
            return false;
          }
          ctx.save();
          ctx.beginPath();
          ctx.arc(f.x, f.y, 9 + Math.sin(now * 0.08) * 3, 0, Math.PI * 2);
          ctx.fillStyle = '#FF5E28';
          ctx.shadowColor = '#FFCA62';
          ctx.shadowBlur = 16;
          ctx.fill();
          ctx.restore();
          for (let i = 0; i < 3; i++) {
            const a = Math.random() * Math.PI * 2;
            particlesRef.current.push({
              x: f.x,
              y: f.y - 8,
              prevX: f.x,
              prevY: f.y - 8,
              vx: Math.cos(a) * (1.2 + Math.random() * 2.2),
              vy: Math.sin(a) * (1.2 + Math.random() * 2.2) - 1.5,
              alpha: 1,
              decay: 0.075,
              color: i % 2 === 0 ? '#FFF9E8' : '#FFCA62',
              size: 2,
              gravity: 0.08,
              drag: 0.94,
            });
          }
          return true;
        });

        // Shockwave rings
        shockwavesRef.current = shockwavesRef.current.filter((sw) => {
          sw.radius += (sw.maxRadius - sw.radius) * 0.16 + 2.2;
          sw.alpha *= 0.89;
          if (sw.alpha <= 0.02 || sw.radius >= sw.maxRadius) return false;
          ctx.save();
          ctx.globalAlpha = sw.alpha;
          ctx.strokeStyle = sw.color;
          ctx.lineWidth = sw.lineWidth;
          ctx.beginPath();
          ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          return true;
        });

        // Rising rockets with glowing tails
        rocketsRef.current = rocketsRef.current.filter((r) => {
          r.x += r.vx;
          r.y += r.vy;
          r.vy += 0.11;
          particlesRef.current.push({
            x: r.x,
            y: r.y,
            prevX: r.x,
            prevY: r.y + 8,
            vx: (Math.random() - 0.5) * 0.6,
            vy: 1.4,
            alpha: 0.9,
            decay: 0.08,
            color: '#FFE6A8',
            size: 2,
            gravity: 0.04,
            drag: 0.95,
          });
          ctx.beginPath();
          ctx.arc(r.x, r.y, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFDF5';
          ctx.fill();
          if (r.y <= r.targetY || r.vy >= -0.8) {
            explode(r.x, r.y, r.palette, r.style, isMobile() ? 48 : 64, true);
            return false;
          }
          return true;
        });

        // Cap total particles cleanly for buttery mobile 60fps
        if (particlesRef.current.length > maxParticles) {
          particlesRef.current.splice(0, particlesRef.current.length - maxParticles);
        }

        // Firework, Fire Falls & bomb particles
        particlesRef.current = particlesRef.current.filter((p) => {
          p.prevX = p.x;
          p.prevY = p.y;
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= p.drag;
          p.alpha -= p.decay;
          if (p.alpha <= 0.02 || p.y > h + 40) return false;

          const flicker = p.strobe && Math.random() > 0.6 ? 0.35 : 1;
          ctx.globalAlpha = Math.max(0, p.alpha * flicker);

          if (p.trail) {
            ctx.strokeStyle = p.color;
            ctx.lineWidth = Math.max(1.2, p.size * 0.85);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.prevX, p.prevY);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.fill();
          ctx.globalAlpha = 1;
          return true;
        });

        // Pause RAF loop cleanly when sky is completely idle = 0% idle CPU/GPU!
        const hasWork =
          particlesRef.current.length > 0 ||
          rocketsRef.current.length > 0 ||
          shockwavesRef.current.length > 0 ||
          smokeRef.current.length > 0 ||
          fusesRef.current.length > 0 ||
          flashRef.current.alpha > 0.008 ||
          now < fireFallsUntilRef.current ||
          showTimerRef.current !== null ||
          sparklerRef.current;

        if (hasWork) {
          rafIdRef.current = window.requestAnimationFrame(tick);
        } else {
          runningRef.current = false;
          ctx.clearRect(0, 0, w, h);
        }
      };

      const startLoop = () => {
        if (runningRef.current) return;
        runningRef.current = true;
        rafIdRef.current = window.requestAnimationFrame(tick);
      };
      startLoopRef.current = startLoop;

      const onPointerDown = (e: PointerEvent) => {
        const target = e.target as HTMLElement | null;
        if (!target) return;
        const interactive = target.closest(
          'button, a, input, textarea, select, label, [role="dialog"], [data-no-firework="true"]'
        );
        if (interactive) return;
        const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
        const style = SHELL_STYLES[Math.floor(Math.random() * SHELL_STYLES.length)];
        explode(e.clientX, e.clientY, palette, style, isMobile() ? 46 : 60, true);
        startLoop();
      };
      window.addEventListener('pointerdown', onPointerDown);

      const onPointerMove = (e: PointerEvent) => {
        if (!sparklerRef.current) return;
        const colors = ['#FFF9E8', '#FFCA62', '#FF9442', '#FFE8A3'];
        for (let i = 0; i < (isMobile() ? 2 : 4); i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.6 + Math.random() * 2.5;
          particlesRef.current.push({
            x: e.clientX + (Math.random() - 0.5) * 4,
            y: e.clientY + (Math.random() - 0.5) * 4,
            prevX: e.clientX,
            prevY: e.clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.4,
            alpha: 1,
            decay: 0.03 + Math.random() * 0.025,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 1.5 + Math.random() * 2.2,
            gravity: 0.045,
            drag: 0.96,
            trail: true,
          });
        }
        startLoop();
      };
      window.addEventListener('pointermove', onPointerMove, { passive: true });

      return () => {
        runningRef.current = false;
        startLoopRef.current = null;
        window.cancelAnimationFrame(rafIdRef.current);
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
