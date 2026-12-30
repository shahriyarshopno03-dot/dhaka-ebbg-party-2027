'use client';

import { useEffect, useState } from 'react';
import { Download, Share2, X, Check, Crown, Ticket, Loader2, Utensils } from 'lucide-react';
import type { GuestEntry, PlateConfig } from '@/lib/types';
import {
  renderAiubVipPassPng,
  renderPlateCardPng,
  renderStandardPassPng,
} from '@/lib/pass-canvas';

export type PassModalTarget =
  | { kind: 'guest'; guest: GuestEntry }
  | { kind: 'plate'; plate: PlateConfig; guestName: string };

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
        } else {
          dataUrl = await renderPlateCardPng(target.plate, target.guestName, hostLabel);
        }
        if (!cancelled) {
          setPngUrl(dataUrl);
        }
      } catch {
        if (!cancelled) {
          setError('Could not render pass image. Please try again.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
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
      : target.guest.tier === 'aiub-vip'
        ? `${target.guest.passCode}-EBBQ-2027.png`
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
        ? `My 31st Night BBQ Chicken & Paratha plate is served hot! Build yours free at ${inviteUrl}`
        : isVip
          ? `Just unlocked my exclusive ${target.guest.passCode} AIUB VIP Pass for the Dhaka E-BBQ Party 2027! Claim yours: ${inviteUrl}`
          : `I joined the Dhaka E-BBQ Party 2027 (#${target.guest.passCode})! Claim your free rooftop pass: ${inviteUrl}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Dhaka E-BBQ Party 2027',
          text: shareText,
          url: inviteUrl,
        });
        setSharedOk(true);
        setTimeout(() => setSharedOk(false), 2200);
        return;
      }
    } catch {
      // Fall through to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(shareText);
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
      aria-label="Your downloadable party pass"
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
            ) : isVip ? (
              <Crown className="h-5 w-5 text-gold" />
            ) : (
              <Ticket className="h-5 w-5 text-ember" />
            )}
            <h3
              className={`font-display text-2xl font-extrabold uppercase tracking-wide ${
                isVip ? 'text-gold-light' : 'text-cream'
              }`}
            >
              {target.kind === 'plate'
                ? 'Your BBQ Plate Card'
                : isVip
                  ? 'AIUB VIP Pass Unlocked!'
                  : "You've Got Your Pass!"}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close pass modal"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 bg-night text-cream hover:border-ember"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Rendered Retina PNG Image directly visible for Messenger / Instagram long-press saving */}
        <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-night">
          {loading && (
            <div className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-2 text-cream/75">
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
              alt={
                target.kind === 'plate'
                  ? 'Dhaka E-BBQ 2027 BBQ Plate Receipt'
                  : isVip
                    ? `AIUB VIP Pass ${target.guest.passCode} for ${target.guest.name}`
                    : `Standard E-BBQ Pass ${target.guest.passCode} for ${target.guest.name}`
              }
              className="block h-auto w-full select-auto rounded-2xl"
            />
          )}
        </div>

        {/* Actions */}
        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={handleDownload}
            disabled={!pngUrl || loading}
            className={`${
              isVip ? 'btn-3d-gold' : 'btn-3d-ember bg-ember text-[#180A04]'
            } flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold uppercase tracking-wide disabled:opacity-50`}
          >
            <Download className="h-4 w-4" />
            Download Pass (PNG)
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 bg-night px-4 py-3 text-sm font-bold text-cream transition hover:border-gold"
          >
            {sharedOk ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" />
                Invite Copied / Shared!
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4 text-gold" />
                Share / Invite Friends
              </>
            )}
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-cream/65">
          Using Messenger or Instagram in-app browser?{' '}
          <strong className="text-gold-light">Long-press the pass image above to save</strong> it
          directly to your phone gallery.
        </p>
      </div>
    </div>
  );
}
