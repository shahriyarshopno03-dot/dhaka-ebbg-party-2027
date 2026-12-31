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
  Tv2,
  MessageCircle,
} from 'lucide-react';
import { TIME_DROPS, formatShortCountdown, getCountdown } from '@/lib/dhaka-time';
import { audioEngine } from '@/lib/audio-engine';
import type { LanternWish } from '@/lib/types';

interface TimeLockedDropsSectionProps {
  nowMs: number;
  lanterns: LanternWish[];
  defaultName: string;
  onAddLantern: (name: string, wish: string) => Promise<boolean>;
  onOpenDinnerReceipt: () => void;
  onTriggerFireFalls?: () => void;
  onTriggerBomb?: () => void;
  onBragLegendInChat?: () => void;
}

const DJ_PADS = [
  { id: 0, label: 'Dhol Hit', sub: 'ঢোল বিট' },
  { id: 1, label: 'Bass Drop', sub: 'বেস ড্রপ' },
  { id: 2, label: 'Airhorn', sub: 'পার্টি হর্ন' },
  { id: 3, label: 'New Year', sub: 'সিন্থ শিমার' },
];

const WORLD_FIREWORKS_CHANNELS = [
  { id: 'sydney', label: '🇦🇺 Sydney 2027', videoId: 'cx3ylUELNRg', desc: 'Sydney Harbour Bridge 4K Show' },
  { id: 'dubai', label: '🇦🇪 Dubai Burj Khalifa', videoId: 'ALR2yzYL_C0', desc: 'Burj Khalifa Laser & Pyro' },
  { id: 'london', label: '🇬🇧 London BBC', videoId: 'FuzyX3q1crY', desc: 'London Eye Midnight Blast' },
];

