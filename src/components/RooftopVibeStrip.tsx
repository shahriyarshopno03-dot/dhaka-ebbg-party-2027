'use client';

import { useState } from 'react';
import { Play, Pause, Radio, Volume2, SlidersHorizontal, Palette } from 'lucide-react';
import {
  REACTION_META,
  ROOFTOP_THEMES,
  type DjMood,
  type ReactionCounts,
  type ReactionKey,
  type RooftopThemeId,
} from '@/lib/types';
import { audioEngine, type SoundboardSfxKey } from '@/lib/audio-engine';

interface RooftopVibeStripProps {
  audioPlaying: boolean;
  djMood: DjMood;
  audioVolume: number;
  theme: RooftopThemeId;
  reactions: ReactionCounts;
  onToggleAudio: () => void;
  onChangeMood: (mood: DjMood) => void;
  onChangeVolume: (vol: number) => void;
  onChangeTheme: (theme: RooftopThemeId) => void;
  onReact: (key: ReactionKey) => void;
}

interface FloatingEmoji {
  id: number;
  emoji: string;
  leftPct: number;
  driftPx: number;
}

const MOODS: { id: DjMood; label: string }[] = [
  { id: 'festive', label: 'Festive Beat' },
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'dhol', label: 'Desi Dhol' },
  { id: 'sizzle', label: 'Sizzle ASMR' },
];

const SOUNDBOARD_PADS: { key: SoundboardSfxKey; emoji: string; label: string }[] = [
  { key: 'dhol', emoji: '🥁', label: 'Dhol' },
  { key: 'airhorn', emoji: '📣', label: 'Horn' },
  { key: 'boom', emoji: '🎆', label: 'Boom' },
  { key: 'sizzle', emoji: '🍗', label: 'Sizzle' },
  { key: 'cheers', emoji: '🥂', label: 'Cheers' },
  { key: 'bell', emoji: '🔔', label: '2027' },
];

