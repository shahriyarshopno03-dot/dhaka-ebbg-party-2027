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

export type DjMood = 'lofi' | 'sizzle' | 'party';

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
}

export interface GuestsResponse {
  guests: GuestEntry[];
  totalCount: number;
  vipCount: number;
  nextVipCode: string;
  nextStandardCode: string;
  myPass?: GuestEntry | null;
  storageMode: 'kv' | 'local';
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
