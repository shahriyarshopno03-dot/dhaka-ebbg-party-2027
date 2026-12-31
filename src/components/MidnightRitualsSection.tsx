'use client';

import { useEffect, useState } from 'react';
import {
  Download,
  Flame,
  Heart,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  LetterCardData,
  LetterCardTheme,
  RooftopWish,
  WishColor,
} from '@/lib/types';
import { renderWishLetterCardPng } from '@/lib/pass-canvas';
import { audioEngine } from '@/lib/audio-engine';

interface MidnightRitualsSectionProps {
  wishes: RooftopWish[];
  defaultName: string;
  isVip: boolean;
  inviteHost: string;
  onAddWish: (input: {
    name: string;
    message: string;
    color: WishColor;
    tag: string;
  }) => Promise<boolean>;
  onLikeWish: (id: string) => void;
  onOpenWishCard: (data: LetterCardData) => void;
  onToast: (msg: string) => void;
}

const BURN_CHIPS = [
  'সবাইকে খুশি করার চাপ',
  'Overthinking & Stress',
  'Toxic People & Fake Vibes',
  'Procrastination',
];

const WISH_INSPO_CHIPS = [
  '✨ 3.80+ CGPA',
  '✈️ Dream Trip',
  '💪 Glow Up',
  '👨‍👩‍👧‍👦 Make Parents Proud',
  '💼 Dream Career',
];

const STATIONERY_THEMES: { id: LetterCardTheme; label: string; swatch: string }[] = [
  {
    id: 'royal-ivory',
    label: 'Royal Ivory',
    swatch: 'linear-gradient(135deg, #070D21 0%, #E7B85A 48%, #FFF4D6 100%)',
  },
  {
    id: 'midnight-gold',
    label: 'Midnight Gold',
    swatch: 'linear-gradient(135deg, #07060A 0%, #FCEAB0 55%, #1E180D 100%)',
  },
  {
    id: 'dhaka-ember',
    label: 'Dhaka Ember',
    swatch: 'linear-gradient(135deg, #2C151A 0%, #FF7A38 55%, #FFF1DE 100%)',
  },
  {
    id: 'rose-moonlight',
    label: 'Rose Moonlight',
    swatch: 'linear-gradient(135deg, #281438 0%, #F9A8D4 55%, #FFF5F8 100%)',
  },
];

const WISH_COLOR_CLASSES: Record<WishColor, string> = {
  gold: 'border-gold/40 bg-gold/[0.08] shadow-[0_0_24px_rgba(255,202,98,0.1)]',
  ember: 'border-ember/40 bg-ember/[0.09] shadow-[0_0_24px_rgba(255,105,45,0.1)]',
  cyan: 'border-cyan-300/40 bg-cyan-400/[0.08] shadow-[0_0_24px_rgba(34,211,238,0.1)]',
  rose: 'border-pink-400/40 bg-pink-400/[0.08] shadow-[0_0_24px_rgba(244,114,182,0.1)]',
};

const WISH_COLOR_TO_THEME: Record<WishColor, LetterCardTheme> = {
  gold: 'midnight-gold',
  ember: 'dhaka-ember',
  cyan: 'royal-ivory',
  rose: 'rose-moonlight',
};

