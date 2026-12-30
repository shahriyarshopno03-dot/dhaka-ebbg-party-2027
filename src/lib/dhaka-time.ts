import type { BbqStageId, TimeDropId } from './types';

export const DHAKA_TZ = 'Asia/Dhaka';

// Authoritative Dhaka Time (UTC+6) milestones for 31 Dec 2026 - 1 Jan 2027
export const GRILL_START_MS = Date.parse('2026-12-31T23:00:00+06:00');
export const GLAZE_START_MS = Date.parse('2026-12-31T23:30:00+06:00');
export const MIDNIGHT_2027_MS = Date.parse('2027-01-01T00:00:00+06:00');
export const PLATING_START_MS = Date.parse('2027-01-01T00:10:00+06:00');
export const DINNER_SERVED_MS = Date.parse('2027-01-01T00:20:00+06:00');

export interface CountdownParts {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  totalMs: number;
  isPast: boolean;
}

export interface ScheduleMilestone {
  id: BbqStageId;
  timeLabel: string;
  title: string;
  banglaLabel: string;
  description: string;
  timestampMs: number;
  image: string;
}

export interface TimeDropMeta {
  id: TimeDropId;
  unlockMs: number;
  timeLabel: string;
  title: string;
  banglaTitle: string;
  teaser: string;
  unlockedSubtitle: string;
}

export const SCHEDULE_MILESTONES: ScheduleMilestone[] = [
  {
    id: 'marinating',
    timeLabel: 'Before 11:00 PM',
    title: 'Marinating the chicken',
    banglaLabel: 'মসলায় মেরিনেশন চলছে',
    description: 'Tandoori masala, yogurt, crushed garlic, lemon, and green chili soaking deep.',
    timestampMs: 0,
    image: '/images/stage-marinating.png',
  },
  {
    id: 'grilling',
    timeLabel: '11:00 PM',
    title: 'Entry closes & grilling begins',
    banglaLabel: 'কয়লায় আগুন লাগলো!',
    description: 'The Dhaka rooftop charcoal pit roars alive. Tongs out, hat-pakha spinning.',
    timestampMs: GRILL_START_MS,
    image: '/images/stage-grilling.png',
  },
  {
    id: 'glazing',
    timeLabel: '11:30 PM',
    title: 'Brushing on the glaze',
    banglaLabel: 'নাগা-বাটার গ্লেজ ব্রাশ',
    description: 'Smoky butter, honey, and fiery Dhaka naga-chili glaze caramelized over live embers.',
    timestampMs: GLAZE_START_MS,
    image: '/images/stage-glazing.png',
  },
  {
    id: 'fireworks',
    timeLabel: '12:00 AM',
    title: 'New Year 2027 fireworks',
    banglaLabel: 'হ্যাপি নিউ ইয়ার ২০২৭!',
    description: 'Midnight sky lights up across Dhaka as golden shells and sky lanterns take flight.',
    timestampMs: MIDNIGHT_2027_MS,
    image: '/images/hero-chef.png',
  },
  {
    id: 'plating',
    timeLabel: '12:10 AM',
    title: 'Plating begins',
    banglaLabel: 'প্লেটিং শুরু হয়েছে',
    description: 'Hot flaky parathas stacked, green mint chutney poured, lime wedges squeezed.',
    timestampMs: PLATING_START_MS,
    image: '/images/stage-served.png',
  },
  {
    id: 'served',
    timeLabel: '12:20 AM',
    title: 'BBQ chicken & paratha served',
    banglaLabel: 'গরম গরম সার্ভড!',
    description: 'Official virtual rooftop dinner served hot. Grab your plate card and celebrate 2027.',
    timestampMs: DINNER_SERVED_MS,
    image: '/images/stage-served.png',
  },
];

export const BBQ_PROCESS_STAGES = [
  {
    step: '01',
    time: 'Before 11:00 PM',
    title: 'Marinating the chicken',
    subtitle: 'Full spice bath with ginger, garlic, lime & Kashmiri chili.',
    image: '/images/stage-marinating.png',
  },
  {
    step: '02',
    time: '11:00 PM',
    title: 'On the grill',
    subtitle: 'Charcoal hits peak heat as chicken quarters sear & smoke.',
    image: '/images/stage-grilling.png',
  },
  {
    step: '03',
    time: '11:30 PM',
    title: 'Brushing on the glaze',
    subtitle: 'Fiery butter-naga glaze brushed on for that glossy rooftop char.',
    image: '/images/stage-glazing.png',
  },
  {
    step: '04',
    time: '12:20 AM',
    title: 'BBQ chicken & paratha served',
    subtitle: 'Served with golden paratha, green chutney, salad & chilled cola.',
    image: '/images/stage-served.png',
  },
];

