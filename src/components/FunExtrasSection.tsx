'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Utensils,
  Sparkles,
  ShieldAlert,
  Shuffle,
  Copy,
  Check,
  Download,
  Flame,
  Calculator,
  Hourglass,
  RotateCcw,
  Lock,
  Brain,
  Compass,
} from 'lucide-react';
import type { FortuneResult, PlateConfig, TimeCapsuleData } from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface FunExtrasSectionProps {
  defaultName: string;
  onGeneratePlateCard: (plate: PlateConfig, name: string) => void;
  onGenerateFortuneCard: (fortune: FortuneResult, name: string) => void;
  onGenerateCapsuleCard: (capsule: TimeCapsuleData) => void;
}

type ExtraTab = 'fortune' | 'wheel' | 'quiz' | 'naga' | 'chanda' | 'capsule' | 'plate' | 'excuse';

const DARE_WEDGES = [
  { label: 'Hookah Bar', color: '#FF692D', dare: 'Sing 2 lines of "Hookah Bar" in your group voice note right now! 🎤🔥' },
  { label: 'bKash Dare', color: '#E8BA4C', dare: 'Text the richest friend: "31st night chanda 500 bKash koro bhai!" 💸' },
  { label: 'Secret Crush', color: '#EC4899', dare: 'Tell the squad the FIRST letter of your 2026 crush! 👀' },
  { label: 'Chutney King', color: '#10B981', dare: 'Admit how many parathas you actually eat when they are free! 🫓' },
  { label: 'AIUB Shoutout', color: '#38BDF8', dare: 'Send a 2027 "Happy New Year" voice note to your favorite CR/friend! 👑' },
  { label: 'Naga Challenge', color: '#EF4444', dare: 'Play the 10s Naga Game tab and beat 35 taps — share proof! 🌶️' },
  { label: 'Last Photo', color: '#8B5CF6', dare: 'Drop the 3rd photo in your gallery (if safe!) into the group chat! 📸' },
  { label: 'VIP Toast', color: '#F59E0B', dare: 'Give a dramatic 10-second speech thanking your friends for 2026! 🥂' },
];

const QUIZ_QUESTIONS = [
  {
    q: 'It is 10:55 PM on 31st Night Dhaka. What are you doing?',
    options: [
      { label: 'Fanning koyla like a pro chef 🔥', type: 'commander' },
      { label: 'Checking phone: "kobe ashbi bro?"', type: 'ghost' },
      { label: 'Queuing Hookah Bar on Bluetooth 🎶', type: 'dj' },
      { label: 'Standing right next to hot parathas 🍗', type: 'sniper' },
    ],
  },
  {
    q: 'Someone posts the total BBQ bill in the Messenger group:',
    options: [
      { label: 'Calculates per-person split in 3 seconds', type: 'commander' },
      { label: 'Suddenly has "bKash server down" 💀', type: 'ghost' },
      { label: 'Sends a funny sticker & changes the song', type: 'dj' },
      { label: 'Already eating leg piece #2 silently', type: 'sniper' },
    ],
  },
  {
    q: 'Clock strikes 12:00 AM — Happy New Year 2027!',
    options: [
      { label: 'Lights the biggest firework on the roof', type: 'commander' },
      { label: 'Watches from blanket & sends "Happy NY" text', type: 'ghost' },
      { label: 'Drops the bass at full 100% volume', type: 'dj' },
      { label: 'Grabs the last crispy chicken quarter!', type: 'sniper' },
    ],
  },
];

const QUIZ_RESULTS: Record<string, { title: string; bangla: string; desc: string; emoji: string }> = {
  commander: {
    title: 'Kuratoli Charcoal Commander',
    bangla: 'কয়লার সেনাপতি!',
    desc: 'Without you the BBQ stays raw and the night never starts. Pure rooftop leadership!',
    emoji: '🔥',
  },
  ghost: {
    title: 'The 11:59 PM bKash Ghost',
    bangla: 'চাঁদা বাকি লিজেন্ড!',
    desc: 'Master of disappearing when money is mentioned and reappearing exactly when food is served!',
    emoji: '💸',
  },
  dj: {
    title: 'The Hookah Bar DJ Boss',
    bangla: 'রুপটপ ডিজে বস!',
    desc: 'Controls the Aux cord, controls the party. You keep Dhaka dancing straight into 2027!',
    emoji: '🎧',
  },
  sniper: {
    title: 'The Free Paratha Sniper',
    bangla: 'পরোটা স্নাইপার!',
    desc: 'Zero drama, 100% precision. Always secures the biggest leg quarter & extra green chutney!',
    emoji: '🍗',
  },
};

