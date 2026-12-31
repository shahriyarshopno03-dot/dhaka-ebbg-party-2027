'use client';

import { useRef, useState } from 'react';
import {
  Camera,
  Download,
  Heart,
  MessageSquareHeart,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  RooftopWish,
  SelfieFrameConfig,
  SelfieFrameStyle,
  WishColor,
} from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface RooftopStudioSectionProps {
  wishes: RooftopWish[];
  defaultName: string;
  onAddWish: (input: {
    name: string;
    message: string;
    color: WishColor;
    tag: string;
  }) => Promise<boolean>;
  onLikeWish: (id: string) => void;
  onOpenSelfieCard: (cfg: SelfieFrameConfig) => void;
}

const FRAME_STYLES: { id: SelfieFrameStyle; label: string; border: string; badge: string }[] = [
  {
    id: 'dhaka-ember',
    label: 'Dhaka Ember',
    border: 'border-ember/80 bg-gradient-to-br from-[#2B1520] via-[#121936] to-[#2E1A10]',
    badge: 'bg-ember text-[#160B04]',
  },
  {
    id: 'aiub-gold',
    label: 'AIUB VIP Gold',
    border: 'border-gold/85 bg-gradient-to-br from-[#241B0D] via-[#14110B] to-[#30230D]',
    badge: 'bg-gold text-[#140E02]',
  },
  {
    id: 'hatirjheel-neon',
    label: 'Hatirjheel Neon',
    border: 'border-cyan-300/80 bg-gradient-to-br from-[#082436] via-[#131838] to-[#2E1630]',
    badge: 'bg-cyan-300 text-[#051B24]',
  },
];

const STICKERS = ['🔥', '👑', '🍗', '🎆', '🥂', '🎉'];

const WISH_COLOR_CLASSES: Record<WishColor, string> = {
  gold: 'border-gold/45 bg-gold/[0.09] shadow-[0_0_24px_rgba(255,202,98,0.12)]',
  ember: 'border-ember/45 bg-ember/[0.1] shadow-[0_0_24px_rgba(255,105,45,0.12)]',
  cyan: 'border-cyan-300/45 bg-cyan-400/[0.09] shadow-[0_0_24px_rgba(34,211,238,0.12)]',
  rose: 'border-pink-400/45 bg-pink-400/[0.09] shadow-[0_0_24px_rgba(244,114,182,0.12)]',
};

