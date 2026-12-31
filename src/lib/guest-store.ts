import { promises as fs } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type {
  GuestEntry,
  LanternWish,
  PartyRole,
  PassTier,
  ReactionCounts,
  ReactionKey,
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
}

const LOCAL_FILE = '/tmp/dhaka-ebbg-2027-state.json';
const KV_KEY = 'dhaka-ebbg-2027:state:v1';
const VALID_ROLES = new Set<string>(PARTY_ROLES.map((r) => r.id));
const VALID_REACTIONS = new Set<ReactionKey>(['fire', 'chicken', 'boom', 'vibe', 'drinks']);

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
  };
}

function getKvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return { url: url.replace(/\/$/, ''), token };
  return null;
}

export function getStorageMode(): 'kv' | 'local' {
  return getKvConfig() ? 'kv' : 'local';
}

function formatVipCode(num: number): string {
  return `AIUB-VIP-${String(num).padStart(4, '0')}`;
}

function formatStandardCode(num: number): string {
  return `EBBQ-${String(num).padStart(4, '0')}`;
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
      // Gracefully fall back to local cache/file
    }
  }

  if (memoryCache) return memoryCache;

  try {
    const raw = await fs.readFile(LOCAL_FILE, 'utf8');
    const normalized = normalizeState(JSON.parse(raw) as Partial<PersistedState>);
    memoryCache = normalized;
    return normalized;
  } catch {
    // Seed fresh state on first run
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
      // Fall back to local file
    }
  }

  try {
    await fs.writeFile(LOCAL_FILE, JSON.stringify(state), 'utf8');
  } catch {
    // Read-only filesystem safe
  }
}

export async function getGuestsPayload(deviceId?: string | null) {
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
    storageMode: getStorageMode(),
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
  const cleanDeviceId = (input.deviceId || '').trim().slice(0, 80);
  const state = await readState();

  // Strict 1-Pass-Per-Device server-side enforcement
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
  if (!name) {
    throw new Error('Please enter your name.');
  }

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
  };

  state.guests = [guest, ...state.guests].slice(0, 150);
  if (cleanDeviceId) {
    state.devicePassMap[cleanDeviceId] = guest.id;
  }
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
  const state = await readState();
  const target = state.guests.find((g) => g.id === guestId);
  if (!target) return null;
  target.cheers += 1;
  await writeState(state);
  return target;
}

export async function getLanterns() {
  const state = await readState();
  return state.lanterns.slice(0, 24);
}

export async function addLantern(name: string, wish: string) {
  const cleanName = (name || '').trim().slice(0, 24) || 'Dhaka Friend';
  const cleanWish = (wish || '').trim().slice(0, 100);
  if (!cleanWish) {
    throw new Error('Write a short 2027 wish first!');
  }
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
  const state = await readState();
  if (key === 'batash') {
    state.batashCount = (state.batashCount || DEFAULT_BATASH_COUNT) + 1;
    await writeState(state);
    return { reactions: { ...state.reactions }, batashCount: state.batashCount };
  }
  if (!VALID_REACTIONS.has(key as ReactionKey)) {
    throw new Error('Invalid reaction key.');
  }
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
  const question = POLL_QUESTIONS.find((q) => q.id === pollId);
  if (!question) {
    throw new Error('Invalid poll question.');
  }
  const validOption = question.options.some((o) => o.id === optionId);
  if (!validOption) {
    throw new Error('Invalid poll option.');
  }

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

  if (!state.pollVotes[pollId]) {
    state.pollVotes[pollId] = {};
  }
  state.pollVotes[pollId][optionId] = (state.pollVotes[pollId][optionId] || 0) + 1;

  if (cleanDeviceId) {
    if (!state.pollDeviceVotes[cleanDeviceId]) {
      state.pollDeviceVotes[cleanDeviceId] = {};
    }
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

