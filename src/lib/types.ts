export type PartyRole =
  | 'Grill Master'
  | 'Batash Dibo'
  | 'Only Here to Eat'
  | 'Rooftop DJ'
  | 'Chanda Baki'
  | 'Vibe Coordinator';

export type PassTier = 'standard' | 'aiub-vip';

export type PassFormat = 'ticket' | 'story';

export type BbqStageId =
  | 'marinating'
  | 'grilling'
  | 'glazing'
  | 'fireworks'
  | 'plating'
  | 'served';

export type TimeDropId =
  | 'dj-deck'
  | 'naga-glaze'
  | 'sky-lanterns'
  | 'legend-seal'
  | 'dinner-receipt';

export type ReactionKey = 'fire' | 'chicken' | 'boom' | 'vibe' | 'drinks';

export type ReactionCounts = Record<ReactionKey, number>;

export type DjMood = 'festive' | 'lofi' | 'dhol' | 'sizzle';

export type RooftopThemeId = 'twilight' | 'aiub-gold' | 'hatirjheel-neon' | 'charcoal-bonfire';

export interface RooftopThemeMeta {
  id: RooftopThemeId;
  name: string;
  banglaLabel: string;
  swatch: string;
}

export const ROOFTOP_THEMES: RooftopThemeMeta[] = [
  {
    id: 'twilight',
    name: 'Dhaka Twilight',
    banglaLabel: 'ঢাকা সন্ধ্যা',
    swatch: 'linear-gradient(135deg, #2B4C9E 0%, #FF692D 65%, #FFCA62 100%)',
  },
  {
    id: 'aiub-gold',
    name: 'AIUB Royal Gold',
    banglaLabel: 'রয়্যাল গোল্ড',
    swatch: 'linear-gradient(135deg, #261C12 0%, #D4A24C 55%, #FFF0B5 100%)',
  },
  {
    id: 'hatirjheel-neon',
    name: 'Hatirjheel Neon',
    banglaLabel: 'হাতিরঝিল নিয়ন',
    swatch: 'linear-gradient(135deg, #0E7490 0%, #22D3EE 45%, #FB7185 100%)',
  },
  {
    id: 'charcoal-bonfire',
    name: 'Charcoal Bonfire',
    banglaLabel: 'কয়লা ফায়ার',
    swatch: 'linear-gradient(135deg, #4C1D1B 0%, #DC2626 52%, #FFB347 100%)',
  },
];

export interface PollOption {
  id: string;
  label: string;
  emoji: string;
}

export interface PollQuestion {
  id: string;
  shortLabel: string;
  question: string;
  banglaSub: string;
  options: PollOption[];
}

export const POLL_QUESTIONS: PollQuestion[] = [
  {
    id: 'feast',
    shortLabel: 'Feast',
    question: 'Best 31st Night Dhaka Feast?',
    banglaSub: '৩১স্ট নাইটের সেরা খাবার কোনটা?',
    options: [
      { id: 'bbq', label: 'BBQ Chicken + Paratha', emoji: '🍗' },
      { id: 'kacchi', label: 'Old Dhaka Kacchi', emoji: '🍚' },
      { id: 'tehari', label: 'Beef Tehari', emoji: '🥘' },
      { id: 'cha', label: 'Chhad-e Cha + Singara', emoji: '☕' },
    ],
  },
  {
    id: 'chanda',
    shortLabel: 'Chanda',
    question: "Who always says 'bKash server down' for Chanda?",
    banglaSub: 'চাঁদা দেওয়ার সময় কে গায়েব হয়?',
    options: [
      { id: 'rich', label: 'The Rich Friend', emoji: '🤑' },
      { id: 'cr', label: 'Class Rep (CR)', emoji: '🎓' },
      { id: 'me', label: 'Me Honestly', emoji: '😂' },
      { id: 'group', label: 'Whole Messenger Group', emoji: '💀' },
    ],
  },
  {
    id: 'spot',
    shortLabel: 'Spot',
    question: "Ultimate Tonight's 31st Night Spot?",
    banglaSub: 'আজকে রাতের বেস্ট আড্ডার স্পট?',
    options: [
      { id: 'aiub', label: 'AIUB Kuratoli Squad', emoji: '👑' },
      { id: 'rooftop', label: 'Dhanmondi / Uttara Chhad', emoji: '🏙️' },
      { id: 'hatirjheel', label: 'Hatirjheel Night Cruise', emoji: '🌉' },
      { id: 'blanket', label: 'Blanket + E-BBQ Online', emoji: '🛋️' },
    ],
  },
];

export interface PollsResponse {
  votes: Record<string, Record<string, number>>;
  myVotes: Record<string, string>;
  totalVotes: Record<string, number>;
}

export type GiftTreatItemId = 'leg' | 'wings' | 'paratha' | 'drink' | 'royal';

export interface GiftTreatItemMeta {
  id: GiftTreatItemId;
  label: string;
  banglaLabel: string;
  emoji: string;
  tagline: string;
}

