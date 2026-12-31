'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Disc3,
  Heart,
  Pause,
  Play,
  Radio,
  Repeat,
  Send,
  Shuffle,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Tv2,
  Volume2,
  VolumeX,
  Palette,
  RefreshCw,
} from 'lucide-react';
import { PARTY_PLAYLIST, type PartyTrack, type TrackCategory } from '@/lib/playlist';
import {
  REACTION_META,
  ROOFTOP_THEMES,
  type DjMood,
  type ReactionCounts,
  type ReactionKey,
  type RooftopThemeId,
  type SongDedication,
} from '@/lib/types';
import { audioEngine, type SoundboardSfxKey } from '@/lib/audio-engine';

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: string | HTMLElement,
        opts: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: (e: { target: YTPlayerInstance }) => void;
            onStateChange?: (e: { data: number; target: YTPlayerInstance }) => void;
            onError?: (e: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  cueVideoById: (id: string) => void;
  setVolume: (v: number) => void;
  mute: () => void;
  unMute: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  destroy: () => void;
}

export interface JukeboxControlHandle {
  togglePlay: () => void;
  next: () => void;
  prev: () => void;
  playTrackByIndex: (idx: number) => void;
  pauseIfPlaying: () => void;
}

interface RooftopJukeboxProps {
  theme: RooftopThemeId;
  discoMode: boolean;
  reactions: ReactionCounts;
  dedications: SongDedication[];
  defaultName: string;
  controlRef: React.MutableRefObject<JukeboxControlHandle | null>;
  onChangeTheme: (theme: RooftopThemeId) => void;
  onToggleDisco: () => void;
  onReact: (key: ReactionKey) => void;
  onDedicate: (input: { from: string; to: string; songTitle: string; note: string }) => Promise<void>;
  onPlaybackMeta: (meta: { title: string; artist: string; playing: boolean; needsUnlock: boolean }) => void;
  onToast: (msg: string) => void;
}

interface FloatingEmoji {
  id: number;
  emoji: string;
  leftPct: number;
  driftPx: number;
}

const SYNTH_MOODS: { id: DjMood; title: string; sub: string; emoji: string }[] = [
  { id: 'festive', title: 'Festive Rooftop Beat', sub: 'Built-in 116 BPM Party Synth', emoji: '🎉' },
  { id: 'dhol', title: 'Desi Dhol Groove', sub: 'Built-in High-Energy Dhol', emoji: '🥁' },
  { id: 'lofi', title: 'Dhaka Midnight Lo-Fi', sub: 'Chill Chords & Bells', emoji: '🌙' },
  { id: 'sizzle', title: 'Charcoal Sizzle ASMR', sub: 'Pure Koyla Crackling', emoji: '🔥' },
];

const SOUNDBOARD_PADS: { key: SoundboardSfxKey; emoji: string; label: string }[] = [
  { key: 'dhol', emoji: '🥁', label: 'Dhol' },
  { key: 'airhorn', emoji: '📣', label: 'Horn' },
  { key: 'boom', emoji: '🎆', label: 'Boom' },
  { key: 'sizzle', emoji: '🍗', label: 'Sizzle' },
  { key: 'cheers', emoji: '🥂', label: 'Cheers' },
  { key: 'bell', emoji: '🔔', label: '2027' },
];

function fmtTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function RooftopJukebox({
  theme,
  discoMode,
  reactions,
  dedications,
  defaultName,
  controlRef,
  onChangeTheme,
  onToggleDisco,
  onReact,
  onDedicate,
  onPlaybackMeta,
  onToast,
}: RooftopJukeboxProps) {
  const playerHostRef = useRef<HTMLDivElement | null>(null);
  const ytRef = useRef<YTPlayerInstance | null>(null);
  const mirrorIdxRef = useRef(0);
  const trackIdxRef = useRef(0);
  const userPausedRef = useRef(false);
  const engineModeRef = useRef<'yt' | 'synth'>('yt');
  const synthMoodRef = useRef<DjMood>('festive');

  const [tab, setTab] = useState<'all' | TrackCategory | 'synth'>('all');
  const [engineMode, setEngineMode] = useState<'yt' | 'synth'>('yt');
  const [trackIdx, setTrackIdx] = useState(0);
  const [synthMood, setSynthMood] = useState<DjMood>('festive');
  const [playing, setPlaying] = useState(false);
  const [needsUnlock, setNeedsUnlock] = useState(true);
  const [showVideo, setShowVideo] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeatOne, setRepeatOne] = useState(false);
  const shuffleRef = useRef(false);
  const repeatOneRef = useRef(false);
  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);
  useEffect(() => {
    repeatOneRef.current = repeatOne;
  }, [repeatOne]);
  const [volume, setVolume] = useState(78);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [ytStatus, setYtStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');

  const [showSfx, setShowSfx] = useState(false);
  const [showDedicate, setShowDedicate] = useState(false);
  const [activePad, setActivePad] = useState<SoundboardSfxKey | null>(null);
  const [floaters, setFloaters] = useState<FloatingEmoji[]>([]);

  // Dedication form
  const [dedFrom, setDedFrom] = useState('');
  const [dedTo, setDedTo] = useState('');
  const [dedNote, setDedNote] = useState('');
  const [dedSending, setDedSending] = useState(false);

  const activeTrack: PartyTrack = PARTY_PLAYLIST[trackIdx] || PARTY_PLAYLIST[0];
  const activeTitle =
    engineMode === 'synth'
      ? SYNTH_MOODS.find((m) => m.id === synthMood)?.title || 'Festive Beat'
      : activeTrack.title;
  const activeArtist =
    engineMode === 'synth'
      ? 'Built-In Rooftop DJ Synth'
      : activeTrack.artist;

  // Report playback state upward to Navbar / LiveTicker / FloatingMiniPlayer
  useEffect(() => {
    onPlaybackMeta({ title: activeTitle, artist: activeArtist, playing, needsUnlock });
  }, [activeTitle, activeArtist, playing, needsUnlock, onPlaybackMeta]);

  const stopSynth = () => {
    audioEngine.setPlaying(false);
  };

  const pauseYt = () => {
    try {
      ytRef.current?.pauseVideo();
    } catch {
      // ignore
    }
  };

  const playYtCurrent = () => {
    const p = ytRef.current;
    if (!p) return false;
    try {
      p.unMute();
      p.setVolume(muted ? 0 : volume);
      p.playVideo();
      return true;
    } catch {
      return false;
    }
  };

  const switchToSynth = (mood: DjMood) => {
    pauseYt();
    engineModeRef.current = 'synth';
    synthMoodRef.current = mood;
    userPausedRef.current = false;
    setEngineMode('synth');
    setSynthMood(mood);
    audioEngine.setVolume(muted ? 0.05 : Math.max(0.15, volume / 100));
    audioEngine.setPlaying(true, mood);
    setPlaying(true);
    setNeedsUnlock(false);
  };

  const loadTrack = (idx: number, autoPlay = true) => {
    const safeIdx = ((idx % PARTY_PLAYLIST.length) + PARTY_PLAYLIST.length) % PARTY_PLAYLIST.length;
    const track = PARTY_PLAYLIST[safeIdx];
    trackIdxRef.current = safeIdx;
    mirrorIdxRef.current = 0;
    engineModeRef.current = 'yt';
    stopSynth();
    setEngineMode('yt');
    setTrackIdx(safeIdx);
    setCurrentTime(0);
    setDuration(0);

    if (autoPlay) {
      userPausedRef.current = false;
      setNeedsUnlock(false);
    }

    const p = ytRef.current;
    if (p) {
      try {
        if (autoPlay) {
          p.unMute();
          p.setVolume(muted ? 0 : volume);
          p.loadVideoById(track.youtubeIds[0]);
          p.playVideo();
          setPlaying(true);
        } else {
          p.cueVideoById(track.youtubeIds[0]);
        }
      } catch {
        // fallback if player not ready
      }
    } else if (autoPlay) {
      // YouTube script still loading/blocked -> fallback smoothly
      switchToSynth('festive');
      onToast(`Playing Synth fallback while loading ${track.title}…`);
    }
  };

  const handleNext = () => {
    if (engineModeRef.current === 'synth') {
      const idx = SYNTH_MOODS.findIndex((m) => m.id === synthMoodRef.current);
      switchToSynth(SYNTH_MOODS[(idx + 1) % SYNTH_MOODS.length].id);
      return;
    }
    const nextIdx = shuffleRef.current
      ? (trackIdxRef.current + 1 + Math.floor(Math.random() * (PARTY_PLAYLIST.length - 1))) %
        PARTY_PLAYLIST.length
      : (trackIdxRef.current + 1) % PARTY_PLAYLIST.length;
    loadTrack(nextIdx, true);
  };

  const handlePrev = () => {
    if (engineModeRef.current === 'synth') {
      const idx = SYNTH_MOODS.findIndex((m) => m.id === synthMoodRef.current);
      switchToSynth(SYNTH_MOODS[(idx - 1 + SYNTH_MOODS.length) % SYNTH_MOODS.length].id);
      return;
    }
    const prevIdx = (trackIdxRef.current - 1 + PARTY_PLAYLIST.length) % PARTY_PLAYLIST.length;
    loadTrack(prevIdx, true);
  };

  const handleTogglePlay = () => {
    if (playing) {
      userPausedRef.current = true;
      if (engineModeRef.current === 'synth') {
        stopSynth();
      } else {
        pauseYt();
      }
      setPlaying(false);
      return;
    }

    userPausedRef.current = false;
    setNeedsUnlock(false);
    if (engineModeRef.current === 'synth') {
      audioEngine.setPlaying(true, synthMoodRef.current);
      setPlaying(true);
    } else if (ytRef.current && ytStatus !== 'fallback') {
      stopSynth();
      playYtCurrent();
      setPlaying(true);
    } else {
      switchToSynth('festive');
    }
  };

  // Expose controls to Navbar, FloatingMiniPlayer & Voice Call auto-pause
  useEffect(() => {
    controlRef.current = {
      togglePlay: handleTogglePlay,
      next: handleNext,
      prev: handlePrev,
      playTrackByIndex: (idx: number) => loadTrack(idx, true),
      pauseIfPlaying: () => {
        if (!playing) return;
        userPausedRef.current = true;
        if (engineModeRef.current === 'synth') stopSynth();
        else pauseYt();
        setPlaying(false);
      },
    };
  });

  // Load YouTube IFrame API & Auto-Start #1 Hookah Bar
  useEffect(() => {
    let mounted = true;
    let fallbackTimer: number | null = null;
    let unlockCleanup: (() => void) | null = null;

    const initPlayer = () => {
      if (!mounted || !window.YT?.Player || !playerHostRef.current || ytRef.current) return;
      try {
        ytRef.current = new window.YT.Player(playerHostRef.current, {
          videoId: PARTY_PLAYLIST[0].youtubeIds[0],
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            playsinline: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (!mounted) return;
              if (fallbackTimer) {
                window.clearTimeout(fallbackTimer);
                fallbackTimer = null;
              }
              setYtStatus('ready');
              try {
                e.target.setVolume(volume);
                e.target.unMute();
                e.target.playVideo();
              } catch {
                // wait for gesture
              }
              // Check shortly after whether browser actually started playback
              window.setTimeout(() => {
                if (!mounted) return;
                try {
                  const st = e.target.getPlayerState();
                  if (st === 1) {
                    setPlaying(true);
                    setNeedsUnlock(false);
                  }
                } catch {
                  // ignore
                }
              }, 850);
            },
            onStateChange: (e) => {
              if (!mounted) return;
              if (e.data === 1) {
                stopSynth();
                setPlaying(true);
                setNeedsUnlock(false);
                engineModeRef.current = 'yt';
                setEngineMode('yt');
              } else if (e.data === 2) {
                if (engineModeRef.current === 'yt') setPlaying(false);
              } else if (e.data === 0) {
                if (repeatOneRef.current) {
                  e.target.seekTo(0, true);
                  e.target.playVideo();
                } else {
                  handleNext();
                }
              }
            },
            onError: () => {
              if (!mounted) return;
              const track = PARTY_PLAYLIST[trackIdxRef.current] || PARTY_PLAYLIST[0];
              const nextMirror = mirrorIdxRef.current + 1;
              if (nextMirror < track.youtubeIds.length) {
                mirrorIdxRef.current = nextMirror;
                try {
                  ytRef.current?.loadVideoById(track.youtubeIds[nextMirror]);
                } catch {
                  // ignore
                }
              } else {
                setYtStatus('fallback');
                if (!userPausedRef.current) {
                  switchToSynth('festive');
                }
              }
            },
          },
        });
      } catch {
        setYtStatus('fallback');
      }
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.head.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
    }

    // If YT script cannot load (e.g., offline), gracefully mark fallback mode
    fallbackTimer = window.setTimeout(() => {
      if (mounted && !ytRef.current) {
        setYtStatus('fallback');
      }
    }, 6500);

    // One-time global first-gesture unlock so Hookah Bar starts immediately on VERY FIRST tap anywhere!
    const onFirstGesture = (ev: Event) => {
      const target = ev.target as HTMLElement | null;
      if (target?.closest('[data-audio-mute="true"], [data-jukebox-track="true"]')) return;
      if (userPausedRef.current) {
        removeUnlock();
        return;
      }
      if (engineModeRef.current === 'yt' && ytRef.current) {
        setNeedsUnlock(false);
        stopSynth();
        playYtCurrent();
        setPlaying(true);
        removeUnlock();
      } else if (ytRef.current === null) {
        // YT player is still initializing — keep Hookah Bar armed, don't override track title
        return;
      }
    };
    const removeUnlock = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
    };
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', onFirstGesture, { capture: true, passive: true });
    unlockCleanup = removeUnlock;

    // Progress bar poll
    const progTimer = window.setInterval(() => {
      if (engineModeRef.current === 'yt' && ytRef.current) {
        try {
          const ct = ytRef.current.getCurrentTime();
          const dur = ytRef.current.getDuration();
          if (Number.isFinite(ct)) setCurrentTime(ct);
          if (Number.isFinite(dur) && dur > 0) setDuration(dur);
        } catch {
          // ignore
        }
      }
    }, 500);

    return () => {
      mounted = false;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      window.clearInterval(progTimer);
      unlockCleanup?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setMuted(nextVol === 0);
    audioEngine.setVolume(nextVol === 0 ? 0.05 : nextVol / 100);
    try {
      ytRef.current?.setVolume(nextVol);
      if (nextVol === 0) ytRef.current?.mute();
      else ytRef.current?.unMute();
    } catch {
      // ignore
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    audioEngine.setVolume(nextMuted ? 0.05 : Math.max(0.15, volume / 100));
    try {
      if (nextMuted) ytRef.current?.mute();
      else {
        ytRef.current?.unMute();
        ytRef.current?.setVolume(volume);
      }
    } catch {
      // ignore
    }
  };

  const handleSeek = (sec: number) => {
    setCurrentTime(sec);
    try {
      ytRef.current?.seekTo(sec, true);
    } catch {
      // ignore
    }
  };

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

  const handleSubmitDedication = async (e: React.FormEvent) => {
    e.preventDefault();
    setDedSending(true);
    await onDedicate({
      from: dedFrom.trim() || defaultName || 'Rooftop DJ Fan',
      to: dedTo.trim() || 'Whole Squad',
      songTitle: activeTitle,
      note: dedNote.trim(),
    });
    setDedSending(false);
    setDedTo('');
    setDedNote('');
    setShowDedicate(false);
  };

  const visibleTracks = PARTY_PLAYLIST.map((t, originalIdx) => ({ track: t, originalIdx })).filter(
    ({ track }) => tab === 'all' || track.category === tab
  );

  const latestDedication = dedications[0];
  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      id="music"
      aria-label="Rooftop Music Jukebox, Themes and Live Reactions"
      className="relative mx-auto max-w-[1260px] scroll-mt-24 px-4 pt-6 sm:px-6 sm:pt-8"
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

      <div className="studio-card overflow-hidden p-4 sm:p-6">
        {/* Console Header */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-ember to-gold text-[#140E02] shadow-lg">
              <Disc3 className={`h-5 w-5 ${playing ? 'animate-spin' : ''}`} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl font-black uppercase tracking-wide text-cream sm:text-3xl">
                  Rooftop DJ Jukebox
                </h2>
                <span className="rounded-full border border-ember/50 bg-ember/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-gold-light">
                  {engineMode === 'yt' ? (playing ? '● Playing Live' : 'Auto-Start: Hookah Bar') : 'Synth DJ Mode'}
                </span>
              </div>
              <p className="font-bangla text-xs font-semibold text-gold-light/85">
                হুক্কা বার, বাংলা পার্টি, কোক স্টুডিও, পাকিস্তানি, হিন্দি ও ইংলিশ — ২৪টা বেস্ট পার্টি গান!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowVideo((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                showVideo
                  ? 'border-gold bg-gold text-[#140E02]'
                  : 'border-white/18 bg-black/30 text-cream/90 hover:border-gold/55'
              }`}
            >
              {showVideo ? <Disc3 className="h-3.5 w-3.5" /> : <Tv2 className="h-3.5 w-3.5" />}
              <span>{showVideo ? 'Vinyl Mode' : 'Video Mode'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDisco}
              aria-pressed={discoMode}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                discoMode
                  ? 'border-cyan-300 bg-gradient-to-r from-cyan-400/25 to-pink-500/25 text-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.3)]'
                  : 'border-white/18 bg-black/30 text-cream/90 hover:border-cyan-400/50'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Disco Lights</span>
            </button>

            {ytStatus === 'fallback' && (
              <button
                type="button"
                onClick={() => {
                  setYtStatus('loading');
                  loadTrack(0, true);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-gold/40 bg-gold/15 px-3 py-1.5 text-[11px] font-bold text-gold-light"
              >
                <RefreshCw className="h-3 w-3" />
                Retry YouTube
              </button>
            )}
          </div>
        </div>

        {/* Main Turntable Console Grid */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Spinning Vinyl Turntable OR Embedded Video Player */}
          <div className="lg:col-span-5">
            <div
              className="relative flex min-h-[250px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-gold/35 p-4 shadow-inner sm:min-h-[270px]"
              style={{
                background:
                  engineMode === 'synth'
                    ? 'radial-gradient(circle at 50% 45%, rgba(255,165,62,0.22), rgba(10,16,36,0.92))'
                    : activeTrack.accentGradient,
              }}
            >
              {/* Dark glass vignette overlay for crisp contrast */}
              <div className="pointer-events-none absolute inset-0 bg-black/45" />

              {/* Real YouTube IFrame container — >=200x200px so mobile browsers allow uninterrupted live audio */}
              <div
                className={
                  showVideo
                    ? 'relative z-20 aspect-video w-full overflow-hidden rounded-xl border border-gold/45 bg-black shadow-2xl'
                    : 'pointer-events-none fixed -left-[400px] top-0 h-[200px] w-[200px] opacity-[0.001]'
                }
              >
                <div ref={playerHostRef} className="h-full w-full" />
              </div>

              {/* Spinning 3D Vinyl Turntable */}
              {!showVideo && (
                <div className="relative z-10 flex flex-col items-center">
                  <div className="relative flex h-44 w-44 items-center justify-center sm:h-48 sm:w-48">
                    {/* Glowing ring */}
                    <div
                      className={`absolute inset-0 rounded-full blur-xl transition-opacity duration-500 ${
                        playing ? 'opacity-65' : 'opacity-20'
                      }`}
                      style={{
                        background:
                          'conic-gradient(from 0deg, #FF692D, #FFCA62, #22D3EE, #EC4899, #FF692D)',
                      }}
                    />
                    {/* Vinyl Disc */}
                    <div
                      className={`relative flex h-40 w-40 items-center justify-center rounded-full border-2 border-gold/55 shadow-[0_14px_34px_rgba(0,0,0,0.65)] sm:h-44 sm:w-44 ${
                        playing ? 'animate-spin' : ''
                      }`}
                      style={{
                        animationDuration: '5.5s',
                        background:
                          'repeating-radial-gradient(circle, #0e0e14 0px, #0e0e14 3px, #1d1e2b 4px, #0e0e14 6px)',
                      }}
                    >
                      {/* Gloss reflection */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full bg-[conic-gradient(transparent_0deg,rgba(255,255,255,0.16)_38deg,transparent_80deg,transparent_180deg,rgba(255,212,110,0.16)_220deg,transparent_265deg)]"
                      />
                      {/* Center Metallic Gold Label */}
                      <div className="relative flex h-16 w-16 flex-col items-center justify-center rounded-full border-2 border-[#FFF0B5]/70 bg-gradient-to-br from-gold-light via-gold to-ember text-center shadow-inner">
                        <span className="font-display text-[11px] font-black uppercase leading-none text-[#160B04]">
                          {engineMode === 'synth' ? 'DJ SYNTH' : activeTrack.category.toUpperCase()}
                        </span>
                        <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#0C1228] ring-1 ring-white/40" />
                      </div>
                    </div>

                    {/* Swinging Metallic Tonearm */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2 top-3 h-28 w-1.5 origin-top rounded-full bg-gradient-to-b from-slate-200 via-gold-light to-amber-500 shadow-lg transition-transform duration-500"
                      style={{ transform: playing ? 'rotate(24deg)' : 'rotate(-6deg)' }}
                    >
                      <span className="absolute -left-2 -top-2 h-5 w-5 rounded-full border-2 border-gold-light bg-[#1A2038]" />
                      <span className="absolute -bottom-1 -left-1 h-3 w-3 rounded-sm bg-ember" />
                    </div>
                  </div>

                  {/* 16-Bar Live Equalizer */}
                  <div className="mt-3 flex h-6 items-end justify-center gap-[3px]" aria-hidden="true">
                    {Array.from({ length: 16 }, (_, i) => (
                      <span
                        key={i}
                        className={`w-[4px] origin-bottom rounded-full transition-all ${
                          playing
                            ? 'animate-eq-bar bg-gradient-to-t from-ember via-gold to-gold-light'
                            : 'h-1.5 bg-white/25'
                        }`}
                        style={{
                          height: playing ? `${12 + (i % 5) * 3}px` : '6px',
                          animationDuration: `${0.48 + (i % 4) * 0.14}s`,
                          animationDelay: `${(i % 7) * 0.08}s`,
                        }}
                      />
                    ))}
                  </div>

                  {/* Lyric / Vibe Hook Pill */}
                  <p className="mt-2.5 max-w-[92%] truncate rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] font-bold text-gold-light backdrop-blur-md">
                    {engineMode === 'synth'
                      ? 'Built-in Rooftop Synth & Charcoal ASMR'
                      : `“${activeTrack.lyricsHook}”`}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right: Track Info, Transport Controls, Progress, Dedicate & 6 SFX Pads */}
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-gold-light ring-1 ring-gold/40">
                  {engineMode === 'synth'
                    ? '🎧 Built-In Synth'
                    : activeTrack.category === 'hindi'
                      ? '🇮🇳 Hindi Party Anthem'
                      : '🌍 English NYE Hit'}
                </span>
                {engineMode === 'yt' && (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-cream/90">
                    {activeTrack.vibeTag}
                  </span>
                )}
              </div>

              <h3 className="mt-2 font-display text-4xl font-black uppercase leading-none text-cream sm:text-5xl">
                {activeTitle}
              </h3>
              <p className="mt-1 text-sm font-semibold text-gold-light/90">
                {activeArtist}
                {engineMode === 'yt' && (
                  <span className="font-normal text-slateMuted"> • {activeTrack.subtitle}</span>
                )}
              </p>

              {/* Progress / Seek Bar */}
              <div className="mt-4">
                <input
                  type="range"
                  min={0}
                  max={duration > 0 ? Math.floor(duration) : 100}
                  value={duration > 0 ? Math.floor(currentTime) : 0}
                  onChange={(e) => handleSeek(Number(e.target.value))}
                  disabled={engineMode === 'synth' || duration <= 0}
                  aria-label="Seek song position"
                  className="h-1.5 w-full cursor-pointer accent-[#FFCA62] disabled:opacity-45"
                />
                <div className="mt-1 flex items-center justify-between font-mono text-[11px] text-slateMuted">
                  <span className="tabular-nums">
                    {engineMode === 'synth' ? 'LIVE LOOP' : fmtTime(currentTime)}
                  </span>
                  <div className="hidden h-1 flex-1 mx-3 overflow-hidden rounded-full bg-white/10 sm:block">
                    <div
                      className="h-full bg-gradient-to-r from-ember to-gold"
                      style={{ width: `${engineMode === 'synth' ? 100 : progressPct}%` }}
                    />
                  </div>
                  <span className="tabular-nums">
                    {engineMode === 'synth'
                      ? '∞'
                      : duration > 0
                        ? fmtTime(duration)
                        : activeTrack.durationLabel}
                  </span>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShuffle((s) => !s)}
                    aria-label="Toggle shuffle"
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                      shuffle
                        ? 'border-gold bg-gold/20 text-gold-light'
                        : 'border-white/14 bg-black/30 text-slateMuted hover:text-cream'
                    }`}
                  >
                    <Shuffle className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Previous song"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/18 bg-black/30 text-cream transition hover:border-gold active:scale-90"
                  >
                    <SkipBack className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    data-audio-mute="true"
                    aria-label={playing ? 'Pause music' : 'Play music'}
                    className="btn-3d-gold flex h-12 items-center gap-2 rounded-full px-5 text-xs font-black uppercase tracking-wider"
                  >
                    {playing ? (
                      <>
                        <Pause className="h-4 w-4" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" /> Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Next song"
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/18 bg-black/30 text-cream transition hover:border-gold active:scale-90"
                  >
                    <SkipForward className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRepeatOne((r) => !r)}
                    aria-label="Toggle repeat one"
                    className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                      repeatOne
                        ? 'border-ember bg-ember/20 text-gold-light'
                        : 'border-white/14 bg-black/30 text-slateMuted hover:text-cream'
                    }`}
                  >
                    <Repeat className="h-4 w-4" />
                  </button>
                </div>

                {/* Volume & Quick Toggles */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-white/14 bg-black/30 px-2.5 py-1.5">
                    <button
                      type="button"
                      data-audio-mute="true"
                      onClick={handleToggleMute}
                      aria-label={muted ? 'Unmute' : 'Mute'}
                      className="text-gold-light hover:text-gold"
                    >
                      {muted || volume === 0 ? (
                        <VolumeX className="h-4 w-4 text-ember" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={muted ? 0 : volume}
                      onChange={(e) => handleVolumeChange(Number(e.target.value))}
                      aria-label="Volume"
                      className="h-1.5 w-16 accent-[#FFCA62] sm:w-20"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowSfx((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                      showSfx
                        ? 'border-gold bg-gold/20 text-gold-light'
                        : 'border-white/14 bg-black/30 text-cream/85 hover:border-gold/50'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 text-gold" />
                    SFX Pads
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDedicate((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                      showDedicate
                        ? 'border-pink-400 bg-pink-500/20 text-pink-200'
                        : 'border-white/14 bg-black/30 text-cream/85 hover:border-pink-400/50'
                    }`}
                  >
                    <Heart className="h-3.5 w-3.5 text-pink-400" />
                    Dedicate
                  </button>
                </div>
              </div>
            </div>

            {/* Latest Live Song Dedication banner */}
            {latestDedication && !showDedicate && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-pink-400/25 bg-pink-500/[0.08] px-3 py-2 text-xs">
                <Heart className="h-3.5 w-3.5 shrink-0 text-pink-400" />
                <span className="truncate font-bangla text-cream/90">
                  <strong className="text-gold-light">{latestDedication.from}</strong> dedicated{' '}
                  <strong className="text-pink-200">{latestDedication.songTitle}</strong> to{' '}
                  <strong className="text-cream">{latestDedication.to}</strong>
                  {latestDedication.note ? ` — “${latestDedication.note}”` : ''}
                </span>
              </div>
            )}

            {/* Toggleable Song Dedication Mini-Form */}
            {showDedicate && (
              <form
                onSubmit={handleSubmitDedication}
                className="mt-4 grid grid-cols-1 gap-2 rounded-xl border border-pink-400/35 bg-black/35 p-3 sm:grid-cols-12"
              >
                <input
                  type="text"
                  value={dedFrom}
                  onChange={(e) => setDedFrom(e.target.value)}
                  placeholder={defaultName || 'Your Name'}
                  maxLength={26}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-cream sm:col-span-3"
                />
                <input
                  type="text"
                  value={dedTo}
                  onChange={(e) => setDedTo(e.target.value)}
                  placeholder="Friend's Name"
                  maxLength={26}
                  required
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-cream sm:col-span-3"
                />
                <input
                  type="text"
                  value={dedNote}
                  onChange={(e) => setDedNote(e.target.value)}
                  placeholder={`Note for ${activeTitle}...`}
                  maxLength={80}
                  className="rounded-lg border border-white/15 bg-black/40 px-3 py-2 font-bangla text-xs text-cream sm:col-span-4"
                />
                <button
                  type="submit"
                  disabled={dedSending}
                  className="btn-3d-ember inline-flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-extrabold sm:col-span-2"
                >
                  <Send className="h-3 w-3" />
                  Send
                </button>
              </form>
            )}

            {/* Expandable 6-Pad Party Soundboard */}
            {showSfx && (
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 sm:grid-cols-6">
                {SOUNDBOARD_PADS.map((pad) => (
                  <button
                    key={pad.key}
                    type="button"
                    onClick={() => handlePad(pad.key)}
                    className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-extrabold transition active:scale-95 ${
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
          </div>
        </div>

        {/* Playlist Tabs & Selector Grid */}
        <div className="mt-5 border-t border-white/12 pt-4">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
              {(
                [
                  { id: 'all', label: `🔥 All (${PARTY_PLAYLIST.length})` },
                  {
                    id: 'bangla',
                    label: `🇧🇩 Bangla (${PARTY_PLAYLIST.filter((x) => x.category === 'bangla').length})`,
                  },
                  {
                    id: 'coke-studio',
                    label: `🎤 Coke Studio (${PARTY_PLAYLIST.filter((x) => x.category === 'coke-studio').length})`,
                  },
                  {
                    id: 'hindi',
                    label: `🇮🇳 Hindi (${PARTY_PLAYLIST.filter((x) => x.category === 'hindi').length})`,
                  },
                  {
                    id: 'pakistani',
                    label: `🇵🇰 Pakistani (${PARTY_PLAYLIST.filter((x) => x.category === 'pakistani').length})`,
                  },
                  {
                    id: 'english',
                    label: `🌍 English (${PARTY_PLAYLIST.filter((x) => x.category === 'english').length})`,
                  },
                  { id: 'synth', label: `🎧 Synth (${SYNTH_MOODS.length})` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                    tab === t.id
                      ? 'bg-gold text-[#140E02]'
                      : 'border border-white/14 bg-black/30 text-slateMuted hover:text-cream'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <span className="shrink-0 text-[11px] font-semibold text-slateMuted">
              Tap any song to switch instantly
            </span>
          </div>

          {tab === 'synth' ? (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {SYNTH_MOODS.map((m) => {
                const isSelected = engineMode === 'synth' && synthMood === m.id && playing;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => switchToSynth(m.id)}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                      isSelected
                        ? 'border-gold bg-gold/20 text-cream shadow-md'
                        : 'border-white/12 bg-black/28 text-cream/90 hover:border-ember/55'
                    }`}
                  >
                    <span className="text-xl">{m.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold">{m.title}</div>
                      <div className="truncate text-[10px] text-slateMuted">{m.sub}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="guest-scroll grid max-h-[340px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">
              {visibleTracks.map(({ track, originalIdx }) => {
                const isCurrent = engineMode === 'yt' && trackIdx === originalIdx;
                return (
                  <button
                    key={track.id}
                    type="button"
                    data-jukebox-track="true"
                    onClick={() => loadTrack(originalIdx, true)}
                    className={`group flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition ${
                      isCurrent
                        ? 'border-gold bg-gradient-to-r from-ember/25 to-gold/20 text-cream shadow-[0_0_20px_rgba(255,202,98,0.2)]'
                        : 'border-white/12 bg-black/28 text-cream/90 hover:border-gold/45 hover:bg-black/45'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                        isCurrent
                          ? 'bg-gold text-[#140E02]'
                          : 'bg-white/10 text-gold-light group-hover:bg-ember/30'
                      }`}
                    >
                      {isCurrent && playing ? (
                        <Pause className="h-3.5 w-3.5" />
                      ) : (
                        originalIdx + 1
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold">{track.title}</div>
                      <div className="truncate text-[10px] text-slateMuted">{track.artist}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Bottom Unified Theme & Live Reactions Strip */}
        <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-3.5 lg:flex-row lg:items-center lg:justify-between">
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
