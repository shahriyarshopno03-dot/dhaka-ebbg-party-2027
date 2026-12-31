import { promises as fs } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type {
  GuestEntry,
  LanternWish,
  PartyRole,
  PassTier,
  ReactionCounts,
  ReactionKey,
  RooftopWish,
  SongDedication,
  WishColor,
} from './types';
import {
  DEFAULT_BATASH_COUNT,
  DEFAULT_POLL_VOTES,
  DEFAULT_REACTIONS,
  PARTY_ROLES,
  POLL_QUESTIONS,
} from './types';
import {
  INITIAL_STANDARD_TOTAL,
  INITIAL_VIP_TOTAL,
  SEED_GUESTS,
  SEED_LANTERNS,
} from './seed-guests';

// Live free Google Cloud Starter Tier Firestore-backed Cloud Run API (shared across ALL devices!)
const DEFAULT_CLOUD_STORE_URL = 'https://dhaka-ebbg-store-56487286996.asia-east1.run.app';

function getCloudStoreUrl(): string | null {
  const url = (process.env.REMOTE_STORE_URL || DEFAULT_CLOUD_STORE_URL).trim();
  if (!url || url === 'disabled') return null;
  return url.replace(/\/+$/, '');
}

async function cloudFetch<T>(
  path: string,
  options: RequestInit = {},
  timeoutMs = 5500
): Promise<{ ok: boolean; status: number; data: T | null }> {
  const base = getCloudStoreUrl();
  if (!base) return { ok: false, status: 0, data: null };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(`${base}${path}`, {
      ...options,
      cache: 'no-store',
      signal: ctrl.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let data: T | null = null;
    try {
      data = text ? (JSON.parse(text) as T) : null;
    } catch {
      data = null;
    }
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    clearTimeout(timer);
  }
}

const SEED_WISHES: RooftopWish[] = [
  {
    id: 'seed-wish-1',
    name: 'Swapnil • AIUB',
    message: 'Shobai mile 2027 ta best year banabo ইনশাআল্লাহ! 🔥',
    color: 'gold',
    tag: '2027 Vibe',
    likes: 24,
    createdAt: '2026-12-31T12:00:00.000Z',
  },
  {
    id: 'seed-wish-2',
    name: 'Tanha • Dhanmondi',
    message: 'Zero backlog, max happiness & unlimited hot paratha! 🍗',
    color: 'cyan',
    tag: 'Food & CGPA',
    likes: 18,
    createdAt: '2026-12-31T12:15:00.000Z',
  },
  {
    id: 'seed-wish-3',
    name: 'Rafi • Mirpur',
    message: 'Hookah Bar full volume-e chalao bhai, Happy New Year 2027! 🎶',
    color: 'ember',
    tag: 'DJ Request',
    likes: 31,
    createdAt: '2026-12-31T12:25:00.000Z',
  },
];

const SEED_DEDICATIONS: SongDedication[] = [
  {
    id: 'seed-ded-1',
    from: 'Swapnil',
    to: 'All AIUB & Dhaka Friends',
    songTitle: 'Hookah Bar',
    note: 'Full volume on Dhaka E-BBQ 2027 tonight! 🔥',
    createdAt: '2026-12-31T12:10:00.000Z',
  },
];

interface PersistedState {
  guests: GuestEntry[];
  vipCount: number;
  standardCount: number;
  lanterns: LanternWish[];
  reactions: ReactionCounts;
  batashCount: number;
  devicePassMap: Record<string, string>;
  pollVotes: Record<string, Record<string, number>>;
  pollDeviceVotes: Record<string, Record<string, string>>;
  wishes: RooftopWish[];
  dedications: SongDedication[];
}

const LOCAL_FILE = '/tmp/dhaka-ebbg-2027-state.json';
const KV_KEY = 'dhaka-ebbg-2027:state:v1';
const VALID_ROLES = new Set<string>(PARTY_ROLES.map((r) => r.id));
const VALID_REACTIONS = new Set<ReactionKey>(['fire', 'chicken', 'boom', 'vibe', 'drinks']);
const VALID_WISH_COLORS = new Set<WishColor>(['gold', 'ember', 'cyan', 'rose']);

let memoryCache: PersistedState | null = null;

function cloneDefaultPollVotes(): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {};
  for (const [pid, opts] of Object.entries(DEFAULT_POLL_VOTES)) {
    out[pid] = { ...opts };
  }
  return out;
}

