'use client';

import { useEffect, useState } from 'react';
import { Flame, Music2, VolumeX, Share2, Check, Crown, Menu, X } from 'lucide-react';

interface NavbarProps {
  audioPlaying: boolean;
  onToggleAudio: () => void;
  onShare: () => Promise<boolean>;
}

const NAV_ITEMS = [
  { id: 'top', label: 'Rooftop' },
  { id: 'grill', label: 'Live Kitchen' },
  { id: 'drops', label: 'Drops' },
  { id: 'vip-passes', label: 'VIP Passes', isVip: true },
  { id: 'guests', label: 'Guests' },
  { id: 'extras', label: 'Side Quests' },
];

export function Navbar({ audioPlaying, onToggleAudio, onShare }: NavbarProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState('top');

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: '-30% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  const handleShareClick = async () => {
    const ok = await onShare();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0E1C]/92 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1220px] items-center justify-between gap-3 px-4 sm:h-[76px] sm:px-6">
        {/* Brand */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 focus:outline-none"
          aria-label="Dhaka E-BBQ 2027 Home"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-ember/15 text-ember ring-1 ring-ember/40 sm:h-9 sm:w-9">
            <Flame className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
          <span className="font-display text-2xl font-black uppercase italic tracking-tight text-cream sm:text-[1.7rem]">
            DHAKA <span className="text-ember">E-BBQ</span>
          </span>
        </a>

        {/* Desktop Scrollspy Nav */}
        <nav className="hidden items-center gap-6 lg:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`relative inline-flex items-center gap-1.5 py-2 text-[14px] font-semibold transition ${
                  item.isVip
                    ? 'text-gold hover:text-gold-light'
                    : isActive
                      ? 'text-ember'
                      : 'text-cream/80 hover:text-cream'
                }`}
              >
                {item.isVip && <Crown className="h-3.5 w-3.5 text-gold" />}
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[22px] h-[2.5px] rounded-full bg-ember" />
                )}
              </a>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioPlaying}
            aria-label={audioPlaying ? 'Mute rooftop DJ audio' : 'Play rooftop DJ audio'}
            className={`inline-flex h-10 items-center gap-2 rounded-full border px-3 text-xs font-bold transition sm:px-3.5 ${
              audioPlaying
                ? 'border-gold/70 bg-gold/15 text-gold-light'
                : 'border-white/15 bg-charcoal/90 text-cream/85 hover:border-gold/50'
            }`}
          >
            {audioPlaying ? (
              <span className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
                <span className="animate-eq-bar h-3.5 w-[2.5px] origin-bottom rounded-full bg-gold" />
                <span
                  className="animate-eq-bar h-3.5 w-[2.5px] origin-bottom rounded-full bg-ember"
                  style={{ animationDelay: '0.18s' }}
                />
                <span
                  className="animate-eq-bar h-3.5 w-[2.5px] origin-bottom rounded-full bg-gold-light"
                  style={{ animationDelay: '0.32s' }}
                />
              </span>
            ) : (
              <VolumeX className="h-4 w-4 text-cream/75" />
            )}
            <span className="hidden sm:inline">{audioPlaying ? 'DJ On' : 'Music'}</span>
            {audioPlaying && <Music2 className="hidden h-3.5 w-3.5 sm:inline" />}
          </button>

          <button
            type="button"
            onClick={handleShareClick}
            aria-label="Share invite link"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-cream px-3 text-xs font-extrabold text-[#120E14] shadow-sm transition hover:brightness-95 active:scale-95 sm:px-4"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-700" />
                <span className="hidden sm:inline">Copied!</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Share invite</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-charcoal text-cream lg:hidden"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Sleek Mobile Menu Drawer */}
      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-white/10 bg-[#0F1426] px-4 py-3 shadow-2xl lg:hidden"
        >
          <div className="grid grid-cols-2 gap-2">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm font-bold transition ${
                  item.isVip
                    ? 'border-gold-foil/40 bg-gold-foil/10 text-gold-light'
                    : 'border-white/10 bg-night/70 text-cream/90 hover:border-ember'
                }`}
              >
                {item.isVip && <Crown className="h-3.5 w-3.5 text-gold" />}
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
