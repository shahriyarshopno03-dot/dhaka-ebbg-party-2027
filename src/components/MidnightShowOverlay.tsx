'use client';

import { useState } from 'react';
import { PartyPopper, Sparkles, X } from 'lucide-react';

interface MidnightShowOverlayProps {
  active: boolean;
  isMidnightReal: boolean;
  userName?: string;
  onSpellWord: (word: string) => void;
  onLaunchBomb: () => void;
  onLaunchPotka: () => void;
  onLaunchFireFalls: () => void;
  onClose: () => void;
}

export function MidnightShowOverlay({
  active,
  isMidnightReal,
  userName,
  onSpellWord,
  onLaunchBomb,
  onLaunchPotka,
  onLaunchFireFalls,
  onClose,
}: MidnightShowOverlayProps) {
  const [customWord, setCustomWord] = useState('');
  const [spellingActive, setSpellingActive] = useState(false);

  if (!active) return null;

  const presets = ['2027', 'AIUB', 'DHAKA'];
  if (userName?.trim()) {
    const first = userName.trim().split(/\s+/)[0].slice(0, 10).toUpperCase();
    if (first && !presets.includes(first)) presets.push(first);
  }

  const triggerSpell = (word: string) => {
    const clean = word.trim().toUpperCase().slice(0, 12);
    if (!clean) return;
    setSpellingActive(true);
    onSpellWord(clean);
    setTimeout(() => setSpellingActive(false), 3200);
  };

  const handleForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customWord.trim()) return;
    triggerSpell(customWord);
    setCustomWord('');
  };

  return (
    <div
      data-no-firework="false"
      className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden bg-[#06091A]/75"
    >
      {/* Gliding Sky Celebration Plane Towing HAPPY NEW YEAR 2027 Banner */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-14 z-50 sm:top-20 animate-plane-fly"
      >
        <div className="flex items-center">
          <div className="flex items-center gap-2 rounded-l-lg rounded-r-sm border border-gold/75 bg-gradient-to-r from-[#2B1206]/95 via-[#4A1C0A]/95 to-[#1F0F06]/95 px-3.5 py-1.5 shadow-[0_0_24px_rgba(255,202,98,0.45)]">
            <span className="text-xs font-black tracking-[0.14em] text-gold sm:text-sm">
              HAPPY NEW YEAR 2027
            </span>
            <span className="text-[10px] font-bold text-amber-200/90 sm:text-xs">
              • DHAKA E-BBQ!
            </span>
          </div>
          <div className="h-[2px] w-7 bg-gold/80 sm:w-10" />
          <span className="inline-block -rotate-3 text-2xl drop-shadow-[0_0_12px_rgba(255,202,98,0.75)] sm:text-3xl">
            ✈️
          </span>
        </div>
      </div>

      {/* Centerpiece celebration fades out briefly so sky-spelled firework letters pop clearly */}
      <div
        className={`pointer-events-none flex flex-col items-center px-4 text-center transition-opacity duration-500 ${
          spellingActive ? 'opacity-10' : 'opacity-100'
        }`}
      >
        <PartyPopper className="mb-3 h-10 w-10 text-gold" />
        <span className="text-xs font-extrabold uppercase tracking-[0.26em] text-gold-light">
          {isMidnightReal ? 'IT IS 12:00 AM IN DHAKA' : 'MIDNIGHT PREVIEW'}
        </span>
        <div className="mt-1 select-none font-display text-[6.5rem] font-black leading-[0.88] tracking-tight text-gold drop-shadow-[0_10px_0_rgba(163,49,22,0.75)] sm:text-[9.5rem]">
          2027
        </div>
        <p className="mt-2 font-bangla text-xl font-bold text-cream sm:text-3xl">
          শুভ নববর্ষ, ঢাকা!{' '}
          <span className="font-sans text-lg font-extrabold text-gold-light sm:text-2xl">
            Happy New Year!
          </span>
        </p>
        <p className="mt-2 text-xs text-slateMuted">
          Tap anywhere in the sky, trigger Golden Fire Falls, drop a Chocolate Bomb, or spell your name!
        </p>
      </div>

      {/* Bottom-center Sky Fireworks Controller */}
      <div
        data-no-firework="true"
        className="fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-24px)] max-w-xl -translate-x-1/2 flex-col gap-2.5 rounded-2xl border border-gold/40 bg-[#0A0E1C]/95 p-3 shadow-[0_16px_50px_rgba(0,0,0,0.7)] sm:p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-bangla text-[11px] font-bold text-gold-light">
              আকাশে লিখুন:
            </span>
            {presets.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => triggerSpell(w)}
                className="rounded-full border border-gold/35 bg-gold/10 px-2.5 py-1 font-mono text-[11px] font-bold text-gold-light transition hover:bg-gold hover:text-[#140E02]"
              >
                {w}
              </button>
            ))}
            <button
              type="button"
              onClick={onLaunchFireFalls}
              className="rounded-full border border-yellow-300/70 bg-gradient-to-r from-[#B45309] to-[#EAB308] px-2.5 py-1 text-[11px] font-extrabold text-[#1A1002] transition hover:brightness-110 active:scale-95"
            >
              ✨ Fire Falls
            </button>
            <button
              type="button"
              onClick={onLaunchBomb}
              className="rounded-full border border-red-400/65 bg-red-600/80 px-2.5 py-1 text-[11px] font-extrabold text-white transition hover:bg-red-500 active:scale-95"
            >
              💣 Bomb
            </button>
            <button
              type="button"
              onClick={onLaunchPotka}
              className="rounded-full border border-amber-300/65 bg-amber-600/80 px-2.5 py-1 text-[11px] font-extrabold text-cream transition hover:bg-amber-500 active:scale-95"
            >
              🧨 Potka
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 rounded-full border border-white/20 bg-charcoal px-3 py-1.5 text-[11px] font-extrabold text-cream transition hover:border-ember"
          >
            <X className="h-3 w-3" />
            Back to Rooftop
          </button>
        </div>

        <form onSubmit={handleForm} className="flex items-center gap-2">
          <input
            type="text"
            value={customWord}
            onChange={(e) => setCustomWord(e.target.value)}
            placeholder="Spell your name or squad in fireworks..."
            maxLength={12}
            aria-label="Spell a name in fireworks"
            className="min-w-0 flex-1 rounded-xl border border-white/15 bg-night px-3 py-2 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
          />
          <button
            type="submit"
            className="btn-3d-gold inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Launch
          </button>
        </form>
      </div>
    </div>
  );
}