function defaultState(): PersistedState {
  return {
    guests: SEED_GUESTS.map((g) => ({ ...g })),
    vipCount: INITIAL_VIP_TOTAL,
    standardCount: INITIAL_STANDARD_TOTAL,
    lanterns: SEED_LANTERNS.map((l) => ({ ...l })),
    reactions: { ...DEFAULT_REACTIONS },
    batashCount: DEFAULT_BATASH_COUNT,
    devicePassMap: {},
    pollVotes: cloneDefaultPollVotes(),
    pollDeviceVotes: {},
    wishes: SEED_WISHES.map((w) => ({ ...w })),
    dedications: SEED_DEDICATIONS.map((d) => ({ ...d })),
  };
}

function getKvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url: url.replace(/\/$/, ''), token };
  return null;
}

export function getStorageMode(): 'cloud' | 'kv' | 'local' {
  if (getCloudStoreUrl()) return 'cloud';
  return getKvConfig() ? 'kv' : 'local';
}

function formatVipCode(num: number): string {
  return `AIUB-VIP-${String(num).padStart(4, '0')}`;
}

function formatStandardCode(num: number): string {
  return `EBBQ-${String(num).padStart(4, '0')}`;
}

function mergeSeedGuestsWithCloud(
  cloudGuests: GuestEntry[],
  seedCheers: Record<string, number>
): GuestEntry[] {
  const seen = new Set<string>();
  const out: GuestEntry[] = [];
  for (const g of cloudGuests) {
    if (seen.has(g.id) || seen.has(g.passCode)) continue;
    seen.add(g.id);
    seen.add(g.passCode);
    out.push({ ...g, isLive: true });
  }
  for (const s of SEED_GUESTS) {
    if (seen.has(s.id) || seen.has(s.passCode)) continue;
    const bonus = Number(seedCheers?.[s.id] || 0);
    out.push({ ...s, cheers: s.cheers + bonus });
  }
  return out;
}

function normalizeState(parsed: Partial<PersistedState>): PersistedState {
  const fallback = defaultState();
  const normalizedPollVotes = cloneDefaultPollVotes();
  if (parsed.pollVotes && typeof parsed.pollVotes === 'object') {
    for (const q of POLL_QUESTIONS) {
      const existing = parsed.pollVotes[q.id];
      if (existing && typeof existing === 'object') {
        normalizedPollVotes[q.id] = { ...normalizedPollVotes[q.id] };
        for (const opt of q.options) {
          if (typeof existing[opt.id] === 'number' && Number.isFinite(existing[opt.id])) {
            normalizedPollVotes[q.id][opt.id] = existing[opt.id];
          }
        }
      }
    }
  }
  return {
    guests: Array.isArray(parsed.guests) ? parsed.guests : fallback.guests,
    vipCount: typeof parsed.vipCount === 'number' ? parsed.vipCount : fallback.vipCount,
    standardCount:
      typeof parsed.standardCount === 'number' ? parsed.standardCount : fallback.standardCount,
    lanterns: Array.isArray(parsed.lanterns) ? parsed.lanterns : fallback.lanterns,
    reactions: parsed.reactions
      ? { ...DEFAULT_REACTIONS, ...parsed.reactions }
      : { ...DEFAULT_REACTIONS },
    batashCount:
      typeof parsed.batashCount === 'number' ? parsed.batashCount : DEFAULT_BATASH_COUNT,
    devicePassMap:
      parsed.devicePassMap && typeof parsed.devicePassMap === 'object'
        ? parsed.devicePassMap
        : {},
    pollVotes: normalizedPollVotes,
    pollDeviceVotes:
      parsed.pollDeviceVotes && typeof parsed.pollDeviceVotes === 'object'
        ? parsed.pollDeviceVotes
        : {},
    wishes: Array.isArray(parsed.wishes) && parsed.wishes.length ? parsed.wishes : fallback.wishes,
    dedications:
      Array.isArray(parsed.dedications) && parsed.dedications.length
        ? parsed.dedications
        : fallback.dedications,
  };
}

