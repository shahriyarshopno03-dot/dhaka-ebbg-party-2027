'use client';

import { useState } from 'react';
import {
  Lock,
  Unlock,
  Music,
  Flame,
  Sparkles,
  Award,
  ReceiptText,
  Send,
  Clock,
} from 'lucide-react';
import {
  TIME_DROPS,
  formatShortCountdown,
  getCountdown,
} from '@/lib/dhaka-time';
import { audioEngine } from '@/lib/audio-engine';
import type { LanternWish } from '@/lib/types';

interface TimeLockedDropsSectionProps {
  nowMs: number;
  lanterns: LanternWish[];
  defaultName: string;
  onAddLantern: (name: string, wish: string) => Promise<boolean>;
  onOpenDinnerReceipt: () => void;
}

const DJ_PADS = [
  { id: 0, label: 'Dhol Hit', sub: 'ঢোল বিট' },
  { id: 1, label: 'Bass Drop', sub: 'বেস ড্রপ' },
  { id: 2, label: 'Airhorn', sub: 'পার্টি হর্ন' },
  { id: 3, label: 'New Year', sub: 'সিন্থ শিমার' },
];

export function TimeLockedDropsSection({
  nowMs,
  lanterns,
  defaultName,
  onAddLantern,
  onOpenDinnerReceipt,
}: TimeLockedDropsSectionProps) {
  const [lanternName, setLanternName] = useState('');
  const [lanternWish, setLanternWish] = useState('');
  const [sendingLantern, setSendingLantern] = useState(false);
  const [lanternError, setLanternError] = useState('');
  const [toasted, setToasted] = useState(false);
  const [activePad, setActivePad] = useState<number | null>(null);

  const unlockedCount = TIME_DROPS.filter((d) => nowMs >= d.unlockMs).length;

  const handlePad = (id: number) => {
    audioEngine.playDjPad(id);
    setActivePad(id);
    setTimeout(() => setActivePad(null), 260);
  };

  const handleLanternSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLanternError('');
    if (!lanternWish.trim()) {
      setLanternError('Write a wish to launch your 2027 fanush.');
      return;
    }
    setSendingLantern(true);
    const ok = await onAddLantern(lanternName.trim() || defaultName || 'Dhaka Friend', lanternWish.trim());
    setSendingLantern(false);
    if (ok) {
      setLanternWish('');
    } else {
      setLanternError('Could not release lantern right now. Try again.');
    }
  };

  const getIcon = (id: string) => {
    switch (id) {
      case 'dj-deck':
        return <Music className="h-5 w-5" />;
      case 'naga-glaze':
        return <Flame className="h-5 w-5" />;
      case 'sky-lanterns':
        return <Sparkles className="h-5 w-5" />;
      case 'legend-seal':
        return <Award className="h-5 w-5" />;
      default:
        return <ReceiptText className="h-5 w-5" />;
    }
  };

  return (
    <section id="drops" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-gold">
            Time-Locked Midnight Vault • Dhaka Time (UTC+6)
          </span>
          <h2 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-wide text-cream sm:text-5xl">
            31st Night Surprise Drops
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-cream/75">
            Zero spoilers early—each surprise automatically unlocks on its exact Dhaka Time milestone
            tonight.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 self-start rounded-full border border-gold/35 bg-charcoal px-3.5 py-1.5 font-mono text-xs font-bold text-gold-light">
          <Clock className="h-3.5 w-3.5 text-gold" />
          {unlockedCount} / {TIME_DROPS.length} UNLOCKED
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[
          TIME_DROPS[0],
          TIME_DROPS[1],
          TIME_DROPS[3],
          TIME_DROPS[2],
          TIME_DROPS[4],
        ].map((drop) => {
          const isUnlocked = nowMs >= drop.unlockMs;
          const cd = getCountdown(drop.unlockMs, nowMs);

          return (
            <div
              key={drop.id}
              className={`relative flex flex-col overflow-hidden rounded-2xl border p-5 transition ${
                isUnlocked
                  ? 'border-gold/60 bg-charcoal shadow-[0_0_28px_rgba(248,193,70,0.14)]'
                  : 'border-white/10 bg-[#0E1426]'
              } ${drop.id === 'sky-lanterns' ? 'md:col-span-2 lg:col-span-2' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                      isUnlocked
                        ? 'bg-gold/20 text-gold ring-1 ring-gold/50'
                        : 'bg-white/5 text-cream/45 ring-1 ring-white/10'
                    }`}
                  >
                    {getIcon(drop.id)}
                  </span>
                  <div>
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-ember">
                      {drop.timeLabel} • Dhaka
                    </div>
                    <h3 className="font-display text-2xl font-extrabold uppercase leading-tight text-cream">
                      {drop.title}
                    </h3>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                    isUnlocked
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'bg-white/5 text-cream/65 ring-1 ring-white/15'
                  }`}
                >
                  {isUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {isUnlocked ? 'Live' : 'Sealed'}
                </span>
              </div>

              {!isUnlocked ? (
                <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm leading-relaxed text-cream/60">{drop.teaser}</p>
                  <div className="flex items-center justify-between rounded-xl border border-dashed border-white/15 bg-night/80 px-3.5 py-2.5">
                    <span className="font-bangla text-xs font-semibold text-gold-light/85">
                      {drop.banglaTitle}
                    </span>
                    <span className="font-mono text-xs font-bold text-gold">
                      Unlocks in {formatShortCountdown(cd)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-1 flex-col gap-3">
                  <p className="text-sm text-cream/85">{drop.unlockedSubtitle}</p>

                  {drop.id === 'dj-deck' && (
                    <div className="grid grid-cols-2 gap-2">
                      {DJ_PADS.map((pad) => (
                        <button
                          key={pad.id}
                          type="button"
                          onClick={() => handlePad(pad.id)}
                          className={`rounded-xl border px-3 py-3 text-left transition ${
                            activePad === pad.id
                              ? 'scale-[0.97] border-gold bg-gold text-[#140E02]'
                              : 'border-white/15 bg-night text-cream hover:border-ember'
                          }`}
                        >
                          <div className="text-xs font-extrabold uppercase">{pad.label}</div>
                          <div className="font-bangla text-[11px] opacity-80">{pad.sub}</div>
                        </button>
                      ))}
                    </div>
                  )}

                  {drop.id === 'naga-glaze' && (
                    <div className="space-y-3 rounded-xl border border-ember/30 bg-night/85 p-3.5 text-xs text-cream/85">
                      <ul className="space-y-1.5 leading-relaxed">
                        <li>• 3 tbsp melted butter + 1 tbsp honey</li>
                        <li>• 1/2 smashed Dhaka naga morich (handle with bravery)</li>
                        <li>• Roasted cumin, crushed garlic &amp; charred lime juice</li>
                      </ul>
                      <button
                        type="button"
                        onClick={() => {
                          setToasted(true);
                          audioEngine.playGlazeBrush();
                        }}
                        className="w-full rounded-lg bg-ember/20 py-2 font-bold text-ember ring-1 ring-ember/40 transition hover:bg-ember/30"
                      >
                        {toasted ? 'Spicy Toast Sent to the Crew! 🔥' : 'Tap to Raise a Spicy Toast'}
                      </button>
                    </div>
                  )}

                  {drop.id === 'sky-lanterns' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <form onSubmit={handleLanternSubmit} className="space-y-2.5">
                        <input
                          type="text"
                          value={lanternName}
                          onChange={(e) => setLanternName(e.target.value)}
                          placeholder={defaultName || 'Your name'}
                          maxLength={24}
                          className="w-full rounded-xl border border-white/15 bg-night px-3 py-2 text-xs text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
                        />
                        <textarea
                          value={lanternWish}
                          onChange={(e) => setLanternWish(e.target.value)}
                          placeholder="Write your 2027 Dhaka wish..."
                          rows={2}
                          maxLength={100}
                          className="w-full resize-none rounded-xl border border-white/15 bg-night px-3 py-2 text-xs text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
                        />
                        {lanternError && (
                          <p className="text-[11px] font-semibold text-ember">{lanternError}</p>
                        )}
                        <button
                          type="submit"
                          disabled={sendingLantern}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gold px-4 py-2 text-xs font-extrabold uppercase text-[#140E02] transition hover:brightness-105 disabled:opacity-60"
                        >
                          <Send className="h-3.5 w-3.5" />
                          {sendingLantern ? 'Launching...' : 'Release 2027 Fanush'}
                        </button>
                      </form>

                      <div className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-night/75 p-2.5 guest-scroll">
                        {lanterns.map((l) => (
                          <div
                            key={l.id}
                            className="rounded-lg border border-gold/25 bg-gold/10 px-2.5 py-2 text-xs"
                          >
                            <div className="font-bold text-gold-light">🏮 {l.name}</div>
                            <p className="mt-0.5 text-cream/85">{l.wish}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {drop.id === 'legend-seal' && (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-gold/40 bg-gold/10 p-4 text-center">
                      <Award className="h-8 w-8 text-gold" />
                      <div className="mt-1 font-display text-xl font-extrabold uppercase text-gold-light">
                        Verified 2027 Survivor
                      </div>
                      <p className="mt-0.5 font-bangla text-xs text-cream/80">
                        রাত ১২:১০ পর্যন্ত জেগে থাকার অফিসিয়াল স্বীকৃতি!
                      </p>
                    </div>
                  )}

                  {drop.id === 'dinner-receipt' && (
                    <button
                      type="button"
                      onClick={onOpenDinnerReceipt}
                      className="btn-3d-ember mt-auto inline-flex items-center justify-center gap-2 rounded-xl bg-ember px-4 py-3 text-xs font-extrabold uppercase tracking-wide text-[#180A04]"
                    >
                      <ReceiptText className="h-4 w-4" />
                      Open Official ৳0 Feast Receipt
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
