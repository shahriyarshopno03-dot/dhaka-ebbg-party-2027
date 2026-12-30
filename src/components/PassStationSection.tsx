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
  savedStandardPass,
  savedVipPass,
  onClaimStandard,
  onClaimVip,
  onReopenPass,
}: PassStationSectionProps) {
  // Standard form state
  const [stdName, setStdName] = useState('');
  const [stdLocation, setStdLocation] = useState('');
  const [stdRole, setStdRole] = useState<PartyRole>('Only Here to Eat');
  const [stdShoutout, setStdShoutout] = useState('');
  const [stdSubmitting, setStdSubmitting] = useState(false);
  const [stdError, setStdError] = useState('');

  // AIUB VIP form state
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
    <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 text-center">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-gold">
          Two-Tier Party Pass Studio
        </span>
        <h2 className="mt-1 font-display text-4xl font-extrabold uppercase tracking-wide text-cream sm:text-5xl">
          Claim Your E-BBQ Pass
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-cream/75 sm:text-base">
          Everyone can join free with a Standard Pass. Studying at{' '}
          <strong className="text-gold-light">AIUB</strong>? Unlock the exclusive metallic-gold{' '}
          <strong className="text-gold-light">VIP Pass</strong> below.
        </p>
        {entryClosed && (
          <p className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full border border-ember/40 bg-ember/15 px-3.5 py-1 text-xs font-bold text-ember">
            Grilling has started! Late-entry passes remain open for friends tonight.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-8">
        {/* TIER 1: Standard Entry (Open to Everyone) */}
        <div
          id="join"
          className="scroll-mt-28 flex flex-col justify-between rounded-3xl border border-white/15 bg-charcoal p-5 shadow-2xl sm:p-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-ember">
                <Ticket className="h-4 w-4" />
                Open to Everyone
              </span>
              <span className="rounded-full bg-night px-3 py-1 font-mono text-[11px] font-bold text-cream/80 ring-1 ring-white/15">
                Next: #{nextStandardCode}
              </span>
            </div>

            <h3 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-wide text-cream sm:text-4xl">
              Join the E-BBQ
            </h3>
            <p className="mt-1 text-sm text-cream/75">
              Any university, college, school, or friend from anywhere in Bangladesh.
            </p>

            {/* Matching custom Standard Pass banner art */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-ember/30 bg-[#0B1224]">
              <img
                src="/images/pass-standard-header.png"
                alt="Dhaka Rooftop Standard E-BBQ Pass mascot artwork"
                className="aspect-[16/6] w-full object-cover object-right"
              />
            </div>

            <form onSubmit={submitStandard} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="std-name"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80"
                  >
                    Your Name *
                  </label>
                  <input
                    id="std-name"
                    type="text"
                    value={stdName}
                    onChange={(e) => setStdName(e.target.value)}
                    placeholder="e.g., Tanvir Ahmed"
                    maxLength={32}
                    className="w-full rounded-xl border border-white/15 bg-night px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-ember focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="std-location"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80"
                  >
                    Area / Location *
                  </label>
                  <input
                    id="std-location"
                    type="text"
                    value={stdLocation}
                    onChange={(e) => setStdLocation(e.target.value)}
                    placeholder="e.g., Dhanmondi, Dhaka"
                    maxLength={40}
                    className="w-full rounded-xl border border-white/15 bg-night px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-ember focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80">
                  Pick Your Rooftop Role
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {PARTY_ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setStdRole(r.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        stdRole === r.id
                          ? 'border-ember bg-ember/20 text-cream ring-1 ring-ember/40'
                          : 'border-white/10 bg-night/75 text-cream/75 hover:border-white/30'
                      }`}
                    >
                      <div className="text-xs font-bold leading-tight">
                        {r.emoji} {r.id}
                      </div>
                      <div className="mt-0.5 text-[10px] text-cream/55">{r.tag}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="std-shoutout"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-cream/80"
                >
                  Short Shoutout (Optional)
                </label>
                <input
                  id="std-shoutout"
                  type="text"
                  value={stdShoutout}
                  onChange={(e) => setStdShoutout(e.target.value)}
                  placeholder="e.g., Extra paratha reserve koro bhai!"
                  maxLength={90}
                  className="w-full rounded-xl border border-white/15 bg-night px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-ember focus:outline-none"
                />
              </div>

              {stdError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-ember/50 bg-ember/15 px-3.5 py-2.5 text-xs font-bold text-orange-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-ember" />
                  {stdError}
                </div>
              )}

              <button
                type="submit"
                disabled={stdSubmitting}
                className="btn-3d-ember flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide text-[#180A04] disabled:opacity-60"
              >
                <Ticket className="h-4 w-4" />
                {stdSubmitting ? 'Generating Pass...' : 'Claim Standard Pass'}
              </button>
            </form>
          </div>

          {savedStandardPass && (
            <button
              type="button"
              onClick={() => onReopenPass(savedStandardPass)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-night/80 px-4 py-2.5 text-xs font-bold text-cream/90 transition hover:border-ember"
            >
              <Eye className="h-3.5 w-3.5 text-ember" />
              Re-open My Pass (#{savedStandardPass.passCode})
            </button>
          )}
        </div>

        {/* TIER 2: Exclusive AIUB VIP Passes Section */}
        <div
          id="vip-passes"
          className="vip-foil-surface scroll-mt-28 flex flex-col justify-between rounded-3xl border-2 border-gold-foil/60 p-5 shadow-[0_0_40px_rgba(232,186,76,0.16)] sm:p-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-foil/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-gold-light ring-1 ring-gold-foil/50">
                <Crown className="h-3.5 w-3.5 text-gold" />
                Exclusive • AIUB Students
              </span>
              <span className="rounded-full bg-[#151822] px-3 py-1 font-mono text-[11px] font-bold text-gold-light ring-1 ring-gold-foil/40">
                Next: {nextVipCode}
              </span>
            </div>

            <h3 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-wide text-gold-light sm:text-4xl">
              VIP Passes — AIUB Edition
            </h3>
            <p className="mt-1 text-sm text-cream/75">
              For students of <strong className="text-cream">American International University-Bangladesh</strong>. Unlock a numbered metallic-gold rooftop VIP pass.
            </p>

            {/* Preview strip using our custom AIUB VIP art */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-gold-foil/35 bg-[#07090F]">
              <img
                src="/images/pass-aiub-vip-header.png"
                alt="Gold-foil AIUB VIP BBQ Chef mascot artwork"
                className="aspect-[16/6] w-full object-cover object-right"
              />
            </div>

            <form onSubmit={submitVip} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="vip-name"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gold-light/90"
                  >
                    Student Name *
                  </label>
                  <input
                    id="vip-name"
                    type="text"
                    value={vipName}
                    onChange={(e) => setVipName(e.target.value)}
                    placeholder="e.g., Shahriyar Shopno"
                    maxLength={32}
                    className="w-full rounded-xl border border-gold-foil/35 bg-[#06080E] px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-gold-light focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="vip-dept"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gold-light/90"
                  >
                    Dept / Batch (Optional)
                  </label>
                  <input
                    id="vip-dept"
                    type="text"
                    value={vipDept}
                    onChange={(e) => setVipDept(e.target.value)}
                    placeholder="e.g., CSE • 23-2"
                    maxLength={28}
                    className="w-full rounded-xl border border-gold-foil/35 bg-[#06080E] px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-gold-light focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="vip-location"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gold-light/90"
                  >
                    Area / Hostel (Optional)
                  </label>
                  <input
                    id="vip-location"
                    type="text"
                    value={vipLocation}
                    onChange={(e) => setVipLocation(e.target.value)}
                    placeholder="e.g., Kuratoli / Bashundhara"
                    maxLength={40}
                    className="w-full rounded-xl border border-gold-foil/35 bg-[#06080E] px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-gold-light focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="vip-role"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gold-light/90"
                  >
                    VIP Role Badge
                  </label>
                  <select
                    id="vip-role"
                    value={vipRole}
                    onChange={(e) => setVipRole(e.target.value as PartyRole)}
                    className="w-full rounded-xl border border-gold-foil/35 bg-[#06080E] px-3.5 py-3 text-sm text-cream focus:border-gold-light focus:outline-none"
                  >
                    {PARTY_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.emoji} {r.id}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="vip-shoutout"
                  className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-gold-light/90"
                >
                  VIP Shoutout (Optional)
                </label>
                <input
                  id="vip-shoutout"
                  type="text"
                  value={vipShoutout}
                  onChange={(e) => setVipShoutout(e.target.value)}
                  placeholder="e.g., AIUB C-Building rooftop vibes tonight!"
                  maxLength={90}
                  className="w-full rounded-xl border border-gold-foil/35 bg-[#06080E] px-3.5 py-3 text-sm text-cream placeholder:text-cream/35 focus:border-gold-light focus:outline-none"
                />
              </div>

              {/* Required AIUB Student Confirmation Checkbox */}
              <label
                htmlFor="aiub-confirm-checkbox"
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-gold-foil/40 bg-gold-foil/10 p-3.5 transition hover:bg-gold-foil/15"
              >
                <input
                  id="aiub-confirm-checkbox"
                  type="checkbox"
                  checked={isAiub}
                  onChange={(e) => {
                    setIsAiub(e.target.checked);
                    if (e.target.checked) setVipError('');
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[#E8BA4C]"
                />
                <span className="text-sm font-bold leading-snug text-gold-light">
                  Yes, I am an AIUB student
                  <span className="mt-0.5 block text-[11px] font-medium text-cream/70">
                    Required to unlock the numbered gold-foil AIUB VIP Pass &amp; badge.
                  </span>
                </span>
              </label>

              {vipError && (
                <div
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-500/15 px-3.5 py-2.5 text-xs font-bold text-gold-light"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
                  {vipError}
                </div>
              )}

              <button
                type="submit"
                disabled={vipSubmitting}
                className="btn-3d-gold flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide disabled:opacity-60"
              >
                <Sparkles className="h-4 w-4" />
                {vipSubmitting ? 'Minting Gold VIP Pass...' : 'Claim AIUB VIP Pass'}
              </button>
            </form>
          </div>

          {savedVipPass && (
            <button
              type="button"
              onClick={() => onReopenPass(savedVipPass)}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gold-foil/40 bg-[#06080E] px-4 py-2.5 text-xs font-bold text-gold-light transition hover:border-gold-light"
            >
              <Eye className="h-3.5 w-3.5 text-gold" />
              Re-open My AIUB VIP Pass ({savedVipPass.passCode})
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
