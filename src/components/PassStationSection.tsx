'use client';

import { Crown, Lock, Sparkles, Eye } from 'lucide-react';
import type { GuestEntry } from '@/lib/types';

interface PassStationSectionProps {
  nextVipCode: string;
  lockedPass: GuestEntry | null;
  inviterName: string;
  onOpenClaimVip: () => void;
  onViewLockedPass: () => void;
}

export function PassStationSection({
  nextVipCode,
  lockedPass,
  inviterName,
  onOpenClaimVip,
  onViewLockedPass,
}: PassStationSectionProps) {
  const hasVipPass = lockedPass?.tier === 'aiub-vip';
  const hasStandardPass = lockedPass?.tier === 'standard';

  return (
    <section
      id="vip-passes"
      className="mx-auto max-w-[1220px] scroll-mt-28 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="vip-banner-surface overflow-hidden rounded-[26px] p-6 sm:p-10">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Clean Editorial VIP Pitch (zero sprawling inline form!) */}
          <div className="order-2 lg:order-1 lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
                <Crown className="h-4 w-4" />
                AIUB Exclusive
              </span>
              {inviterName && (
                <span className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[11px] font-bold text-gold-light">
                  Invited by {inviterName}
                </span>
              )}
            </div>

            <h2 className="mt-2 font-display text-5xl font-black uppercase leading-[0.95] text-cream sm:text-6xl">
              VIP Passes
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-slateMuted sm:text-[15px]">
              For students of{' '}
              <strong className="text-cream">American International University-Bangladesh</strong>.
              Claim a numbered 24K gold pass with your name, department &amp; scannable invite QR
              code.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {hasVipPass ? (
                <button
                  type="button"
                  onClick={onViewLockedPass}
                  className="btn-3d-gold inline-flex h-[54px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold uppercase tracking-wide"
                >
                  <Eye className="h-4 w-4" />
                  View My VIP Pass ({lockedPass.passCode})
                </button>
              ) : hasStandardPass ? (
                <button
                  type="button"
                  onClick={onViewLockedPass}
                  className="inline-flex h-[54px] items-center justify-center gap-2 rounded-2xl border border-gold-foil/55 bg-gold-foil/12 px-5 text-sm font-bold text-gold-light transition hover:bg-gold-foil/20"
                >
                  <Lock className="h-4 w-4 text-gold" />
                  1 Pass Claimed (#{lockedPass.passCode}) • View
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onOpenClaimVip}
                  className="btn-3d-gold inline-flex h-[54px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold uppercase tracking-wide"
                >
                  <Sparkles className="h-4 w-4" />
                  Claim AIUB VIP Pass
                </button>
              )}
            </div>

            <p className="mt-3.5 text-[11px] font-medium text-slateMuted/80">
              1 official pass per device · Self-declared student entry · Independent fan event
            </p>
          </div>

          {/* Right: Tilted Luxury 24K Gold Card Showcase */}
          <div className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-6">
            <button
              type="button"
              onClick={lockedPass ? onViewLockedPass : onOpenClaimVip}
              className="group relative w-full max-w-[400px] -rotate-3 overflow-hidden rounded-[22px] border-2 border-gold-foil/80 bg-[#090B12] p-5 text-left shadow-[0_30px_65px_rgba(0,0,0,0.68)] transition duration-500 hover:rotate-0 hover:scale-[1.02]"
            >
              {/* Animated metallic sheen sweep */}
              <div
                aria-hidden="true"
                className="animate-gold-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FCEAB0]/22 to-transparent"
              />

              <div className="relative overflow-hidden rounded-xl border border-gold-foil/35">
                <img
                  src="/images/pass-aiub-vip-header.png"
                  alt="Gold-foil AIUB VIP BBQ Chef mascot artwork"
                  className="aspect-[16/7] w-full object-cover object-right"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#090B12] via-[#090B12]/72 to-transparent" />
                <div className="absolute inset-y-0 left-3.5 flex flex-col justify-center">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-gold">
                    <Crown className="h-3 w-3" />
                    AIUB VIP
                  </span>
                  <span className="font-display text-3xl font-black uppercase leading-none text-gold-light">
                    E-BBQ PARTY
                  </span>
                  <span className="font-fun text-lg leading-none text-gold">2027</span>
                </div>
              </div>

              <div className="mt-4 flex items-end justify-between gap-2 border-b border-dashed border-gold-foil/35 pb-3.5">
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-gold/80">
                    {hasVipPass ? 'Official Pass Holder' : 'Limited Gold Edition'}
                  </span>
                  <div className="truncate text-xl font-extrabold text-gold-light">
                    {hasVipPass ? lockedPass.name : 'Claim Your Gold Pass'}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-slateMuted">
                    {hasVipPass
                      ? `${lockedPass.department || 'AIUB Student'} • ${lockedPass.role}`
                      : 'Tap to unlock your numbered pass + QR'}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-gold-foil/45 bg-gold-foil/12 px-2.5 py-1 font-mono text-[11px] font-bold text-gold-light">
                  {hasVipPass ? lockedPass.passCode : nextVipCode}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-slateMuted">
                <span>31 DEC 2026 • DHAKA</span>
                <span className="text-gold">
                  {hasVipPass ? 'VIEW & DOWNLOAD ↗' : 'CLAIM NOW ↗'}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
