'use client';

import { useState } from 'react';
import {
  Utensils,
  Download,
  RotateCcw,
  Sparkles,
  MessageCircle,
  Flame,
  ChefHat,
} from 'lucide-react';
import {
  FEAST_ITEMS,
  type FeastItemId,
  type FeastItemMeta,
  type FeastStats,
  type PlateConfig,
} from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface BbqFeastSectionProps {
  defaultName: string;
  feastStats: FeastStats;
  hasPass: boolean;
  onEatItem: (itemId: FeastItemId | 'platter', count?: number) => void;
  onGeneratePlateCard: (plate: PlateConfig, name: string) => void;
  onBragInChat: (summary: string) => void;
}

interface YumPop {
  id: number;
  emoji: string;
  text: string;
  x: number;
}

export function BbqFeastSection({
  defaultName,
  feastStats,
  hasPass,
  onEatItem,
  onGeneratePlateCard,
  onBragInChat,
}: BbqFeastSectionProps) {
  const [belly, setBelly] = useState(14);
  const [eatenTray, setEatenTray] = useState<Partial<Record<FeastItemId, number>>>({});
  const [lastReaction, setLastReaction] = useState<string>(
    'গরম গরম বারবিকিউ রেডি! যেটা ইচ্ছা ক্লিক করে পেট ভরে খাও 😋🔥'
  );
  const [pops, setPops] = useState<YumPop[]>([]);
  const [rounds, setRounds] = useState(1);

  // Built-in Custom BBQ Plate Receipt PNG Builder
  const [plate, setPlate] = useState<PlateConfig>({
    glaze: 'Naga Fire',
    parathaCount: 2,
    chutney: true,
    salad: true,
    lime: true,
    coldDrink: true,
    spiceLevel: 4,
  });
  const [plateName, setPlateName] = useState('');
  const [platterView, setPlatterView] = useState<'photo' | 'thali'>('photo');
  const [thaliStyle, setThaliStyle] = useState<'brass' | 'matir' | 'neon'>('brass');
  const [serveStep, setServeStep] = useState<0 | 1 | 2 | 3>(0);
  const [serveBusy, setServeBusy] = useState(false);

  const handleServeSequence = () => {
    if (serveBusy) return;
    setServeBusy(true);
    setPlatterView('photo');
    setServeStep(1);
    audioEngine.playFanWhoosh();
    setLastReaction('🔥 ধাপ ১/৩: কয়লার আগুনে তাজা চিকেন গ্রিল হচ্ছে...');
    window.setTimeout(() => {
      setServeStep(2);
      audioEngine.playGlazeBrush();
      setLastReaction('🌶️ ধাপ ২/৩: স্পেশাল নাগা-বাটার গ্লেজ ব্রাশ করা হচ্ছে...');
    }, 950);
    window.setTimeout(() => {
      setServeStep(3);
      audioEngine.playFlipSizzle();
      setLastReaction('🍽️ ধাপ ৩/৩: ধোঁয়া ওঠা প্লেট সার্ভড! বিসমিল্লাহ বলে শুরু করো! 😋');
      spawnPop('🍽️', 'HOT & FRESH!');
    }, 1900);
    window.setTimeout(() => {
      setServeStep(0);
      setServeBusy(false);
    }, 3400);
  };

  const photoSrc =
    serveStep === 1
      ? '/images/stage-grilling.png'
      : serveStep === 2
        ? '/images/stage-glazing.png'
        : '/images/stage-served.png';

  const thaliColors =
    thaliStyle === 'matir'
      ? { rim1: '#B45309', rim2: '#7C2D12', rim3: '#9A3412', rim4: '#451A03', plate1: '#5C3A21', plate2: '#3B2314', plate3: '#26150A' }
      : thaliStyle === 'neon'
        ? { rim1: '#22D3EE', rim2: '#A855F7', rim3: '#EC4899', rim4: '#3B82F6', plate1: '#171530', plate2: '#0E0D20', plate3: '#070612' }
        : { rim1: '#FCEAB0', rim2: '#D4A24C', rim3: '#FFF0C4', rim4: '#A6741C', plate1: '#262938', plate2: '#141824', plate3: '#0C0F1A' };

  const totalMyItems = Object.values(eatenTray).reduce((sum, n) => sum + (n || 0), 0);
  const isFull = belly >= 100;

  const spawnPop = (emoji: string, text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    const x = 22 + Math.random() * 56;
    setPops((prev) => [...prev.slice(-7), { id, emoji, text, x }]);
    window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== id));
    }, 1200);
  };

  const handleEat = (item: FeastItemMeta) => {
    if (item.sfxType === 'sip') audioEngine.playDrinkSip();
    else if (item.sfxType === 'sizzle') audioEngine.playFlipSizzle();
    else audioEngine.playBiteCrunch();

    setEatenTray((prev) => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }));
    setBelly((prev) => {
      const next = Math.min(100, prev + item.bellyGain);
      if (next >= 100 && prev < 100) {
        setLastReaction('পেট ফুল! ১০০% স্যাটিসফায়েড! চাইলে Round 2 শুরু করো 😋👑');
        audioEngine.playPassStamp();
      } else {
        setLastReaction(item.reactionBangla);
      }
      return next;
    });
    spawnPop(item.emoji, `+1 ${item.name.split(' ')[0]}!`);
    onEatItem(item.id, 1);
  };

  const handleMegaPlatter = () => {
    audioEngine.playFlipSizzle();
    window.setTimeout(() => audioEngine.playBiteCrunch(), 160);
    setEatenTray((prev) => ({
      ...prev,
      leg: (prev.leg || 0) + 1,
      paratha: (prev.paratha || 0) + 2,
      chutney: (prev.chutney || 0) + 1,
      drink: (prev.drink || 0) + 1,
    }));
    setBelly((prev) => Math.min(100, prev + 52));
    setLastReaction('মেগা প্লেটার সার্ভড! লেগ + ২× পরোটা + চাটনি + কোল্ড ড্রিংক! 🔥🍽️');
    spawnPop('🍽️', 'MEGA PLATTER!');
    onEatItem('platter', 5);
  };

  const handleDigestReset = () => {
    audioEngine.playDrinkSip();
    setBelly(0);
    setRounds((r) => r + 1);
    setLastReaction(`হজম কমপ্লিট! Round ${rounds + 1} শুরু—আবার পেট ভরে খাও! 🥤🔥`);
  };

  const handleFlexInChat = () => {
    const leg = eatenTray.leg || 0;
    const wings = eatenTray.wings || 0;
    const paratha = eatenTray.paratha || 0;
    const kebab = eatenTray.kebab || 0;
    const parts: string[] = [];
    if (leg) parts.push(`${leg}× BBQ Leg`);
    if (wings) parts.push(`${wings}× Naga Wings`);
    if (paratha) parts.push(`${paratha}× Paratha`);
    if (kebab) parts.push(`${kebab}× Kebab`);
    const summary = parts.length
      ? `Ami Feast Table theke ${parts.join(', ')} kheye fellam! Belly ${belly}% FULL 😋🍗`
      : `Shobai Feast Table-e chole asho! ৳0 unlimited BBQ + Paratha cholteche! 🍗🔥`;
    onBragInChat(summary);
  };

  const bellyStatus =
    belly >= 100
      ? { label: 'পেট ১০০% ফুল! লেজেন্ড 😋', color: 'from-emerald-400 via-gold to-ember' }
      : belly >= 70
        ? { label: 'দারুণ জমেছে! আরও একটু... 🤤', color: 'from-gold via-amber-400 to-ember' }
        : belly >= 35
          ? { label: 'শুরু হইসে মাত্র! খাও মামা 🔥', color: 'from-amber-400 to-orange-500' }
          : { label: 'ক্ষুধা লাগছে! প্লেট ভরো 🍽️', color: 'from-ember to-gold' };

  return (
    <section id="feast" className="mx-auto max-w-[1260px] scroll-mt-24 px-4 py-8 sm:px-6 sm:py-12">
      <div className="studio-card overflow-hidden p-5 sm:p-8">
        {/* Section Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-amber-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-gold-light">
              <Utensils className="h-3.5 w-3.5 text-ember" />
              <span>Unlimited ৳0 Dhaka Rooftop Buffet</span>
            </div>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-cream sm:text-[2rem]">
              BBQ Feast Table{' '}
              <span className="font-bangla text-xl font-bold text-gold sm:text-2xl">
                (পেট ভরে খাও!)
              </span>
            </h2>
            <p className="mt-1 text-sm text-slateMuted">
              Tap any sizzling dish below to take a bite, fill your belly meter to 100%, or print
              your custom BBQ Plate Receipt PNG.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-extrabold text-emerald-200">
              <Flame className="h-3.5 w-3.5 text-ember" />
              {feastStats.totalServed.toLocaleString()} items eaten tonight
            </span>
            <button
              type="button"
              onClick={handleMegaPlatter}
              className="btn-3d-ember inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wide"
            >
              <ChefHat className="h-3.5 w-3.5" />
              Serve Mega Platter
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* LEFT: Interactive Eat-Until-Full Buffet Table */}
          <div className="space-y-4 lg:col-span-7">
            {/* Hero Platter + Live Belly Meter */}
            <div className="relative overflow-hidden rounded-2xl border border-gold/30 bg-black/35">
              <div className="relative h-44 w-full sm:h-52">
                <img
                  src="/images/stage-served.png"
                  alt="Sizzling Dhaka BBQ chicken leg quarter with flaky parathas, green chutney, salad, and chilled drink"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F1F] via-[#0B0F1F]/35 to-transparent" />

                {/* Floating yum pops */}
                <div className="pointer-events-none absolute inset-0 overflow-hidden">
                  {pops.map((p) => (
                    <span
                      key={p.id}
                      className="animate-yum-float absolute bottom-10 whitespace-nowrap rounded-full bg-black/75 px-3 py-1 text-xs font-black text-gold-light shadow-lg ring-1 ring-gold/50"
                      style={{ left: `${p.x}%` }}
                    >
                      {p.emoji} {p.text}
                    </span>
                  ))}
                </div>

                {/* Round / Bill badge */}
                <div className="absolute left-3 top-3 flex items-center gap-1.5">
                  <span className="rounded-full border border-white/20 bg-black/65 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-gold-light backdrop-blur-md">
                    Round #{rounds}
                  </span>
                  <span className="rounded-full border border-emerald-400/50 bg-emerald-500/25 px-2.5 py-1 font-mono text-[10px] font-black text-emerald-200 backdrop-blur-md">
                    BILL: ৳0 FREE
                  </span>
                </div>

                {/* Bangla foodie reaction toast */}
                <div className="absolute inset-x-3 bottom-3 flex flex-col gap-2">
                  <p className="font-bangla text-sm font-bold text-cream drop-shadow sm:text-base">
                    {lastReaction}
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-bold">
                    <span className="font-bangla text-gold-light">{bellyStatus.label}</span>
                    <span className="tabular-nums font-mono text-cream">{belly}% FULL</span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-white/15 ring-1 ring-white/15">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${bellyStatus.color} transition-all duration-300`}
                      style={{ width: `${belly}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Eaten Tray strip + controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/40 px-4 py-2.5">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {totalMyItems === 0 ? (
                    <span className="text-slateMuted">Your tray is empty — tap any dish below!</span>
                  ) : (
                    FEAST_ITEMS.filter((it) => (eatenTray[it.id] || 0) > 0).map((it) => (
                      <span
                        key={it.id}
                        className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-gold/10 px-2 py-0.5 font-mono text-[11px] font-bold text-gold-light"
                      >
                        {it.emoji}×{eatenTray[it.id]}
                      </span>
                    ))
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {totalMyItems > 0 && (
                    <button
                      type="button"
                      onClick={handleFlexInChat}
                      className="inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                    >
                      <MessageCircle className="h-3 w-3" />
                      {hasPass ? 'Flex in Chat' : 'Share in Chat'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleDigestReset}
                    className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-bold transition ${
                      isFull
                        ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                        : 'border-white/15 bg-black/35 text-cream/80 hover:border-gold'
                    }`}
                  >
                    <RotateCcw className="h-3 w-3" />
                    {isFull ? 'Digest & Round 2!' : 'Reset Tray'}
                  </button>
                </div>
              </div>
            </div>

            {/* 8 Tappable Food & Drink Cards */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {FEAST_ITEMS.map((item) => {
                const mine = eatenTray[item.id] || 0;
                const globalCount = feastStats.items[item.id] || 0;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleEat(item)}
                    className="group relative flex flex-col items-start rounded-2xl border border-white/12 bg-black/35 p-3 text-left transition hover:-translate-y-0.5 hover:border-gold/60 hover:bg-black/50 active:scale-95"
                  >
                    <div className="flex w-full items-start justify-between gap-1">
                      <span className="text-3xl transition group-hover:scale-110">{item.emoji}</span>
                      {mine > 0 ? (
                        <span className="rounded-full bg-gold px-1.5 py-0.5 font-mono text-[10px] font-black text-[#140E02]">
                          ×{mine}
                        </span>
                      ) : (
                        <span className="rounded-full border border-white/10 bg-white/[0.05] px-1.5 py-0.5 text-[9px] font-bold uppercase text-slateMuted">
                          {item.tag}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-2 text-xs font-extrabold text-cream">{item.name}</h3>
                    <span className="font-bangla text-[11px] text-gold-light/85">{item.bangla}</span>
                    <div className="mt-2 flex w-full items-center justify-between text-[10px] font-bold">
                      <span className="text-emerald-300">+{item.bellyGain}% Eat</span>
                      <span className="tabular-nums font-mono text-slateMuted">
                        {globalCount}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Gorgeous Interactive Royal Visual BBQ Plate + PNG Builder */}
          <div className="flex flex-col justify-between rounded-2xl border border-gold/40 bg-gradient-to-b from-[#17120E]/90 to-[#0C1224]/95 p-5 shadow-[0_16px_48px_rgba(0,0,0,0.45)] lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-gold">
                  <Sparkles className="h-3.5 w-3.5 text-ember" />
                  Live Royal BBQ Plate
                </span>
                <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-black text-emerald-300">
                  ৳0 FREE
                </span>
              </div>
              <h3 className="mt-1 text-lg font-extrabold text-cream">
                Your Custom 31st Night Plate{' '}
                <span className="font-bangla text-sm font-bold text-gold-light">(সাজিয়ে নাও!)</span>
              </h3>

              {/* View Mode Switcher: Real Platter Photo vs Custom Thali Art */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-full border border-white/15 bg-black/40 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPlatterView('photo')}
                    className={`rounded-full px-3 py-1 transition ${
                      platterView === 'photo'
                        ? 'bg-gold text-[#140E02]'
                        : 'text-slateMuted hover:text-cream'
                    }`}
                  >
                    📸 Real Platter View
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlatterView('thali')}
                    className={`rounded-full px-3 py-1 transition ${
                      platterView === 'thali'
                        ? 'bg-gold text-[#140E02]'
                        : 'text-slateMuted hover:text-cream'
                    }`}
                  >
                    🎨 Custom Thali Art
                  </button>
                </div>

                {platterView === 'photo' ? (
                  <button
                    type="button"
                    disabled={serveBusy}
                    onClick={handleServeSequence}
                    className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-ember to-amber-500 px-3 py-1 text-[11px] font-black text-[#1A0D02] shadow transition hover:brightness-110 active:scale-95 disabled:opacity-70"
                  >
                    🔥 {serveBusy ? `Serving (${serveStep}/3)...` : 'Serve Fresh Off Grill!'}
                  </button>
                ) : (
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: 'brass', label: 'Royal Brass' },
                        { id: 'matir', label: 'Matir Thala' },
                        { id: 'neon', label: 'Neon VIP' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setThaliStyle(s.id)}
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                          thaliStyle === s.id
                            ? 'border-gold bg-gold/25 text-gold-light'
                            : 'border-white/12 bg-black/30 text-slateMuted hover:text-cream'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Photorealistic Live Serving Theater OR Interactive 3-Style Thali SVG */}
              {platterView === 'photo' ? (
                <div className="relative mx-auto mt-3 overflow-hidden rounded-2xl border border-gold/40 bg-black shadow-[0_18px_36px_rgba(0,0,0,0.6)]">
                  <img
                    src={photoSrc}
                    alt="Hot photorealistic Dhaka BBQ platter served fresh off the charcoal grill"
                    className={`aspect-[16/11] w-full object-cover transition-all duration-700 ${
                      serveStep > 0 ? 'scale-105 brightness-110' : 'scale-100'
                    }`}
                  />
                  {/* Glaze tint overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 mix-blend-soft-light transition-colors duration-500"
                    style={{
                      background:
                        plate.glaze === 'Naga Fire'
                          ? 'radial-gradient(circle at 50% 45%, rgba(239,68,68,0.45), transparent 72%)'
                          : plate.glaze === 'Honey Garlic Butter'
                            ? 'radial-gradient(circle at 50% 45%, rgba(251,191,36,0.42), transparent 72%)'
                            : 'radial-gradient(circle at 50% 45%, rgba(249,115,22,0.32), transparent 72%)',
                    }}
                  />
                  {/* Rising CSS steam wisps */}
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    {[24, 42, 60, 76].map((leftPct, i) => (
                      <div
                        key={leftPct}
                        className="animate-steam-rise absolute bottom-8 h-16 w-12 rounded-full bg-gradient-to-t from-white/30 to-transparent blur-md"
                        style={{ left: `${leftPct}%`, animationDelay: `${i * 0.75}s` }}
                      />
                    ))}
                  </div>
                  {/* Serve Sequence Step Badge */}
                  <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full border border-gold/55 bg-black/75 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-gold-light">
                      {serveStep === 1
                        ? '🔥 Step 1: Grilling on Koyla'
                        : serveStep === 2
                          ? '🌶️ Step 2: Brushing Naga Glaze'
                          : serveStep === 3
                            ? '✨ Step 3: Served Steaming Hot!'
                            : `🍽️ ${plate.glaze} • ${plate.parathaCount}× Paratha`}
                    </span>
                  </div>
                  {/* Live Floating Topping Pills */}
                  <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-white/15 bg-black/70 px-3 py-2">
                    <span className="text-[11px] font-extrabold text-gold-light">
                      {(plateName || defaultName || 'DHAKA FOODIE').toUpperCase()}
                    </span>
                    <div className="flex flex-wrap gap-1 text-[10px] font-bold text-cream">
                      <span>🍗 Leg</span>
                      <span>• 🫓×{plate.parathaCount}</span>
                      {plate.chutney && <span>• 🥣</span>}
                      {plate.salad && <span>• 🥗</span>}
                      {plate.lime && <span>• 🍋</span>}
                      {plate.coldDrink && <span>• 🥤</span>}
                    </div>
                  </div>
                </div>
              ) : (
              <div className="relative mx-auto mt-3 flex items-center justify-center overflow-hidden rounded-2xl border border-gold/30 bg-[radial-gradient(circle_at_center,rgba(255,138,56,0.2)_0%,rgba(14,18,34,0.92)_68%)] p-3">
                <svg
                  viewBox="0 0 360 250"
                  role="img"
                  aria-label="Live custom Dhaka BBQ plate preview"
                  className="h-auto w-full max-w-[340px] drop-shadow-[0_16px_28px_rgba(0,0,0,0.65)]"
                >
                  <defs>
                    <linearGradient id="goldRim" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor={thaliColors.rim1} />
                      <stop offset="35%" stopColor={thaliColors.rim2} />
                      <stop offset="68%" stopColor={thaliColors.rim3} />
                      <stop offset="100%" stopColor={thaliColors.rim4} />
                    </linearGradient>
                    <radialGradient id="ceramicPlate" cx="45%" cy="40%" r="65%">
                      <stop offset="0%" stopColor={thaliColors.plate1} />
                      <stop offset="70%" stopColor={thaliColors.plate2} />
                      <stop offset="100%" stopColor={thaliColors.plate3} />
                    </radialGradient>
                    <radialGradient id="chickenGlaze" cx="35%" cy="35%" r="70%">
                      <stop
                        offset="0%"
                        stopColor={
                          plate.glaze === 'Naga Fire'
                            ? '#FF5722'
                            : plate.glaze === 'Honey Garlic Butter'
                              ? '#FFB74D'
                              : '#EA580C'
                        }
                      />
                      <stop
                        offset="55%"
                        stopColor={
                          plate.glaze === 'Naga Fire'
                            ? '#B91C1C'
                            : plate.glaze === 'Honey Garlic Butter'
                              ? '#B45309'
                              : '#9A3412'
                        }
                      />
                      <stop offset="100%" stopColor="#431407" />
                    </radialGradient>
                    <radialGradient id="parathaGrad" cx="40%" cy="35%" r="65%">
                      <stop offset="0%" stopColor="#FDE68A" />
                      <stop offset="65%" stopColor="#D9953B" />
                      <stop offset="100%" stopColor="#92400E" />
                    </radialGradient>
                    <radialGradient id="chutneyGrad" cx="40%" cy="40%" r="65%">
                      <stop offset="0%" stopColor="#86EFAC" />
                      <stop offset="70%" stopColor="#16A34A" />
                      <stop offset="100%" stopColor="#14532D" />
                    </radialGradient>
                    <linearGradient id="colaGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#3B0D0C" />
                      <stop offset="45%" stopColor="#7F1D1D" />
                      <stop offset="100%" stopColor="#1E0706" />
                    </linearGradient>
                  </defs>

                  {/* Soft wooden rooftop table glow */}
                  <ellipse cx="164" cy="134" rx="138" ry="104" fill="rgba(255,142,58,0.12)" />

                  {/* Outer 24K brass rim plate */}
                  <ellipse cx="162" cy="130" rx="128" ry="96" fill="url(#goldRim)" />
                  <ellipse cx="162" cy="130" rx="120" ry="88" fill="url(#ceramicPlate)" />
                  <ellipse
                    cx="162"
                    cy="130"
                    rx="113"
                    ry="81"
                    fill="none"
                    stroke="rgba(252,234,176,0.28)"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />

                  {/* Subtle rising steam wisps */}
                  <path
                    d="M110 72 Q104 58 112 46 Q118 36 110 26"
                    fill="none"
                    stroke="rgba(255,245,220,0.28)"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M142 64 Q138 48 146 38 Q152 28 144 18"
                    fill="none"
                    stroke="rgba(255,245,220,0.22)"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />

                  {/* Stacked Golden Flaky Parathas (1x, 2x, 3x) */}
                  <g>
                    {plate.parathaCount >= 3 && (
                      <g transform="translate(216 146) rotate(12)">
                        <ellipse cx="0" cy="0" rx="44" ry="34" fill="url(#parathaGrad)" stroke="#78350F" strokeWidth="1.4" />
                        <ellipse cx="-6" cy="-4" rx="14" ry="7" fill="rgba(120,53,15,0.28)" />
                        <ellipse cx="14" cy="10" rx="9" ry="5" fill="rgba(120,53,15,0.25)" />
                      </g>
                    )}
                    {plate.parathaCount >= 2 && (
                      <g transform="translate(208 134) rotate(-8)">
                        <ellipse cx="0" cy="0" rx="44" ry="34" fill="url(#parathaGrad)" stroke="#78350F" strokeWidth="1.4" />
                        <path d="M-24 -6 Q0 -16 22 -4" fill="none" stroke="rgba(120,53,15,0.25)" strokeWidth="2.4" strokeLinecap="round" />
                        <ellipse cx="-10" cy="9" rx="10" ry="5" fill="rgba(120,53,15,0.24)" />
                      </g>
                    )}
                    <g transform="translate(198 122) rotate(5)">
                      <ellipse cx="0" cy="0" rx="44" ry="34" fill="url(#parathaGrad)" stroke="#FEF3C7" strokeWidth="1" />
                      <ellipse cx="-12" cy="-7" rx="11" ry="5.5" fill="rgba(120,53,15,0.28)" />
                      <ellipse cx="14" cy="7" rx="12" ry="5.5" fill="rgba(120,53,15,0.24)" />
                      <path d="M-20 4 Q2 -6 24 6" fill="none" stroke="rgba(255,245,200,0.45)" strokeWidth="1.5" strokeLinecap="round" />
                    </g>
                  </g>

                  {/* Signature Glazed BBQ Chicken Leg Quarter */}
                  <g transform="translate(116 132) rotate(-14)">
                    {/* Bone */}
                    <rect x="-56" y="-6" width="38" height="12" rx="5" fill="#FDEEDB" stroke="#D6C2A8" strokeWidth="1.2" />
                    <circle cx="-57" cy="-5" r="6" fill="#FDEEDB" />
                    <circle cx="-57" cy="5" r="6" fill="#FDEEDB" />
                    {/* Meaty quarter */}
                    <path
                      d="M-28 -18 C-14 -44, 42 -42, 54 -14 C64 12, 46 38, 16 36 C-8 34, -22 20, -28 -18 Z"
                      fill="url(#chickenGlaze)"
                      stroke="rgba(255,210,160,0.35)"
                      strokeWidth="1.4"
                    />
                    {/* Gloss highlight */}
                    <path
                      d="M-4 -22 Q18 -26 32 -12"
                      fill="none"
                      stroke="rgba(255,244,214,0.52)"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    {/* Grill char marks */}
                    <path d="M-12 -4 L24 -16" stroke="rgba(25,8,2,0.58)" strokeWidth="4.2" strokeLinecap="round" />
                    <path d="M-8 10 L30 -3" stroke="rgba(25,8,2,0.58)" strokeWidth="4.2" strokeLinecap="round" />
                    <path d="M0 22 L34 11" stroke="rgba(25,8,2,0.52)" strokeWidth="3.8" strokeLinecap="round" />
                    {/* Naga chili flecks if Naga Fire */}
                    {plate.glaze === 'Naga Fire' && (
                      <g fill="#FEF08A">
                        <circle cx="8" cy="-8" r="2.1" />
                        <circle cx="22" cy="4" r="2" />
                        <circle cx="-4" cy="14" r="1.8" />
                        <circle cx="32" cy="-2" r="1.9" />
                      </g>
                    )}
                    {/* Cilantro garnish */}
                    <circle cx="14" cy="-16" r="3" fill="#4ADE80" opacity="0.9" />
                    <circle cx="20" cy="-14" r="2.4" fill="#22C55E" opacity="0.9" />
                  </g>

                  {/* Green Mint Chutney Katori Bowl */}
                  {plate.chutney && (
                    <g transform="translate(158 76)">
                      <circle cx="0" cy="0" r="24" fill="url(#goldRim)" />
                      <circle cx="0" cy="0" r="20" fill="url(#chutneyGrad)" />
                      <path
                        d="M-9 -4 Q0 -11 9 -4"
                        fill="none"
                        stroke="rgba(220,252,231,0.55)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </g>
                  )}

                  {/* Onion & Cucumber Salad */}
                  {plate.salad && (
                    <g transform="translate(166 184)">
                      <circle cx="-18" cy="-4" r="11" fill="#86EFAC" opacity="0.9" />
                      <circle cx="-18" cy="-4" r="7" fill="#DCFCE7" opacity="0.6" />
                      <circle cx="2" cy="0" r="12" fill="none" stroke="#F472B6" strokeWidth="3.2" />
                      <circle cx="2" cy="0" r="7" fill="none" stroke="#FBCFE8" strokeWidth="2.2" />
                      <circle cx="22" cy="-4" r="11" fill="none" stroke="#E879F9" strokeWidth="3" />
                      <circle cx="22" cy="-4" r="6" fill="none" stroke="#F5D0FE" strokeWidth="2" />
                    </g>
                  )}

                  {/* Charred Lime Wedge */}
                  {plate.lime && (
                    <g transform="translate(96 186) rotate(-18)">
                      <path d="M-16 0 A16 16 0 0 0 16 0 Z" fill="#84CC16" stroke="#FEF9C3" strokeWidth="2" />
                      <path d="M-11 0 A11 11 0 0 0 11 0 Z" fill="#D9F99D" />
                      <line x1="0" y1="0" x2="0" y2="11" stroke="#65A30D" strokeWidth="1.2" />
                      <line x1="0" y1="0" x2="-7" y2="8" stroke="#65A30D" strokeWidth="1.2" />
                      <line x1="0" y1="0" x2="7" y2="8" stroke="#65A30D" strokeWidth="1.2" />
                    </g>
                  )}

                  {/* Live extra feast garnish badges when eaten from buffet */}
                  {(eatenTray.wings || 0) > 0 && (
                    <text x="68" y="88" fontSize="22" textAnchor="middle">
                      🌶️
                    </text>
                  )}
                  {(eatenTray.kebab || 0) > 0 && (
                    <text x="242" y="182" fontSize="22" textAnchor="middle">
                      🍢
                    </text>
                  )}
                  {(eatenTray.cake || 0) > 0 && (
                    <text x="220" y="72" fontSize="22" textAnchor="middle">
                      🎂
                    </text>
                  )}

                  {/* Frosty Chilled Cold Drink Glass beside plate */}
                  {plate.coldDrink && (
                    <g transform="translate(316 118)">
                      <ellipse cx="0" cy="48" rx="22" ry="8" fill="rgba(0,0,0,0.45)" />
                      <path
                        d="M-20 -46 L20 -46 L16 46 C16 52 -16 52 -16 46 Z"
                        fill="url(#colaGrad)"
                        stroke="rgba(255,255,255,0.45)"
                        strokeWidth="1.8"
                      />
                      {/* Fizz foam top */}
                      <ellipse cx="0" cy="-45" rx="19" ry="6" fill="#FDE68A" opacity="0.65" />
                      {/* Ice cubes */}
                      <rect x="-10" y="-32" width="11" height="10" rx="2" fill="rgba(224,242,254,0.55)" transform="rotate(-12 -4 -27)" />
                      <rect x="2" y="-14" width="10" height="10" rx="2" fill="rgba(224,242,254,0.45)" transform="rotate(14 7 -9)" />
                      {/* Straw */}
                      <path d="M5 -44 L14 -72 L24 -76" fill="none" stroke="#FF692D" strokeWidth="4" strokeLinecap="round" />
                      {/* Bubbles */}
                      <circle cx="-6" cy="18" r="1.8" fill="rgba(255,255,255,0.5)" />
                      <circle cx="4" cy="28" r="1.4" fill="rgba(255,255,255,0.45)" />
                      <circle cx="-2" cy="4" r="1.5" fill="rgba(255,255,255,0.4)" />
                    </g>
                  )}

                  {/* Bottom plaque inside plate showcase */}
                  <text
                    x="162"
                    y="241"
                    textAnchor="middle"
                    fill="#FCEAB0"
                    fontSize="11"
                    fontWeight="700"
                    letterSpacing="1.6"
                  >
                    {(plateName || defaultName || 'DHAKA FOODIE').toUpperCase()} • {plate.glaze.toUpperCase()}
                  </text>
                </svg>
              </div>
              )}

              <div className="mt-4 space-y-3">
                <div>
                  <label
                    htmlFor="feast-plate-name"
                    className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-slateMuted"
                  >
                    Guest Name on Plate
                  </label>
                  <input
                    id="feast-plate-name"
                    type="text"
                    value={plateName}
                    onChange={(e) => setPlateName(e.target.value)}
                    placeholder={defaultName || 'Your Name'}
                    maxLength={28}
                    className="w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slateMuted">
                    Paratha Count
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {([1, 2, 3] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setPlate((p) => ({ ...p, parathaCount: cnt }))}
                        className={`rounded-xl border py-2 text-xs font-extrabold transition ${
                          plate.parathaCount === cnt
                            ? 'border-gold bg-gold text-[#140E02]'
                            : 'border-white/14 bg-black/30 text-cream hover:border-gold/50'
                        }`}
                      >
                        {cnt}× Paratha
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slateMuted">
                    Choose BBQ Glaze
                  </span>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {(['Tandoori Classic', 'Naga Fire', 'Honey Garlic Butter'] as const).map((gl) => (
                      <button
                        key={gl}
                        type="button"
                        onClick={() => setPlate((p) => ({ ...p, glaze: gl }))}
                        className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                          plate.glaze === gl
                            ? 'border-ember bg-ember/25 text-cream'
                            : 'border-white/12 bg-black/30 text-slateMuted hover:text-cream'
                        }`}
                      >
                        {gl}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ['chutney', 'Green Chutney'],
                      ['salad', 'Onion Salad'],
                      ['lime', 'Charred Lime'],
                      ['coldDrink', 'Cold Drink'],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPlate((p) => ({ ...p, [key]: !p[key] }))}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                        plate[key]
                          ? 'border-emerald-400/55 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/14 bg-black/30 text-slateMuted'
                      }`}
                    >
                      {plate[key] ? '✓ ' : '+ '}
                      {label}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slateMuted">
                    <span>Dhaka Spice Level</span>
                    <span className="text-ember">{'🔥'.repeat(plate.spiceLevel)}</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={plate.spiceLevel}
                    onChange={(e) =>
                      setPlate((p) => ({
                        ...p,
                        spiceLevel: Number(e.target.value) as PlateConfig['spiceLevel'],
                      }))
                    }
                    className="w-full accent-[#FF692D]"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onGeneratePlateCard(plate, plateName || defaultName || 'Dhaka Foodie')
              }
              className="btn-3d-gold mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide"
            >
              <Download className="h-4 w-4" />
              Download BBQ Plate Receipt (PNG)
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
