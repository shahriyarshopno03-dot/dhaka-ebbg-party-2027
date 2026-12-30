'use client';

import { Flame, Music2, VolumeX, Share2, Check, Crown, Sparkles } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  musicOn: boolean;
  sizzleOn: boolean;
  onToggleMusic: () => void;
  onToggleSizzle: () => void;
  onShare: () => Promise<boolean>;
}

export function Navbar({
  musicOn,
  sizzleOn,
  onToggleMusic,
  onToggleSizzle,
  onShare,
}: NavbarProps) {
  const [copied, setCopied] = useState(false);

  const handleShareClick = async () => {
    const ok = await onShare();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090E1D]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:h-[74px] sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2 focus:outline-none"
          aria-label="Dhaka E-BBQ Party 2027 Home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ember/15 text-ember ring-1 ring-ember/40 sm:h-9 sm:w-9">
            <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <span className="font-display text-xl font-extrabold uppercase tracking-wide text-cream sm:text-2xl">
            DHAKA <span className="text-ember">E-BBQ</span>
          </span>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 text-sm font-semibold text-cream/85 lg:flex">
          <a href="#grill" className="transition hover:text-gold">
            Live Grill
          </a>
          <a href="#drops" className="transition hover:text-gold">
            31st Drops
          </a>
          <a
            href="#vip-passes"
            className="flex items-center gap-1.5 rounded-full border border-gold-foil/40 bg-gold-foil/10 px-3 py-1 text-gold-light transition hover:bg-gold-foil/20"
          >
            <Crown className="h-3.5 w-3.5 text-gold" />
            VIP Passes
          </a>
          <a href="#guests" className="transition hover:text-gold">
            Guest List
          </a>
          <a href="#extras" className="transition hover:text-gold">
            BBQ Plate
          </a>
        </nav>

        {/* Action controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-pressed={musicOn}
            aria-label={musicOn ? 'Mute rooftop music' : 'Play rooftop music'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-bold transition sm:px-3.5 ${
              musicOn
                ? 'border-gold bg-gold text-[#161004]'
                : 'border-gold/45 bg-charcoal/80 text-gold-light hover:border-gold'
            }`}
          >
            {musicOn ? <Music2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{musicOn ? 'Music On' : 'Music'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSizzle}
            aria-pressed={sizzleOn}
            aria-label={sizzleOn ? 'Mute grill sizzle' : 'Play grill sizzle'}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-2.5 text-xs font-bold transition sm:px-3.5 ${
              sizzleOn
                ? 'border-ember bg-ember text-[#160A04]'
                : 'border-ember/45 bg-charcoal/80 text-cream/90 hover:border-ember'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{sizzleOn ? 'Sizzling' : 'Sizzle'}</span>
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/25 bg-charcoal/80 px-2.5 text-xs font-bold text-cream transition hover:border-white/50 sm:px-3.5"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile jump strip (zero horizontal overflow) */}
      <nav
        aria-label="Mobile sections"
        className="flex items-center justify-between gap-1 border-t border-white/10 bg-[#0A1021]/95 px-2 py-1.5 text-[11px] font-bold text-cream/85 lg:hidden"
      >
        <a href="#grill" className="rounded-full px-2 py-1 transition hover:text-gold">
          Grill
        </a>
        <a href="#drops" className="rounded-full px-2 py-1 transition hover:text-gold">
          Drops
        </a>
        <a
          href="#vip-passes"
          className="inline-flex items-center gap-1 rounded-full border border-gold-foil/40 bg-gold-foil/15 px-2.5 py-1 text-gold-light"
        >
          <Crown className="h-3 w-3 text-gold" />
          VIP Passes
        </a>
        <a href="#guests" className="rounded-full px-2 py-1 transition hover:text-gold">
          Guests
        </a>
        <a href="#extras" className="rounded-full px-2 py-1 transition hover:text-gold">
          Plate
        </a>
      </nav>
    </header>
  );
}
