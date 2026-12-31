'use client';

import { Sparkles, X, ArrowRight } from 'lucide-react';

interface InviteWelcomeBannerProps {
  inviterName: string;
  onDismiss: () => void;
}

export function InviteWelcomeBanner({ inviterName, onDismiss }: InviteWelcomeBannerProps) {
  if (!inviterName) return null;

  return (
    <div
      role="status"
      data-no-firework="true"
      className="border-b border-gold/30 bg-gradient-to-r from-[#23140D] via-[#1C1725] to-[#23180A]"
    >
      <div className="mx-auto flex max-w-[1220px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <p className="flex items-center gap-2 text-xs font-semibold text-cream sm:text-sm">
          <Sparkles className="h-4 w-4 shrink-0 text-gold" />
          <span>
            🔥 Invited by <strong className="text-gold-light">{inviterName}</strong> to Dhaka
            E-BBQ 2027 — <span className="text-cream/85">Claim your pass!</span>
          </span>
        </p>

        <div className="flex items-center gap-2">
          <a
            href="#join"
            className="inline-flex items-center gap-1 rounded-full bg-ember px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-[#160B04] transition hover:brightness-110"
          >
            Claim pass
            <ArrowRight className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss invite banner"
            className="flex h-6 w-6 items-center justify-center rounded-full text-cream/65 transition hover:bg-white/10 hover:text-cream"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
