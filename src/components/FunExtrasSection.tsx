'use client';

import { useState } from 'react';
import {
  Utensils,
  Sparkles,
  ShieldAlert,
  Shuffle,
  Copy,
  Check,
  Download,
} from 'lucide-react';
import type { FortuneResult, PlateConfig } from '@/lib/types';

interface FunExtrasSectionProps {
  defaultName: string;
  onGeneratePlateCard: (plate: PlateConfig, name: string) => void;
  onGenerateFortuneCard: (fortune: FortuneResult, name: string) => void;
}

const EXCUSES = [
  'Ammu, ami bashay-i achi—Dhaka’r shobai amar Wi-Fi te ashche! Dhua nai, noise nai.',
  'I told them it was a group study. Tonight’s topic is charcoal heat transfer.',
  'Outer world-e traffic jam & smog, tai virtual Dhaka rooftop-e safe ৳0 BBQ join korsi.',
  'Sir-er 31st night special project meeting chalteche, chicken na khaile mark katbe!',
  'Dost der sathe online fireworks dekhtesi—zero bKash chanda, 100% pure friendship!',
  'Basha theke ber hoite mana koreso tai phone-ei koylay batash dicchi. Happy 2027!',
];

const FORTUNES: FortuneResult[] = [
  {
    id: 'f1',
    title: 'Zero Backlog, Max CGPA',
    banglaQuote: '২০২৭-এ তোমার সব মিড ও ফাইনাল এক চান্সে ক্লিয়ার, আর সিজিপিএ উড়বে রকেটের মতো!',
    englishNote: 'Even the toughest 8:00 AM lab will suddenly feel effortless this year.',
    luckScore: 96,
    luckyCombo: 'Naga Chicken + 2 Paratha',
    powerRole: 'Grill Master',
  },
  {
    id: 'f2',
    title: 'Chanda Collector Legend',
    banglaQuote: 'সব বাকি চাঁদা এই বছর নিজে থেকেই বিকাশ হবে—আর তুমি সবার প্রিয় ট্রিট কিং!',
    englishNote: 'Old friends who owe you money will magically remember on January 2nd.',
    luckScore: 92,
    luckyCombo: 'Honey Butter BBQ + Cold Drink',
    powerRole: 'Vibe Coordinator',
  },
  {
    id: 'f3',
    title: 'Main Character Energy',
    banglaQuote: 'যেই ছাদেই যাও, ফেয়ারি লাইট আর ভালো ভাইব সবসময় তোমার সাথেই থাকবে!',
    englishNote: 'Your group photos in 2027 will hit peak Story-worthy perfection.',
    luckScore: 98,
    luckyCombo: 'Tandoori Leg + Green Chutney',
    powerRole: 'Rooftop DJ',
  },
  {
    id: 'f4',
    title: 'Unexpected Plot Twist',
    banglaQuote: 'বড় কোনো গুড নিউজ আসছে—যেটা তোমার পুরো ২০২৭ সালটাকে সুপারহিট করে দেবে!',
    englishNote: 'Dream internship, trip with friends, or a huge win is locked in soon.',
    luckScore: 95,
    luckyCombo: 'Extra Spicy Glaze + Lime',
    powerRole: 'Batash Dibo',
  },
  {
    id: 'f5',
    title: 'Unstoppable Food Luck',
    banglaQuote: 'সারা বছরই তুমি সবচেয়ে গরম পরোটা আর সবচেয়ে বড় লেগ পিসটা পাবে!',
    englishNote: 'Zero cold fries, zero traffic on dinner plans—pure culinary victory.',
    luckScore: 94,
    luckyCombo: '3× Paratha + Extra Salad',
    powerRole: 'Only Here to Eat',
  },
];