async function readState(): Promise<PersistedState> {
  const kv = getKvConfig();
  if (kv) {
    try {
      const res = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
        headers: { Authorization: `Bearer ${kv.token}` },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | null };
        if (data.result) {
          const normalized = normalizeState(JSON.parse(data.result) as Partial<PersistedState>);
          memoryCache = normalized;
          return normalized;
        }
      }
    } catch {
      // fallback
    }
  }

  if (memoryCache) return memoryCache;

  try {
    const raw = await fs.readFile(LOCAL_FILE, 'utf8');
    const normalized = normalizeState(JSON.parse(raw) as Partial<PersistedState>);
    memoryCache = normalized;
    return normalized;
  } catch {
    // seed fresh
  }

  const seeded = defaultState();
  memoryCache = seeded;
  await writeState(seeded);
  return seeded;
}

async function writeState(state: PersistedState): Promise<void> {
  memoryCache = state;
  const kv = getKvConfig();
  if (kv) {
    try {
      await fetch(`${kv.url}/set/${encodeURIComponent(KV_KEY)}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${kv.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(JSON.stringify(state)),
      });
      return;
    } catch {
      // fallback
    }
  }

  try {
    await fs.writeFile(LOCAL_FILE, JSON.stringify(state), 'utf8');
  } catch {
    // read-only fs safe
  }
}

export async function getGuestsPayload(deviceId?: string | null) {
  const qs = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : '';
  const cloud = await cloudFetch<{
    guests: GuestEntry[];
    vipCount: number;
    standardCount: number;
    totalCount: number;
    nextVipCode: string;
    nextStandardCode: string;
    seedCheers?: Record<string, number>;
    myPass?: GuestEntry | null;
    serverNowUtc?: string;
  }>(`/guests${qs}`);

  if (cloud.ok && cloud.data) {
    const merged = mergeSeedGuestsWithCloud(cloud.data.guests || [], cloud.data.seedCheers || {});
    return {
      guests: merged.slice(0, 200),
      totalCount: cloud.data.totalCount,
      vipCount: cloud.data.vipCount,
      nextVipCode: cloud.data.nextVipCode,
      nextStandardCode: cloud.data.nextStandardCode,
      myPass: cloud.data.myPass || null,
      storageMode: 'cloud' as const,
      serverNowUtc: cloud.data.serverNowUtc || new Date().toISOString(),
    };
  }

  const state = await readState();
  let myPass: GuestEntry | null = null;
  if (deviceId && state.devicePassMap[deviceId]) {
    const existingId = state.devicePassMap[deviceId];
    myPass = state.guests.find((g) => g.id === existingId) || null;
  }
  return {
    guests: state.guests.slice(0, 120),
    totalCount: state.vipCount + state.standardCount,
    vipCount: state.vipCount,
    nextVipCode: formatVipCode(state.vipCount + 1),
    nextStandardCode: formatStandardCode(state.standardCount + 1),
    myPass,
    storageMode: getStorageMode() === 'kv' ? ('kv' as const) : ('local' as const),
    serverNowUtc: new Date().toISOString(),
  };
}

export interface CreateGuestInput {
  tier: PassTier;
  name: string;
  location?: string;
  department?: string;
  role?: string;
  shoutout?: string;
  isAiubStudent?: boolean;
  deviceId?: string;
}

export async function createGuest(input: CreateGuestInput) {
  const cloud = await cloudFetch<{
    alreadyClaimed?: boolean;
    guest?: GuestEntry;
    totalCount?: number;
    vipCount?: number;
    nextVipCode?: string;
    nextStandardCode?: string;
    error?: string;
  }>('/guests', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  if (cloud.status === 400) {
    throw new Error(cloud.data?.error || 'Please check your pass details.');
  }
  if ((cloud.status === 201 || cloud.status === 409) && cloud.data?.guest) {
    return {
      alreadyClaimed: Boolean(cloud.status === 409 || cloud.data.alreadyClaimed),
      guest: cloud.data.guest,
      totalCount: cloud.data.totalCount || INITIAL_VIP_TOTAL + INITIAL_STANDARD_TOTAL + 1,
      vipCount: cloud.data.vipCount ?? INITIAL_VIP_TOTAL,
      nextVipCode: cloud.data.nextVipCode || formatVipCode(INITIAL_VIP_TOTAL + 1),
      nextStandardCode: cloud.data.nextStandardCode || formatStandardCode(INITIAL_STANDARD_TOTAL + 1),
    };
  }

  // Fallback local/KV
  const cleanDeviceId = (input.deviceId || '').trim().slice(0, 80);
  const state = await readState();

  if (cleanDeviceId && state.devicePassMap[cleanDeviceId]) {
    const existingId = state.devicePassMap[cleanDeviceId];
    const existingGuest = state.guests.find((g) => g.id === existingId);
    if (existingGuest) {
      return {
        alreadyClaimed: true as const,
        guest: existingGuest,
        totalCount: state.vipCount + state.standardCount,
        vipCount: state.vipCount,
        nextVipCode: formatVipCode(state.vipCount + 1),
        nextStandardCode: formatStandardCode(state.standardCount + 1),
      };
    }
  }

  const name = (input.name || '').trim().replace(/\s+/g, ' ').slice(0, 32);
  if (!name) throw new Error('Please enter your name.');
  const tier: PassTier = input.tier === 'aiub-vip' ? 'aiub-vip' : 'standard';
  if (tier === 'aiub-vip' && input.isAiubStudent !== true) {
    throw new Error('Please confirm the checkbox: Yes, I am an AIUB student.');
  }

  const locationRaw = (input.location || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  const location = locationRaw || (tier === 'aiub-vip' ? 'AIUB Campus, Kuratoli' : 'Dhaka');
  const department = (input.department || '').trim().replace(/\s+/g, ' ').slice(0, 28);
  const shoutout = (input.shoutout || '').trim().replace(/\s+/g, ' ').slice(0, 90);
  const role: PartyRole = VALID_ROLES.has(input.role || '')
    ? (input.role as PartyRole)
    : tier === 'aiub-vip'
      ? 'Grill Master'
      : 'Only Here to Eat';

  let passCode: string;
  if (tier === 'aiub-vip') {
    state.vipCount += 1;
    passCode = formatVipCode(state.vipCount);
  } else {
    state.standardCount += 1;
    passCode = formatStandardCode(state.standardCount);
  }

  const guest: GuestEntry = {
    id: `guest-${randomUUID().slice(0, 8)}`,
    passCode,
    tier,
    name,
    location,
    department: tier === 'aiub-vip' && department ? department : undefined,
    role,
    shoutout,
    cheers: 1,
    joinedAt: new Date().toISOString(),
    isAiubStudent: tier === 'aiub-vip' ? true : undefined,
    isLive: true,
  };

  state.guests = [guest, ...state.guests].slice(0, 150);
  if (cleanDeviceId) state.devicePassMap[cleanDeviceId] = guest.id;
  await writeState(state);

  return {
    alreadyClaimed: false as const,
    guest,
    totalCount: state.vipCount + state.standardCount,
    vipCount: state.vipCount,
    nextVipCode: formatVipCode(state.vipCount + 1),
    nextStandardCode: formatStandardCode(state.standardCount + 1),
  };
}

export async function cheerGuest(guestId: string) {
  const cloud = await cloudFetch<{ guest?: GuestEntry; bonus?: number; id?: string }>(
    '/guests/cheer',
    {
      method: 'PATCH',
      body: JSON.stringify({ id: guestId }),
    }
  );
  if (cloud.ok && cloud.data) {
    if (cloud.data.guest) return cloud.data.guest;
    const seed = SEED_GUESTS.find((g) => g.id === guestId);
    if (seed) {
      return { ...seed, cheers: seed.cheers + Number(cloud.data.bonus || 1) };
    }
  }
  const state = await readState();
  const target = state.guests.find((g) => g.id === guestId);
  if (!target) return null;
  target.cheers += 1;
  await writeState(state);
  return target;
}

export async function getLanterns() {
  const cloud = await cloudFetch<{ lanterns?: LanternWish[] }>('/lanterns');
  if (cloud.ok && cloud.data && Array.isArray(cloud.data.lanterns)) {
    const merged = [...cloud.data.lanterns, ...SEED_LANTERNS];
    return merged.slice(0, 30);
  }
  const state = await readState();
  return state.lanterns.slice(0, 24);
}

export async function addLantern(name: string, wish: string) {
  const cloud = await cloudFetch<{ lantern?: LanternWish; lanterns?: LanternWish[]; error?: string }>(
    '/lanterns',
    {
      method: 'POST',
      body: JSON.stringify({ name, wish }),
    }
  );
  if (cloud.status === 400) throw new Error(cloud.data?.error || 'Write a wish first!');
  if (cloud.ok && cloud.data?.lantern && Array.isArray(cloud.data.lanterns)) {
    return {
      lantern: cloud.data.lantern,
      lanterns: [...cloud.data.lanterns, ...SEED_LANTERNS].slice(0, 30),
    };
  }

  const cleanName = (name || '').trim().slice(0, 24) || 'Dhaka Friend';
  const cleanWish = (wish || '').trim().slice(0, 100);
  if (!cleanWish) throw new Error('Write a short 2027 wish first!');
  const state = await readState();
  const colors: LanternWish['color'][] = ['amber', 'ember', 'gold'];
  const lantern: LanternWish = {
    id: `lantern-${randomUUID().slice(0, 8)}`,
    name: cleanName,
    wish: cleanWish,
    createdAt: new Date().toISOString(),
    color: colors[state.lanterns.length % colors.length],
  };
  state.lanterns = [lantern, ...state.lanterns].slice(0, 30);
  await writeState(state);
  return { lantern, lanterns: state.lanterns.slice(0, 24) };
}

export async function getReactionsPayload(): Promise<{
  reactions: ReactionCounts;
  batashCount: number;
}> {
  const cloud = await cloudFetch<{ reactions?: ReactionCounts; batashCount?: number }>('/reactions');
  if (cloud.ok && cloud.data?.reactions) {
    return {
      reactions: { ...DEFAULT_REACTIONS, ...cloud.data.reactions },
      batashCount:
        typeof cloud.data.batashCount === 'number'
          ? cloud.data.batashCount
          : DEFAULT_BATASH_COUNT,
    };
  }
  const state = await readState();
  return {
    reactions: { ...state.reactions },
    batashCount: state.batashCount,
  };
}

export async function incrementReaction(key: string): Promise<{
  reactions: ReactionCounts;
  batashCount: number;
}> {
  const cloud = await cloudFetch<{
    reactions?: ReactionCounts;
    batashCount?: number;
    error?: string;
  }>('/reactions', {
    method: 'POST',
    body: JSON.stringify({ key }),
  });
  if (cloud.status === 400) throw new Error(cloud.data?.error || 'Invalid reaction key.');
  if (cloud.ok && cloud.data?.reactions) {
    return {
      reactions: { ...DEFAULT_REACTIONS, ...cloud.data.reactions },
      batashCount:
        typeof cloud.data.batashCount === 'number'
          ? cloud.data.batashCount
          : DEFAULT_BATASH_COUNT,
    };
  }

  const state = await readState();
  if (key === 'batash') {
    state.batashCount = (state.batashCount || DEFAULT_BATASH_COUNT) + 1;
    await writeState(state);
    return { reactions: { ...state.reactions }, batashCount: state.batashCount };
  }
  if (!VALID_REACTIONS.has(key as ReactionKey)) throw new Error('Invalid reaction key.');
  const typedKey = key as ReactionKey;
  state.reactions[typedKey] = (state.reactions[typedKey] || 0) + 1;
  await writeState(state);
  return { reactions: { ...state.reactions }, batashCount: state.batashCount };
}

function buildPollTotals(votes: Record<string, Record<string, number>>): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const q of POLL_QUESTIONS) {
    const map = votes[q.id] || {};
    totals[q.id] = q.options.reduce((sum, opt) => sum + (map[opt.id] || 0), 0);
  }
  return totals;
}

export async function getPollsPayload(deviceId?: string | null) {
  const qs = deviceId ? `?deviceId=${encodeURIComponent(deviceId)}` : '';
  const cloud = await cloudFetch<{
    votes: Record<string, Record<string, number>>;
    myVotes: Record<string, string>;
    totalVotes: Record<string, number>;
  }>(`/polls${qs}`);
  if (cloud.ok && cloud.data?.votes) {
    return cloud.data;
  }

  const state = await readState();
  const cleanDeviceId = (deviceId || '').trim().slice(0, 80);
  const myVotes: Record<string, string> = {};
  if (cleanDeviceId && state.pollDeviceVotes[cleanDeviceId]) {
    Object.assign(myVotes, state.pollDeviceVotes[cleanDeviceId]);
  }
  return {
    votes: state.pollVotes,
    myVotes,
    totalVotes: buildPollTotals(state.pollVotes),
  };
}

export async function castPollVote(pollId: string, optionId: string, deviceId?: string | null) {
  const cloud = await cloudFetch<{
    alreadyVoted?: boolean;
    votes?: Record<string, Record<string, number>>;
    myVotes?: Record<string, string>;
    totalVotes?: Record<string, number>;
    error?: string;
  }>('/polls', {
    method: 'POST',
    body: JSON.stringify({ pollId, optionId, deviceId }),
  });
  if (cloud.status === 400) throw new Error(cloud.data?.error || 'Invalid poll option.');
  if (cloud.ok && cloud.data?.votes) {
    return {
      alreadyVoted: Boolean(cloud.data.alreadyVoted),
      votes: cloud.data.votes,
      myVotes: cloud.data.myVotes || {},
      totalVotes: cloud.data.totalVotes || buildPollTotals(cloud.data.votes),
    };
  }

  const question = POLL_QUESTIONS.find((q) => q.id === pollId);
  if (!question) throw new Error('Invalid poll question.');
  if (!question.options.some((o) => o.id === optionId)) throw new Error('Invalid poll option.');

  const state = await readState();
  const cleanDeviceId = (deviceId || '').trim().slice(0, 80);
  const existingDeviceVotes = cleanDeviceId ? state.pollDeviceVotes[cleanDeviceId] || {} : {};
  if (cleanDeviceId && existingDeviceVotes[pollId]) {
    return {
      alreadyVoted: true as const,
      votes: state.pollVotes,
      myVotes: { ...existingDeviceVotes },
      totalVotes: buildPollTotals(state.pollVotes),
    };
  }
  if (!state.pollVotes[pollId]) state.pollVotes[pollId] = {};
  state.pollVotes[pollId][optionId] = (state.pollVotes[pollId][optionId] || 0) + 1;
  if (cleanDeviceId) {
    if (!state.pollDeviceVotes[cleanDeviceId]) state.pollDeviceVotes[cleanDeviceId] = {};
    state.pollDeviceVotes[cleanDeviceId][pollId] = optionId;
  }
  await writeState(state);
  return {
    alreadyVoted: false as const,
    votes: state.pollVotes,
    myVotes: cleanDeviceId ? { ...state.pollDeviceVotes[cleanDeviceId] } : { [pollId]: optionId },
    totalVotes: buildPollTotals(state.pollVotes),
  };
}

// ---- NEON ROOFTOP WISH WALL ----
export async function getWishes(): Promise<RooftopWish[]> {
  const cloud = await cloudFetch<{ wishes?: RooftopWish[] }>('/wishes');
  if (cloud.ok && cloud.data && Array.isArray(cloud.data.wishes)) {
    const merged = [...cloud.data.wishes, ...SEED_WISHES];
    const seen = new Set<string>();
    return merged.filter((w) => (seen.has(w.id) ? false : (seen.add(w.id), true))).slice(0, 40);
  }
  const state = await readState();
  return state.wishes.slice(0, 40);
}

export async function addWish(input: {
  name: string;
  message: string;
  color?: string;
  tag?: string;
}) {
  const cloud = await cloudFetch<{ wish?: RooftopWish; wishes?: RooftopWish[]; error?: string }>(
    '/wishes',
    {
      method: 'POST',
      body: JSON.stringify(input),
    }
  );
  if (cloud.status === 400) throw new Error(cloud.data?.error || 'Write a wish message first!');
  if (cloud.ok && cloud.data?.wish && Array.isArray(cloud.data.wishes)) {
    const merged = [...cloud.data.wishes, ...SEED_WISHES];
    const seen = new Set<string>();
    return {
      wish: cloud.data.wish,
      wishes: merged.filter((w) => (seen.has(w.id) ? false : (seen.add(w.id), true))).slice(0, 40),
    };
  }
  const message = (input.message || '').trim().slice(0, 140);
  if (!message) throw new Error('Write a wish message first!');
  const color: WishColor = VALID_WISH_COLORS.has((input.color || '') as WishColor)
    ? (input.color as WishColor)
    : 'gold';
  const wish: RooftopWish = {
    id: `wish-${randomUUID().slice(0, 8)}`,
    name: (input.name || '').trim().slice(0, 26) || 'Dhaka Friend',
    message,
    color,
    tag: (input.tag || '2027 Vibe').trim().slice(0, 20),
    likes: 1,
    createdAt: new Date().toISOString(),
  };
  const state = await readState();
  state.wishes = [wish, ...state.wishes].slice(0, 40);
  await writeState(state);
  return { wish, wishes: state.wishes };
}

export async function likeWish(wishId: string) {
  const cloud = await cloudFetch<{ likes?: number; id?: string }>('/wishes/like', {
    method: 'PATCH',
    body: JSON.stringify({ id: wishId }),
  });
  if (cloud.ok && cloud.data && typeof cloud.data.likes === 'number') {
    return { id: wishId, likes: cloud.data.likes };
  }
  const state = await readState();
  const target = state.wishes.find((w) => w.id === wishId);
  if (!target) return null;
  target.likes += 1;
  await writeState(state);
  return { id: wishId, likes: target.likes };
}

// ---- LIVE SONG DEDICATIONS ----
export async function getDedications(): Promise<SongDedication[]> {
  const cloud = await cloudFetch<{ dedications?: SongDedication[] }>('/dedications');
  if (cloud.ok && cloud.data && Array.isArray(cloud.data.dedications)) {
    const merged = [...cloud.data.dedications, ...SEED_DEDICATIONS];
    const seen = new Set<string>();
    return merged.filter((d) => (seen.has(d.id) ? false : (seen.add(d.id), true))).slice(0, 20);
  }
  const state = await readState();
  return state.dedications.slice(0, 20);
}

export async function addDedication(input: {
  from: string;
  to: string;
  songTitle: string;
  note?: string;
}) {
  const cloud = await cloudFetch<{
    dedication?: SongDedication;
    dedications?: SongDedication[];
  }>('/dedications', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  if (cloud.ok && cloud.data?.dedication && Array.isArray(cloud.data.dedications)) {
    const merged = [...cloud.data.dedications, ...SEED_DEDICATIONS];
    const seen = new Set<string>();
    return {
      dedication: cloud.data.dedication,
      dedications: merged
        .filter((d) => (seen.has(d.id) ? false : (seen.add(d.id), true)))
        .slice(0, 20),
    };
  }
  const dedication: SongDedication = {
    id: `ded-${randomUUID().slice(0, 8)}`,
    from: (input.from || '').trim().slice(0, 26) || 'DJ Fan',
    to: (input.to || '').trim().slice(0, 26) || 'Whole Rooftop Squad',
    songTitle: (input.songTitle || '').trim().slice(0, 48) || 'Hookah Bar',
    note: (input.note || '').trim().slice(0, 90),
    createdAt: new Date().toISOString(),
  };
  const state = await readState();
  state.dedications = [dedication, ...state.dedications].slice(0, 20);
  await writeState(state);
  return { dedication, dedications: state.dedications };
}
