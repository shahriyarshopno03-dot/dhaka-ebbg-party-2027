'use client';

import { useEffect, useState } from 'react';
import { Gift, Sparkles, X, Flame, Crown } from 'lucide-react';
import type { GiftTreatData } from '@/lib/types';
import { GIFT_TREAT_ITEMS } from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface GiftUnwrapModalProps {
  gift: GiftTreatData | null;
  onClose: () => void;
  onClaimPass: () => void;
  onSendBack: () => void;
  onTriggerBurst: () => void;
}

export function GiftUnwrapModal({
  gift,
  onClose,
  onClaimPass,
  onSendBack,
  onTriggerBurst,
}: GiftUnwrapModalProps) {
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    setOpened(false);
  }, [gift]);

  if (!gift) return null;

  const meta = GIFT_TREAT_ITEMS.find((t) => t.id === gift.itemId) || GIFT_TREAT_ITEMS[0];

  const handleUnwrap = () => {
    setOpened(true);
    audioEngine.playPassStamp();
    audioEngine.playSoundboardSfx('cheers');
    onTriggerBurst();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Virtual BBQ Gift Treat"
      data-no-firework="true"
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-[28px] border-2 border-gold/70 bg-gradient-to-br from-[#231934] via-[#181B35] to-[#2B171D] p-5 text-center shadow-[0_0_80px_rgba(255,202,98,0.28)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-gold-light">
            <Sparkles className="h-3 w-3" /> 31st Night Surprise
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gift modal"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-black/45 text-cream hover:border-gold"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!opened ? (
          <div className="py-3">
            <div className="mx-auto flex h-24 w-24 animate-float-slow items-center justify-center rounded-3xl border border-gold/60 bg-gradient-to-br from-gold/30 to-ember/30 text-5xl shadow-[0_0_45px_rgba(255,165,62,0.35)]">
              🎁
            </div>
            <h3 className="mt-5 font-display text-4xl font-black uppercase leading-none text-cream">
              {gift.from} sent you a BBQ Treat!
            </h3>
            <p className="mt-2 font-bangla text-sm font-semibold text-gold-light">
              হ্যালো {gift.to}! তোমার জন্য গরম গরম গিফট বক্স এসেছে
            </p>
            <button
              type="button"
              onClick={handleUnwrap}
              className="btn-3d-gold mt-6 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-sm font-black uppercase tracking-wider"
            >
              <Gift className="h-4 w-4" />
              Tap to Unwrap Treat 🔥
            </button>
          </div>
        ) : (
          <div>
            <div className="overflow-hidden rounded-2xl border border-gold/45">
              <img
                src="/images/stage-served.png"
                alt={meta.label}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>

            <div className="mt-3.5">
              <div className="flex items-center justify-center gap-2">
                <span className="text-2xl">{gift.itemEmoji}</span>
                <span className="font-display text-3xl font-black uppercase leading-none text-gold-light">
                  {gift.itemLabel}
                </span>
              </div>
              <div className="mt-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-400/40">
                  ৳0 • PAID BY {gift.from.toUpperCase()}
                </span>
              </div>
              <h3 className="mt-2.5 text-xl font-extrabold text-cream">
                Enjoy, {gift.to}! 🎉
              </h3>
              <p className="mt-2 rounded-2xl border border-gold/30 bg-black/35 px-4 py-3 font-bangla text-sm font-semibold leading-relaxed text-gold-light">
                &ldquo;{gift.note}&rdquo;
              </p>
              <p className="mt-2 text-xs text-slateMuted">{meta.tagline}</p>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onClaimPass();
                }}
                className="btn-3d-ember inline-flex items-center justify-center gap-1.5 rounded-xl py-3 text-xs font-extrabold uppercase tracking-wide"
              >
                <Crown className="h-4 w-4" />
                Claim My Pass
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSendBack();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gold/50 bg-gold/15 py-3 text-xs font-extrabold text-gold-light transition hover:bg-gold/25"
              >
                <Flame className="h-4 w-4 text-ember" />
                Send One Back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