export const TIME_DROPS: TimeDropMeta[] = [
  {
    id: 'dj-deck',
    unlockMs: GRILL_START_MS,
    timeLabel: '11:00 PM',
    title: 'Rooftop DJ Soundboard',
    banglaTitle: 'ছাদের ডিজে মোড',
    teaser: 'Sealed live soundboard unlocks the second grilling begins at 11:00 PM.',
    unlockedSubtitle: 'Drop live rooftop beats, dhol rolls, and airhorns over the grill.',
  },
  {
    id: 'naga-glaze',
    unlockMs: GLAZE_START_MS,
    timeLabel: '11:30 PM',
    title: 'Secret Naga-Butter Glaze',
    banglaTitle: 'সিক্রেট নাগা মশলা রেসিপি',
    teaser: 'A spicy Dhaka midnight recipe & roast badge unlocks at 11:30 PM.',
    unlockedSubtitle: 'Our rooftop signature glaze formula is live—tap to toast the crew.',
  },
  {
    id: 'sky-lanterns',
    unlockMs: MIDNIGHT_2027_MS,
    timeLabel: '12:00 AM',
    title: '2027 Sky Lantern Release',
    banglaTitle: '২০২৭ ফানুশ ওড়ান',
    teaser: 'Launch your named glowing fanush wish into the Dhaka sky at midnight.',
    unlockedSubtitle: 'It is officially 2027 in Dhaka! Write your wish and float a golden lantern.',
  },
  {
    id: 'legend-seal',
    unlockMs: PLATING_START_MS,
    timeLabel: '12:10 AM',
    title: 'Midnight Survivor Seal',
    banglaTitle: 'রাত ১২টার লেজেন্ড স্ট্যাম্প',
    teaser: 'Exclusive stamp for everyone who stayed awake through the countdown.',
    unlockedSubtitle: 'Verified legend badge: survived 2026 and made it to plating time!',
  },
  {
    id: 'dinner-receipt',
    unlockMs: DINNER_SERVED_MS,
    timeLabel: '12:20 AM',
    title: 'Hot Dinner Served Receipt',
    banglaTitle: 'ডিনার সার্ভড রিসিপ্ট',
    teaser: 'Official ৳0 BBQ chicken & paratha serving card reveals at 12:20 AM.',
    unlockedSubtitle: 'Dinner is hot off the grill! Download your official ৳0 feast card now.',
  },
];

export function getCountdown(targetMs: number, nowMs: number): CountdownParts {
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return {
      days: '00',
      hours: '00',
      minutes: '00',
      seconds: '00',
      totalMs: 0,
      isPast: true,
    };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    days: pad(days),
    hours: pad(hours),
    minutes: pad(minutes),
    seconds: pad(seconds),
    totalMs: diff,
    isPast: false,
  };
}

export function formatShortCountdown(parts: CountdownParts): string {
  if (parts.isPast) return 'UNLOCKED';
  if (Number(parts.days) > 0) {
    return `${parts.days}d ${parts.hours}h ${parts.minutes}m ${parts.seconds}s`;
  }
  return `${parts.hours}h ${parts.minutes}m ${parts.seconds}s`;
}

export function getActiveStage(nowMs: number): ScheduleMilestone {
  if (nowMs >= DINNER_SERVED_MS) return SCHEDULE_MILESTONES[5];
  if (nowMs >= PLATING_START_MS) return SCHEDULE_MILESTONES[4];
  if (nowMs >= MIDNIGHT_2027_MS) return SCHEDULE_MILESTONES[3];
  if (nowMs >= GLAZE_START_MS) return SCHEDULE_MILESTONES[2];
  if (nowMs >= GRILL_START_MS) return SCHEDULE_MILESTONES[1];
  return SCHEDULE_MILESTONES[0];
}

export function formatDhakaClock(nowMs: number): string {
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: DHAKA_TZ,
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(new Date(nowMs));
  } catch {
    return new Date(nowMs).toUTCString();
  }
}

export function parseDemoOffsetMs(demoTimeParam: string | null | undefined): number {
  if (!demoTimeParam) return 0;
  const parsed = Date.parse(demoTimeParam);
  if (Number.isNaN(parsed)) return 0;
  return parsed - Date.now();
}