export function MidnightRitualsSection({
  wishes,
  defaultName,
  isVip,
  inviteHost,
  onAddWish,
  onLikeWish,
  onOpenWishCard,
  onToast,
}: MidnightRitualsSectionProps) {
  // 01 / LET GO — 2026 Burn Ritual (100% private client-side)
  const [burnText, setBurnText] = useState('');
  const [burnState, setBurnState] = useState<'idle' | 'burning' | 'done'>('idle');
  const [burnedCount, setBurnedCount] = useState(0);

  // 02 / LOOK AHEAD — Private Letter to Myself & 2027 Wish List Card
  const [cardMode, setCardMode] = useState<'letter' | 'wishlist'>('letter');
  const [theme, setTheme] = useState<LetterCardTheme>('royal-ivory');
  const [letterBody, setLetterBody] = useState('');
  const [wishItems, setWishItems] = useState<string[]>(['', '', '']);
  const [signature, setSignature] = useState('');
  const [generatedPng, setGeneratedPng] = useState('');
  const [generating, setGenerating] = useState(false);

  // 03 / TOGETHER — Live 2027 Public Wish Board
  const [publicName, setPublicName] = useState('');
  const [publicMsg, setPublicMsg] = useState('');
  const [publicColor, setPublicColor] = useState<WishColor>('gold');
  const [publicTag, setPublicTag] = useState('2027 Dream');
  const [postingWish, setPostingWish] = useState(false);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (defaultName && !signature) {
      setSignature(defaultName);
    }
  }, [defaultName, signature]);

  const handleBurn = () => {
    if (!burnText.trim() || burnState === 'burning') return;
    audioEngine.playBurnRitual();
    setBurnState('burning');
    window.setTimeout(() => {
      setBurnText('');
      setBurnedCount((c) => c + 1);
      setBurnState('done');
      onToast('🔥 ২০২৬-এর বোঝা ছাই হয়ে গেল! Welcome lighter 2027!');
    }, 1600);
  };

  const buildCardData = (overrideTheme?: LetterCardTheme): LetterCardData => ({
    mode: cardMode,
    theme: overrideTheme || theme,
    body: letterBody.trim(),
    wishes: wishItems.map((w) => w.trim()).filter(Boolean),
    signature: signature.trim() || defaultName || 'With love, me',
    dateLabel: '31 DEC 2026 • DHAKA',
    isVip,
  });

  const canGenerateCard =
    cardMode === 'letter'
      ? letterBody.trim().length > 0
      : wishItems.some((w) => w.trim().length > 0);

  const handleGenerateCard = async (overrideTheme?: LetterCardTheme) => {
    if (!canGenerateCard || generating) return;
    setGenerating(true);
    try {
      const dataUrl = await renderWishLetterCardPng(buildCardData(overrideTheme), inviteHost);
      setGeneratedPng(dataUrl);
      if (!overrideTheme) audioEngine.playPassStamp();
    } catch {
      onToast('Could not render card image. Please try again!');
    } finally {
      setGenerating(false);
    }
  };

  const handleSwitchThemeLive = async (nextTheme: LetterCardTheme) => {
    setTheme(nextTheme);
    if (generatedPng && canGenerateCard) {
      await handleGenerateCard(nextTheme);
    }
  };

  const handleDownloadInline = () => {
    if (!generatedPng) return;
    const link = document.createElement('a');
    link.href = generatedPng;
    link.download =
      cardMode === 'wishlist'
        ? 'Dhaka-EBBQ-2027-Wish-List.png'
        : 'Dhaka-EBBQ-2027-Letter-to-Myself.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onToast('📥 Collector PNG saved!');
  };

  const handleAddWishInput = () => {
    setWishItems((prev) => (prev.length < 5 ? [...prev, ''] : prev));
  };

  const handlePickInspo = (chip: string) => {
    const clean = chip.replace(/^[^\w\u0980-\u09FF]+/, '').trim();
    setWishItems((prev) => {
      const copy = [...prev];
      const emptyIdx = copy.findIndex((x) => !x.trim());
      if (emptyIdx !== -1) {
        copy[emptyIdx] = chip;
        return copy;
      }
      if (copy.length < 5) {
        copy.push(chip);
        return copy;
      }
      copy[copy.length - 1] = clean ? chip : copy[copy.length - 1];
      return copy;
    });
  };

  const handlePostPublicWish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publicMsg.trim() || postingWish) return;
    setPostingWish(true);
    const ok = await onAddWish({
      name: publicName.trim() || defaultName || 'Dhaka Friend',
      message: publicMsg.trim(),
      color: publicColor,
      tag: publicTag,
    });
    setPostingWish(false);
    if (ok) {
      setPublicMsg('');
      audioEngine.playPassStamp();
    }
  };

  return (
    <section
      id="wishes"
      className="mx-auto max-w-[1260px] scroll-mt-24 px-4 pb-4 pt-7 sm:px-6 sm:pt-10"
    >
      {/* Clean Header */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.18em] text-gold">
            <Sparkles className="h-3.5 w-3.5 text-ember" />
            Midnight Rituals • 2026 → 2027
          </span>
          <h2 className="mt-1 font-display text-3xl font-black uppercase leading-none tracking-tight text-cream sm:text-5xl">
            Let Go of 2026 &amp; Seal Your 2027 Wishes
          </h2>
        </div>
        <p className="font-bangla text-xs font-semibold text-gold-light/90 sm:text-right sm:text-sm">
          পুরোনো কষ্ট ছাই করো, নিজের জন্য ২০২৭-এর চিঠি বা উইশ লিস্ট কার্ড ডাউনলোড করো!
        </p>
      </div>

      {/* Top 2-Column Ritual Cards */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* ═══ CARD 1: 01 / LET GO — BURN IN CHARCOAL ═══ */}
        <div className="relative flex flex-col overflow-hidden rounded-3xl border border-ember/35 bg-gradient-to-br from-[#2B1410]/85 via-[#13111E]/95 to-[#1D1014]/90 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-300">
              01 / LET GO
            </span>
            {burnedCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-ember/45 bg-ember/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-200">
                🔥 {burnedCount} burned tonight
              </span>
            )}
          </div>

          <h3 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-cream">
            Leave Something in 2026
          </h3>
          <p className="mt-0.5 font-bangla text-sm font-semibold text-amber-100/90">
            কী রেখে যেতে চাও ২০২৬ সালে?
          </p>

          {burnState === 'done' ? (
            <div className="mt-5 flex flex-1 flex-col items-center justify-center rounded-2xl border border-amber-400/30 bg-gradient-to-b from-ember/15 via-black/30 to-black/40 p-6 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-ember to-gold text-2xl shadow-[0_0_32px_rgba(255,105,45,0.45)]">
                ✨
              </div>
              <p className="font-bangla text-base font-bold leading-relaxed text-amber-100">
                ✨ লেখাটা পুড়ে ছাই হয়ে গেল। এবার একদম হালকা মনে শুরু হোক ২০২৭!
              </p>
              <p className="mt-1 text-xs text-slateMuted">
                Your 2026 weight has turned to warm ash on the rooftop charcoal.
              </p>
              <button
                type="button"
                onClick={() => setBurnState('idle')}
                className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/15 px-5 py-2 text-xs font-extrabold text-gold-light transition hover:bg-gold/25 active:scale-95"
              >
                <Flame className="h-3.5 w-3.5 text-ember" />
                Write Another
              </button>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col">
              {/* Quick-pick chips */}
              <div className="mb-3 flex flex-wrap gap-1.5">
                {BURN_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={burnState === 'burning'}
                    onClick={() => setBurnText(chip)}
                    className="rounded-full border border-white/14 bg-black/30 px-2.5 py-1 font-bangla text-[11px] font-semibold text-amber-100/85 transition hover:border-ember/60 hover:bg-ember/20 active:scale-95 disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Relative Textarea Container with Charcoal Fire Wave Overlay */}
              <div className="relative flex-1">
                <textarea
                  value={burnText}
                  onChange={(e) => setBurnText(e.target.value)}
                  maxLength={180}
                  rows={4}
                  disabled={burnState === 'burning'}
                  placeholder="যেমন, সবাইকে খুশি করার চাপ, পুরোনো কষ্ট বা দুশ্চিন্তা..."
                  className={`h-full min-h-[120px] w-full resize-none rounded-2xl border border-white/15 bg-[#080B16]/85 px-4 py-3 font-bangla text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none transition-all duration-700 ${
                    burnState === 'burning'
                      ? 'scale-[0.98] text-ember/40 opacity-30 blur-[2px]'
                      : ''
                  }`}
                />

                {burnState === 'burning' && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-t from-red-600/75 via-orange-500/55 to-amber-300/15"
                  >
                    <div className="flex items-end gap-2 text-4xl drop-shadow-[0_0_16px_rgba(255,140,0,0.95)]">
                      <span className="animate-bounce">🔥</span>
                      <span className="animate-pulse text-5xl">🔥</span>
                      <span className="animate-bounce [animation-delay:120ms]">🔥</span>
                      <span className="animate-pulse text-4xl [animation-delay:220ms]">🔥</span>
                      <span className="animate-bounce [animation-delay:80ms]">🔥</span>
                    </div>
                    <p className="mt-2 font-bangla text-xs font-black tracking-wide text-amber-50 drop-shadow">
                      কয়লায় পুড়ে ছাই হচ্ছে…
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleBurn}
                disabled={!burnText.trim() || burnState === 'burning'}
                className="btn-3d-ember mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-extrabold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Flame className="h-4 w-4" />
                {burnState === 'burning' ? 'Burning into ash…' : 'Burn it in Charcoal'}
              </button>
            </div>
          )}

          <p className="mt-3 flex items-center gap-1.5 font-bangla text-[11px] text-slateMuted">
            <Lock className="h-3 w-3 shrink-0 text-amber-300/80" />
            <span>শুধু তোমার স্ক্রিনে। পুড়ে গেলে লেখাটা সম্পূর্ণ মুছে যাবে (Never sent to server)।</span>
          </p>
        </div>

        {/* ═══ CARD 2: 02 / LOOK AHEAD — LETTER TO MYSELF & 2027 WISH LIST ═══ */}
        <div className="relative flex flex-col overflow-hidden rounded-3xl border border-gold/35 bg-gradient-to-br from-[#131A3C]/90 via-[#0E1329]/95 to-[#1B1330]/90 p-5 shadow-[0_18px_50px_rgba(0,0,0,0.45)] sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-[0.18em] text-gold">
              02 / LOOK AHEAD
            </span>
            {/* 2-Tab Switcher: Letter vs Wish List */}
            <div className="inline-flex rounded-full border border-white/14 bg-black/35 p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setCardMode('letter');
                  setGeneratedPng('');
                }}
                className={`rounded-full px-3 py-1 transition ${
                  cardMode === 'letter'
                    ? 'bg-gold text-[#140E02]'
                    : 'text-slateMuted hover:text-cream'
                }`}
              >
                ✉️ Letter to Myself
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardMode('wishlist');
                  setGeneratedPng('');
                }}
                className={`rounded-full px-3 py-1 transition ${
                  cardMode === 'wishlist'
                    ? 'bg-gold text-[#140E02]'
                    : 'text-slateMuted hover:text-cream'
                }`}
              >
                🌟 2027 Wish List
              </button>
            </div>
          </div>

          <h3 className="mt-1.5 font-display text-3xl font-black uppercase tracking-tight text-cream">
            {cardMode === 'letter' ? 'A Letter to Myself' : 'My 2027 Wish List'}
          </h3>
          <p className="mt-0.5 font-bangla text-sm font-semibold text-gold-light/90">
            {cardMode === 'letter'
              ? '২০২৭ সালের তোমাকে আজ কী বলতে চাও?'
              : '২০২৭ সালে কী কী পূরণ করতে চাও? (১–৫টি উইশ)'}
          </p>

          {generatedPng ? (
            <div className="mt-4 flex flex-1 flex-col items-center">
              <img
                src={generatedPng}
                alt="Your 2027 Letter & Wish Card"
                className="mx-auto max-h-[420px] w-auto select-auto rounded-2xl border border-gold/40 shadow-2xl"
              />

              {/* Live Theme Switcher */}
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-1.5">
                {STATIONERY_THEMES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={generating}
                    onClick={() => void handleSwitchThemeLive(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold transition ${
                      theme === t.id
                        ? 'border-gold bg-gold/20 text-gold-light'
                        : 'border-white/14 bg-black/30 text-slateMuted hover:text-cream'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full border border-white/30"
                      style={{ background: t.swatch }}
                    />
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Action Row */}
              <div className="mt-3.5 grid w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
                <button
                  type="button"
                  onClick={handleDownloadInline}
                  className="btn-3d-gold col-span-2 inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide"
                >
                  <Download className="h-4 w-4" />
                  Save Card PNG
                </button>
                <button
                  type="button"
                  onClick={() => onOpenWishCard(buildCardData())}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-gold/45 bg-gold/10 px-3 py-2.5 text-xs font-bold text-gold-light transition hover:bg-gold/20"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  Expand
                </button>
                <button
                  type="button"
                  onClick={() => setGeneratedPng('')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2.5 text-xs font-bold text-cream/90 transition hover:border-white/35"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGeneratedPng('');
                    if (cardMode === 'letter') setLetterBody('');
                    else setWishItems(['', '', '']);
                  }}
                  className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-xs font-bold text-red-200 transition hover:bg-red-500/20 sm:col-span-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear
                </button>
              </div>

              <p className="mt-2.5 text-center font-bangla text-[11px] text-slateMuted">
                ছবিতে চেপে ধরেও সেভ করতে পারো (Messenger/Instagram long-press save)।
              </p>
            </div>
          ) : (
            <div className="mt-4 flex flex-1 flex-col">
              {cardMode === 'letter' ? (
                <div className="relative">
                  <textarea
                    value={letterBody}
                    onChange={(e) => setLetterBody(e.target.value)}
                    maxLength={500}
                    rows={5}
                    placeholder="প্রিয় আমি, এই বছর নিজের জন্য একটু সময় রেখো..."
                    className="w-full resize-none rounded-2xl border border-white/20 bg-[#080D1E]/90 px-4 py-3 font-bangla text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                  />
                  <span className="mt-1 block text-right font-mono text-[10px] font-bold text-slateMuted">
                    {letterBody.length}/500
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {WISH_INSPO_CHIPS.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handlePickInspo(chip)}
                        className="rounded-full border border-gold/30 bg-gold/10 px-2.5 py-0.5 text-[11px] font-bold text-gold-light transition hover:bg-gold/20 active:scale-95"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                  {wishItems.map((val, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold/20 font-mono text-[11px] font-black text-gold-light ring-1 ring-gold/40">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <input
                        type="text"
                        value={val}
                        maxLength={90}
                        onChange={(e) => {
                          const v = e.target.value;
                          setWishItems((prev) => prev.map((x, i) => (i === idx ? v : x)));
                        }}
                        placeholder={`Wish #${idx + 1} for 2027...`}
                        className="flex-1 rounded-xl border border-white/15 bg-[#080D1E]/90 px-3 py-2 font-bangla text-xs text-cream placeholder:text-slateMuted/55 focus:border-gold focus:outline-none"
                      />
                    </div>
                  ))}
                  {wishItems.length < 5 && (
                    <button
                      type="button"
                      onClick={handleAddWishInput}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-gold/40 bg-gold/[0.06] px-3 py-1 text-[11px] font-bold text-gold-light hover:bg-gold/15"
                    >
                      <Plus className="h-3 w-3" />
                      Add Wish ({wishItems.length}/5)
                    </button>
                  )}
                </div>
              )}

              {/* Signature & Stationery Theme */}
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  maxLength={34}
                  placeholder={defaultName ? `Signed as ${defaultName}` : 'Signed as (e.g. With love, me)'}
                  className="rounded-xl border border-white/15 bg-[#080D1E]/90 px-3 py-2 font-bangla text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  {STATIONERY_THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      title={t.label}
                      onClick={() => setTheme(t.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] font-bold transition ${
                        theme === t.id
                          ? 'border-gold bg-gold/20 text-gold-light'
                          : 'border-white/14 bg-black/30 text-slateMuted hover:text-cream'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full border border-white/30"
                        style={{ background: t.swatch }}
                      />
                      <span className="hidden xl:inline">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={!canGenerateCard || generating}
                onClick={() => void handleGenerateCard()}
                className="btn-3d-gold mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-extrabold uppercase tracking-wide disabled:cursor-not-allowed disabled:opacity-45"
              >
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {cardMode === 'letter' ? 'Create My 2027 Card' : 'Create Wish List Card'}
              </button>

              <p className="mt-3 flex items-center gap-1.5 font-bangla text-[11px] text-slateMuted">
                <Lock className="h-3 w-3 shrink-0 text-gold/80" />
                <span>চিঠি/উইশ সার্ভারে যাবে না। পেজ ছাড়ার আগে ছবি ডাউনলোড করে রাখো।</span>
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ═══ FULL-WIDTH CARD 3: 03 / TOGETHER — LIVE 2027 PUBLIC WISH BOARD ═══ */}
      <div className="studio-card mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[11px] font-black uppercase tracking-[0.18em] text-cyan-300">
              03 / TOGETHER
            </span>
            <h3 className="mt-0.5 font-display text-2xl font-black uppercase tracking-tight text-cream sm:text-3xl">
              Live 2027 Public Wish Board
            </h3>
            <p className="font-bangla text-xs text-slateMuted">
              সবার সাথে শেয়ার করার মতো একটা ২০২৭-এর উইশ পিন করো — যেকোনো উইশের PNG কার্ড ডাউনলোড করা যাবে!
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            {wishes.length} Wishes Live
          </span>
        </div>

        {/* Compact Single-Box Wish Form */}
        <form
          onSubmit={handlePostPublicWish}
          className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-white/12 bg-black/30 p-3 sm:grid-cols-12"
        >
          <input
            type="text"
            value={publicName}
            onChange={(e) => setPublicName(e.target.value)}
            maxLength={26}
            placeholder={defaultName || 'Your Name (optional)'}
            className="rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-cream placeholder:text-slateMuted/60 focus:border-cyan-300 focus:outline-none sm:col-span-3"
          />
          <select
            value={publicTag}
            onChange={(e) => setPublicTag(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#101830] px-3 py-2 text-xs font-bold text-cream focus:border-cyan-300 focus:outline-none sm:col-span-2"
          >
            <option value="2027 Dream">2027 Dream ✨</option>
            <option value="AIUB Squad">AIUB Squad 👑</option>
            <option value="Career & CGPA">Career &amp; CGPA 🎓</option>
            <option value="Travel & Vibes">Travel &amp; Vibes ✈️</option>
          </select>
          <input
            type="text"
            value={publicMsg}
            onChange={(e) => setPublicMsg(e.target.value)}
            maxLength={140}
            required
            placeholder="Share a public 2027 wish in Bangla or English..."
            className="rounded-xl border border-white/15 bg-black/35 px-3 py-2 font-bangla text-xs text-cream placeholder:text-slateMuted/60 focus:border-cyan-300 focus:outline-none sm:col-span-4"
          />
          <div className="flex items-center justify-between gap-2 sm:col-span-3 sm:justify-end">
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
                    aria-label={`Wish color ${c}`}
                    onClick={() => setPublicColor(c)}
                    className={`h-4 w-4 rounded-full ${bg} transition ${
                      publicColor === c ? 'scale-125 ring-2 ring-white' : 'opacity-65 hover:opacity-100'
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
        </form>

        {/* Live Wish Cards Grid */}
        <div className="guest-scroll mt-4 grid max-h-[300px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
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
              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playPassStamp();
                    onOpenWishCard({
                      mode: 'letter',
                      theme: WISH_COLOR_TO_THEME[w.color] || 'midnight-gold',
                      body: w.message,
                      wishes: [],
                      signature: w.name,
                      dateLabel: '2027 WISH WALL • DHAKA',
                      isVip: false,
                    });
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-gold/35 bg-black/35 px-2.5 py-1 text-[10px] font-bold text-gold-light transition hover:border-gold hover:bg-gold/15 active:scale-95"
                >
                  <Download className="h-3 w-3" />
                  Save Card
                </button>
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
    </section>
  );
}