export function RooftopStudioSection({
  wishes,
  defaultName,
  onAddWish,
  onLikeWish,
  onOpenSelfieCard,
}: RooftopStudioSectionProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Selfie Photo Booth state (100% client-side, never uploaded!)
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [frameStyle, setFrameStyle] = useState<SelfieFrameStyle>('dhaka-ember');
  const [sticker, setSticker] = useState('🔥');
  const [selfieName, setSelfieName] = useState('');
  const [caption, setCaption] = useState('Ring in 2027 from Dhaka Rooftop!');

  // Live Neon Wish Wall state
  const [wishName, setWishName] = useState('');
  const [wishMsg, setWishMsg] = useState('');
  const [wishColor, setWishColor] = useState<WishColor>('gold');
  const [wishTag, setWishTag] = useState('2027 Vibe');
  const [postingWish, setPostingWish] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  const activeFrame = FRAME_STYLES.find((f) => f.id === frameStyle) || FRAME_STYLES[0];

  const handlePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePostWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishMsg.trim()) return;
    setPostingWish(true);
    const ok = await onAddWish({
      name: wishName.trim() || defaultName || 'Dhaka Friend',
      message: wishMsg.trim(),
      color: wishColor,
      tag: wishTag,
    });
    setPostingWish(false);
    if (ok) {
      setWishMsg('');
      audioEngine.playPassStamp();
    }
  };

  return (
    <section
      id="studio"
      className="mx-auto max-w-[1260px] scroll-mt-24 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
            New 31st Night Creator Zone
          </span>
          <h2 className="mt-1 font-display text-4xl font-black uppercase tracking-tight text-cream sm:text-5xl">
            Photo Booth &amp; Neon Wish Wall
          </h2>
        </div>
        <p className="font-bangla text-sm font-semibold text-gold-light/90">
          সেলফি ফ্রেম বানাও আর নিয়ন বোর্ডে ২০২৭-এর উইশ লেখো!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 2027 Dhaka Rooftop Selfie Photo Booth */}
        <div className="studio-card p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember/20 text-ember ring-1 ring-ember/45">
                <Camera className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-black uppercase text-cream">
                  2027 Selfie Frame
                </h3>
                <span className="font-bangla text-[11px] text-gold-light">
                  প্রাইভেট • ফোনেই রেন্ডার হয়
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-gold/45 bg-gold/15 px-3 py-1.5 text-[11px] font-bold text-gold-light transition hover:bg-gold/25"
            >
              <Upload className="h-3.5 w-3.5" />
              {photoDataUrl ? 'Change Photo' : 'Upload Photo'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoPick}
              className="hidden"
            />
          </div>

          {/* Live Collector Frame Preview */}
          <div className={`relative mt-4 overflow-hidden rounded-2xl border-2 p-3 ${activeFrame.border}`}>
            <div className="mb-2 flex items-center justify-between text-[10px] font-black uppercase tracking-widest">
              <span className={`rounded-full px-2.5 py-0.5 ${activeFrame.badge}`}>
                DHAKA E-BBQ 2027
              </span>
              <span className="text-lg leading-none">{sticker}</span>
            </div>
            <div className="overflow-hidden rounded-xl border border-white/20 bg-black/40">
              <img
                src={photoDataUrl || '/images/hero-chef.png'}
                alt="Your 2027 Dhaka E-BBQ selfie frame preview"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
            <div className="mt-2.5 text-center">
              <p className="truncate font-bangla text-xs font-bold text-gold-light">
                {caption || 'Happy New Year 2027!'}
              </p>
              <p className="mt-0.5 font-mono text-[10px] font-bold text-slateMuted">
                — {(selfieName || defaultName || 'Dhaka Legend').toUpperCase()}
              </p>
            </div>
          </div>

          {/* Frame Selector + Stickers */}
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {FRAME_STYLES.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFrameStyle(f.id)}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                  frameStyle === f.id
                    ? 'border-gold bg-gold text-[#140E02]'
                    : 'border-white/14 bg-black/30 text-slateMuted hover:text-cream'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            {STICKERS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSticker(s)}
                className={`flex h-8 w-8 items-center justify-center rounded-full border text-sm transition ${
                  sticker === s
                    ? 'border-gold bg-gold/25 scale-110'
                    : 'border-white/14 bg-black/30 hover:border-white/35'
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={selfieName}
              onChange={(e) => setSelfieName(e.target.value)}
              placeholder={defaultName || 'Your Name'}
              maxLength={24}
              className="rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
            />
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Short 2027 caption..."
              maxLength={48}
              className="rounded-xl border border-white/15 bg-black/30 px-3 py-2 font-bangla text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenSelfieCard({
                style: frameStyle,
                caption: caption.trim() || 'Happy New Year 2027!',
                name: selfieName.trim() || defaultName || 'Dhaka Legend',
                sticker,
                photoDataUrl: photoDataUrl || undefined,
              })
            }
            className="btn-3d-gold mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-extrabold uppercase tracking-wide"
          >
            <Download className="h-4 w-4" />
            Download 2027 Photo Frame PNG
          </button>
        </div>

        {/* Right: Live 2027 Neon Rooftop Wish Wall (Shared Cloud Store!) */}
        <div className="studio-card flex flex-col p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/20 text-cyan-200 ring-1 ring-cyan-300/45">
                <MessageSquareHeart className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-black uppercase text-cream">
                  Live Neon Wish Wall
                </h3>
                <span className="font-bangla text-[11px] text-cyan-200">
                  সবাই লাইভ দেখতে পাবে • Shared Cloud Wall
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
              <Sparkles className="h-3 w-3" /> {wishes.length} PINNED
            </span>
          </div>

          {/* Post a Wish Form */}
          <form onSubmit={handlePostWish} className="mt-4 space-y-2.5 rounded-2xl border border-white/12 bg-black/28 p-3.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={wishName}
                onChange={(e) => setWishName(e.target.value)}
                placeholder={defaultName || 'Your Name (e.g. Rafi)'}
                maxLength={26}
                className="rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-cream placeholder:text-slateMuted/60 focus:border-cyan-300 focus:outline-none"
              />
              <select
                value={wishTag}
                onChange={(e) => setWishTag(e.target.value)}
                className="rounded-xl border border-white/15 bg-[#101830] px-3 py-2 text-xs font-bold text-cream focus:border-cyan-300 focus:outline-none"
              >
                <option value="2027 Vibe">2027 Vibe ✨</option>
                <option value="AIUB Squad">AIUB Squad 👑</option>
                <option value="DJ Request">DJ Request 🎶</option>
                <option value="Food & CGPA">Food &amp; CGPA 🍗</option>
              </select>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={wishMsg}
                onChange={(e) => setWishMsg(e.target.value)}
                placeholder="Write a glowing 2027 shoutout or wish in Bangla/English..."
                maxLength={140}
                required
                className="flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2 font-bangla text-xs text-cream placeholder:text-slateMuted/60 focus:border-cyan-300 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {(['gold', 'ember', 'cyan', 'rose'] as WishColor[]).map((c) => {
                    const bg =
                      c === 'gold'
                        ? 'bg-gold'
                        : c === 'ember'
                          ? 'bg-ember'
                          : c === 'cyan'
                            ? 'bg-cyan-300'
                            : 'bg-pink-400';
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-label={`Color ${c}`}
                        onClick={() => setWishColor(c)}
                        className={`h-5 w-5 rounded-full ${bg} transition ${
                          wishColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-65 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
                <button
                  type="submit"
                  disabled={postingWish}
                  className="btn-3d-ember inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold uppercase tracking-wide"
                >
                  <Send className="h-3 w-3" />
                  Pin Wish
                </button>
              </div>
            </div>
          </form>

          {/* Neon Cards Grid */}
          <div className="guest-scroll mt-4 grid max-h-[340px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
            {wishes.map((w) => (
              <div
                key={w.id}
                className={`flex flex-col justify-between rounded-2xl border p-3.5 transition ${
                  WISH_COLOR_CLASSES[w.color] || WISH_COLOR_CLASSES.gold
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-extrabold text-cream">{w.name}</span>
                    <span className="shrink-0 rounded-full bg-black/35 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gold-light">
                      {w.tag}
                    </span>
                  </div>
                  <p className="mt-2 font-bangla text-sm font-semibold leading-relaxed text-cream/95">
                    {w.message}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setLikedIds((p) => ({ ...p, [w.id]: true }));
                      audioEngine.playReactionPop();
                      onLikeWish(w.id);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition active:scale-90 ${
                      likedIds[w.id]
                        ? 'border-pink-400 bg-pink-500/25 text-pink-200'
                        : 'border-white/15 bg-black/30 text-cream/85 hover:border-pink-400/60'
                    }`}
                  >
                    <Heart className="h-3 w-3 text-pink-400" />
                    <span className="tabular-nums font-mono">{w.likes}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
