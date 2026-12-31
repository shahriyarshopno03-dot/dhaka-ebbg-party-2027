'use client';

import { useEffect, useState } from 'react';
import {
  Download,
  Share2,
  X,
  Check,
  Crown,
  Ticket,
  Loader2,
  Utensils,
  Sparkles,
  Link2,
} from 'lucide-react';
import type { FortuneResult, GuestEntry, PlateConfig } from '@/lib/types';
import {
  renderAiubVipPassPng,
  renderFortuneCardPng,
  renderPlateCardPng,
  renderStandardPassPng,
} from '@/lib/pass-canvas';

export type PassModalTarget =
  | { kind: 'guest'; guest: GuestEntry }
  | { kind: 'plate'; plate: PlateConfig; guestName: string }
  | { kind: 'fortune'; fortune: FortuneResult; guestName: string };

interface PassModalProps {
  target: PassModalTarget | null;
  inviteUrl: string;
  onClose: () => void;
}

export function PassModal({ target, inviteUrl, onClose }: PassModalProps) {
  const [pngUrl, setPngUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sharedOk, setSharedOk] = useState(false);

  const personalInviteUrl =
    target?.kind === 'guest' && target.guest.name.trim()
      ? `${inviteUrl.replace(/\/$/, '')}/?invitedBy=${encodeURIComponent(target.guest.name.trim())}`
      : inviteUrl;

  useEffect(() => {
    if (!target) {
      setPngUrl('');
      setError('');
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError('');

    const hostLabel = (() => {
      try {
        const u = new URL(inviteUrl);
        return u.host + (u.pathname === '/' ? '' : u.pathname);
      } catch {
        return inviteUrl.replace(/^https?:\/\//, '');
      }
    })();

    const generate = async () => {
      try {
        let dataUrl = '';
        if (target.kind === 'guest') {
          dataUrl =
            target.guest.tier === 'aiub-vip'
              ? await renderAiubVipPassPng(target.guest, hostLabel)
              : await renderStandardPassPng(target.guest, hostLabel);
        } else if (target.kind === 'plate') {
          dataUrl = await renderPlateCardPng(target.plate, target.guestName, hostLabel);
        } else {
          dataUrl = await renderFortuneCardPng(target.fortune, target.guestName, hostLabel);
        }
        if (!cancelled) setPngUrl(dataUrl);
      } catch {
        if (!cancelled) setError('Could not render image. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void generate();
    return () => {
      cancelled = true;
    };
  }, [target, inviteUrl]);

  if (!target) return null;

  const isVip = target.kind === 'guest' && target.guest.tier === 'aiub-vip';
  const filename =
    target.kind === 'plate'
      ? 'Dhaka-EBBQ-2027-Plate-Receipt.png'
      : target.kind === 'fortune'
        ? 'Dhaka-EBBQ-2027-Fortune.png'
        : `${target.guest.passCode}-EBBQ-2027.png`;

  const handleDownload = () => {
    if (!pngUrl) return;
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleShare = async () => {
    const shareText =
      target.kind === 'plate'
        ? `My 31st Night BBQ Chicken & Paratha plate is served hot! Build yours free at ${personalInviteUrl}`
        : target.kind === 'fortune'
          ? `My 2027 Dhaka E-BBQ Fortune: "${target.fortune.title}" (${target.fortune.luckScore}% Luck)! Crack yours: ${personalInviteUrl}`
          : isVip
            ? `Just unlocked my exclusive ${target.guest.passCode} AIUB VIP Pass for Dhaka E-BBQ Party 2027! Join me via my invite: ${personalInviteUrl}`
            : `I joined Dhaka E-BBQ Party 2027 (#${target.guest.passCode})! Claim your free rooftop pass via my invite: ${personalInviteUrl}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Dhaka E-BBQ Party 2027',
          text: shareText,
          url: personalInviteUrl,
        });
        setSharedOk(true);
        setTimeout(() => setSharedOk(false), 2200);
        return;
      }
    } catch {
      // Fall through to clipboard
    }

    try {
      await navigator.clipboard.writeText(personalInviteUrl);
      setSharedOk(true);
      setTimeout(() => setSharedOk(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Your downloadable card"
      data-no-firework="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040610]/90 p-3 backdrop-blur-md sm:p-5"
      onClick={onClose}
    >
      <div
        className={`max-h-[94vh] w-full max-w-md overflow-y-auto rounded-3xl border p-4 shadow-2xl sm:p-5 ${
          isVip
            ? 'border-gold-foil/70 bg-[#0A0C14] shadow-[0_0_50px_rgba(232,186,76,0.22)]'
            : 'border-white/15 bg-charcoal'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {target.kind === 'plate' ? (
              <Utensils className="h-5 w-5 text-ember" />
            ) : target.kind === 'fortune' ? (
              <Sparkles className="h-5 w-5 text-gold" />
            ) : isVip ? (
              <Crown className="h-5 w-5 text-gold" />
            ) : (
              <Ticket className="h-5 w-5 text-ember" />
            )}
            <h3
              className={`font-display text-2xl font-black uppercase tracking-wide ${
                isVip ? 'text-gold-light' : 'text-cream'
              }`}
            >
              {target.kind === 'plate'
                ? 'Your BBQ Plate Card'
                : target.kind === 'fortune'
                  ? '2027 Fortune Story Card'
                  : isVip
                    ? 'AIUB VIP Pass Unlocked!'
                    : "You've Got Your Pass!"}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-night text-cream hover:border-ember"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Rendered Retina PNG Image directly visible for long-press saving in Messenger / IG */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-night">
          {loading && (
            <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 text-slateMuted">
              <Loader2 className="h-7 w-7 animate-spin text-gold" />
              <span className="text-xs font-semibold">Rendering crisp Retina PNG…</span>
            </div>
          )}
          {error && (
            <div className="flex aspect-[3/4] w-full items-center justify-center p-6 text-center text-sm text-ember">
              {error}
            </div>
          )}
          {!loading && !error && pngUrl && (
            <img
              src={pngUrl}
              alt="Downloadable Dhaka E-BBQ 2027 card"
              className="block h-auto w-full select-auto rounded-2xl"
            />
          )}
        </div>

        {/* Personalized invite link preview pill for claimed passes */}
        {target.kind === 'guest' && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-night/85 px-3 py-2 text-[11px]">
            <Link2 className="h-3.5 w-3.5 shrink-0 text-gold" />
            <span className="truncate font-mono text-cream/80">{personalInviteUrl}</span>
          </div>
        )}

        <div className="mt-3.5 space-y-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!pngUrl || loading}
            className={`${
              isVip ? 'btn-3d-gold' : 'btn-3d-ember'
            } flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold uppercase tracking-wide disabled:opacity-50`}
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 bg-night px-4 py-3 text-sm font-bold text-cream transition hover:border-gold"
          >
            {sharedOk ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Personalized Invite Copied!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-gold" />
                Share Personalized Invite
              </>
            )}
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-slateMuted">
          Messenger or Instagram browser?{' '}
          <strong className="text-gold-light">Long-press the image above to save</strong> straight
          to your gallery.
        </p>
      </div>
    </div>
  );
}
