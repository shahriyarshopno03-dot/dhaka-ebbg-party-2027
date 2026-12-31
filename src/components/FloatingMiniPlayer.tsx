'use client';

import { useEffect, useState } from 'react';
import { ChevronUp, Pause, Play, SkipBack, SkipForward } from 'lucide-react';

interface FloatingMiniPlayerProps {
  trackTitle: string;
  trackArtist: string;
  playing: boolean;
  onPrev: () => void;
  onTogglePlay: () => void;
  onNext: () => void;
  onJumpToJukebox: () => void;
}

export function FloatingMiniPlayer({
  trackTitle,
  trackArtist,
  playing,
  onPrev,
  onTogglePlay,
  onNext,
  onJumpToJukebox,
}: FloatingMiniPlayerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const jukeboxEl = document.getElementById('music');
    if (!jukeboxEl || typeof IntersectionObserver === 'undefined') {
      const onScroll = () => setVisible(window.scrollY > 1100);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        // Show mini-player ONLY when user has scrolled cleanly past the full #music Jukebox
        const scrolledPast = entry.boundingClientRect.bottom < 80;
        setVisible(!entry.isIntersecting && scrolledPast);
      },
      { threshold: 0.05 }
    );
    observer.observe(jukeboxEl);
    return () => observer.disconnect();
  }, []);

  if (!visible) return null;

  return (
    <div
      data-no-firework="true"
      className="fixed bottom-4 left-1/2 z-[46] flex w-[calc(100%-24px)] max-w-[440px] -translate-x-1/2 items-center justify-between gap-2 rounded-full border border-gold/55 bg-[#0C1228]/90 px-3 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.58),0_0_24px_rgba(255,165,62,0.22)] backdrop-blur-xl sm:left-auto sm:right-5 sm:translate-x-0"
    >
      <button
        type="button"
        onClick={onJumpToJukebox}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
        aria-label="Open full music player"
      >
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/70 bg-[radial-gradient(circle,#FFCA62_0%,#FFCA62_22%,#111_24%,#232323_52%,#111_54%,#0a0a0a_100%)] shadow-inner ${
            playing ? 'animate-spin' : ''
          }`}
          style={{ animationDuration: '4.5s' }}
        >
          <span className="h-2 w-2 rounded-full bg-[#140E02]" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-xs font-extrabold text-cream">{trackTitle}</span>
            {playing && (
              <span className="flex h-3 shrink-0 items-end gap-[2px]" aria-hidden="true">
                <span className="animate-eq-bar h-3 w-[2px] origin-bottom rounded-full bg-gold" />
                <span
                  className="animate-eq-bar h-3 w-[2px] origin-bottom rounded-full bg-ember"
                  style={{ animationDelay: '0.16s' }}
                />
                <span
                  className="animate-eq-bar h-3 w-[2px] origin-bottom rounded-full bg-gold-light"
                  style={{ animationDelay: '0.3s' }}
                />
              </span>
            )}
          </div>
          <span className="block truncate text-[10px] font-semibold text-gold-light/80">
            {trackArtist}
          </span>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onPrev}
          aria-label="Previous song"
          className="flex h-8 w-8 items-center justify-center rounded-full text-cream/85 transition hover:bg-white/10"
        >
          <SkipBack className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? 'Pause song' : 'Play song'}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-gold-light to-ember text-[#160B04] shadow-md transition active:scale-90"
        >
          {playing ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={onNext}
          aria-label="Next song"
          className="flex h-8 w-8 items-center justify-center rounded-full text-cream/85 transition hover:bg-white/10"
        >
          <SkipForward className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onJumpToJukebox}
          aria-label="Scroll to music jukebox"
          className="flex h-8 w-8 items-center justify-center rounded-full text-gold-light transition hover:bg-white/10"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
