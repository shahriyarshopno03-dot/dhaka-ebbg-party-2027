'use client';

import { useState } from 'react';
import { CalendarDays, Clock, Crown, Sparkles, Ticket, Square } from 'lucide-react';
import { getCountdown, GRILL_START_MS, MIDNIGHT_2027_MS } from '@/lib/dhaka-time';

interface HeroSectionProps {
  nowMs: number;
  totalCount: number;
  vipCount: number;
  showActive: boolean;
  onStartFireworksShow: () => void;
  onStopFireworksShow: () => void;
}

export function HeroSection({
  nowMs,
  totalCount,
  vipCount,
  showActive,
  onStartFireworksShow,
  onStopFireworksShow,
}: HeroSectionProps) {
  const [targetMode, setTargetMode] = useState<'grill' | 'midnight'>('grill');

  const grillCd = getCountdown(GRILL_START_MS, nowMs);
  const midnightCd = getCountdown(MIDNIGHT_2027_MS, nowMs);
  const activeCd = targetMode === 'grill' && !grillCd.isPast ? grillCd : midnightCd;
  const activeLabel = midnightCd.isPast
    ? 'IT IS OFFICIALLY 2027 IN DHAKA!'
    : targetMode === 'grill' && !grillCd.isPast
      ? 'GRILLING BEGINS IN'
      : 'NEW YEAR 2027 IN';

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-white/[0.08] bg-night"
    >
      {/* Subtle ambient rooftop glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-[480px] w-[520px] rounded-full bg-ember/[0.12] blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 h-[260px] w-[420px] rounded-full bg-gold/[0.07] blur-[120px]"
      />

      <div className="relative mx-auto max-w-[1220px] px-4 pb-8 pt-6 sm:px-6 lg:pb-14 lg:pt-12">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="flex flex-col items-center text-center lg:col-span-5 lg:items-start lg:text-left">
            <div className="mb-3 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
              <CalendarDays className="h-3.5 w-3.5 text-ember" />
              <span>31 Dec 2026 • New Year&apos;s Eve</span>
            </div>

            {/* Tilted Agency Display Lockup */}
            <h1 className="relative -rotate-2 -skew-x-6 select-none font-display font-black uppercase leading-[0.84] tracking-[-0.02em]">
              <span className="title-shadow-cream block text-[3.4rem] text-cream sm:text-[5rem] lg:text-[5.8rem]">
                E-BBQ
              </span>
              <span className="mt-0.5 flex items-baseline justify-center gap-2.5 lg:justify-start">
                <span className="title-shadow-ember text-[3.4rem] text-ember sm:text-[5rem] lg:text-[5.8rem]">
                  PARTY
                </span>
                <span className="relative inline-block -rotate-6 font-fun text-[1.95rem] leading-none text-gold sm:text-[2.7rem] lg:text-[3rem]">
                  2027
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 110 12"
                    className="mt-0.5 h-2.5 w-full text-gold"
                  >
                    <path
                      d="M3 8.5 Q54 1.5 107 6.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </span>
            </h1>

            {/* Mobile Hero Artwork (Cleanly framed inside first screen) */}
            <div className="relative mt-4 w-full max-w-[440px] lg:hidden">
              <div className="hero-art-mask overflow-hidden rounded-3xl">
                <img
                  src="/images/hero-chef.png"
                  alt="Dhaka Rooftop BBQ Chef grilling chicken under fairy lights and 2027 fireworks"
                  className="aspect-[16/10] w-full object-cover"
                />
              </div>
              <div className="relative z-20 -mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={showActive ? onStopFireworksShow : onStartFireworksShow}
                  className="inline-flex items-center gap-2 rounded-full border border-gold/45 bg-[#0C1122]/90 px-4 py-2 text-xs font-bold text-cream shadow-xl backdrop-blur-md transition hover:border-gold"
                >
                  {showActive ? (
                    <>
                      <Square className="h-3 w-3 fill-ember text-ember" />
                      Stop Fireworks
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-gold" />
                      Preview Fireworks
                      <span className="border-l border-white/20 pl-2 font-mono text-[11px] text-gold">
                        12:00 AM
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="mt-4 max-w-md text-[15px] font-medium leading-relaxed text-slateMuted sm:text-base lg:mt-5">
              Dhaka&apos;s virtual rooftop cookout.{' '}
              <strong className="font-semibold text-cream">Chole asho!</strong>{' '}
              <span className="font-bangla text-gold-light/90">কয়লার আগুন জ্বলে গেছে।</span>
            </p>

            {/* Minimal Countdown Switch & Floating Tiles */}
            <div className="mt-5 w-full max-w-[410px] lg:mt-6">
              <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-gold">
                <span className="inline-flex items-center gap-1.5">
                  <span className="text-ember">●</span> {activeLabel}
                </span>
                {!grillCd.isPast && (
                  <div className="inline-flex rounded-full border border-white/10 bg-charcoal p-0.5 text-[10px] font-bold tracking-wider">
                    <button
                      type="button"
                      onClick={() => setTargetMode('grill')}
                      className={`rounded-full px-2.5 py-0.5 transition ${
                        targetMode === 'grill' ? 'bg-ember text-[#140B04]' : 'text-cream/65'
                      }`}
                    >
                      11 PM
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetMode('midnight')}
                      className={`rounded-full px-2.5 py-0.5 transition ${
                        targetMode === 'midnight' ? 'bg-gold text-[#140E02]' : 'text-cream/65'
                      }`}
                    >
                      12 AM
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] items-center gap-1.5 sm:gap-2">
                {[
                  { label: 'Days', value: activeCd.days },
                  { label: 'Hours', value: activeCd.hours },
                  { label: 'Mins', value: activeCd.minutes },
                  { label: 'Secs', value: activeCd.seconds },
                ].map((unit, idx) => (
                  <div key={unit.label} className="contents">
                    <div className="countdown-tile flex flex-col items-center rounded-2xl py-2.5 sm:py-3.5">
                      <span className="tabular-nums font-display text-[2rem] font-black leading-none text-gold sm:text-[2.6rem]">
                        {unit.value}
                      </span>
                      <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-slateMuted">
                        {unit.label}
                      </span>
                    </div>
                    {idx < 3 && (
                      <span
                        aria-hidden="true"
                        className="font-display text-2xl font-black text-ember/80"
                      >
                        :
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Dual CTAs */}
            <div className="mt-5 flex w-full max-w-[410px] flex-row gap-3 lg:mt-7">
              <a
                href="#join"
                className="btn-3d-ember inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold tracking-wide"
              >
                <Ticket className="h-4 w-4" />
                Join the E-BBQ
              </a>
              <a
                href="#vip-passes"
                className="inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border border-gold-foil/55 bg-[#151521]/90 px-4 text-sm font-extrabold text-gold-light transition hover:border-gold hover:bg-[#1E1B24]"
              >
                <Crown className="h-4 w-4 text-gold" />
                VIP Passes
              </a>
            </div>

            {/* Clean Metadata Caption */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs font-medium text-slateMuted lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-ember" />
                11:00 PM Dhaka (UTC+6)
              </span>
              <span aria-hidden="true">•</span>
              <span>
                <strong className="tabular-nums text-cream">{totalCount}</strong> joined
              </span>
              <span aria-hidden="true">•</span>
              <span>
                <strong className="tabular-nums text-gold-light">{vipCount}</strong> AIUB VIPs
              </span>
            </div>
          </div>

          {/* Right Desktop Mascot Canvas */}
          <div className="relative hidden lg:col-span-7 lg:flex lg:flex-col lg:items-center">
            <div className="hero-art-mask w-full overflow-hidden rounded-[28px]">
              <img
                src="/images/hero-chef.png"
                alt="Dhaka Rooftop BBQ Chef grilling chicken under fairy lights and 2027 fireworks"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>

            {/* Cleanly placed BELOW illustration — zero overlap with grill/chicken */}
            <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={showActive ? onStopFireworksShow : onStartFireworksShow}
                className="inline-flex items-center gap-2 rounded-full border border-gold/45 bg-charcoal/90 px-4 py-2 text-xs font-bold text-cream shadow-lg transition hover:border-gold hover:bg-elevated"
              >
                {showActive ? (
                  <>
                    <Square className="h-3 w-3 fill-ember text-ember" />
                    Stop Fireworks Preview
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-gold" />
                    Preview Fireworks
                    <span className="border-l border-white/20 pl-2 font-mono text-[11px] text-gold">
                      12:00 AM
                    </span>
                  </>
                )}
              </button>
              <span className="text-xs text-slateMuted">
                Tap anywhere on the sky to launch fireworks
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bug Fix #3: Sleek bottom-center STOP SHOW pill — never overlaps grill glaze % */}
      {showActive && (
        <div
          data-no-firework="true"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-gold/45 bg-[#0A0E1C]/95 px-4 py-2.5 shadow-[0_12px_40px_rgba(0,0,0,0.65)] backdrop-blur-xl"
        >
          <span className="flex items-center gap-1.5 text-xs font-bold text-gold-light whitespace-nowrap">
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            2027 Fireworks Show
          </span>
          <button
            type="button"
            onClick={onStopFireworksShow}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-ember px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#160B04] transition hover:brightness-110"
          >
            <Square className="h-2.5 w-2.5 fill-current" />
            Stop Show
          </button>
        </div>
      )}
    </section>
  );
}
