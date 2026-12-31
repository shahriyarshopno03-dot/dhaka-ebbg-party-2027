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
  Lock,
  Gift,
  Hourglass,
  Camera,
  Mail,
} from 'lucide-react';
import type {
  FortuneResult,
  GiftTreatData,
  GuestEntry,
  LetterCardData,
  PassFormat,
  PlateConfig,
  SelfieFrameConfig,
  TimeCapsuleData,
} from '@/lib/types';
import {
  renderAiubVipPassPng,
  renderFortuneCardPng,
  renderGiftCardPng,
  renderPlateCardPng,
  renderSelfieFramePng,
  renderStandardPassPng,
  renderTimeCapsulePng,
  renderWishLetterCardPng,
} from '@/lib/pass-canvas';

export type PassModalTarget =
  | { kind: 'guest'; guest: GuestEntry }
  | { kind: 'plate'; plate: PlateConfig; guestName: string }
  | { kind: 'fortune'; fortune: FortuneResult; guestName: string }
  | { kind: 'gift'; gift: GiftTreatData; giftUrl: string }
  | { kind: 'capsule'; capsule: TimeCapsuleData }
  | { kind: 'selfie'; selfie: SelfieFrameConfig }
  | { kind: 'letter'; letter: LetterCardData };

interface PassModalProps {
  target: PassModalTarget | null;
  inviteUrl: string;
  onClose: () => void;
}