export function TimeLockedDropsSection({
  nowMs,
  lanterns,
  defaultName,
  onAddLantern,
  onOpenDinnerReceipt,
  onTriggerFireFalls,
  onTriggerBomb,
  onBragLegendInChat,
}: TimeLockedDropsSectionProps) {
  const [lanternName, setLanternName] = useState('');
  const [lanternWish, setLanternWish] = useState('');
  const [sendingLantern, setSendingLantern] = useState(false);
  const [lanternError, setLanternError] = useState('');
  const [toasted, setToasted] = useState(false);
  const [activePad, setActivePad] = useState<number | null>(null);
  const [magicDoorOpen, setMagicDoorOpen] = useState(false);
  const [tvChannel, setTvChannel] = useState(WORLD_FIREWORKS_CHANNELS[0]);

  const unlockedCount = TIME_DROPS.filter((d) => nowMs >= d.unlockMs).length;
  const progressPct = Math.round((unlockedCount / TIME_DROPS.length) * 100);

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
    const ok = await onAddLantern(
      lanternName.trim() || defaultName || 'Dhaka Friend',
      lanternWish.trim()
    );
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
    <section id="drops" className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
            Time-Locked Midnight Vault • Dhaka Time (UTC+6)
          </span>
          <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-tight text-cream sm:text-5xl">
            31st Night Surprise Drops
          </h2>
          <p className="mt-1.5 max-w-xl text-sm text-slateMuted">
            Real interactive experiences unlock automatically at each exact Dhaka milestone tonight—including the 12:00 AM Magic Door Worldwide 4K Fireworks TV!
          </p>
        </div>
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <div className="tabular-nums inline-flex items-center gap-2 rounded-full border border-gold/35 bg-charcoal px-4 py-2 font-mono text-xs font-bold text-gold-light">
            <Clock className="h-3.5 w-3.5 text-gold" />
            {unlockedCount} / {TIME_DROPS.length} UNLOCKED
          </div>
          <div className="h-2 w-44 overflow-hidden rounded-full bg-white/10 ring-1 ring-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-ember via-gold to-emerald-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Symmetric 2-row grid: Row 1 (3 equal cards), Row 2 (2-col Magic Door TV + Fanush, 1-col Dinner Receipt) */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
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
              className={`relative flex flex-col gap-4 overflow-hidden rounded-[22px] border p-5 transition sm:p-6 ${
                isUnlocked
                  ? 'border-gold/55 bg-charcoal shadow-[0_0_32px_rgba(255,202,98,0.12)]'
                  : 'border-white/[0.11] bg-[#101526]'
              } ${drop.id === 'sky-lanterns' ? 'md:col-span-2 lg:col-span-2' : ''}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isUnlocked
                        ? 'bg-gold/18 text-gold ring-1 ring-gold/45'
                        : 'bg-white/[0.05] text-cream/45 ring-1 ring-white/10'
                    }`}
                  >
                    {getIcon(drop.id)}
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-ember">
                      {drop.timeLabel} • Dhaka
                    </div>
                    <h3 className="mt-0.5 font-display text-[1.5rem] font-black uppercase leading-[1.06] text-cream sm:text-[1.6rem]">
                      {drop.id === 'sky-lanterns' ? 'Magic Door: 4K Fireworks TV' : drop.title}
                    </h3>
                  </div>
                </div>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ${
                    isUnlocked
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'bg-white/[0.05] text-slateMuted ring-1 ring-white/12'
                  }`}
                >
                  {isUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                  {isUnlocked ? 'Live' : 'Sealed'}
                </span>
              </div>

              {!isUnlocked ? (
                <div className="flex flex-1 flex-col justify-between gap-4">
                  <p className="text-sm leading-relaxed text-slateMuted">
                    {drop.id === 'sky-lanterns'
                      ? 'At 12:00 AM sharp, open the Magic Door to watch Worldwide 4K Fireworks (Sydney, Dubai, London), fly the Dhaka Sky Plane, and release 2027 Fanush lanterns!'
                      : drop.teaser}
                  </p>

                  <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-white/15 bg-night/85 px-4 py-3.5">
                    <span className="font-bangla text-[13px] font-semibold leading-snug text-gold-light/90">
                      {drop.id === 'sky-lanterns'
                        ? '১২টায় ম্যাজিক ডোর খুলে যাবে — লাইভ ওয়ার্ল্ড ফায়ারওয়ার্কস টিভি ও ফানুস!'
                        : drop.banglaTitle}
                    </span>
                    <span className="tabular-nums inline-flex items-center gap-1.5 font-mono text-xs font-bold text-gold">
                      <Lock className="h-3 w-3 text-ember" />
                      Unlocks in {formatShortCountdown(cd)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col gap-4">
                  <p className="text-sm text-cream/85">{drop.unlockedSubtitle}</p>

                  {drop.id === 'dj-deck' && (
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        {DJ_PADS.map((pad) => (
                          <button
                            key={pad.id}
                            type="button"
                            onClick={() => handlePad(pad.id)}
                            className={`rounded-xl border px-3 py-3 text-left transition ${
                              activePad === pad.id
                                ? 'scale-[0.97] border-gold bg-gold text-[#140E02]'
                                : 'border-white/12 bg-night text-cream hover:border-ember'
                            }`}
                          >
                            <div className="text-xs font-extrabold uppercase">{pad.label}</div>
                            <div className="mt-0.5 font-bangla text-[11px] opacity-85">
                              {pad.sub}
                            </div>
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {onTriggerBomb && (
                          <button
                            type="button"
                            onClick={onTriggerBomb}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-400/60 bg-gradient-to-r from-[#8B1A1A] to-[#D9480F] px-3 py-2 text-[11px] font-black text-white shadow transition hover:brightness-110 active:scale-95"
                          >
                            💣 Chocolate Bomb
                          </button>
                        )}
                        {onTriggerFireFalls && (
                          <button
                            type="button"
                            onClick={onTriggerFireFalls}
                            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-yellow-300/70 bg-gradient-to-r from-[#A16207] to-[#EAB308] px-3 py-2 text-[11px] font-black text-[#1A1002] shadow transition hover:brightness-110 active:scale-95"
                          >
                            ✨ Fire Falls
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {drop.id === 'naga-glaze' && (
                    <div className="space-y-3 rounded-xl border border-ember/30 bg-night/85 p-4 text-xs text-cream/85">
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
                    <div className="space-y-4">
                      {/* 12:00 AM Magic Door -> Giant Worldwide 4K Fireworks TV */}
                      {!magicDoorOpen ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMagicDoorOpen(true);
                            onTriggerFireFalls?.();
                          }}
                          className="group relative flex w-full flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-gold/65 bg-gradient-to-b from-[#2A1B08] via-[#17110C] to-[#0B0F1F] p-6 text-center shadow-[0_0_40px_rgba(255,202,98,0.22)] transition hover:border-gold active:scale-[0.99]"
                        >
                          <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-light to-amber-500 text-[#1A1002] shadow-lg transition group-hover:scale-110">
                            <Tv2 className="h-6 w-6" />
                          </div>
                          <span className="font-display text-2xl font-black uppercase tracking-wide text-gold sm:text-3xl">
                            🚪✨ Open the 2027 Magic Door
                          </span>
                          <span className="mt-1 font-bangla text-xs text-amber-100/90">
                            ট্যাপ করো — খুলে যাবে স্যিডনি, দুবাই ও লন্ডন ৪কে ফায়ারওয়ার্কস টিভি + আকাশে প্লেন!
                          </span>
                        </button>
                      ) : (
                        <div className="space-y-3 rounded-2xl border border-gold/55 bg-black/50 p-3 sm:p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
                              {WORLD_FIREWORKS_CHANNELS.map((ch) => (
                                <button
                                  key={ch.id}
                                  type="button"
                                  onClick={() => setTvChannel(ch)}
                                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-bold transition ${
                                    tvChannel.id === ch.id
                                      ? 'bg-gold text-[#140E02]'
                                      : 'border border-white/15 bg-black/40 text-cream/85 hover:border-gold/50'
                                  }`}
                                >
                                  {ch.label}
                                </button>
                              ))}
                            </div>
                            {onTriggerFireFalls && (
                              <button
                                type="button"
                                onClick={onTriggerFireFalls}
                                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 px-3 py-1 text-[11px] font-black text-[#1A1002] shadow active:scale-95"
                              >
                                ✨ Fire Falls &amp; Plane ✈️
                              </button>
                            )}
                          </div>
                          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-gold/40 bg-black shadow-2xl">
                            <iframe
                              src={`https://www.youtube.com/embed/${tvChannel.videoId}?autoplay=1&rel=0&modestbranding=1`}
                              title={tvChannel.desc}
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              className="h-full w-full"
                            />
                          </div>
                          <p className="text-center text-[11px] font-semibold text-gold-light">
                            📺 Now Watching: {tvChannel.desc}
                          </p>
                        </div>
                      )}

                      {/* Release 2027 Cloud Fanush */}
                      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                        <form onSubmit={handleLanternSubmit} className="space-y-2.5">
                          <input
                            type="text"
                            value={lanternName}
                            onChange={(e) => setLanternName(e.target.value)}
                            placeholder={defaultName || 'Your name'}
                            maxLength={24}
                            className="w-full rounded-xl border border-white/15 bg-night px-3.5 py-2.5 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                          />
                          <textarea
                            value={lanternWish}
                            onChange={(e) => setLanternWish(e.target.value)}
                            placeholder="Write your 2027 Dhaka wish..."
                            rows={2}
                            maxLength={100}
                            className="w-full resize-none rounded-xl border border-white/15 bg-night px-3.5 py-2.5 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                          />
                          {lanternError && (
                            <p className="text-[11px] font-semibold text-ember">{lanternError}</p>
                          )}
                          <button
                            type="submit"
                            disabled={sendingLantern}
                            className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-gold px-4 py-2.5 text-xs font-extrabold uppercase text-[#140E02] transition hover:brightness-105 disabled:opacity-60"
                          >
                            <Send className="h-3.5 w-3.5" />
                            {sendingLantern ? 'Launching...' : 'Release 2027 Fanush'}
                          </button>
                        </form>

                        <div className="guest-scroll max-h-40 space-y-2 overflow-y-auto rounded-xl border border-white/10 bg-night/75 p-3">
                          {lanterns.map((l) => (
                            <div
                              key={l.id}
                              className="rounded-lg border border-gold/25 bg-gold/10 px-3 py-2 text-xs"
                            >
                              <div className="font-bold text-gold-light">🏮 {l.name}</div>
                              <p className="mt-0.5 font-bangla text-cream/85">{l.wish}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {drop.id === 'legend-seal' && (
                    <div className="flex flex-1 flex-col items-center justify-center gap-2.5 rounded-xl border border-gold/40 bg-gold/10 p-5 text-center">
                      <Award className="h-8 w-8 text-gold" />
                      <div className="font-display text-2xl font-black uppercase text-gold-light">
                        Verified 2027 Survivor
                      </div>
                      <p className="font-bangla text-xs text-cream/85">
                        রাত ১২:১০ পর্যন্ত জেগে থাকার অফিসিয়াল স্বীকৃতি!
                      </p>
                      {onBragLegendInChat && (
                        <button
                          type="button"
                          onClick={onBragLegendInChat}
                          className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-gold px-3.5 py-1.5 text-[11px] font-black text-[#140E02] shadow transition hover:brightness-110 active:scale-95"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          Flex Trophy in Live Chat
                        </button>
                      )}
                    </div>
                  )}

                  {drop.id === 'dinner-receipt' && (
                    <button
                      type="button"
                      onClick={onOpenDinnerReceipt}
                      className="btn-3d-ember mt-auto inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold uppercase tracking-wide"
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

