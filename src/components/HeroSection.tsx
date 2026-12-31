'use client';

import { useState } from 'react';
import { CalendarDays, Clock, Crown, Sparkles, Ticket, Eye, Share2 } from 'lucide-react';
import { getCountdown, GRILL_START_MS, MIDNIGHT_2027_MS } from '@/lib/dhaka-time';
import type { GuestEntry } from '@/lib/types';

interface HeroSectionProps {
  nowMs: number;
  totalCount: number;
  vipCount: number;
  lockedPass: GuestEntry | null;
  sparklerMode: boolean;
  onToggleSparkler: () => void;
  onOpenClaimStandard: () => void;
  onOpenClaimVip: () => void;
  onViewLockedPass: () => void;
  onShareInvite: () => void;
  onStartFireworksShow: () => void;
  onLaunchBomb: () => void;
  onLaunchPotka: () => void;
  onLaunchFireFalls: () => void;
}

export function HeroSection({
  nowMs,
  totalCount,
  vipCount,
  lockedPass,
  sparklerMode,
  onToggleSparkler,
  onOpenClaimStandard,
  onOpenClaimVip,
  onViewLockedPass,
  onShareInvite,
  onStartFireworksShow,
  onLaunchBomb,
  onLaunchPotka,
  onLaunchFireFalls,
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

  const isLockedVip = lockedPass?.tier === 'aiub-vip';

  const fairyBulbs = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    const x = 40 + t * 1360;
    const y = 12 + Math.sin(t * Math.PI) * 34;
    const colors = ['#FFE184', '#FF9447', '#FFF4CE', '#FFCA62'];
    return { x, y, color: colors[i % colors.length], delay: (i % 6) * 0.45 };
  });

  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-white/[0.12]"
    >
      {/* Draped Dhaka Rooftop Fairy Lights (টুনি লাইট) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 z-0 h-14 overflow-hidden">
        <svg viewBox="0 0 1440 60" preserveAspectRatio="none" className="h-full w-full">
          <path
            d="M0 10 Q720 68 1440 10"
            fill="none"
            stroke="rgba(255,224,156,0.34)"
            strokeWidth="1.6"
          />
          {fairyBulbs.map((b, i) => (
            <g key={i} className="animate-bulb-glow" style={{ animationDuration: `${2.2 + (i % 3) * 0.6}s`, animationDelay: `${b.delay}s` }}>
              <circle cx={b.x} cy={b.y + 4} r="10" fill={b.color} fillOpacity="0.22" />
              <circle cx={b.x} cy={b.y + 4} r="3.8" fill={b.color} />
            </g>
          ))}
        </svg>
      </div>

      <div className="relative z-10 mx-auto max-w-[1260px] px-4 pb-8 pt-9 sm:px-6 lg:pb-14 lg:pt-14">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
          {/* Left Editorial Column */}
          <div className="flex flex-col items-center text-center lg:col-span-5 lg:items-start lg:text-left">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/30 bg-black/25 px-3 py-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-gold backdrop-blur-md">
              <CalendarDays className="h-3.5 w-3.5 text-ember" />
              <span>31 Dec 2026 • New Year&apos;s Eve</span>
            </div>

            <h1 className="relative -rotate-2 -skew-x-6 select-none font-display font-black uppercase leading-[0.84] tracking-[-0.02em]">
              <span className="title-shadow-cream block text-[3.45rem] text-cream sm:text-[5rem] lg:text-[5.9rem]">
                E-BBQ
              </span>
              <span className="mt-0.5 flex items-baseline justify-center gap-2.5 lg:justify-start">
                <span className="title-shadow-ember text-[3.45rem] text-ember sm:text-[5rem] lg:text-[5.9rem]">
                  PARTY
                </span>
                <span className="relative inline-block -rotate-6 font-fun text-[2rem] leading-none text-gold sm:text-[2.7rem] lg:text-[3.05rem]">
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

            {/* Mobile Hero Artwork */}
            <div className="relative mt-4 w-full max-w-[440px] lg:hidden">
              <div className="hero-art-frame">
                <img
                  src="/images/hero-chef.png"
                  alt="Dhaka Rooftop BBQ Chef grilling chicken under fairy lights and 2027 fireworks"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
                />
              </div>
              <div className="relative z-20 -mt-5 flex flex-wrap justify-center gap-1.5 px-1">
                <button
                  type="button"
                  onClick={onStartFireworksShow}
                  className="inline-flex items-center gap-1.5 rounded-full border border-gold/55 bg-[#0C1329]/92 px-3 py-1.5 text-[11px] font-bold text-cream shadow-xl backdrop-blur-md transition hover:border-gold active:scale-95"
                >
                  <Sparkles className="h-3.5 w-3.5 text-gold" />
                  Fireworks
                </button>
                <button
                  type="button"
                  onClick={onLaunchBomb}
                  className="inline-flex items-center gap-1 rounded-full border border-red-400/65 bg-gradient-to-r from-[#8B1A1A] to-[#D9480F] px-3 py-1.5 text-[11px] font-extrabold text-white shadow-[0_4px_18px_rgba(239,68,68,0.4)] transition hover:brightness-110 active:scale-95"
                >
                  💣 <span className="font-bangla">চকলেট বোম</span>
                </button>
                <button
                  type="button"
                  onClick={onLaunchPotka}
                  className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-gradient-to-r from-[#B45309] to-[#EA580C] px-3 py-1.5 text-[11px] font-extrabold text-cream shadow-[0_4px_14px_rgba(245,158,11,0.35)] transition hover:brightness-110 active:scale-95"
                >
                  🧨 <span className="font-bangla">পটকা</span>
                </button>
                <button
                  type="button"
                  onClick={onLaunchFireFalls}
                  className="inline-flex items-center gap-1 rounded-full border border-yellow-300/70 bg-gradient-to-r from-[#A16207] to-[#EAB308] px-3 py-1.5 text-[11px] font-extrabold text-[#1A1002] shadow-[0_4px_14px_rgba(234,179,8,0.35)] transition hover:brightness-110 active:scale-95"
                >
                  ✨ <span className="font-bangla">ঝর্ণা</span>
                </button>
              </div>
            </div>

            <p className="mt-4 max-w-md text-[15px] font-medium leading-relaxed text-slateMuted sm:text-base lg:mt-5">
              Dhaka&apos;s virtual rooftop cookout.{' '}
              <strong className="font-semibold text-cream">Chole asho!</strong>{' '}
              <span className="font-bangla text-gold-light/90">কয়লার আগুন জ্বলে গেছে।</span>
            </p>

            {/* Countdown Tiles */}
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

            {/* Always-Open Dual Pass CTAs */}
            <div className="mt-5 flex w-full max-w-[410px] flex-col gap-2.5 lg:mt-7">
              {lockedPass ? (
                <>
                  <div className="flex w-full flex-row gap-3">
                    <button
                      type="button"
                      onClick={onViewLockedPass}
                      className={`${
                        isLockedVip ? 'btn-3d-gold' : 'btn-3d-ember'
                      } inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-xs font-extrabold uppercase tracking-wide sm:text-sm`}
                    >
                      <Eye className="h-4 w-4 shrink-0" />
                      <span className="truncate">View My Pass</span>
                    </button>
                    <button
                      type="button"
                      onClick={onShareInvite}
                      className="inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border border-gold-foil/55 bg-[#151521]/90 px-4 text-xs font-extrabold text-gold-light transition hover:border-gold sm:text-sm"
                    >
                      <Share2 className="h-4 w-4 shrink-0 text-gold" />
                      <span>Invite Friends</span>
                    </button>
                  </div>
                  <div className="flex w-full gap-2">
                    <button
                      type="button"
                      onClick={onOpenClaimStandard}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-ember/45 bg-ember/15 px-3 py-2 text-[11px] font-extrabold text-amber-100 transition hover:bg-ember/25 active:scale-95"
                    >
                      <Ticket className="h-3.5 w-3.5 shrink-0 text-ember" />
                      <span>+ Claim Standard Pass</span>
                    </button>
                    <button
                      type="button"
                      onClick={onOpenClaimVip}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gold/50 bg-gold/12 px-3 py-2 text-[11px] font-extrabold text-gold-light transition hover:bg-gold/22 active:scale-95"
                    >
                      <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />
                      <span>+ Claim AIUB VIP</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex w-full flex-row gap-3">
                  <button
                    type="button"
                    onClick={onOpenClaimStandard}
                    className="btn-3d-ember inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold tracking-wide"
                  >
                    <Ticket className="h-4 w-4 shrink-0" />
                    Join the E-BBQ
                  </button>
                  <button
                    type="button"
                    onClick={onOpenClaimVip}
                    className="inline-flex h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl border border-gold-foil/55 bg-[#151521]/90 px-4 text-sm font-extrabold text-gold-light transition hover:border-gold hover:bg-[#1E1B24]"
                  >
                    <Crown className="h-4 w-4 shrink-0 text-gold" />
                    VIP Passes
                  </button>
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-medium text-slateMuted lg:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-300">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                Passes OPEN All Night
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-ember" />
                Dhaka (UTC+6)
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
            <div className="hero-art-frame w-full">
              <img
                src="/images/hero-chef.png"
                alt="Dhaka Rooftop BBQ Chef grilling chicken under fairy lights and 2027 fireworks"
                className="aspect-[16/10] w-full object-cover"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent"
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onStartFireworksShow}
                className="inline-flex items-center gap-2 rounded-full border border-gold/50 bg-black/45 px-4 py-2 text-xs font-bold text-cream shadow-lg backdrop-blur-md transition hover:border-gold hover:bg-black/60 active:scale-95"
              >
                <Sparkles className="h-3.5 w-3.5 text-gold" />
                Preview Fireworks
                <span className="border-l border-white/20 pl-2 font-mono text-[11px] text-gold">
                  12:00 AM
                </span>
              </button>
              <button
                type="button"
                onClick={onLaunchBomb}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-400/70 bg-gradient-to-r from-[#8B1A1A] to-[#D9480F] px-4 py-2 text-xs font-extrabold text-white shadow-[0_6px_22px_rgba(239,68,68,0.38)] transition hover:brightness-110 active:scale-95"
              >
                💣 Chocolate Bomb <span className="font-bangla text-amber-100">(বোম)</span>
              </button>
              <button
                type="button"
                onClick={onLaunchPotka}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/65 bg-gradient-to-r from-[#B45309] to-[#EA580C] px-4 py-2 text-xs font-extrabold text-cream shadow-[0_6px_18px_rgba(245,158,11,0.32)] transition hover:brightness-110 active:scale-95"
              >
                🧨 Lodi Potka <span className="font-bangla text-amber-100">(পটকা)</span>
              </button>
              <button
                type="button"
                onClick={onLaunchFireFalls}
                className="inline-flex items-center gap-1.5 rounded-full border border-yellow-300/75 bg-gradient-to-r from-[#A16207] to-[#EAB308] px-4 py-2 text-xs font-extrabold text-[#1A1002] shadow-[0_6px_18px_rgba(234,179,8,0.32)] transition hover:brightness-110 active:scale-95"
              >
                ✨ Fire Falls <span className="font-bangla text-[#2B1902]">(ঝর্ণা)</span>
              </button>
              <button
                type="button"
                onClick={onToggleSparkler}
                aria-pressed={sparklerMode}
                className={`rounded-full border px-3.5 py-2 text-xs font-bold backdrop-blur-md transition ${
                  sparklerMode
                    ? 'border-gold bg-gold text-[#140E02] shadow-[0_0_20px_rgba(255,202,98,0.45)]'
                    : 'border-white/20 bg-black/35 text-cream/90 hover:border-gold/55'
                }`}
              >
                {sparklerMode ? '✨ Sparkler ON' : '✨ Sparkler Pen'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