export const GIFT_TREAT_ITEMS: GiftTreatItemMeta[] = [
  {
    id: 'leg',
    label: 'Full BBQ Leg Quarter',
    banglaLabel: 'ফুল বারবিকিউ লেগ',
    emoji: '🍗',
    tagline: 'Charcoal-smoked & glazed fresh off the koyla',
  },
  {
    id: 'wings',
    label: 'Naga Spicy Wings',
    banglaLabel: 'নাগা স্পাইসি উইংস',
    emoji: '🌶️',
    tagline: 'Extra Dhaka heat — keep cold water ready',
  },
  {
    id: 'paratha',
    label: '2× Hot Paratha + Chutney',
    banglaLabel: 'গরম পরোটা + চাটনি',
    emoji: '🫓',
    tagline: 'Flaky layers straight off the rooftop tawa',
  },
  {
    id: 'drink',
    label: 'Chilled Mojo / Cola',
    banglaLabel: 'ঠান্ডা কোল্ড ড্রিংক',
    emoji: '🥤',
    tagline: 'Ice-cold refresher to survive midnight spice',
  },
  {
    id: 'royal',
    label: 'AIUB VIP Feast Box',
    banglaLabel: 'ভিআইপি ফিস্ট বক্স',
    emoji: '👑',
    tagline: 'Leg quarter, 2× paratha, naga glaze & drink',
  },
];

export interface GiftTreatData {
  from: string;
  to: string;
  itemId: GiftTreatItemId;
  itemLabel: string;
  itemEmoji: string;
  note: string;
}

export interface TimeCapsuleData {
  name: string;
  category: 'academic' | 'career' | 'trips' | 'glowup';
  pledge: string;
  sealedAt: string;
}

export type WishColor = 'gold' | 'ember' | 'cyan' | 'rose';

export interface RooftopWish {
  id: string;
  name: string;
  message: string;
  color: WishColor;
  tag: string;
  likes: number;
  createdAt: string;
}

export interface SongDedication {
  id: string;
  from: string;
  to: string;
  songTitle: string;
  note: string;
  createdAt: string;
}

export type SelfieFrameStyle = 'dhaka-ember' | 'aiub-gold' | 'hatirjheel-neon';

export interface SelfieFrameConfig {
  style: SelfieFrameStyle;
  caption: string;
  name: string;
  sticker: string;
  photoDataUrl?: string;
}

export interface FortuneResult {
  id: string;
  title: string;
  banglaQuote: string;
  englishNote: string;
  luckScore: number;
  luckyCombo: string;
  powerRole: string;
}

export interface GuestEntry {
  id: string;
  passCode: string;
  tier: PassTier;
  name: string;
  location: string;
  department?: string;
  role: PartyRole;
  shoutout: string;
  cheers: number;
  joinedAt: string;
  isAiubStudent?: boolean;
  isLive?: boolean;
}

export interface GuestsResponse {
  guests: GuestEntry[];
  totalCount: number;
  vipCount: number;
  nextVipCode: string;
  nextStandardCode: string;
  myPass?: GuestEntry | null;
  storageMode: 'cloud' | 'kv' | 'local';
  serverNowUtc: string;
}

export interface LanternWish {
  id: string;
  name: string;
  wish: string;
  createdAt: string;
  color: 'amber' | 'ember' | 'gold';
}

export interface PlateConfig {
  glaze: 'Tandoori Classic' | 'Naga Fire' | 'Honey Garlic Butter';
  parathaCount: 1 | 2 | 3;
  chutney: boolean;
  salad: boolean;
  lime: boolean;
  coldDrink: boolean;
  spiceLevel: 1 | 2 | 3 | 4 | 5;
}

export const PARTY_ROLES: { id: PartyRole; tag: string; emoji: string }[] = [
  { id: 'Grill Master', tag: 'Runs the koyla', emoji: '🔥' },
  { id: 'Batash Dibo', tag: 'Hat-pakha hero', emoji: '🌀' },
  { id: 'Only Here to Eat', tag: 'Plate first, talk later', emoji: '🍗' },
  { id: 'Rooftop DJ', tag: 'Controls the vibe', emoji: '🎧' },
  { id: 'Chanda Baki', tag: 'bKash tomorrow bro', emoji: '💸' },
  { id: 'Vibe Coordinator', tag: 'Selfies & lights', emoji: '✨' },
];

export const REACTION_META: { key: ReactionKey; emoji: string; label: string }[] = [
  { key: 'fire', emoji: '🔥', label: 'Fire' },
  { key: 'chicken', emoji: '🍗', label: 'Chicken' },
  { key: 'boom', emoji: '🎆', label: 'Boom' },
  { key: 'vibe', emoji: '🎸', label: 'Vibe' },
  { key: 'drinks', emoji: '🧊', label: 'Drinks' },
];

export const DEFAULT_REACTIONS: ReactionCounts = {
  fire: 142,
  chicken: 98,
  boom: 116,
  vibe: 84,
  drinks: 67,
};

export const DEFAULT_BATASH_COUNT = 1248;

export const DEFAULT_POLL_VOTES: Record<string, Record<string, number>> = {
  feast: { bbq: 84, kacchi: 46, tehari: 29, cha: 31 },
  chanda: { rich: 52, cr: 34, me: 28, group: 67 },
  spot: { aiub: 63, rooftop: 54, hatirjheel: 31, blanket: 42 },
};
