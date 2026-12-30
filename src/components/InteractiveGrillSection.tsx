'use client';

import { useState } from 'react';
import {
  ChefHat,
  Flame,
  Wind,
  RotateCw,
  Brush,
  Clock,
  PartyPopper,
  Drumstick,
  Utensils,
  X,
  BookOpen,
} from 'lucide-react';
import {
  BBQ_PROCESS_STAGES,
  SCHEDULE_MILESTONES,
  getActiveStage,
} from '@/lib/dhaka-time';
import { audioEngine } from '@/lib/audio-engine';

interface InteractiveGrillSectionProps {
  nowMs: number;
  onHeatChange?: (ratio: number) => void;
}

interface FloatingFeedback {
  id: number;
  text: string;
}

export function InteractiveGrillSection({ nowMs, onHeatChange }: InteractiveGrillSectionProps) {
  const activeStage = getActiveStage(nowMs);
  const [heat, setHeat] = useState(215); // Celsius
  const [glaze, setGlaze] = useState(28); // %
  const [flips, setFlips] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [sparkBurst, setSparkBurst] = useState(0);
  const [smokeBurst, setSmokeBurst] = useState(0);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [showProcessModal, setShowProcessModal] = useState(false);

  const pushFeedback = (text: string) => {
    const id = Date.now() + Math.random();
    setFeedbacks((prev) => [...prev.slice(-3), { id, text }]);
    setTimeout(() => {
      setFeedbacks((prev) => prev.filter((item) => item.id !== id));
    }, 1200);
  };

  const handleFan = () => {
    const next = Math.min(340, heat + 18);
    setHeat(next);
    setSparkBurst((c) => c + 1);
    onHeatChange?.((next - 160) / 180);
    audioEngine.playFanWhoosh();
    pushFeedback('বাতাস লাগলো! +18°C 🔥');
  };

  const handleFlip = () => {
    setFlips((c) => c + 1);
    setIsFlipping(true);
    setSmokeBurst((c) => c + 1);
    audioEngine.playFlipSizzle();
    pushFeedback('Tssshhh! Perfect Flip 🍗');
    setTimeout(() => setIsFlipping(false), 450);
  };

  const handleGlaze = () => {
    setGlaze((g) => Math.min(100, g + 16));
    setSmokeBurst((c) => c + 1);
    setSparkBurst((c) => c + 1);
    audioEngine.playGlazeBrush();
    pushFeedback('Naga-Butter Glaze +16% 🌶️');
  };

  const heatPercent = Math.max(12, Math.min(100, ((heat - 140) / 200) * 100));

  const renderMilestoneIcon = (id: string) => {
    switch (id) {
      case 'grilling':
        return <Flame className="h-4 w-4 text-ember" />;
      case 'glazing':
        return <Brush className="h-4 w-4 text-amber-400" />;
      case 'fireworks':
        return <PartyPopper className="h-4 w-4 text-gold" />;
      case 'plating':
        return <Drumstick className="h-4 w-4 text-orange-300" />;
      case 'served':
        return <Utensils className="h-4 w-4 text-emerald-400" />;
      default:
        return <ChefHat className="h-4 w-4 text-gold-light" />;
    }
  };

  return (
    <section id="grill" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-white/10 bg-charcoal/90 p-5 shadow-2xl sm:p-8">
        {/* Header row */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <ChefHat className="h-6 w-6 text-ember" />
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-cream sm:text-4xl">
                Interactive Rooftop Grill
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-ember/20 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-ember ring-1 ring-ember/40">
                <span className="h-1.5 w-1.5 rounded-full bg-ember" />
                Live
              </span>
            </div>
            <p className="mt-1 text-sm text-cream/75">
              Synced to Dhaka Time • Fan the charcoal, flip the chicken &amp; brush spicy glaze.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowProcessModal(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-2.5 text-xs font-bold uppercase tracking-wide text-gold-light transition hover:bg-gold/20"
          >
            <BookOpen className="h-4 w-4 text-gold" />
            View 4-Stage BBQ Process
          </button>
        </div>

        {/* Main Grill Stage Grid */}
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Interactive Grill Visual */}
          <div className="relative lg:col-span-7">
            <div
              className={`relative overflow-hidden rounded-2xl border border-white/15 bg-night shadow-xl ${
                isFlipping ? 'animate-shake-flip' : ''
              }`}
            >
              <img
                src={activeStage.image}
                alt={activeStage.title}
                className="aspect-[4/3] w-full object-cover transition-transform duration-700 sm:aspect-[16/10]"
                style={{ filter: `brightness(${0.96 + (heatPercent / 100) * 0.18}) saturate(${1 + glaze / 400})` }}
              />

              {/* Warm ember underglow reacting to heat */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 transition-opacity duration-300"
                style={{
                  background:
                    'linear-gradient(to top, rgba(255,90,28,0.52), rgba(255,140,40,0.12), transparent)',
                  opacity: 0.25 + (heatPercent / 100) * 0.65,
                }}
              />

              {/* Spark bursts */}
              {sparkBurst > 0 && (
                <div key={`spark-${sparkBurst}`} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  {[12, 26, 40, 54, 68, 82].map((left, idx) => (
                    <span
                      key={left}
                      className="animate-spark-rise absolute bottom-10 h-2 w-2 rounded-full bg-gold-light shadow-[0_0_10px_3px_rgba(255,120,40,0.9)]"
                      style={{
                        left: `${left}%`,
                        animationDelay: `${idx * 0.05}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Smoke plumes */}
              {smokeBurst > 0 && (
                <div key={`smoke-${smokeBurst}`} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                  {[22, 48, 72].map((left, idx) => (
                    <span
                      key={left}
                      className="animate-smoke-drift absolute bottom-14 h-20 w-20 rounded-full bg-cream/25 blur-xl"
                      style={{
                        left: `${left}%`,
                        animationDelay: `${idx * 0.08}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Floating action feedback pills */}
              <div className="pointer-events-none absolute inset-x-4 top-4 flex flex-col items-end gap-1.5">
                {feedbacks.map((fb) => (
                  <span
                    key={fb.id}
                    className="rounded-full bg-[#090E1D]/90 px-3 py-1 font-bangla text-xs font-bold text-gold-light shadow-lg ring-1 ring-gold/45"
                  >
                    {fb.text}
                  </span>
                ))}
              </div>

              {/* Active Stage Caption Overlay */}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090E1D] via-[#090E1D]/80 to-transparent p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-gold">
                      Now Playing • {activeStage.timeLabel}
                    </span>
                    <h3 className="font-display text-2xl font-extrabold uppercase tracking-wide text-cream sm:text-3xl">
                      {activeStage.title}
                    </h3>
                  </div>
                  <span className="rounded-full bg-night/90 px-3 py-1 font-bangla text-xs font-semibold text-cream/90 ring-1 ring-white/15">
                    {activeStage.banglaLabel}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Controls & Meters */}
          <div className="flex flex-col justify-between gap-5 lg:col-span-5">
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-cream/80">{activeStage.description}</p>

              {/* Charcoal Heat Meter */}
              <div className="rounded-2xl border border-white/10 bg-elevated/80 p-4">
                <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                  <span className="text-cream/75">Charcoal Heat</span>
                  <span className="font-mono text-base text-ember">{heat}°C</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-night">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-gold via-ember to-red-500 transition-all duration-300"
                    style={{ width: `${heatPercent}%` }}
                  />
                </div>

                <div className="mb-2 mt-4 flex items-center justify-between text-xs font-bold uppercase tracking-wider">
                  <span className="text-cream/75">Spicy Glaze Coat</span>
                  <span className="font-mono text-base text-gold">{glaze}%</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-night">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-gold-light transition-all duration-300"
                    style={{ width: `${glaze}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs font-semibold text-cream/70">
                  <span>Chicken Flips</span>
                  <span className="font-mono text-cream">{flips} flips</span>
                </div>
              </div>
            </div>

            {/* 3 Tactile Action Buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
              <button
                type="button"
                onClick={handleFan}
                className="flex items-center justify-between rounded-xl border border-ember/45 bg-ember/15 px-4 py-3 text-left font-bold text-cream transition hover:bg-ember/25 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2.5 text-sm">
                  <Wind className="h-4 w-4 text-ember" />
                  <span>
                    Fan Embers{' '}
                    <span className="font-bangla text-xs font-semibold text-gold-light">
                      (বাতাস দাও)
                    </span>
                  </span>
                </span>
                <span className="font-mono text-xs text-ember">+18°C</span>
              </button>

              <button
                type="button"
                onClick={handleFlip}
                className="flex items-center justify-between rounded-xl border border-gold/45 bg-gold/10 px-4 py-3 text-left font-bold text-cream transition hover:bg-gold/20 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2.5 text-sm">
                  <RotateCw className="h-4 w-4 text-gold" />
                  <span>Flip Chicken</span>
                </span>
                <span className="font-mono text-xs text-gold">Sizzle</span>
              </button>

              <button
                type="button"
                onClick={handleGlaze}
                className="flex items-center justify-between rounded-xl border border-amber-400/45 bg-amber-500/15 px-4 py-3 text-left font-bold text-cream transition hover:bg-amber-500/25 active:scale-[0.98]"
              >
                <span className="flex items-center gap-2.5 text-sm">
                  <Brush className="h-4 w-4 text-amber-300" />
                  <span>Brush Spicy Glaze</span>
                </span>
                <span className="font-mono text-xs text-amber-300">+16%</span>
              </button>
            </div>
          </div>
        </div>

        {/* 6-Milestone Dhaka Time Schedule Strip */}
        <div className="mt-8 border-t border-white/10 pt-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-display text-2xl font-extrabold uppercase tracking-wide text-cream">
              <Clock className="h-5 w-5 text-gold" />
              31st Night Schedule
            </h3>
            <span className="text-xs font-semibold text-cream/65">
              31 Dec 2026 – 1 Jan 2027 • Dhaka Time (UTC+6)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {SCHEDULE_MILESTONES.map((step) => {
              const isCurrent = step.id === activeStage.id;
              return (
                <div
                  key={step.id}
                  className={`rounded-2xl border p-3.5 transition ${
                    isCurrent
                      ? 'border-ember bg-ember/15 shadow-[0_0_24px_rgba(255,100,40,0.18)]'
                      : 'border-white/10 bg-night/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    {renderMilestoneIcon(step.id)}
                    {isCurrent && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-ember">
                        Active
                      </span>
                    )}
                  </div>
                  <div className="mt-2 font-mono text-xs font-bold text-gold">
                    {step.timeLabel}
                  </div>
                  <div className="mt-1 text-xs font-bold leading-snug text-cream">
                    {step.title}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4-Stage BBQ Process Modal */}
      {showProcessModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="4-Stage BBQ Process"
          data-no-firework="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040610]/85 p-4 backdrop-blur-sm"
          onClick={() => setShowProcessModal(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-white/15 bg-charcoal p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-cream">
                  The 4-Stage BBQ Process
                </h3>
                <p className="text-xs text-cream/70">Dhaka rooftop craft from spice bath to paratha.</p>
              </div>
              <button
                type="button"
                aria-label="Close BBQ process modal"
                onClick={() => setShowProcessModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-night text-cream hover:border-ember"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              {BBQ_PROCESS_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-night/80 p-3 sm:flex-row sm:items-center"
                >
                  <img
                    src={stage.image}
                    alt={stage.title}
                    className="aspect-[4/3] w-full rounded-xl object-cover sm:w-40"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold">
                      <span className="font-mono text-ember">STAGE {stage.step}</span>
                      <span>• {stage.time}</span>
                    </div>
                    <h4 className="mt-1 font-display text-2xl font-extrabold uppercase text-cream">
                      {stage.title}
                    </h4>
                    <p className="mt-1 text-sm text-cream/75">{stage.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