export function RooftopVibeStrip({
  audioPlaying,
  djMood,
  audioVolume,
  theme,
  reactions,
  onToggleAudio,
  onChangeMood,
  onChangeVolume,
  onChangeTheme,
  onReact,
}: RooftopVibeStripProps) {
  const [floaters, setFloaters] = useState<FloatingEmoji[]>([]);
  const [showSfx, setShowSfx] = useState(false);
  const [activePad, setActivePad] = useState<SoundboardSfxKey | null>(null);

  const handleReact = (key: ReactionKey, emoji: string) => {
    audioEngine.playReactionPop();
    onReact(key);
    const id = Date.now() + Math.random();
    const leftPct = 14 + Math.random() * 72;
    const driftPx = Math.round((Math.random() - 0.5) * 90);
    setFloaters((prev) => [...prev.slice(-12), { id, emoji, leftPct, driftPx }]);
    setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 2200);
  };

  const handlePad = (key: SoundboardSfxKey) => {
    audioEngine.playSoundboardSfx(key);
    setActivePad(key);
    setTimeout(() => setActivePad(null), 220);
  };

  return (
    <section
      aria-label="Rooftop DJ, themes, soundboard and live reactions"
      className="relative mx-auto max-w-[1260px] px-4 pt-5 sm:px-6 sm:pt-7"
    >
      {/* Floating reaction burst layer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-16 z-40 h-64 overflow-hidden"
      >
        {floaters.map((f) => (
          <span
            key={f.id}
            className="animate-float-reaction absolute bottom-0 text-3xl drop-shadow-lg"
            style={{
              left: `${f.leftPct}%`,
              ['--rx-drift' as string]: `${f.driftPx}px`,
            }}
          >
            {f.emoji}
          </span>
        ))}
      </div>

      <div className="studio-card flex flex-col gap-3.5 p-4 sm:px-5 sm:py-4">
        {/* Row 1: 4-Mood Rooftop DJ + Volume Slider + Toggleable 6-Pad Soundboard */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={audioPlaying}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-extrabold transition ${
                audioPlaying
                  ? 'bg-gold text-[#140E02] shadow-md'
                  : 'border border-gold/55 bg-gold/15 text-gold-light hover:bg-gold/25'
              }`}
            >
              {audioPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{audioPlaying ? 'DJ On' : 'Start DJ'}</span>
            </button>

            {/* Animated 5-bar Visualizer */}
            <div className="flex h-5 items-end gap-[3px] px-0.5" aria-hidden="true">
              {[0, 0.16, 0.3, 0.12, 0.24].map((delay, i) => (
                <span
                  key={i}
                  className={`w-[3px] origin-bottom rounded-full transition-colors ${
                    audioPlaying
                      ? 'animate-eq-bar h-5 bg-gradient-to-t from-ember to-gold-light'
                      : 'h-1.5 bg-white/25'
                  }`}
                  style={{ animationDelay: `${delay}s` }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {MOODS.map((m) => {
                const active = djMood === m.id && audioPlaying;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeMood(m.id)}
                    className={`rounded-full px-2.5 py-1.5 text-[11px] font-bold transition ${
                      active
                        ? 'bg-ember text-[#140B04] shadow-sm'
                        : djMood === m.id
                          ? 'border border-white/25 bg-white/10 text-cream'
                          : 'border border-white/12 bg-black/25 text-slateMuted hover:text-cream'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/25 px-3 py-1.5 text-[11px] font-bold text-slateMuted">
              <Volume2 className="h-3.5 w-3.5 text-gold-light" />
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={audioVolume}
                onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                aria-label="Rooftop DJ volume"
                className="h-1.5 w-16 accent-[#FFCA62] sm:w-20"
              />
            </label>

            <button
              type="button"
              onClick={() => setShowSfx((v) => !v)}
              aria-expanded={showSfx}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                showSfx
                  ? 'border-gold/65 bg-gold/20 text-gold-light'
                  : 'border-white/15 bg-black/25 text-cream/85 hover:border-gold/45'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-gold" />
              <span>6 SFX Pads</span>
            </button>
          </div>
        </div>

        {/* Toggleable 6-Pad Party SFX Soundboard */}
        {showSfx && (
          <div className="grid grid-cols-3 gap-2 border-t border-white/10 pt-3 sm:grid-cols-6">
            {SOUNDBOARD_PADS.map((pad) => (
              <button
                key={pad.key}
                type="button"
                onClick={() => handlePad(pad.key)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold transition active:scale-95 ${
                  activePad === pad.key
                    ? 'border-gold bg-gold text-[#140E02] shadow-lg'
                    : 'border-white/14 bg-black/30 text-cream hover:border-ember/60'
                }`}
              >
                <span>{pad.emoji}</span>
                <span>{pad.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Row 2: 4 Living Rooftop Themes + Live Floating Reactions */}
        <div className="flex flex-col gap-3 border-t border-white/10 pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-gold-light">
              <Palette className="h-3 w-3 text-gold" />
              Vibe:
            </span>
            {ROOFTOP_THEMES.map((t) => {
              const active = theme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onChangeTheme(t.id)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'border-gold/75 bg-white/15 text-cream shadow-sm'
                      : 'border-white/12 bg-black/25 text-slateMuted hover:border-white/30 hover:text-cream'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full ring-1 ring-white/45"
                    style={{ background: t.swatch }}
                  />
                  <span>{t.name}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 hidden items-center gap-1 text-[10px] font-extrabold uppercase tracking-widest text-slateMuted xl:inline-flex">
              <Radio className="h-3 w-3 text-ember" />
              Live
            </span>
            {REACTION_META.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => handleReact(r.key, r.emoji)}
                aria-label={`Send ${r.label} reaction`}
                className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/30 px-2.5 py-1 text-xs font-bold text-cream transition hover:border-ember/70 hover:bg-white/10 active:scale-90"
              >
                <span>{r.emoji}</span>
                <span className="tabular-nums font-mono text-[11px] text-gold-light">
                  {reactions[r.key] ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
