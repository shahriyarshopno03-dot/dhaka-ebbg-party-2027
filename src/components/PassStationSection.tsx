'use client';

import { useState } from 'react';
import {
  Ticket,
  Crown,
  ShieldCheck,
  Sparkles,
  Eye,
  AlertCircle,
} from 'lucide-react';
import { PARTY_ROLES, type GuestEntry, type PartyRole } from '@/lib/types';

interface PassStationSectionProps {
  nextVipCode: string;
  nextStandardCode: string;
  entryClosed: boolean;
  inviterName: string;
  savedStandardPass: GuestEntry | null;
  savedVipPass: GuestEntry | null;
  onClaimStandard: (input: {
    name: string;
    location: string;
    role: PartyRole;
    shoutout: string;
  }) => Promise<void>;
  onClaimVip: (input: {
    name: string;
    department: string;
    location: string;
    role: PartyRole;
    shoutout: string;
    isAiubStudent: boolean;
  }) => Promise<void>;
  onReopenPass: (guest: GuestEntry) => void;
}

export function PassStationSection({
  nextVipCode,
  nextStandardCode,
  entryClosed,
  inviterName,
  savedStandardPass,
  savedVipPass,
  onClaimStandard,
  onClaimVip,
  onReopenPass,
}: PassStationSectionProps) {
  const [stdName, setStdName] = useState('');
  const [stdLocation, setStdLocation] = useState('');
  const [stdRole, setStdRole] = useState<PartyRole>('Only Here to Eat');
  const [stdShoutout, setStdShoutout] = useState('');
  const [stdSubmitting, setStdSubmitting] = useState(false);
  const [stdError, setStdError] = useState('');

  const [vipName, setVipName] = useState('');
  const [vipDept, setVipDept] = useState('');
  const [vipLocation, setVipLocation] = useState('');
  const [vipRole, setVipRole] = useState<PartyRole>('Grill Master');
  const [vipShoutout, setVipShoutout] = useState('');
  const [isAiub, setIsAiub] = useState(false);
  const [vipSubmitting, setVipSubmitting] = useState(false);
  const [vipError, setVipError] = useState('');

  const submitStandard = async (e: React.FormEvent) => {
    e.preventDefault();
    setStdError('');
    if (!stdName.trim()) {
      setStdError('Please enter your name or nickname.');
      return;
    }
    if (!stdLocation.trim()) {
      setStdError('Please add your area or city (e.g., Dhanmondi, Dhaka).');
      return;
    }
    setStdSubmitting(true);
    try {
      await onClaimStandard({
        name: stdName.trim(),
        location: stdLocation.trim(),
        role: stdRole,
        shoutout: stdShoutout.trim(),
      });
      setStdName('');
      setStdLocation('');
      setStdShoutout('');
    } catch (err) {
      setStdError(err instanceof Error ? err.message : 'Could not issue pass.');
    } finally {
      setStdSubmitting(false);
    }
  };

  const submitVip = async (e: React.FormEvent) => {
    e.preventDefault();
    setVipError('');
    if (!vipName.trim()) {
      setVipError('Please enter your full name for the AIUB VIP Pass.');
      return;
    }
    if (!isAiub) {
      setVipError('Please check the confirmation box: Yes, I am an AIUB student.');
      return;
    }
    setVipSubmitting(true);
    try {
      await onClaimVip({
        name: vipName.trim(),
        department: vipDept.trim(),
        location: vipLocation.trim() || 'AIUB Campus, Kuratoli',
        role: vipRole,
        shoutout: vipShoutout.trim(),
        isAiubStudent: true,
      });
      setVipName('');
      setVipDept('');
      setVipLocation('');
      setVipShoutout('');
    } catch (err) {
      setVipError(err instanceof Error ? err.message : 'Could not issue AIUB VIP pass.');
    } finally {
      setVipSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1220px] space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      {/* TIER 2 HIGHLIGHT BANNER: Luxury AIUB VIP Passes (Live tilted card preview + sleek form!) */}
      <div
        id="vip-passes"
        className="vip-banner-surface scroll-mt-28 overflow-hidden rounded-[26px] p-6 sm:p-9"
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Form */}
          <div className="order-2 lg:order-1 lg:col-span-7">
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

            <h2 className="mt-2 font-display text-4xl font-black uppercase leading-none text-cream sm:text-5xl">
              VIP Passes — AIUB Edition
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slateMuted">
              For students of{' '}
              <strong className="text-cream">American International University-Bangladesh</strong>.
              Claim a numbered metallic-gold pass with your name &amp; department.
            </p>

            <form onSubmit={submitVip} className="mt-6 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  id="vip-name"
                  type="text"
                  value={vipName}
                  onChange={(e) => setVipName(e.target.value)}
                  placeholder="Your name (e.g., Shahriyar Shopno) *"
                  aria-label="AIUB student name"
                  maxLength={32}
                  className="w-full rounded-xl border border-gold-foil/30 bg-[#080B13] px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                />
                <input
                  id="vip-dept"
                  type="text"
                  value={vipDept}
                  onChange={(e) => setVipDept(e.target.value)}
                  placeholder="Dept / Batch (optional, e.g., CSE • 23-2)"
                  aria-label="Department or batch"
                  maxLength={28}
                  className="w-full rounded-xl border border-gold-foil/30 bg-[#080B13] px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  id="vip-location"
                  type="text"
                  value={vipLocation}
                  onChange={(e) => setVipLocation(e.target.value)}
                  placeholder="Area / Hostel (optional)"
                  aria-label="Area or hostel"
                  maxLength={40}
                  className="w-full rounded-xl border border-gold-foil/30 bg-[#080B13] px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                />
                <select
                  id="vip-role"
                  aria-label="VIP role badge"
                  value={vipRole}
                  onChange={(e) => setVipRole(e.target.value as PartyRole)}
                  className="w-full rounded-xl border border-gold-foil/30 bg-[#080B13] px-4 py-3 text-sm text-cream focus:border-gold focus:outline-none"
                >
                  {PARTY_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.emoji} {r.id}
                    </option>
                  ))}
                </select>
              </div>

              <input
                id="vip-shoutout"
                type="text"
                value={vipShoutout}
                onChange={(e) => setVipShoutout(e.target.value)}
                placeholder="Shoutout (optional — e.g., AIUB C-Building squad ready!)"
                aria-label="VIP shoutout"
                maxLength={90}
                className="w-full rounded-xl border border-gold-foil/30 bg-[#080B13] px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />

              <label
                htmlFor="aiub-confirm-checkbox"
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-gold-foil/40 bg-gold-foil/10 px-4 py-3 transition hover:bg-gold-foil/15"
              >
                <input
                  id="aiub-confirm-checkbox"
                  type="checkbox"
                  checked={isAiub}
                  onChange={(e) => {
                    setIsAiub(e.target.checked);
                    if (e.target.checked) setVipError('');
                  }}
                  className="h-5 w-5 shrink-0 accent-[#E8BA4C]"
                />
                <span className="text-sm font-bold text-gold-light">
                  Yes, I am an AIUB student
                </span>
              </label>

              {vipError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-gold/50 bg-gold/10 px-3.5 py-2.5 text-xs font-bold text-gold-light"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
                  {vipError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="submit"
                  disabled={vipSubmitting}
                  className="btn-3d-gold inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold uppercase tracking-wide disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4" />
                  {vipSubmitting ? 'Minting Gold Pass...' : 'Claim AIUB VIP Pass'}
                </button>
                {savedVipPass && (
                  <button
                    type="button"
                    onClick={() => onReopenPass(savedVipPass)}
                    className="inline-flex h-[52px] items-center gap-2 rounded-2xl border border-gold-foil/40 bg-black/40 px-4 text-xs font-bold text-gold-light transition hover:border-gold"
                  >
                    <Eye className="h-4 w-4 text-gold" />
                    My Pass ({savedVipPass.passCode})
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slateMuted/80">
                Self-declared student entry · Independent rooftop fan event
              </p>
            </form>
          </div>

          {/* Right: Live-Updating Tilted Metallic Gold VIP Card Preview */}
          <div className="order-1 flex flex-col items-center justify-center lg:order-2 lg:col-span-5">
            <div className="relative w-full max-w-[390px] -rotate-2 overflow-hidden rounded-[22px] border-2 border-gold-foil/80 bg-[#090B12] p-5 shadow-[0_28px_60px_rgba(0,0,0,0.65)] transition duration-500 hover:rotate-0">
              {/* Animated metallic sheen sweep */}
              <div
                aria-hidden="true"
                className="animate-gold-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FCEAB0]/20 to-transparent"
              />

              <div className="relative overflow-hidden rounded-xl border border-gold-foil/30">
                <img
                  src="/images/pass-aiub-vip-header.png"
                  alt="Gold-foil AIUB VIP BBQ Chef mascot artwork"
                  className="aspect-[16/7] w-full object-cover object-right"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#090B12] via-[#090B12]/70 to-transparent" />
                <div className="absolute inset-y-0 left-3.5 flex flex-col justify-center">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest text-gold">
                    <Crown className="h-3 w-3" />
                    AIUB VIP
                  </span>
                  <span className="font-display text-3xl font-black uppercase leading-none text-gold-light">
                    E-BBQ
                  </span>
                  <span className="font-fun text-lg leading-none text-gold">2027</span>
                </div>
              </div>

              <div className="mt-4 flex items-end justify-between gap-2 border-b border-dashed border-gold-foil/35 pb-3.5">
                <div className="min-w-0">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-gold/80">
                    Verified Guest
                  </span>
                  <div className="truncate font-sans text-xl font-extrabold text-gold-light">
                    {vipName.trim() || 'Your Name Here'}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-slateMuted">
                    {vipDept.trim() || 'AIUB Dept • Batch'} • {vipRole}
                  </div>
                </div>
                <span className="shrink-0 rounded-lg border border-gold-foil/40 bg-gold-foil/10 px-2.5 py-1 font-mono text-[11px] font-bold text-gold-light">
                  {nextVipCode}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-slateMuted">
                <span>31 DEC 2026 • DHAKA</span>
                <span className="text-gold">LIVE PREVIEW</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* TIER 1: Standard Entry ("Join the E-BBQ" — Open to Everyone) */}
      <div
        id="join"
        className="studio-card scroll-mt-28 p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-[0.16em] text-ember">
                <Ticket className="h-4 w-4" />
                General Entry • Open to All
              </span>
              {inviterName && (
                <span className="rounded-full border border-ember/35 bg-ember/15 px-2.5 py-0.5 text-[11px] font-bold text-cream">
                  Invited by {inviterName}
                </span>
              )}
            </div>

            <h2 className="mt-2 font-display text-4xl font-black uppercase leading-none text-cream sm:text-5xl">
              Join the E-BBQ
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slateMuted">
              Any university, college, school, or friend anywhere in Bangladesh. Claim your free
              numbered rooftop ticket (<span className="font-mono text-gold">#{nextStandardCode}</span>).
            </p>

            {/* Standard Pass Artwork Strip */}
            <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-night">
              <img
                src="/images/pass-standard-header.png"
                alt="Dhaka Rooftop Standard E-BBQ Pass mascot artwork"
                className="aspect-[16/7] w-full object-cover object-right"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#0A0E1C] via-[#0A0E1C]/65 to-transparent" />
              <div className="absolute inset-y-0 left-4 flex flex-col justify-center">
                <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-gold">
                  #{nextStandardCode}
                </span>
                <span className="font-sans text-lg font-extrabold text-cream">
                  {stdName.trim() || 'Your Rooftop Pass'}
                </span>
                <span className="text-[11px] font-semibold text-ember">{stdRole}</span>
              </div>
            </div>

            {entryClosed && (
              <p className="mt-3 text-xs font-semibold text-ember">
                Grilling is live—late-entry passes remain open tonight!
              </p>
            )}
          </div>

          <form onSubmit={submitStandard} className="space-y-4 lg:col-span-7">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                id="std-name"
                type="text"
                value={stdName}
                onChange={(e) => setStdName(e.target.value)}
                placeholder="Your name or nickname *"
                aria-label="Your name"
                maxLength={32}
                className="w-full rounded-xl border border-white/12 bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none"
              />
              <input
                id="std-location"
                type="text"
                value={stdLocation}
                onChange={(e) => setStdLocation(e.target.value)}
                placeholder="Area / location (e.g., Dhanmondi) *"
                aria-label="Area or location"
                maxLength={40}
                className="w-full rounded-xl border border-white/12 bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none"
              />
            </div>

            <div>
              <span className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slateMuted">
                Pick your rooftop role
              </span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PARTY_ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setStdRole(r.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      stdRole === r.id
                        ? 'border-ember bg-ember/20 text-cream'
                        : 'border-white/10 bg-night/75 text-slateMuted hover:border-white/25 hover:text-cream'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">
                      {r.emoji} {r.id}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <input
              id="std-shoutout"
              type="text"
              value={stdShoutout}
              onChange={(e) => setStdShoutout(e.target.value)}
              placeholder="Shoutout (optional — e.g., Extra paratha reserve koro bhai!)"
              aria-label="Shoutout"
              maxLength={90}
              className="w-full rounded-xl border border-white/12 bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none"
            />

            {stdError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-ember/50 bg-ember/15 px-3.5 py-2.5 text-xs font-bold text-orange-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-ember" />
                {stdError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={stdSubmitting}
                className="btn-3d-ember inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl px-6 text-sm font-extrabold uppercase tracking-wide disabled:opacity-60"
              >
                <Ticket className="h-4 w-4" />
                {stdSubmitting ? 'Generating Pass...' : 'Claim Standard Pass'}
              </button>
              {savedStandardPass && (
                <button
                  type="button"
                  onClick={() => onReopenPass(savedStandardPass)}
                  className="inline-flex h-[52px] items-center gap-2 rounded-2xl border border-white/15 bg-night px-4 text-xs font-bold text-cream/90 transition hover:border-ember"
                >
                  <Eye className="h-4 w-4 text-ember" />
                  My Pass (#{savedStandardPass.passCode})
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
