export type PartyRole =
  | 'Grill Master'
  | 'Batash Dibo'
  | 'Only Here to Eat'
  | 'Rooftop DJ'
  | 'Chanda Baki'
  | 'Vibe Coordinator';

export type PassTier = 'standard' | 'aiub-vip';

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
  { id: 'Chanda Baki', tag: 'BKash tomorrow bro', emoji: '💸' },
  { id: 'Vibe Coordinator', tag: 'Selfies & fairy lights', emoji: '✨' },
];
