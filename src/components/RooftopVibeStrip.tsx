'use client';

import { useState } from 'react';
import { Play, Pause, Radio } from 'lucide-react';
import { REACTION_META, type DjMood, type ReactionCounts, type ReactionKey } from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface RooftopVibeStripProps {
  audioPlaying: boolean;
  djMood: DjMood;
  reactions: ReactionCounts;
  onToggleAudio: () => void;
  onChangeMood: (mood: DjMood) => void;
  onReact: (key: ReactionKey) => void;
}

interface FloatingEmoji {
  id: number;
  emoji: string;
  leftPct: number;
  driftPx: number;
}

const MOODS: { id: DjMood; label: string }[] = [
  { id: 'lofi', label: 'Lo-Fi' },
  { id: 'sizzle', label: 'Sizzle ASMR' },
  { id: 'party', label: 'Party Beat' },
];

export function RooftopVibeStrip({
  audioPlaying,
  djMood,
  reactions,
  onToggleAudio,
  onChangeMood,
  onReact,
}: RooftopVibeStripProps) {
  const [floaters, setFloaters] = useState<FloatingEmoji[]>([]);

  const handleReact = (key: ReactionKey, emoji: string) => {
    audioEngine.playReactionPop();
    onReact(key);
    const id = Date.now() + Math.random();
    const leftPct = 15 + Math.random() * 70;
    const driftPx = Math.round((Math.random() - 0.5) * 80);
    setFloaters((prev) => [...prev.slice(-10), { id, emoji, leftPct, driftPx }]);
    setTimeout(() => {
      setFloaters((prev) => prev.filter((f) => f.id !== id));
    }, 2200);
  };

  return (
    <section
      aria-label="Rooftop DJ and live reactions"
      className="relative mx-auto max-w-[1220px] px-4 pt-6 sm:px-6 sm:pt-8"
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

      <div className="studio-card flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between lg:px-6 lg:py-4">
        {/* Left: Compact 3-Mood Rooftop DJ Mini-Bar */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={audioPlaying}
            className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-xs font-extrabold transition ${
              audioPlaying
                ? 'bg-gold text-[#140E02] shadow-md'
                : 'border border-gold/45 bg-gold/10 text-gold-light hover:bg-gold/20'
            }`}
          >
            {audioPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>Rooftop DJ</span>
          </button>

          {/* Animated 5-bar Visualizer */}
          <div className="flex h-5 items-end gap-[3px] px-1" aria-hidden="true">
            {[0, 0.16, 0.3, 0.12, 0.24].map((delay, i) => (
              <span
                key={i}
                className={`w-[3px] origin-bottom rounded-full transition-colors ${
                  audioPlaying
                    ? 'animate-eq-bar h-5 bg-gradient-to-t from-ember to-gold-light'
                    : 'h-1.5 bg-white/20'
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
                  className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    active
                      ? 'bg-ember text-[#140B04]'
                      : djMood === m.id
                        ? 'border border-white/20 bg-elevated text-cream'
                        : 'border border-white/10 bg-night/70 text-slateMuted hover:text-cream'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Live Floating Rooftop Reactions */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3 lg:border-t-0 lg:border-l lg:pl-5 lg:pt-0">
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
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-night/80 px-2.5 py-1.5 text-xs font-bold text-cream transition hover:border-ember/60 hover:bg-elevated active:scale-90"
            >
              <span>{r.emoji}</span>
              <span className="hidden text-[11px] text-slateMuted sm:inline">{r.label}</span>
              <span className="tabular-nums font-mono text-[11px] text-gold-light">
                {reactions[r.key] ?? 0}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