export function FunExtrasSection({
  defaultName,
  onGeneratePlateCard,
  onGenerateFortuneCard,
}: FunExtrasSectionProps) {
  const [tab, setTab] = useState<'plate' | 'fortune' | 'excuse'>('fortune');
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
  const [fortuneIdx, setFortuneIdx] = useState(0);
  const [fortuneCracked, setFortuneCracked] = useState(false);
  const [copiedFortune, setCopiedFortune] = useState(false);
  const [excuseIdx, setExcuseIdx] = useState(0);
  const [copiedExcuse, setCopiedExcuse] = useState(false);

  const activeFortune = FORTUNES[fortuneIdx];

  const crackFortune = () => {
    setFortuneCracked(true);
    setFortuneIdx((prev) => (prev + 1 + Math.floor(Math.random() * (FORTUNES.length - 1))) % FORTUNES.length);
  };

  const copyFortune = async () => {
    try {
      await navigator.clipboard.writeText(
        `My 2027 Dhaka E-BBQ Fortune (${activeFortune.luckScore}% Luck): "${activeFortune.banglaQuote}" — ${activeFortune.title}`
      );
      setCopiedFortune(true);
      setTimeout(() => setCopiedFortune(false), 1800);
    } catch {
      // ignore
    }
  };

  const shuffleExcuse = () => {
    setExcuseIdx((prev) => (prev + 1 + Math.floor(Math.random() * (EXCUSES.length - 1))) % EXCUSES.length);
  };

  const copyExcuse = async () => {
    try {
      await navigator.clipboard.writeText(EXCUSES[excuseIdx]);
      setCopiedExcuse(true);
      setTimeout(() => setCopiedExcuse(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <section id="extras" className="mx-auto max-w-[1220px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="studio-card p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
              Rooftop Side Quests
            </span>
            <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-tight text-cream sm:text-4xl">
              Fortune, Plate &amp; Excuses
            </h2>
          </div>

          <div className="inline-flex flex-wrap rounded-2xl border border-white/12 bg-night p-1">
            <button
              type="button"
              onClick={() => setTab('fortune')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === 'fortune' ? 'bg-gold text-[#140E02]' : 'text-slateMuted hover:text-cream'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              2027 Fortune
            </button>
            <button
              type="button"
              onClick={() => setTab('plate')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === 'plate' ? 'bg-ember text-[#160B04]' : 'text-slateMuted hover:text-cream'
              }`}
            >
              <Utensils className="h-3.5 w-3.5" />
              BBQ Plate
            </button>
            <button
              type="button"
              onClick={() => setTab('excuse')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === 'excuse' ? 'bg-cream text-[#140E02]' : 'text-slateMuted hover:text-cream'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Excuses
            </button>
          </div>
        </div>

        {/* Signature Viral Surprise: 2027 Dhaka Fortune Card */}
        {tab === 'fortune' && (
          <div className="mt-6 rounded-2xl border border-gold/30 bg-gradient-to-br from-[#191614] via-[#101425] to-[#17120E] p-6 text-center sm:p-8">
            <span className="font-bangla text-xs font-bold text-gold">
              ২০২৭ ঢাকা ভাগ্য কার্ড • Signature Surprise
            </span>

            {!fortuneCracked ? (
              <div className="mx-auto mt-4 max-w-lg">
                <h3 className="font-display text-4xl font-black uppercase text-cream sm:text-5xl">
                  What&apos;s Your 2027 Rooftop Prophecy?
                </h3>
                <p className="mt-2 text-sm text-slateMuted">
                  Tap once to crack a hilarious Dhaka/AIUB 2027 fortune with luck score, lucky food
                  combo, and a downloadable Story PNG card.
                </p>
                <button
                  type="button"
                  onClick={crackFortune}
                  className="btn-3d-gold mt-6 inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-extrabold uppercase tracking-wide"
                >
                  <Sparkles className="h-4 w-4" />
                  Crack 2027 Fortune
                </button>
              </div>
            ) : (
              <div className="mx-auto mt-3 max-w-xl">
                <h3 className="font-display text-4xl font-black uppercase text-cream sm:text-5xl">
                  {activeFortune.title}
                </h3>
                <p className="mt-3 rounded-2xl border border-gold/25 bg-black/30 px-5 py-4 font-bangla text-lg font-bold leading-relaxed text-gold-light sm:text-xl">
                  &ldquo;{activeFortune.banglaQuote}&rdquo;
                </p>
                <p className="mt-3 text-sm text-slateMuted">{activeFortune.englishNote}</p>

                <div className="mx-auto mt-5 flex max-w-md flex-wrap items-center justify-center gap-3 text-xs font-bold">
                  <span className="rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-emerald-300 ring-1 ring-emerald-400/30">
                    {activeFortune.luckScore}% LUCK
                  </span>
                  <span className="rounded-full bg-ember/15 px-3 py-1 text-cream ring-1 ring-ember/30">
                    🍖 {activeFortune.luckyCombo}
                  </span>
                  <span className="rounded-full bg-gold/15 px-3 py-1 text-gold-light ring-1 ring-gold/30">
                    👑 {activeFortune.powerRole}
                  </span>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onGenerateFortuneCard(activeFortune, defaultName || 'Dhaka Legend')
                    }
                    className="btn-3d-ember inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wide"
                  >
                    <Download className="h-4 w-4" />
                    Download Story Card (PNG)
                  </button>
                  <button
                    type="button"
                    onClick={crackFortune}
                    className="inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-night px-4 py-3 text-xs font-bold text-gold-light transition hover:bg-gold/15"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Roll Again
                  </button>
                  <button
                    type="button"
                    onClick={copyFortune}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-night px-4 py-3 text-xs font-bold text-cream/85 transition hover:border-white/40"
                  >
                    {copiedFortune ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedFortune ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'plate' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-white/10 bg-night lg:col-span-5">
              <img
                src="/images/stage-served.png"
                alt="Dhaka BBQ chicken leg quarter with flaky parathas, green chutney, salad, and chilled cola"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="flex items-center justify-between border-t border-white/10 px-4 py-3 text-xs font-bold">
                <span className="text-cream/85">
                  {plate.glaze} • {plate.parathaCount}× Paratha
                </span>
                <span className="font-mono text-emerald-400">BILL: ৳0</span>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  id="plate-name"
                  type="text"
                  value={plateName}
                  onChange={(e) => setPlateName(e.target.value)}
                  placeholder={defaultName || 'Name on plate receipt'}
                  aria-label="Name on plate receipt"
                  maxLength={28}
                  className="w-full rounded-xl border border-white/12 bg-night px-4 py-2.5 text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none"
                />
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setPlate((p) => ({ ...p, parathaCount: cnt }))}
                      className={`rounded-xl border py-2.5 text-xs font-extrabold transition ${
                        plate.parathaCount === cnt
                          ? 'border-gold bg-gold text-[#140E02]'
                          : 'border-white/12 bg-night text-cream'
                      }`}
                    >
                      {cnt}× Paratha
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {(['Tandoori Classic', 'Naga Fire', 'Honey Garlic Butter'] as const).map((gl) => (
                  <button
                    key={gl}
                    type="button"
                    onClick={() => setPlate((p) => ({ ...p, glaze: gl }))}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition ${
                      plate.glaze === gl
                        ? 'border-ember bg-ember/20 text-cream'
                        : 'border-white/10 bg-night text-slateMuted hover:text-cream'
                    }`}
                  >
                    {gl}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['chutney', 'Green Chutney'],
                    ['salad', 'Onion & Cucumber Salad'],
                    ['lime', 'Charred Lime'],
                    ['coldDrink', 'Chilled Cold Drink'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setPlate((p) => ({ ...p, [key]: !p[key] }))}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      plate[key]
                        ? 'border-emerald-400/55 bg-emerald-500/18 text-emerald-200'
                        : 'border-white/12 bg-night text-slateMuted'
                    }`}
                  >
                    {plate[key] ? '✓ ' : '+ '}
                    {label}
                  </button>
                ))}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slateMuted">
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

              <button
                type="button"
                onClick={() =>
                  onGeneratePlateCard(plate, plateName || defaultName || 'Dhaka Foodie')
                }
                className="btn-3d-ember inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold uppercase tracking-wide"
              >
                <Download className="h-4 w-4" />
                Download BBQ Plate Card (PNG)
              </button>
            </div>
          </div>
        )}

        {tab === 'excuse' && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-night/85 p-6 text-center sm:p-10">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold">
              Parents Said No? Try This on the Group Chat
            </span>
            <p className="mx-auto mt-4 max-w-2xl font-bangla text-xl font-semibold leading-relaxed text-cream sm:text-2xl">
              &ldquo;{EXCUSES[excuseIdx]}&rdquo;
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={shuffleExcuse}
                className="btn-3d-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wide"
              >
                <Shuffle className="h-4 w-4" />
                New excuse
              </button>
              <button
                type="button"
                onClick={copyExcuse}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-charcoal px-5 py-3 text-xs font-bold text-cream transition hover:border-gold"
              >
                {copiedExcuse ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-gold" />
                    Copy excuse
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