const EXCUSES = [
  'Ammu, ami bashay-i achi—Dhaka’r shobai amar Wi-Fi te ashche! Dhua nai, noise nai.',
  'I told them it was a group study. Tonight’s topic is charcoal heat transfer.',
  'Outer world-e traffic jam & smog, tai virtual Dhaka rooftop-e safe ৳0 BBQ join korsi.',
  'Sir-er 31st night special project meeting chalteche, chicken na khaile mark katbe!',
  'Dost der sathe online fireworks dekhtesi—zero bKash chanda, 100% pure friendship!',
  'Basha theke ber hoite mana koreso tai phone-ei koylay batash dicchi. Happy 2027!',
  'AIUB portal check korte boschilam, ekhon dekhlam Kuratoli-r koyla live cholteche!',
  'Chanda dite jabo bole ber hoite chaisilam, pore dekhlam wallet-e khali bus ticket.',
  'Ammu chinta korish na, ami blanket-er niche boshe digital paratha kacchi!',
  '31st night-e rooftop er dust e allergy hoy, tai HQ E-BBQ te VIP pass nilam.',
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

function getSpiceRank(score: number): { title: string; bangla: string; emoji: string } {
  if (score >= 70) return { title: 'Dhaka Naga Legend', bangla: 'নাগা লিজেন্ড!', emoji: '👑' };
  if (score >= 52) return { title: 'Kuratoli Flame Master', bangla: 'ফুল ফায়ার!', emoji: '🔥' };
  if (score >= 36) return { title: 'Dhanmondi Foodie', bangla: 'ঝাল প্রো ম্যাক্স', emoji: '🌶️' };
  if (score >= 20) return { title: 'Mild Tandoori Fan', bangla: 'মাঝারি ঝাল', emoji: '🍗' };
  return { title: 'Cold Lassi Lover', bangla: 'লাচ্ছি দরকার!', emoji: '🥤' };
}

const CAPSULE_CATEGORIES: { id: TimeCapsuleData['category']; label: string; emoji: string }[] = [
  { id: 'academic', label: 'Academic Win', emoji: '🎓' },
  { id: 'career', label: 'Career Glow-Up', emoji: '🚀' },
  { id: 'trips', label: 'Squad Trips', emoji: '✈️' },
  { id: 'glowup', label: 'Glow-Up Mode', emoji: '💪' },
];

export function FunExtrasSection({
  defaultName,
  onGeneratePlateCard,
  onGenerateFortuneCard,
  onGenerateCapsuleCard,
}: FunExtrasSectionProps) {
  const [tab, setTab] = useState<ExtraTab>('fortune');

  // Dare Wheel state
  const [wheelDeg, setWheelDeg] = useState(0);
  const [wheelSpinning, setWheelSpinning] = useState(false);
  const [wheelWinner, setWheelWinner] = useState<(typeof DARE_WEDGES)[number] | null>(null);
  const [copiedDare, setCopiedDare] = useState(false);

  // Party Quiz state
  const [quizStep, setQuizStep] = useState(0);
  const [quizScores, setQuizScores] = useState<Record<string, number>>({});
  const [quizDone, setQuizDone] = useState<string | null>(null);
  const [copiedQuiz, setCopiedQuiz] = useState(false);

  // Plate state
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

  // Fortune state
  const [fortuneIdx, setFortuneIdx] = useState(0);
  const [fortuneCracked, setFortuneCracked] = useState(false);
  const [copiedFortune, setCopiedFortune] = useState(false);

  // Naga Challenge mini-game state
  const [nagaPhase, setNagaPhase] = useState<'idle' | 'playing' | 'done'>('idle');
  const [nagaScore, setNagaScore] = useState(0);
  const [nagaTimeLeft, setNagaTimeLeft] = useState(10.0);
  const [nagaBest, setNagaBest] = useState(0);
  const [nagaPops, setNagaPops] = useState<{ id: number; x: number; y: number }[]>([]);
  const [copiedNaga, setCopiedNaga] = useState(false);
  const nagaIntervalRef = useRef<number | null>(null);
  const nagaEndRef = useRef(0);

  // Chanda Calculator state
  const [chandaTotal, setChandaTotal] = useState(3200);
  const [chandaFriends, setChandaFriends] = useState(8);
  const [chandaBaki, setChandaBaki] = useState(2);
  const [copiedChanda, setCopiedChanda] = useState(false);

  // Time Capsule state
  const [capsuleName, setCapsuleName] = useState('');
  const [capsuleCat, setCapsuleCat] = useState<TimeCapsuleData['category']>('academic');
  const [capsulePledge, setCapsulePledge] = useState('');
  const [savedCapsule, setSavedCapsule] = useState<TimeCapsuleData | null>(null);

  // Excuse state
  const [excuseIdx, setExcuseIdx] = useState(0);
  const [copiedExcuse, setCopiedExcuse] = useState(false);

  useEffect(() => {
    try {
      const savedBest = Number(localStorage.getItem('dhaka_ebbg_naga_best') || '0');
      if (Number.isFinite(savedBest) && savedBest > 0) setNagaBest(savedBest);
      const rawCap = localStorage.getItem('dhaka_ebbg_capsule_2027');
      if (rawCap) {
        const parsed = JSON.parse(rawCap) as TimeCapsuleData;
        if (parsed?.pledge) setSavedCapsule(parsed);
      }
    } catch {
      // ignore
    }
    return () => {
      if (nagaIntervalRef.current) window.clearInterval(nagaIntervalRef.current);
    };
  }, []);

  const spinWheel = () => {
    if (wheelSpinning) return;
    setWheelSpinning(true);
    setWheelWinner(null);
    const winnerIdx = Math.floor(Math.random() * DARE_WEDGES.length);
    const wedgeAngle = 360 / DARE_WEDGES.length;
    const targetMod = 360 - (winnerIdx * wedgeAngle + wedgeAngle / 2);
    const nextDeg = wheelDeg + 360 * 5 + ((targetMod - (wheelDeg % 360) + 360) % 360);
    setWheelDeg(nextDeg);

    let tickCount = 0;
    const tickTimer = window.setInterval(() => {
      audioEngine.playWheelTick();
      tickCount += 1;
      if (tickCount >= 18) window.clearInterval(tickTimer);
    }, 150);

    window.setTimeout(() => {
      setWheelSpinning(false);
      setWheelWinner(DARE_WEDGES[winnerIdx]);
      audioEngine.playPassStamp();
    }, 3400);
  };

  const handleQuizPick = (type: string) => {
    audioEngine.playReactionPop();
    const updated = { ...quizScores, [type]: (quizScores[type] || 0) + 1 };
    setQuizScores(updated);
    if (quizStep + 1 < QUIZ_QUESTIONS.length) {
      setQuizStep(quizStep + 1);
    } else {
      const winner =
        Object.entries(updated).sort((a, b) => b[1] - a[1])[0]?.[0] || 'commander';
      setQuizDone(winner);
      audioEngine.playPassStamp();
    }
  };

  const startNagaGame = () => {
    if (nagaIntervalRef.current) window.clearInterval(nagaIntervalRef.current);
    setNagaScore(0);
    setNagaTimeLeft(10.0);
    setNagaPhase('playing');
    setCopiedNaga(false);
    nagaEndRef.current = Date.now() + 10000;
    audioEngine.playSoundboardSfx('dhol');

    nagaIntervalRef.current = window.setInterval(() => {
      const remaining = Math.max(0, (nagaEndRef.current - Date.now()) / 1000);
      setNagaTimeLeft(remaining);
      if (remaining <= 0) {
        if (nagaIntervalRef.current) window.clearInterval(nagaIntervalRef.current);
        nagaIntervalRef.current = null;
        setNagaPhase('done');
        audioEngine.playPassStamp();
      }
    }, 60);
  };

  const handleNagaTap = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (nagaPhase !== 'playing') return;
    const nextScore = nagaScore + 1;
    setNagaScore(nextScore);
    if (nextScore > nagaBest) {
      setNagaBest(nextScore);
      try {
        localStorage.setItem('dhaka_ebbg_naga_best', String(nextScore));
      } catch {
        // ignore
      }
    }
    if (nextScore % 5 === 0) audioEngine.playFlipSizzle();
    else audioEngine.playReactionPop();

    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    setNagaPops((prev) => [...prev.slice(-6), { id, x, y }]);
    setTimeout(() => setNagaPops((prev) => prev.filter((p) => p.id !== id)), 550);
  };

  const activeFortune = FORTUNES[fortuneIdx];
  const nagaRank = getSpiceRank(nagaScore);
  const payingCount = Math.max(1, chandaFriends - Math.min(chandaBaki, chandaFriends - 1));
  const fairShare = Math.ceil(chandaTotal / Math.max(1, chandaFriends));
  const actualShare = Math.ceil(chandaTotal / payingCount);
  const bakiPenalty = actualShare - fairShare;

  const chandaNoticeText = `📢 OFFICIAL 31ST NIGHT CHANDA NOTICE\nTotal BBQ Bill: ৳${chandaTotal.toLocaleString()}\nTotal Squad: ${chandaFriends} friends (${chandaBaki} baki)\nFair Share: ৳${fairShare} / person\nActual Share (paying friends): ৳${actualShare} / person${
    bakiPenalty > 0 ? ` (+৳${bakiPenalty} covering Baki legends 😂)` : ''
  }\nbKash না দিলে পরোটা নাই! — Dhaka E-BBQ 2027`;

  const copyText = async (txt: string, onDone: (v: boolean) => void) => {
    try {
      await navigator.clipboard.writeText(txt);
      onDone(true);
      setTimeout(() => onDone(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleSealCapsule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!capsulePledge.trim()) return;
    const data: TimeCapsuleData = {
      name: (capsuleName.trim() || defaultName || 'Dhaka Dreamer').slice(0, 28),
      category: capsuleCat,
      pledge: capsulePledge.trim().slice(0, 140),
      sealedAt: '31 DEC 2026',
    };
    setSavedCapsule(data);
    try {
      localStorage.setItem('dhaka_ebbg_capsule_2027', JSON.stringify(data));
    } catch {
      // ignore
    }
    audioEngine.playPassStamp();
    onGenerateCapsuleCard(data);
  };

  const TABS: { id: ExtraTab; label: string; icon: React.ReactNode; activeClass: string }[] = [
    { id: 'fortune', label: 'Fortune', icon: <Sparkles className="h-3.5 w-3.5" />, activeClass: 'bg-gold text-[#140E02]' },
    { id: 'wheel', label: 'Dare Wheel', icon: <Compass className="h-3.5 w-3.5" />, activeClass: 'bg-pink-400 text-[#1F0714]' },
    { id: 'quiz', label: 'Party Quiz', icon: <Brain className="h-3.5 w-3.5" />, activeClass: 'bg-cyan-300 text-[#041E24]' },
    { id: 'naga', label: 'Naga Game', icon: <Flame className="h-3.5 w-3.5" />, activeClass: 'bg-ember text-[#160B04]' },
    { id: 'chanda', label: 'Chanda', icon: <Calculator className="h-3.5 w-3.5" />, activeClass: 'bg-emerald-400 text-[#071A10]' },
    { id: 'capsule', label: 'Capsule', icon: <Hourglass className="h-3.5 w-3.5" />, activeClass: 'bg-gold text-[#140E02]' },
    { id: 'plate', label: 'Plate', icon: <Utensils className="h-3.5 w-3.5" />, activeClass: 'bg-ember text-[#160B04]' },
    { id: 'excuse', label: 'Excuses', icon: <ShieldAlert className="h-3.5 w-3.5" />, activeClass: 'bg-cream text-[#140E02]' },
  ];

  const quizArchetype = quizDone ? QUIZ_RESULTS[quizDone] || QUIZ_RESULTS.commander : null;

  return (
    <section
      id="extras"
      className="mx-auto max-w-[1260px] scroll-mt-24 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="studio-card p-5 sm:p-8">
        <div className="flex flex-col gap-4">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
              31st Night Arcade &amp; Viral Side Quests (8 Games)
            </span>
            <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-tight text-cream sm:text-4xl">
              Fortune, Dare Wheel, Quiz, Naga &amp; More
            </h2>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/14 bg-black/30 p-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition ${
                  tab === t.id ? `${t.activeClass} shadow-sm` : 'text-slateMuted hover:text-cream'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Tab: Spin the Dare Wheel */}
        {tab === 'wheel' && (
          <div className="mt-6 grid grid-cols-1 items-center gap-6 rounded-2xl border border-pink-400/30 bg-black/28 p-6 lg:grid-cols-12">
            <div className="flex flex-col items-center lg:col-span-6">
              <div className="relative h-64 w-64 sm:h-72 sm:w-72">
                {/* Pointer arrow */}
                <div className="absolute -top-3 left-1/2 z-20 h-0 w-0 -translate-x-1/2 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-gold drop-shadow-lg" />
                <svg
                  viewBox="0 0 240 240"
                  className="h-full w-full drop-shadow-[0_14px_30px_rgba(0,0,0,0.6)]"
                  style={{
                    transform: `rotate(${wheelDeg}deg)`,
                    transition: wheelSpinning
                      ? 'transform 3.4s cubic-bezier(0.14, 0.85, 0.22, 1)'
                      : 'none',
                  }}
                >
                  {DARE_WEDGES.map((w, i) => {
                    const a0 = (i * 45 - 90) * (Math.PI / 180);
                    const a1 = ((i + 1) * 45 - 90) * (Math.PI / 180);
                    const x0 = 120 + 112 * Math.cos(a0);
                    const y0 = 120 + 112 * Math.sin(a0);
                    const x1 = 120 + 112 * Math.cos(a1);
                    const y1 = 120 + 112 * Math.sin(a1);
                    const mid = (i * 45 + 22.5) - 90;
                    return (
                      <g key={w.label}>
                        <path
                          d={`M120,120 L${x0},${y0} A112,112 0 0,1 ${x1},${y1} Z`}
                          fill={w.color}
                          stroke="#0E1428"
                          strokeWidth="3"
                        />
                        <text
                          x="120"
                          y="120"
                          fill="#120E14"
                          fontSize="10"
                          fontWeight="900"
                          textAnchor="middle"
                          transform={`rotate(${mid} 120 120) translate(68 3)`}
                        >
                          {w.label}
                        </text>
                      </g>
                    );
                  })}
                  <circle cx="120" cy="120" r="22" fill="#0E1428" stroke="#FFCA62" strokeWidth="4" />
                  <text x="120" y="124" fill="#FFCA62" fontSize="9" fontWeight="900" textAnchor="middle">
                    2027
                  </text>
                </svg>
              </div>
              <button
                type="button"
                onClick={spinWheel}
                disabled={wheelSpinning}
                className="btn-3d-gold mt-5 inline-flex items-center gap-2 rounded-full px-7 py-3 text-xs font-black uppercase tracking-wider disabled:opacity-60"
              >
                <Compass className={`h-4 w-4 ${wheelSpinning ? 'animate-spin' : ''}`} />
                {wheelSpinning ? 'Spinning...' : 'Spin 31st Night Wheel!'}
              </button>
            </div>

            <div className="flex flex-col justify-center text-center lg:col-span-6 lg:text-left">
              <span className="font-bangla text-xs font-bold text-pink-300">
                ৩১স্ট নাইট ট্রুথ/ডেয়ার হুইল • Group Fun
              </span>
              {wheelWinner ? (
                <>
                  <h3 className="mt-2 font-display text-4xl font-black uppercase text-gold-light sm:text-5xl">
                    {wheelWinner.label}
                  </h3>
                  <p className="mt-3 rounded-2xl border border-pink-400/35 bg-black/40 p-4 text-base font-bold leading-relaxed text-cream">
                    &ldquo;{wheelWinner.dare}&rdquo;
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2.5 lg:justify-start">
                    <button
                      type="button"
                      onClick={() =>
                        void copyText(
                          `🎡 Dhaka E-BBQ 2027 Dare Wheel gave me [${wheelWinner.label}]: ${wheelWinner.dare}`,
                          setCopiedDare
                        )
                      }
                      className="btn-3d-ember inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-xs font-extrabold uppercase tracking-wide"
                    >
                      {copiedDare ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      {copiedDare ? 'Dare Copied!' : 'Copy Dare to Group'}
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <h3 className="mt-2 font-display text-4xl font-black uppercase text-cream sm:text-5xl">
                    Spin for a Hilarious Rooftop Dare!
                  </h3>
                  <p className="mt-2 text-sm text-slateMuted">
                    Challenge your friends tonight—Sing Hookah Bar, bKash Dare, Last Gallery Photo,
                    or AIUB Shoutout!
                  </p>
                </>
              )}
            </div>
          </div>
        )}

        {/* Tab: Party Personality Quiz */}
        {tab === 'quiz' && (
          <div className="mt-6 rounded-2xl border border-cyan-300/30 bg-black/28 p-6 text-center sm:p-8">
            <span className="font-bangla text-xs font-bold text-cyan-200">
              তুমি কোন টাইপের ৩১স্ট নাইট ফ্রেন্ড? • 3-Question Quiz
            </span>
            {!quizArchetype ? (
              <div className="mx-auto mt-4 max-w-xl">
                <span className="font-mono text-[11px] font-bold text-gold-light">
                  QUESTION {quizStep + 1} / {QUIZ_QUESTIONS.length}
                </span>
                <h3 className="mt-2 font-display text-3xl font-black uppercase text-cream sm:text-4xl">
                  {QUIZ_QUESTIONS[quizStep].q}
                </h3>
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {QUIZ_QUESTIONS[quizStep].options.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleQuizPick(opt.type)}
                      className="rounded-2xl border border-white/15 bg-black/35 px-4 py-3.5 text-sm font-bold text-cream transition hover:border-cyan-300 hover:bg-cyan-400/15 active:scale-95"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto mt-3 max-w-lg">
                <div className="text-6xl">{quizArchetype.emoji}</div>
                <span className="mt-2 block font-bangla text-sm font-bold text-cyan-200">
                  {quizArchetype.bangla}
                </span>
                <h3 className="font-display text-4xl font-black uppercase text-gold-light sm:text-5xl">
                  {quizArchetype.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-slateMuted">{quizArchetype.desc}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `🧠 My Dhaka E-BBQ 2027 Personality: ${quizArchetype.emoji} ${quizArchetype.title} (${quizArchetype.bangla})!`,
                        setCopiedQuiz
                      )
                    }
                    className="btn-3d-gold inline-flex items-center gap-1.5 rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wide"
                  >
                    {copiedQuiz ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copiedQuiz ? 'Copied!' : 'Copy Result'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizStep(0);
                      setQuizScores({});
                      setQuizDone(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/35 px-4 py-3 text-xs font-bold text-cream hover:border-cyan-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Retake Quiz
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: 2027 Fortune Story Card */}
        {tab === 'fortune' && (
          <div className="mt-6 rounded-2xl border border-gold/30 bg-black/25 p-6 text-center sm:p-8">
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
                  onClick={() => {
                    setFortuneCracked(true);
                    setFortuneIdx(
                      (prev) => (prev + 1 + Math.floor(Math.random() * (FORTUNES.length - 1))) % FORTUNES.length
                    );
                  }}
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
                <p className="mt-3 rounded-2xl border border-gold/25 bg-black/35 px-5 py-4 font-bangla text-lg font-bold leading-relaxed text-gold-light sm:text-xl">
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
                    onClick={() =>
                      setFortuneIdx(
                        (prev) => (prev + 1 + Math.floor(Math.random() * (FORTUNES.length - 1))) % FORTUNES.length
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-black/35 px-4 py-3 text-xs font-bold text-gold-light transition hover:bg-gold/15"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    Roll Again
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `My 2027 Dhaka E-BBQ Fortune (${activeFortune.luckScore}% Luck): "${activeFortune.banglaQuote}" — ${activeFortune.title}`,
                        setCopiedFortune
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/35 px-4 py-3 text-xs font-bold text-cream/85 transition hover:border-white/40"
                  >
                    {copiedFortune ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedFortune ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: 10s Naga Challenge */}
        {tab === 'naga' && (
          <div className="mt-6 rounded-2xl border border-ember/35 bg-black/28 p-6 text-center sm:p-8">
            <div className="mx-auto flex max-w-md items-center justify-between text-xs font-bold">
              <span className="font-bangla text-gold-light">১০ সেকেন্ড নাগা চ্যালেঞ্জ</span>
              <span className="tabular-nums rounded-full border border-gold/40 bg-gold/15 px-3 py-1 font-mono text-gold-light">
                BEST: {nagaBest}
              </span>
            </div>

            {nagaPhase === 'idle' && (
              <div className="mx-auto mt-4 max-w-lg">
                <div className="text-6xl">🌶️</div>
                <h3 className="mt-2 font-display text-4xl font-black uppercase text-cream sm:text-5xl">
                  10s Naga Spice Challenge
                </h3>
                <p className="mt-2 text-sm text-slateMuted">
                  Tap the sizzling BBQ drumstick as fast as humanly possible in 10 seconds to unlock
                  your Dhaka Spice Rank!
                </p>
                <button
                  type="button"
                  onClick={startNagaGame}
                  className="btn-3d-ember mt-6 inline-flex items-center gap-2 rounded-2xl px-8 py-4 text-sm font-black uppercase tracking-wider"
                >
                  <Flame className="h-4 w-4" />
                  Start 10s Challenge
                </button>
              </div>
            )}

            {nagaPhase === 'playing' && (
              <div className="mx-auto mt-4 max-w-md">
                <div className="flex items-center justify-between font-mono text-sm font-bold">
                  <span className="tabular-nums text-ember">⏱ {nagaTimeLeft.toFixed(1)}s</span>
                  <span className="tabular-nums text-2xl font-black text-gold-light">
                    {nagaScore} TAPS
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full bg-gradient-to-r from-ember to-gold transition-all duration-75"
                    style={{ width: `${(nagaTimeLeft / 10) * 100}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleNagaTap}
                  className="relative mx-auto mt-6 flex h-44 w-44 select-none flex-col items-center justify-center rounded-full border-4 border-ember/80 bg-gradient-to-br from-ember/40 via-[#4B1A12] to-gold/30 shadow-[0_0_50px_rgba(255,105,45,0.45)] transition active:scale-90 sm:h-48 sm:w-48"
                >
                  <span className="text-6xl">🍗</span>
                  <span className="mt-1 font-display text-xl font-black uppercase text-cream">
                    TAP FAST!
                  </span>
                  {nagaPops.map((p) => (
                    <span
                      key={p.id}
                      className="pointer-events-none absolute animate-spark-rise text-sm font-black text-gold-light"
                      style={{ left: p.x, top: p.y }}
                    >
                      +1🔥
                    </span>
                  ))}
                </button>
              </div>
            )}

            {nagaPhase === 'done' && (
              <div className="mx-auto mt-4 max-w-md">
                <div className="text-5xl">{nagaRank.emoji}</div>
                <span className="mt-2 block font-bangla text-sm font-bold text-gold">
                  {nagaRank.bangla}
                </span>
                <h3 className="font-display text-4xl font-black uppercase text-cream sm:text-5xl">
                  {nagaRank.title}
                </h3>
                <p className="mt-2 font-mono text-2xl font-black text-ember">
                  {nagaScore} Taps in 10s!
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={startNagaGame}
                    className="btn-3d-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wide"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Play Again
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        `🔥 I scored ${nagaScore} taps in the Dhaka E-BBQ 10s Naga Spice Challenge! Rank: ${nagaRank.emoji} ${nagaRank.title}. Beat my score tonight!`,
                        setCopiedNaga
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/35 px-4 py-3 text-xs font-bold text-cream hover:border-gold"
                  >
                    {copiedNaga ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5 text-gold" />}
                    {copiedNaga ? 'Score Copied!' : 'Copy Score'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab: Chanda Split */}
        {tab === 'chanda' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-6">
              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slateMuted">
                  <span>Total BBQ Bill (৳ BDT)</span>
                  <span className="font-mono text-base text-gold-light">
                    ৳{chandaTotal.toLocaleString()}
                  </span>
                </label>
                <input
                  type="range"
                  min={500}
                  max={15000}
                  step={100}
                  value={chandaTotal}
                  onChange={(e) => setChandaTotal(Number(e.target.value))}
                  className="w-full accent-[#FFCA62]"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slateMuted">
                  <span>Total Friends in Squad</span>
                  <span className="font-mono text-base text-cream">{chandaFriends}</span>
                </label>
                <input
                  type="range"
                  min={2}
                  max={25}
                  value={chandaFriends}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setChandaFriends(next);
                    if (chandaBaki >= next) setChandaBaki(next - 1);
                  }}
                  className="w-full accent-[#FF692D]"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slateMuted">
                  <span>&ldquo;Chanda Baki&rdquo; Friends 😂</span>
                  <span className="font-mono text-base text-ember">{chandaBaki}</span>
                </label>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, chandaFriends - 1)}
                  value={chandaBaki}
                  onChange={(e) => setChandaBaki(Number(e.target.value))}
                  className="w-full accent-[#EF4444]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="rounded-2xl border border-white/12 bg-black/30 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-slateMuted">
                    Fair Share
                  </span>
                  <div className="mt-1 tabular-nums font-display text-3xl font-black text-cream">
                    ৳{fairShare}
                  </div>
                </div>
                <div className="rounded-2xl border border-ember/45 bg-ember/15 p-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gold-light">
                    Real Share ({payingCount} paying)
                  </span>
                  <div className="mt-1 tabular-nums font-display text-3xl font-black text-gold-light">
                    ৳{actualShare}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-emerald-400/30 bg-black/32 p-5 lg:col-span-6">
              <div>
                <span className="font-bangla text-xs font-bold text-emerald-300">
                  অফিসিয়াল ৩১স্ট নাইট চাঁদা নোটিশ (Copy to Messenger!)
                </span>
                <pre className="mt-3 whitespace-pre-wrap rounded-xl border border-white/10 bg-black/40 p-4 font-sans text-sm leading-relaxed text-cream">
                  {chandaNoticeText}
                </pre>
              </div>
              <button
                type="button"
                onClick={() => void copyText(chandaNoticeText, setCopiedChanda)}
                className="btn-3d-gold mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-xs font-extrabold uppercase tracking-wide"
              >
                {copiedChanda ? (
                  <>
                    <Check className="h-4 w-4" />
                    Notice Copied for Group Chat!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Chanda Notice
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Tab: Time Capsule */}
        {tab === 'capsule' && (
          <form onSubmit={handleSealCapsule} className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <div>
                <span className="font-bangla text-xs font-bold text-gold">
                  ২০২৭ টাইম ক্যাপসুল • Seal a promise tonight, open next 31st Night!
                </span>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {CAPSULE_CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCapsuleCat(c.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                        capsuleCat === c.id
                          ? 'border-gold bg-gold text-[#140E02]'
                          : 'border-white/14 bg-black/30 text-cream/85 hover:border-gold/50'
                      }`}
                    >
                      <span>{c.emoji}</span>
                      <span>{c.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                value={capsuleName}
                onChange={(e) => setCapsuleName(e.target.value)}
                placeholder={defaultName || 'Your Name'}
                maxLength={28}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />

              <textarea
                rows={3}
                value={capsulePledge}
                onChange={(e) => setCapsulePledge(e.target.value)}
                placeholder="Write your secret 2027 goal or promise in Bangla or English..."
                maxLength={140}
                required
                className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 font-bangla text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />

              <button
                type="submit"
                className="btn-3d-gold inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-extrabold uppercase tracking-wide"
              >
                <Lock className="h-4 w-4" />
                Seal &amp; Download 2027 Certificate PNG
              </button>
            </div>

            <div className="flex flex-col justify-center rounded-2xl border border-gold/35 bg-black/30 p-6 text-center lg:col-span-5">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-ember/60 bg-ember/20 text-3xl">
                ⏳
              </div>
              {savedCapsule ? (
                <>
                  <span className="mt-3 font-mono text-[11px] font-bold text-emerald-300">
                    ✓ SEALED ON {savedCapsule.sealedAt}
                  </span>
                  <p className="mt-2 font-bangla text-sm font-semibold text-gold-light">
                    &ldquo;{savedCapsule.pledge}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => onGenerateCapsuleCard(savedCapsule)}
                    className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-gold/45 bg-gold/15 px-4 py-2 text-xs font-bold text-gold-light hover:bg-gold/25"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Re-open PNG Certificate
                  </button>
                </>
              ) : (
                <>
                  <h4 className="mt-3 font-display text-2xl font-black uppercase text-cream">
                    Wax-Sealed Until 2027
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slateMuted">
                    Save your official 31 Dec 2026 pledge card to your phone gallery and look back
                    next New Year&apos;s Eve!
                  </p>
                </>
              )}
            </div>
          </form>
        )}

        {/* Tab: BBQ Plate */}
        {tab === 'plate' && (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="overflow-hidden rounded-2xl border border-white/12 bg-black/30 lg:col-span-5">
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
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-cream placeholder:text-slateMuted/60 focus:border-ember focus:outline-none"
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
                          : 'border-white/14 bg-black/30 text-cream'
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
                        ? 'border-ember bg-ember/25 text-cream'
                        : 'border-white/12 bg-black/30 text-slateMuted hover:text-cream'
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

        {/* Tab: Excuses */}
        {tab === 'excuse' && (
          <div className="mt-6 rounded-2xl border border-white/12 bg-black/28 p-6 text-center sm:p-10">
            <span className="text-xs font-bold uppercase tracking-[0.16em] text-gold">
              Parents Said No? Try This on the Group Chat
            </span>
            <p className="mx-auto mt-4 max-w-2xl font-bangla text-xl font-semibold leading-relaxed text-cream sm:text-2xl">
              &ldquo;{EXCUSES[excuseIdx]}&rdquo;
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() =>
                  setExcuseIdx(
                    (prev) => (prev + 1 + Math.floor(Math.random() * (EXCUSES.length - 1))) % EXCUSES.length
                  )
                }
                className="btn-3d-gold inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold uppercase tracking-wide"
              >
                <Shuffle className="h-4 w-4" />
                New excuse
              </button>
              <button
                type="button"
                onClick={() => void copyText(EXCUSES[excuseIdx], setCopiedExcuse)}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/35 px-5 py-3 text-xs font-bold text-cream transition hover:border-gold"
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
