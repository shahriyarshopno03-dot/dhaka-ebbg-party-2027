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

export type RooftopThemeId =
  | 'twilight'
  | 'aiub-gold'
  | 'hatirjheel-neon'
  | 'charcoal-bonfire'
  | 'midnight-carnival';

export type PartyRoomId = 'rooftop' | 'call-chat' | 'feast' | 'music' | 'arcade';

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
  {
    id: 'midnight-carnival',
    name: 'Midnight Carnival',
    banglaLabel: 'মিডনাইট কার্নিভাল',
    swatch: 'linear-gradient(135deg, #311068 0%, #EC4899 52%, #22D3EE 100%)',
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

export type LetterCardTheme = 'royal-ivory' | 'midnight-gold' | 'dhaka-ember' | 'rose-moonlight';

export interface LetterCardData {
  mode: 'letter' | 'wishlist';
  theme: LetterCardTheme;
  body: string;
  wishes: string[];
  signature: string;
  dateLabel?: string;
  isVip?: boolean;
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

// ---- LIVE ROOFTOP CHAT & 24 STICKERS ----
export type ChatStickerId =
  | 'leg-piece'
  | 'koyla-lal'
  | 'chanda-baki'
  | 'aiub-vip'
  | 'happy-2027'
  | 'hookah-bar'
  | 'hot-paratha'
  | 'bomb-futao'
  | 'pet-full'
  | 'ammu-call'
  | 'dhaka-king'
  | 'bhalo-thako'
  | 'coke-studio'
  | 'chhad-adda'
  | 'fire-falls'
  | 'kacchi-koi'
  | 'selfie-time'
  | 'dj-bass'
  | 'best-squad'
  | 'zero-backlog'
  | 'chilled-mojo'
  | 'naga-alert'
  | 'cheers-2027'
  | 'shobai-asho';

export type ChatReactKey = 'fire' | 'laugh' | 'heart' | 'chicken' | 'boom';
export type ChatStickerCategory = 'party' | 'bbq' | 'adda' | 'vip';

export interface ChatStickerMeta {
  id: ChatStickerId;
  category: ChatStickerCategory;
  emoji: string;
  title: string;
  bangla: string;
  gradient: string;
}

export const CHAT_STICKERS: ChatStickerMeta[] = [
  { id: 'happy-2027', category: 'vip', emoji: '🎆', title: 'Happy 2027!', bangla: 'শুভ নববর্ষ ২০২৭!', gradient: 'linear-gradient(135deg, #1D4ED8 0%, #7C3AED 55%, #EC4899 100%)' },
  { id: 'bomb-futao', category: 'party', emoji: '💣', title: 'Bomb Futao!', bangla: 'চকলেট বোম ফুটাও!', gradient: 'linear-gradient(135deg, #991B1B 0%, #EA580C 100%)' },
  { id: 'fire-falls', category: 'party', emoji: '✨', title: 'Fire Falls!', bangla: 'গোল্ডেন ঝর্ণা চালু!', gradient: 'linear-gradient(135deg, #B45309 0%, #F59E0B 55%, #FEF08A 100%)' },
  { id: 'dhaka-king', category: 'vip', emoji: '🇧🇩', title: 'Dhaka 31st Night', bangla: 'ছাদের রাজা আমরা!', gradient: 'linear-gradient(135deg, #047857 0%, #DC2626 100%)' },
  { id: 'cheers-2027', category: 'party', emoji: '🥂', title: 'Cheers 2027!', bangla: 'নতুন বছরের চিয়ার্স!', gradient: 'linear-gradient(135deg, #CA8A04 0%, #F59E0B 100%)' },
  { id: 'hookah-bar', category: 'party', emoji: '🎶', title: 'Hookah Bar ON', bangla: 'ফুল ভলিউম চালাও!', gradient: 'linear-gradient(135deg, #6D28D9 0%, #DB2777 100%)' },
  { id: 'coke-studio', category: 'party', emoji: '🎸', title: 'Coke Studio Vibe', bangla: 'কোক স্টুডিও মুড!', gradient: 'linear-gradient(135deg, #9F1239 0%, #E11D48 55%, #4C0519 100%)' },
  { id: 'dj-bass', category: 'party', emoji: '🎧', title: 'DJ Bass Drop', bangla: 'ছাদ কাঁপছে ভাই!', gradient: 'linear-gradient(135deg, #0E7490 0%, #6366F1 100%)' },
  { id: 'leg-piece', category: 'bbq', emoji: '🍗', title: 'Leg Piece De!', bangla: 'বড় লেগ পিসটা আমার!', gradient: 'linear-gradient(135deg, #FF692D 0%, #B45309 100%)' },
  { id: 'koyla-lal', category: 'bbq', emoji: '🔥', title: 'Koyla Full Lal', bangla: 'বাতাস দাও মামা!', gradient: 'linear-gradient(135deg, #DC2626 0%, #F59E0B 100%)' },
  { id: 'hot-paratha', category: 'bbq', emoji: '🫓', title: 'Gorom Paratha', bangla: '২টা পরোটা + চাটনি দে!', gradient: 'linear-gradient(135deg, #D97706 0%, #F59E0B 100%)' },
  { id: 'naga-alert', category: 'bbq', emoji: '🌶️', title: 'Naga Fire Alert', bangla: 'উফফ সেইরকম ঝাল!', gradient: 'linear-gradient(135deg, #B91C1C 0%, #EF4444 100%)' },
  { id: 'kacchi-koi', category: 'bbq', emoji: '🍽️', title: 'Khabar Served!', bangla: 'প্লেট নিয়ে লাইনে দাঁড়াও!', gradient: 'linear-gradient(135deg, #EA580C 0%, #CA8A04 100%)' },
  { id: 'chilled-mojo', category: 'bbq', emoji: '🥤', title: 'Cold Drink De', bangla: 'একদম বরফ ঠান্ডা!', gradient: 'linear-gradient(135deg, #0284C7 0%, #0EA5E9 100%)' },
  { id: 'pet-full', category: 'bbq', emoji: '😋', title: 'Pet Full!', bangla: 'একদম ১০০% স্যাটিসফায়েড!', gradient: 'linear-gradient(135deg, #0284C7 0%, #10B981 100%)' },
  { id: 'chanda-baki', category: 'adda', emoji: '💸', title: 'Chanda Baki!', bangla: 'বিকাশ সার্ভার ডাউন ভাই 😂', gradient: 'linear-gradient(135deg, #059669 0%, #0D9488 100%)' },
  { id: 'ammu-call', category: 'adda', emoji: '📵', title: 'Ammu Calling!', bangla: 'বাড়ি থেকে কল আসছে ভাই!', gradient: 'linear-gradient(135deg, #BE123C 0%, #9333EA 100%)' },
  { id: 'chhad-adda', category: 'adda', emoji: '🎙️', title: 'Voice Call Adda', bangla: 'কলে জয়েন দাও সবাই!', gradient: 'linear-gradient(135deg, #047857 0%, #10B981 100%)' },
  { id: 'shobai-asho', category: 'adda', emoji: '👋', title: 'Shobai Chole Asho', bangla: 'আড্ডা জমে গেছে!', gradient: 'linear-gradient(135deg, #2563EB 0%, #38BDF8 100%)' },
  { id: 'selfie-time', category: 'adda', emoji: '📸', title: 'Selfie Time!', bangla: 'গ্রুপ ছবি তুলে রাখো!', gradient: 'linear-gradient(135deg, #7E22CE 0%, #EC4899 100%)' },
  { id: 'aiub-vip', category: 'vip', emoji: '👑', title: 'AIUB VIP Squad', bangla: 'কুরাতোলি রয়্যাল এন্ট্রি!', gradient: 'linear-gradient(135deg, #B45309 0%, #FCD34D 60%, #92400E 100%)' },
  { id: 'bhalo-thako', category: 'vip', emoji: '🫶', title: '2027 Best Year', bangla: 'ইনশাআল্লাহ সেরা হবে!', gradient: 'linear-gradient(135deg, #7C3AED 0%, #F59E0B 100%)' },
  { id: 'best-squad', category: 'vip', emoji: '🏆', title: 'Best Squad Ever', bangla: 'বন্ধুত্ব চিরকাল থাকুক!', gradient: 'linear-gradient(135deg, #0F766E 0%, #EAB308 100%)' },
  { id: 'zero-backlog', category: 'vip', emoji: '🎓', title: 'Zero Backlog 2027', bangla: 'সিজিপিএ ৪.০০ দোয়া!', gradient: 'linear-gradient(135deg, #1E3A8A 0%, #2563EB 60%, #F59E0B 100%)' },
];

// ---- LIVE WEBRTC VOICE CALL ----
export interface CallPeer {
  peerId: string;
  name: string;
  tier: PassTier;
  role: PartyRole;
  passCode: string;
  muted: boolean;
  handRaised: boolean;
  reaction?: string;
  reactionAtMs?: number;
  joinedAtMs: number;
}

export interface CallSignal {
  id: string;
  fromPeerId: string;
  toPeerId: string;
  type: 'offer' | 'answer' | 'ice';
  payload: unknown;
  createdAtMs: number;
}

// ---- LIVE SYNCED A–Z PLAYER NAME GUESS GAME ----
export interface LiveGameGuess {
  id: string;
  name: string;
  text: string;
  isCorrect: boolean;
  createdAt: string;
}

export interface LiveGameState {
  mode: 'idle' | 'az' | 'prompt';
  roundId: string;
  letter: string;
  category: 'both' | 'cricket' | 'football';
  askedBy: string;
  targetName: string;
  promptText: string;
  startedAtMs: number;
  revealed: boolean;
  winnerName: string;
  winningGuess: string;
  guesses: LiveGameGuess[];
  scores: Record<string, number>;
}

export const CHAT_REACT_META: { key: ChatReactKey; emoji: string; label: string }[] = [
  { key: 'fire', emoji: '🔥', label: 'Fire' },
  { key: 'laugh', emoji: '😂', label: 'Laugh' },
  { key: 'heart', emoji: '❤️', label: 'Love' },
  { key: 'chicken', emoji: '🍗', label: 'BBQ' },
  { key: 'boom', emoji: '🎆', label: 'Boom' },
];

export interface ChatReplyRef {
  id: string;
  senderName: string;
  preview: string;
}

export interface ChatMessage {
  id: string;
  senderName: string;
  senderTier: PassTier;
  senderPassCode: string;
  senderRole: PartyRole;
  senderDept?: string;
  text?: string;
  stickerId?: ChatStickerId;
  replyTo?: ChatReplyRef;
  reactions: Record<ChatReactKey, number>;
  createdAt: string;
}

// ---- DEDICATED BBQ FEAST STATION ----
export type FeastItemId =
  | 'leg'
  | 'wings'
  | 'paratha'
  | 'kebab'
  | 'chutney'
  | 'salad'
  | 'drink'
  | 'cake';

export interface FeastItemMeta {
  id: FeastItemId;
  emoji: string;
  name: string;
  bangla: string;
  bellyGain: number;
  sfxType: 'crunch' | 'sizzle' | 'sip' | 'sweet';
  reactionBangla: string;
  tag: string;
}

export const FEAST_ITEMS: FeastItemMeta[] = [
  {
    id: 'leg',
    emoji: '🍗',
    name: 'BBQ Chicken Leg',
    bangla: 'বারবিকিউ লেগ পিস',
    bellyGain: 22,
    sfxType: 'sizzle',
    reactionBangla: 'উফফ! একদম ধোঁয়া ওঠা জুসি লেগ পিস! 🔥',
    tag: 'Signature',
  },
  {
    id: 'wings',
    emoji: '🌶️',
    name: 'Naga Fire Wings',
    bangla: 'নাগা স্পাইসি উইংস',
    bellyGain: 16,
    sfxType: 'sizzle',
    reactionBangla: 'সেইরকম ঝাল লাগলো ভাই! পানি দাও! 🌶️',
    tag: 'Spicy',
  },
  {
    id: 'paratha',
    emoji: '🫓',
    name: 'Hot Flaky Paratha',
    bangla: 'গরম ভাজা পরোটা',
    bellyGain: 18,
    sfxType: 'crunch',
    reactionBangla: 'আরও ২টা পরোটা দাও মামা! 🫓',
    tag: 'Hot Tawa',
  },
  {
    id: 'kebab',
    emoji: '🍢',
    name: 'Beef Seekh Kebab',
    bangla: 'বিফ শিক কাবাব',
    bellyGain: 20,
    sfxType: 'sizzle',
    reactionBangla: 'কাবাবের স্মেল-এই ছাদ ভরে গেছে! 😋',
    tag: 'Charcoal',
  },
  {
    id: 'chutney',
    emoji: '🥣',
    name: 'Green Mint Chutney',
    bangla: 'পুদিনা গ্রিন চাটনি',
    bellyGain: 8,
    sfxType: 'sip',
    reactionBangla: 'এই চাটনি ছাড়া ৩১স্ট নাইট অসম্পূর্ণ! ✨',
    tag: 'Fresh',
  },
  {
    id: 'salad',
    emoji: '🥗',
    name: 'Onion-Lime Salad',
    bangla: 'পেঁয়াজ-লেবু সালাদ',
    bellyGain: 6,
    sfxType: 'crunch',
    reactionBangla: 'লেবু চিপে নিলাম—একদম খাসা! 🍋',
    tag: 'Crispy',
  },
  {
    id: 'drink',
    emoji: '🥤',
    name: 'Chilled Cold Drink',
    bangla: 'ঠান্ডা কোল্ড ড্রিংক',
    bellyGain: 10,
    sfxType: 'sip',
    reactionBangla: 'ঝাল কমে গেলো—একদম চিলড! 🧊',
    tag: 'Ice Cold',
  },
  {
    id: 'cake',
    emoji: '🎂',
    name: '2027 Midnight Cake',
    bangla: '২০২৭ নিউ ইয়ার কেক',
    bellyGain: 14,
    sfxType: 'sweet',
    reactionBangla: 'মিষ্টিমুখ করে ২০২৭ শুরু! শুভ নববর্ষ! 🎉',
    tag: 'Dessert',
  },
];

export interface FeastStats {
  totalServed: number;
  items: Record<FeastItemId, number>;
}

export const DEFAULT_FEAST_STATS: FeastStats = {
  totalServed: 642,
  items: {
    leg: 184,
    wings: 112,
    paratha: 148,
    kebab: 76,
    chutney: 44,
    salad: 28,
    drink: 34,
    cake: 16,
  },
};

