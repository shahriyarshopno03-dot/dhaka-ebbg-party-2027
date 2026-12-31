'use client';

import { useEffect, useState } from 'react';
import {
  Ticket,
  Crown,
  Lock,
  X,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { PARTY_ROLES, type PartyRole, type PassTier } from '@/lib/types';

interface ClaimPassModalProps {
  open: boolean;
  mode: PassTier;
  nextVipCode: string;
  nextStandardCode: string;
  inviterName: string;
  onSwitchMode: (mode: PassTier) => void;
  onClose: () => void;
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
}

export function ClaimPassModal({
  open,
  mode,
  nextVipCode,
  nextStandardCode,
  inviterName,
  onSwitchMode,
  onClose,
  onClaimStandard,
  onClaimVip,
}: ClaimPassModalProps) {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState<PartyRole>(
    mode === 'aiub-vip' ? 'Grill Master' : 'Only Here to Eat'
  );
  const [shoutout, setShoutout] = useState('');
  const [isAiub, setIsAiub] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    setRole(mode === 'aiub-vip' ? 'Grill Master' : 'Only Here to Eat');
  }, [mode, open]);

  useEffect(() => {
    if (open) {
      setName('');
      setLocation('');
      setDepartment('');
      setShoutout('');
      setIsAiub(false);
      setError('');
    }
  }, [open]);

  if (!open) return null;

  const isVip = mode === 'aiub-vip';
  const serialPreview = isVip ? nextVipCode : `#${nextStandardCode}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Please enter your name for the pass.');
      return;
    }

    if (isVip) {
      if (!isAiub) {
        setError('Please check the confirmation box: Yes, I am an AIUB student.');
        return;
      }
      setSubmitting(true);
      try {
        await onClaimVip({
          name: name.trim(),
          department: department.trim(),
          location: location.trim() || 'AIUB Campus, Kuratoli',
          role,
          shoutout: shoutout.trim(),
          isAiubStudent: true,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not issue AIUB VIP Pass.');
      } finally {
        setSubmitting(false);
      }
    } else {
      if (!location.trim()) {
        setError('Please enter your area or location (e.g., Mirpur, Dhaka).');
        return;
      }
      setSubmitting(true);
      try {
        await onClaimStandard({
          name: name.trim(),
          location: location.trim(),
          role,
          shoutout: shoutout.trim(),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not issue pass.');
      } finally {
        setSubmitting(false);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isVip ? 'Claim AIUB VIP Pass' : 'Join the E-BBQ'}
      data-no-firework="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040610]/88 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className={`max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[26px] border p-5 shadow-2xl sm:p-7 ${
          isVip
            ? 'border-gold-foil/70 bg-[#0A0C14] shadow-[0_0_60px_rgba(232,186,76,0.2)]'
            : 'border-white/15 bg-[#121729]'
        }`}
        style={
          isVip
            ? {
                backgroundImage:
                  'radial-gradient(circle at 50% 0%, rgba(232,186,76,0.22), transparent 52%)',
              }
            : {
                backgroundImage:
                  'radial-gradient(circle at 50% 0%, rgba(255,105,45,0.14), transparent 48%)',
              }
        }
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div
              className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.16em] ${
                isVip ? 'text-gold' : 'text-ember'
              }`}
            >
              {isVip ? <Crown className="h-3.5 w-3.5" /> : <Ticket className="h-3.5 w-3.5" />}
              <span>{isVip ? 'AIUB Students Only' : 'General Entry'}</span>
              {inviterName && (
                <span className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-cream">
                  via {inviterName}
                </span>
              )}
            </div>
            <h2
              className={`mt-1 font-display text-4xl font-black uppercase leading-none ${
                isVip ? 'text-gold-light' : 'text-cream'
              }`}
            >
              {isVip ? 'AIUB VIP Pass' : 'Join the E-BBQ'}
            </h2>
            <p className="mt-1 text-xs text-slateMuted">
              {isVip
                ? 'American International University-Bangladesh • 24K Gold Edition'
                : 'Open to every university, college, and friend across Bangladesh.'}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close claim pass modal"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-night text-cream hover:border-ember"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Mini Pass Preview */}
        <div
          className={`mt-4 flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            isVip
              ? 'border-gold-foil/45 bg-gradient-to-r from-[#17130A] to-[#0E111B]'
              : 'border-ember/30 bg-night/85'
          }`}
        >
          <div className="min-w-0">
            <span className="block text-[10px] font-bold uppercase tracking-widest text-slateMuted">
              Live Pass Preview
            </span>
            <div
              className={`truncate text-lg font-extrabold ${
                isVip ? 'text-gold-light' : 'text-cream'
              }`}
            >
              {name.trim() || 'Name on your pass'}
            </div>
            <div className="truncate text-[11px] font-semibold text-slateMuted">
              {isVip
                ? `${department.trim() || 'Dept / Batch'} • ${role}`
                : `${location.trim() || 'Dhaka'} • ${role}`}
            </div>
          </div>
          <span
            className={`shrink-0 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-bold ${
              isVip
                ? 'border-gold-foil/50 bg-gold-foil/15 text-gold-light'
                : 'border-ember/40 bg-ember/15 text-cream'
            }`}
          >
            {serialPreview}
          </span>
        </div>

        {/* Open-Entry All Night Notice */}
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-100">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span>
            <strong className="text-emerald-200">Pass Entry OPEN All Night</strong> — Instant live
            pass + appears on everyone&apos;s Guest List!
          </span>
        </div>

        {/* Claim Form */}
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label
              htmlFor="modal-name"
              className="mb-1 block text-xs font-bold text-cream/85"
            >
              Your name *
            </label>
            <input
              id="modal-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name on your pass"
              maxLength={32}
              autoFocus
              className={`w-full rounded-xl border bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/55 focus:outline-none ${
                isVip
                  ? 'border-gold-foil/35 focus:border-gold'
                  : 'border-white/15 focus:border-ember'
              }`}
            />
          </div>

          {isVip ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="modal-dept"
                  className="mb-1 block text-xs font-bold text-cream/85"
                >
                  Department / batch (optional)
                </label>
                <input
                  id="modal-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="CSE • 23-2"
                  maxLength={28}
                  className="w-full rounded-xl border border-gold-foil/35 bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/55 focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="modal-vip-role"
                  className="mb-1 block text-xs font-bold text-cream/85"
                >
                  VIP role badge
                </label>
                <select
                  id="modal-vip-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as PartyRole)}
                  className="w-full rounded-xl border border-gold-foil/35 bg-night px-3.5 py-3 text-sm text-cream focus:border-gold focus:outline-none"
                >
                  {PARTY_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.emoji} {r.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <>
              <div>
                <label
                  htmlFor="modal-location"
                  className="mb-1 block text-xs font-bold text-cream/85"
                >
                  Area / location *
                </label>
                <input
                  id="modal-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Mirpur, Dhaka"
                  maxLength={40}
                  className="w-full rounded-xl border border-white/15 bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/55 focus:border-ember focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold text-cream/85">
                  Pick a party role
                </span>
                <div className="flex flex-wrap gap-2">
                  {PARTY_ROLES.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setRole(r.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                        role === r.id
                          ? 'border-ember bg-ember/20 text-cream'
                          : 'border-white/12 bg-night text-slateMuted hover:text-cream'
                      }`}
                    >
                      <span>{r.emoji}</span>
                      <span>{r.id}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div>
            <label
              htmlFor="modal-shoutout"
              className="mb-1 block text-xs font-bold text-cream/85"
            >
              Shoutout (optional)
            </label>
            <input
              id="modal-shoutout"
              type="text"
              value={shoutout}
              onChange={(e) => setShoutout(e.target.value)}
              placeholder="Leg piece ta amar!"
              maxLength={90}
              className={`w-full rounded-xl border bg-night px-4 py-3 text-sm text-cream placeholder:text-slateMuted/55 focus:outline-none ${
                isVip
                  ? 'border-gold-foil/35 focus:border-gold'
                  : 'border-white/15 focus:border-ember'
              }`}
            />
          </div>

          {isVip && (
            <label
              htmlFor="modal-aiub-confirm"
              className="flex cursor-pointer items-center gap-3 rounded-xl border border-gold-foil/40 bg-gold-foil/10 px-4 py-3 transition hover:bg-gold-foil/15"
            >
              <input
                id="modal-aiub-confirm"
                type="checkbox"
                checked={isAiub}
                onChange={(e) => {
                  setIsAiub(e.target.checked);
                  if (e.target.checked) setError('');
                }}
                className="h-5 w-5 shrink-0 accent-[#E8BA4C]"
              />
              <span className="text-sm font-bold text-gold-light">Yes, I am an AIUB student</span>
            </label>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-ember/50 bg-ember/15 px-3.5 py-2.5 text-xs font-bold text-orange-100"
            >
              {isVip ? (
                <ShieldCheck className="h-4 w-4 shrink-0 text-gold" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-ember" />
              )}
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className={`${
              isVip ? 'btn-3d-gold' : 'btn-3d-ember'
            } flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl text-sm font-extrabold uppercase tracking-wide disabled:opacity-60`}
          >
            {isVip ? <Sparkles className="h-4 w-4" /> : null}
            <span>
              {submitting
                ? isVip
                  ? 'Minting Gold VIP Pass...'
                  : 'Issuing Official Pass...'
                : isVip
                  ? 'Claim AIUB VIP Pass'
                  : 'Get My Pass'}
            </span>
            {!submitting && <ArrowRight className="h-4 w-4" />}
          </button>
        </form>

        {/* Clean mode switcher before claiming */}
        <div className="mt-4 border-t border-white/10 pt-3.5 text-center">
          <button
            type="button"
            onClick={() => onSwitchMode(isVip ? 'standard' : 'aiub-vip')}
            className="text-xs font-bold text-gold transition hover:text-gold-light"
          >
            {isVip
              ? 'Not an AIUB student? Switch to General Entry Pass →'
              : 'AIUB student? Switch to Exclusive Gold VIP Pass →'}
          </button>
        </div>
      </div>
    </div>
  );
}
