'use client';

import { useState } from 'react';
import {
  ChefHat,
  Wind,
  RotateCw,
  Brush,
  Clock,
  BookOpen,
  X,
  Lock,
  ArrowDown,
  CalendarPlus,
} from 'lucide-react';
import {
  BBQ_PROCESS_STAGES,
  SCHEDULE_MILESTONES,
  formatDhakaClock,
  getActiveStage,
} from '@/lib/dhaka-time';
import { audioEngine } from '@/lib/audio-engine';

interface InteractiveGrillSectionProps {
  nowMs: number;
  batashCount: number;
  onBatash: () => void;
  onHeatChange?: (ratio: number) => void;
}

interface FloatingFeedback {
  id: number;
  text: string;
}

function downloadIcsReminder() {
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dhaka E-BBQ 2027//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    'UID:dhaka-ebbg-2027@rooftop',
    'DTSTAMP:20261231T100000Z',
    'DTSTART:20261231T170000Z',
    'DTEND:20261231T183000Z',
    'SUMMARY:Dhaka E-BBQ Party 2027 (Grilling & Midnight Fireworks)',
    'DESCRIPTION:Grilling starts at 11:00 PM Dhaka Time! Midnight 2027 fireworks & hot BBQ chicken + paratha.',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Dhaka E-BBQ Party 2027 starts in 15 minutes!',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Dhaka-EBBQ-2027-Reminder.ics';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function InteractiveGrillSection({
  nowMs,
  batashCount,
  onBatash,
  onHeatChange,
}: InteractiveGrillSectionProps) {
  const activeStage = getActiveStage(nowMs);
  const [heat, setHeat] = useState(215);
  const [glaze, setGlaze] = useState(28);
  const [flips, setFlips] = useState(0);
  const [combo, setCombo] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const [sparkBurst, setSparkBurst] = useState(0);
  const [smokeBurst, setSmokeBurst] = useState(0);
  const [feedbacks, setFeedbacks] = useState<FloatingFeedback[]>([]);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [reminderSaved, setReminderSaved] = useState(false);

  const pushFeedback = (text: string) => {
    const id = Date.now() + Math.random();
    setFeedbacks((prev) => [...prev.slice(-2), { id, text }]);
    setTimeout(() => {
      setFeedbacks((prev) => prev.filter((item) => item.id !== id));
    }, 1500);
  };

  const handleFan = () => {
    const next = Math.min(340, heat + 18);
    const nextCombo = combo + 1;
    setHeat(next);
    setCombo(nextCombo);
    setSparkBurst((c) => c + 1);
    onBatash();
    onHeatChange?.((next - 160) / 180);
    audioEngine.playFanWhoosh();
    if (next >= 340) {
      pushFeedback('চূলা ফুল লাল! MAX 340°C 🔥');
    } else if (nextCombo >= 5) {
      pushFeedback(`x${nextCombo} ফায়ার কম্বো! +18°C 🔥`);
    } else {
      pushFeedback('বাতাস লাগলো! +18°C 🔥');
    }
  };

  const handleFlip = () => {
    setFlips((c) => c + 1);
    setCombo((c) => c + 1);
    setIsFlipping(true);
    setSmokeBurst((c) => c + 1);
    audioEngine.playFlipSizzle();
    pushFeedback('উল্টানো হলো! Tsssh 🍗');
    setTimeout(() => setIsFlipping(false), 450);
  };

  const handleGlaze = () => {
    setGlaze((g) => Math.min(100, g + 16));
    setCombo((c) => c + 1);
    setSmokeBurst((c) => c + 1);
    setSparkBurst((c) => c + 1);
    audioEngine.playGlazeBrush();
    pushFeedback('নাগা গ্লেজ! +16% 🌶️');
  };

  const handleReminder = () => {
    downloadIcsReminder();
    setReminderSaved(true);
    setTimeout(() => setReminderSaved(false), 2400);
  };

  const heatPercent = Math.max(12, Math.min(100, ((heat - 140) / 200) * 100));

  return (
    <section id="grill" className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6 sm:py-10">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live Kitchen Bento Card */}
        <div className="studio-card flex flex-col justify-between p-5 sm:p-7 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <ChefHat className="h-5 w-5 text-ember" />
                <h2 className="text-2xl font-extrabold tracking-tight text-cream sm:text-[1.7rem]">
                  Live Kitchen
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ember/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-ember ring-1 ring-ember/35">
                  <span className="h-1.5 w-1.5 rounded-full bg-ember" />
                  Live
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="tabular-nums inline-flex items-center gap-1 rounded-full border border-gold/25 bg-gold/10 px-2.5 py-1 font-mono text-[10px] font-bold text-gold-light">
                  🌀 {batashCount.toLocaleString()} Batash
                </span>
                <button
                  type="button"
                  onClick={() => setShowProcessModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-night/80 px-3 py-1 text-[11px] font-bold text-cream/90 transition hover:border-gold/50 hover:text-gold-light"
                >
                  <BookOpen className="h-3.5 w-3.5 text-gold" />
                  4 Stages
                </button>
              </div>
            </div>

            {/* Clickable Interactive Grill Visual */}
            <div
              role="button"
              tabIndex={0}
              aria-label="Tap grill to fan the charcoal"
              onClick={handleFan}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleFan();
                }
              }}
              className={`relative mt-5 cursor-pointer overflow-hidden rounded-2xl border border-white/10 bg-night transition active:scale-[0.99] ${
                isFlipping ? 'animate-shake-flip' : ''
              }`}
            >
              <img
                src={activeStage.image}
                alt={activeStage.title}
                className="aspect-[16/10] w-full object-cover transition-transform duration-700"
                style={{
                  filter: `brightness(${0.95 + (heatPercent / 100) * 0.2}) saturate(${1 + glaze / 400})`,
                }}
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 transition-opacity duration-300"
                style={{
                  background:
                    'linear-gradient(to top, rgba(255,90,28,0.52), rgba(255,140,40,0.1), transparent)',
                  opacity: 0.24 + (heatPercent / 100) * 0.62,
                }}
              />

              {sparkBurst > 0 && (
                <div
                  key={`spark-${sparkBurst}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  {[14, 28, 42, 56, 70, 84].map((left, idx) => (
                    <span
                      key={left}
                      className="animate-spark-rise absolute bottom-10 h-2 w-2 rounded-full bg-gold-light shadow-[0_0_10px_3px_rgba(255,120,40,0.9)]"
                      style={{ left: `${left}%`, animationDelay: `${idx * 0.05}s` }}
                    />
                  ))}
                </div>
              )}

              {smokeBurst > 0 && (
                <div
                  key={`smoke-${smokeBurst}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  {[24, 50, 74].map((left, idx) => (
                    <span
                      key={left}
                      className="animate-smoke-drift absolute bottom-12 h-20 w-20 rounded-full bg-cream/25 blur-xl"
                      style={{ left: `${left}%`, animationDelay: `${idx * 0.08}s` }}
                    />
                  ))}
                </div>
              )}

              {/* Combo Streak Pill */}
              {combo >= 3 && (
                <div className="pointer-events-none absolute left-3.5 top-3.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-ember px-2.5 py-1 font-mono text-[11px] font-black uppercase text-[#160B04] shadow-lg">
                    x{combo} {combo >= 10 ? 'GRILL GOD' : combo >= 5 ? 'FIRE!' : 'COMBO'}
                  </span>
                </div>
              )}

              {/* Crisp Bangla Feedback Toasts */}
              <div className="pointer-events-none absolute inset-x-4 top-3.5 flex flex-col items-end gap-2">
                {feedbacks.map((fb) => (
                  <span
                    key={fb.id}
                    className="rounded-full border border-gold/45 bg-[#0A0E1C]/92 px-3.5 py-1.5 font-bangla text-xs font-bold text-gold-light shadow-xl backdrop-blur-md"
                  >
                    {fb.text}
                  </span>
                ))}
              </div>

              <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-2 bg-gradient-to-t from-[#0A0E1C] via-[#0A0E1C]/75 to-transparent p-4">
                <div>
                  <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-gold">
                    {activeStage.timeLabel} • Tap grill to fan
                  </span>
                  <h3 className="text-lg font-extrabold text-cream sm:text-xl">
                    {activeStage.title}
                  </h3>
                </div>
                <span className="rounded-full bg-[#0A0E1C]/85 px-3 py-1 font-bangla text-xs font-semibold text-cream/90 ring-1 ring-white/15">
                  {activeStage.banglaLabel}
                </span>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slateMuted">
                  <span>Heat</span>
                  <span className="tabular-nums font-mono text-ember">{heat}°C</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-gold to-ember transition-all duration-300"
                    style={{ width: `${heatPercent}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slateMuted">
                  <span>Glaze</span>
                  <span className="tabular-nums font-mono text-gold">{glaze}%</span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-night">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-gold-light transition-all duration-300"
                    style={{ width: `${glaze}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col items-end justify-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slateMuted">
                  Flips
                </span>
                <span className="tabular-nums font-mono text-sm font-bold text-cream">
                  {flips}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleFan}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/12 bg-elevated/80 px-2 py-3 text-center transition hover:border-ember/60 hover:bg-ember/15 active:scale-95 sm:flex-row sm:gap-2"
            >
              <Wind className="h-4 w-4 text-ember" />
              <span className="text-xs font-bold text-cream">
                Fan coals{' '}
                <span className="hidden font-bangla text-[11px] text-gold-light md:inline">
                  (বাতাস দাও)
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={handleFlip}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/12 bg-elevated/80 px-2 py-3 text-center transition hover:border-gold/60 hover:bg-gold/10 active:scale-95 sm:flex-row sm:gap-2"
            >
              <RotateCw className="h-4 w-4 text-gold" />
              <span className="text-xs font-bold text-cream">Flip chicken</span>
            </button>

            <button
              type="button"
              onClick={handleGlaze}
              className="flex flex-col items-center justify-center gap-1 rounded-2xl border border-white/12 bg-elevated/80 px-2 py-3 text-center transition hover:border-amber-400/60 hover:bg-amber-500/15 active:scale-95 sm:flex-row sm:gap-2"
            >
              <Brush className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-bold text-cream">Brush glaze</span>
            </button>
          </div>
        </div>

        {/* Right: Vertical Party Schedule + 1-Tap .ics Calendar Reminder */}
        <div
          id="schedule"
          className="studio-card flex flex-col justify-between p-5 sm:p-7 lg:col-span-5"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-ember" />
                <h2 className="text-2xl font-extrabold tracking-tight text-cream sm:text-[1.7rem]">
                  Party Schedule
                </h2>
              </div>
              <span className="tabular-nums rounded-full border border-gold/30 bg-gold/10 px-3 py-1 font-mono text-[11px] font-bold text-gold">
                {formatDhakaClock(nowMs).split(',')[1]?.trim() || 'UTC+6'}
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-slateMuted">
              31 Dec 2026 – 1 Jan 2027 • Dhaka time (UTC+6)
            </p>

            <ol className="relative mt-6 space-y-5 pl-6">
              <span
                aria-hidden="true"
                className="absolute bottom-2 left-[7px] top-2 w-px bg-white/12"
              />
              {SCHEDULE_MILESTONES.map((step) => {
                const isCurrent = step.id === activeStage.id;
                return (
                  <li key={step.id} className="relative flex items-baseline justify-between gap-3">
                    <span
                      aria-hidden="true"
                      className={`absolute -left-[22px] top-1.5 h-3 w-3 rounded-full border-2 ${
                        isCurrent
                          ? 'border-ember bg-ember shadow-[0_0_14px_3px_rgba(255,105,45,0.65)]'
                          : 'border-white/25 bg-charcoal'
                      }`}
                    />
                    <div className="min-w-0">
                      <span
                        className={`block font-mono text-xs font-bold ${
                          isCurrent ? 'text-ember' : 'text-gold/85'
                        }`}
                      >
                        {step.timeLabel}
                      </span>
                      <span
                        className={`block text-sm font-semibold ${
                          isCurrent ? 'text-cream' : 'text-cream/80'
                        }`}
                      >
                        {step.title}
                      </span>
                    </div>
                    {isCurrent && (
                      <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-widest text-ember">
                        NOW
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="mt-7 space-y-2.5">
            <button
              type="button"
              onClick={handleReminder}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gold/40 bg-gold/10 px-4 py-3 text-xs font-extrabold uppercase tracking-wide text-gold-light transition hover:bg-gold/20"
            >
              <CalendarPlus className="h-4 w-4 text-gold" />
              {reminderSaved ? 'Calendar Reminder Saved (.ics)!' : 'Remind Me at 11 PM (.ics)'}
            </button>

            <a
              href="#drops"
              className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-night/80 px-4 py-3 transition hover:border-gold/40"
            >
              <div className="flex items-center gap-3">
                <Lock className="h-4 w-4 shrink-0 text-gold" />
                <div>
                  <div className="text-xs font-bold text-cream">First surprise drops at 11 PM</div>
                  <div className="text-[11px] text-slateMuted">
                    5 sealed drops auto-unlock on Dhaka time.
                  </div>
                </div>
              </div>
              <ArrowDown className="h-4 w-4 shrink-0 text-gold" />
            </a>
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
                <h3 className="font-display text-3xl font-black uppercase tracking-wide text-cream">
                  The 4-Stage BBQ Process
                </h3>
                <p className="text-xs text-slateMuted">
                  Dhaka rooftop craft from spice bath to golden paratha.
                </p>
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
                    <p className="mt-1 text-sm text-slateMuted">{stage.subtitle}</p>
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
