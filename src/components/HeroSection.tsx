'use client';

import { useState } from 'react';
import { CalendarDays, Clock, Crown, Sparkles, Ticket, Users, Square } from 'lucide-react';
import {
  formatDhakaClock,
  getCountdown,
  GRILL_START_MS,
  MIDNIGHT_2027_MS,
} from '@/lib/dhaka-time';

interface HeroSectionProps {
  nowMs: number;
  totalCount: number;
  vipCount: number;
  showActive: boolean;
  onStartFireworksShow: () => void;
  onStopFireworksShow: () => void;
}

const FAIRY_BULBS = Array.from({ length: 14 }, (_, i) => i);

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
  const activeLabel =
    midnightCd.isPast
      ? 'IT IS OFFICIALLY 2027 IN DHAKA!'
      : targetMode === 'grill' && !grillCd.isPast
        ? 'GRILLING BEGINS IN (11:00 PM DHAKA)'
        : 'NEW YEAR 2027 FIREWORKS IN (12:00 AM)';

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-white/10 bg-[#090E1D]"
    >
      {/* Warm Golden Fairy Lights Garland */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative mx-auto flex h-8 max-w-6xl items-start justify-between overflow-hidden px-2"
      >
        <svg
          className="absolute inset-x-0 top-0 h-8 w-full text-gold/30"
          preserveAspectRatio="none"
          viewBox="0 0 1200 32"
        >
          <path
            d="M0,4 Q150,28 300,6 T600,6 T900,6 T1200,4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
        {FAIRY_BULBS.map((idx) => (
          <span
            key={idx}
            className="animate-fairy-twinkle relative mt-2 h-2.5 w-2.5 rounded-full bg-gold-light shadow-[0_0_12px_4px_rgba(248,193,70,0.65)] sm:h-3 sm:w-3"
            style={{
              marginTop: `${idx % 2 === 0 ? 10 : 18}px`,
              animationDelay: `${idx * 0.18}s`,
            }}
          />
        ))}
      </div>

      {/* Main ambient warm rooftop radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-0 h-[480px] w-[480px] rounded-full bg-ember/15 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/4 h-[260px] w-[420px] rounded-full bg-gold/10 blur-[110px]"
      />

      <div className="relative mx-auto grid max-w-6xl grid-cols-1 items-center gap-6 px-4 pb-10 pt-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:pb-16 lg:pt-8">
        {/* Left column: Headline, Countdown & CTAs */}
        <div className="flex flex-col items-center text-center lg:col-span-6 lg:items-start lg:text-left">
          <div className="mb-3 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-gold sm:text-sm">
            <CalendarDays className="h-4 w-4 text-ember" />
            <span>31 Dec 2026 – 1 Jan 2027 • Dhaka Time</span>
          </div>

          <h1 className="title-shadow font-display text-[3.65rem] font-extrabold uppercase italic leading-[0.88] tracking-tight text-cream sm:text-[5rem] lg:text-[5.5rem]">
            DHAKA
            <span className="block text-ember">E-BBQ 2027</span>
          </h1>

          <p className="mt-4 max-w-lg text-base font-medium leading-relaxed text-cream/85 sm:text-lg">
            The rooftop New Year&apos;s Eve cookout where everyone joins free, fans the virtual{' '}
            <span className="font-bangla font-semibold text-gold-light">কয়লার আগুন</span>, and
            claims a custom party pass.
          </p>

          {/* Compact stats line */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold text-cream/75 lg:justify-start">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-ember" />
              <strong className="text-cream">{totalCount}</strong> joined
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Crown className="h-3.5 w-3.5 text-gold" />
              <strong className="text-gold-light">{vipCount}</strong> AIUB VIPs
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-gold-light/90">
              <Clock className="h-3.5 w-3.5 text-gold" />
              Dhaka: {formatDhakaClock(nowMs)}
            </span>
          </div>

          {/* Mobile hero art sits neatly between subtitle & countdown for strong thumb reach */}
          <div className="relative my-5 w-full max-w-[440px] lg:hidden">
            <div className="hero-art-mask overflow-hidden rounded-3xl">
              <img
                src="/images/hero-chef.png"
                alt="Charismatic Dhaka Rooftop BBQ Chef grilling chicken with fairy lights and 2027 fireworks"
                className="aspect-video w-full object-cover"
              />
            </div>
            <p className="mt-1.5 text-center text-[11px] font-semibold tracking-wide text-gold-light/85">
              ✨ Tap anywhere on the night sky to launch fireworks
            </p>
          </div>

          {/* Dual Countdown Switcher */}
          <div className="mt-2 w-full max-w-md rounded-2xl border border-white/15 bg-charcoal/85 p-3.5 shadow-2xl sm:p-4 lg:mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-gold">
                {activeLabel}
              </span>
              {!grillCd.isPast && (
                <div className="inline-flex rounded-full border border-white/10 bg-night/80 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setTargetMode('grill')}
                    className={`rounded-full px-2.5 py-0.5 transition ${
                      targetMode === 'grill' ? 'bg-ember text-[#160904]' : 'text-cream/70'
                    }`}
                  >
                    11 PM Grill
                  </button>
                  <button
                    type="button"
                    onClick={() => setTargetMode('midnight')}
                    className={`rounded-full px-2.5 py-0.5 transition ${
                      targetMode === 'midnight' ? 'bg-gold text-[#161004]' : 'text-cream/70'
                    }`}
                  >
                    12 AM 2027
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {[
                { label: 'Days', value: activeCd.days },
                { label: 'Hours', value: activeCd.hours },
                { label: 'Mins', value: activeCd.minutes },
                { label: 'Secs', value: activeCd.seconds },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col items-center rounded-xl border border-white/10 bg-[#171E34] px-1 py-2.5 sm:py-3"
                >
                  <span className="font-mono text-2xl font-bold leading-none text-gold sm:text-4xl">
                    {item.value}
                  </span>
                  <span className="mt-1.5 text-[10px] font-bold uppercase tracking-widest text-cream/65">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Primary CTAs */}
          <div className="mt-5 flex w-full max-w-md flex-col gap-3 sm:flex-row lg:max-w-none lg:flex-wrap">
            <a
              href="#join"
              className="btn-3d-ember inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ember px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#180A04] sm:flex-none"
            >
              <Ticket className="h-4 w-4" />
              Join the E-BBQ
            </a>
            <a
              href="#vip-passes"
              className="btn-3d-gold inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide sm:flex-none"
            >
              <Crown className="h-4 w-4" />
              AIUB VIP Pass
            </a>
          </div>

          {/* Midnight Fireworks Preview Button */}
          <div className="relative z-20 mt-3 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            {showActive ? (
              <button
                type="button"
                onClick={onStopFireworksShow}
                className="inline-flex items-center gap-2 rounded-full border border-ember/70 bg-ember/25 px-4 py-2 text-xs font-bold text-cream shadow-lg transition hover:bg-ember/40"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                Stop Fireworks Preview
              </button>
            ) : (
              <button
                type="button"
                onClick={onStartFireworksShow}
                className="inline-flex items-center gap-2 rounded-full border border-gold/45 bg-gold/10 px-4 py-2 text-xs font-bold text-gold-light transition hover:bg-gold/20"
              >
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                Preview 12:00 AM Fireworks Show
              </button>
            )}
            <span className="hidden text-xs font-medium text-cream/60 sm:inline">
              or tap the sky anywhere
            </span>
          </div>
          {showActive && (
            <button
              type="button"
              onClick={onStopFireworksShow}
              className="fixed bottom-4 right-4 z-50 inline-flex items-center gap-2 rounded-full border border-ember bg-[#090E1D]/95 px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-cream shadow-2xl transition hover:bg-ember hover:text-[#180A04]"
            >
              <Square className="h-3 w-3 fill-current" />
              Stop Show
            </button>
          )}
        </div>

        {/* Right column: Desktop Hero Mascot Art */}
        <div className="relative hidden lg:col-span-6 lg:block">
          <div className="relative">
            <div className="hero-art-mask overflow-hidden rounded-[2rem]">
              <img
                src="/images/hero-chef.png"
                alt="Dhaka Rooftop BBQ Chef Mascot grilling sizzling chicken under fairy lights and 2027 fireworks"
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
            <div className="mt-2 flex items-center justify-center gap-2 text-xs font-semibold text-gold-light/85">
              <Sparkles className="h-3.5 w-3.5 text-gold" />
              Tap anywhere on the night sky to launch custom fireworks
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Dhaka Rooftop Skyline Silhouette */}
      <div aria-hidden="true" className="pointer-events-none h-8 w-full overflow-hidden opacity-35">
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" className="h-full w-full fill-[#060913]">
          <path d="M0,40 L0,20 L55,20 L55,10 L92,10 L92,26 L130,26 L130,6 L170,6 L170,22 L230,22 L230,14 L265,14 L265,30 L320,30 L320,4 L365,4 L365,24 L420,24 Q470,-6 520,24 L590,24 L590,12 L640,12 L640,28 L700,28 L700,8 L752,8 L752,20 L820,20 L820,5 L868,5 L868,26 L930,26 L930,14 L980,14 L980,22 L1045,22 L1045,9 L1100,9 L1100,24 L1155,24 L1155,15 L1200,15 L1200,40 Z" />
        </svg>
      </div>
    </section>
  );
}