export function PassModal({ target, inviteUrl, onClose }: PassModalProps) {
  const [format, setFormat] = useState<PassFormat>('ticket');
  const [pngUrl, setPngUrl] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sharedOk, setSharedOk] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  useEffect(() => {
    if (target?.kind === 'guest') {
      setFormat('ticket');
    }
  }, [target]);

  const personalInviteUrl =
    target?.kind === 'guest' && target.guest.name.trim()
      ? `${inviteUrl.replace(/\/$/, '')}/?invitedBy=${encodeURIComponent(target.guest.name.trim())}`
      : target?.kind === 'gift'
        ? target.giftUrl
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
              ? await renderAiubVipPassPng(target.guest, hostLabel, personalInviteUrl, format)
              : await renderStandardPassPng(target.guest, hostLabel, personalInviteUrl, format);
        } else if (target.kind === 'plate') {
          dataUrl = await renderPlateCardPng(target.plate, target.guestName, hostLabel);
        } else if (target.kind === 'fortune') {
          dataUrl = await renderFortuneCardPng(target.fortune, target.guestName, hostLabel);
        } else if (target.kind === 'gift') {
          dataUrl = await renderGiftCardPng(target.gift, hostLabel, target.giftUrl);
        } else if (target.kind === 'selfie') {
          dataUrl = await renderSelfieFramePng(target.selfie, hostLabel);
        } else if (target.kind === 'letter') {
          dataUrl = await renderWishLetterCardPng(target.letter, hostLabel);
        } else {
          dataUrl = await renderTimeCapsulePng(target.capsule, hostLabel);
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
  }, [target, inviteUrl, personalInviteUrl, format]);

  if (!target) return null;

  const isVip = target.kind === 'guest' && target.guest.tier === 'aiub-vip';
  const filename =
    target.kind === 'plate'
      ? 'Dhaka-EBBQ-2027-Plate-Receipt.png'
      : target.kind === 'fortune'
        ? 'Dhaka-EBBQ-2027-Fortune.png'
        : target.kind === 'gift'
          ? `BBQ-Treat-For-${target.gift.to.replace(/\s+/g, '-')}.png`
          : target.kind === 'capsule'
            ? 'Dhaka-EBBQ-2027-Time-Capsule.png'
            : target.kind === 'selfie'
              ? 'Dhaka-EBBQ-2027-Selfie-Frame.png'
              : target.kind === 'letter'
                ? target.letter.mode === 'wishlist'
                  ? 'Dhaka-EBBQ-2027-Wish-List.png'
                  : 'Dhaka-EBBQ-2027-Letter-to-Myself.png'
                : `${target.guest.passCode}-${format === 'story' ? 'IG-Story' : 'Pass'}.png`;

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
          : target.kind === 'gift'
            ? `🎁 ${target.gift.from} sent you a ${target.gift.itemEmoji} ${target.gift.itemLabel} for 31st Night! Tap to unwrap: ${personalInviteUrl}`
            : target.kind === 'capsule'
              ? `Just sealed my 2027 Time Capsule at Dhaka E-BBQ Party! Seal yours before midnight: ${personalInviteUrl}`
              : target.kind === 'selfie'
                ? `Made my 2027 Dhaka E-BBQ Rooftop Photo Frame! Make yours free: ${personalInviteUrl}`
                : target.kind === 'letter'
                  ? `Sealed my 2027 ${target.letter.mode === 'wishlist' ? 'Wish List' : 'Letter to Myself'} card at Dhaka E-BBQ Party! Make yours before midnight: ${personalInviteUrl}`
                  : isVip
                    ? `Just unlocked my exclusive ${target.guest.passCode} AIUB VIP Pass for Dhaka E-BBQ Party 2027! Scan my QR or join: ${personalInviteUrl}`
                    : `I joined Dhaka E-BBQ Party 2027 (#${target.guest.passCode})! Claim your official rooftop pass: ${personalInviteUrl}`;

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
      // fall through
    }

    try {
      await navigator.clipboard.writeText(personalInviteUrl);
      setSharedOk(true);
      setTimeout(() => setSharedOk(false), 2200);
    } catch {
      // ignore
    }
  };

  const onMouseMoveCard = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 8, ry: px * 10 });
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
            ? 'border-gold-foil/70 bg-[#0A0C14] shadow-[0_0_55px_rgba(232,186,76,0.22)]'
            : 'border-white/15 bg-charcoal'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {target.kind === 'plate' ? (
              <Utensils className="h-5 w-5 text-ember" />
            ) : target.kind === 'fortune' ? (
              <Sparkles className="h-5 w-5 text-gold" />
            ) : target.kind === 'gift' ? (
              <Gift className="h-5 w-5 text-gold" />
            ) : target.kind === 'capsule' ? (
              <Hourglass className="h-5 w-5 text-gold" />
            ) : target.kind === 'selfie' ? (
              <Camera className="h-5 w-5 text-ember" />
            ) : target.kind === 'letter' ? (
              <Mail className="h-5 w-5 text-gold" />
            ) : isVip ? (
              <Crown className="h-5 w-5 text-gold" />
            ) : (
              <Ticket className="h-5 w-5 text-ember" />
            )}
            <h3
              className={`font-display text-2xl font-black uppercase tracking-wide ${
                isVip ||
                target.kind === 'gift' ||
                target.kind === 'capsule' ||
                target.kind === 'selfie' ||
                target.kind === 'letter'
                  ? 'text-gold-light'
                  : 'text-cream'
              }`}
            >
              {target.kind === 'plate'
                ? 'Your BBQ Plate Card'
                : target.kind === 'fortune'
                  ? '2027 Fortune Story Card'
                  : target.kind === 'gift'
                    ? 'Virtual BBQ Treat Card'
                    : target.kind === 'capsule'
                      ? '2027 Time Capsule Seal'
                      : target.kind === 'selfie'
                        ? '2027 Selfie Frame'
                        : target.kind === 'letter'
                          ? target.letter.mode === 'wishlist'
                            ? 'My 2027 Wish List Card'
                            : 'A Letter to Myself 2027'
                          : isVip
                            ? 'AIUB VIP Pass'
                            : 'Your Official Pass'}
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

        {/* Locked badge + Format Switcher for guest passes */}
        {target.kind === 'guest' && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
              <Lock className="h-3 w-3" />
              Locked Official Pass
            </span>
            <div className="inline-flex rounded-full border border-white/12 bg-night p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setFormat('ticket')}
                className={`rounded-full px-3 py-1 transition ${
                  format === 'ticket'
                    ? isVip
                      ? 'bg-gold text-[#140E02]'
                      : 'bg-ember text-[#160B04]'
                    : 'text-slateMuted hover:text-cream'
                }`}
              >
                Ticket (3:4)
              </button>
              <button
                type="button"
                onClick={() => setFormat('story')}
                className={`rounded-full px-3 py-1 transition ${
                  format === 'story'
                    ? isVip
                      ? 'bg-gold text-[#140E02]'
                      : 'bg-ember text-[#160B04]'
                    : 'text-slateMuted hover:text-cream'
                }`}
              >
                IG Story (9:16)
              </button>
            </div>
          </div>
        )}

        {/* Interactive 3D Hover Tilt wrapper around real <img> (long-press safe!) */}
        <div
          className="relative overflow-hidden rounded-2xl border border-white/10 bg-night"
          onMouseMove={onMouseMoveCard}
          onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
          style={{
            transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: 'transform 0.18s ease-out',
          }}
        >
          {loading && (
            <div
              className={`flex w-full flex-col items-center justify-center gap-2 text-slateMuted ${
                format === 'story' && target.kind === 'guest' ? 'aspect-[9/16]' : 'aspect-[3/4]'
              }`}
            >
              <Loader2 className="h-7 w-7 animate-spin text-gold" />
              <span className="text-xs font-semibold">Rendering collector PNG…</span>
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
              alt="Downloadable Dhaka E-BBQ 2027 collector pass"
              className="mx-auto block h-auto max-h-[58vh] w-auto max-w-full select-auto rounded-2xl object-contain"
            />
          )}
        </div>

        {/* Personalized invite link preview pill */}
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
            Download {target.kind === 'guest' && format === 'story' ? 'Story PNG' : 'PNG'}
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
