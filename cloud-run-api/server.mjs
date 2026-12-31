import http from 'node:http';
import crypto from 'node:crypto';
import { Firestore, FieldValue } from '@google-cloud/firestore';

const PORT = Number(process.env.PORT || 8080);
const DATABASE_ID = process.env.FIRESTORE_DATABASE_ID || 'dhaka-ebbg-db';
const db = new Firestore({ databaseId: DATABASE_ID });

const INITIAL_VIP_TOTAL = 41;
const INITIAL_STANDARD_TOTAL = 108;

const VALID_ROLES = new Set([
  'Grill Master',
  'Batash Dibo',
  'Only Here to Eat',
  'Rooftop DJ',
  'Chanda Baki',
  'Vibe Coordinator',
]);
const VALID_REACTIONS = new Set(['fire', 'chicken', 'boom', 'vibe', 'drinks']);
const VALID_WISH_COLORS = new Set(['gold', 'ember', 'cyan', 'rose']);
const VALID_POLL_OPTIONS = {
  feast: new Set(['bbq', 'kacchi', 'tehari', 'cha']),
  chanda: new Set(['rich', 'cr', 'me', 'group']),
  spot: new Set(['aiub', 'rooftop', 'hatirjheel', 'blanket']),
};
const DEFAULT_POLL_VOTES = {
  feast: { bbq: 84, kacchi: 46, tehari: 29, cha: 31 },
  chanda: { rich: 52, cr: 34, me: 28, group: 67 },
  spot: { aiub: 63, rooftop: 54, hatirjheel: 31, blanket: 42 },
};
const DEFAULT_REACTIONS = {
  fire: 142,
  chicken: 98,
  boom: 116,
  vibe: 84,
  drinks: 67,
};
const DEFAULT_BATASH = 1248;

const VALID_CHAT_STICKERS = new Set([
  'leg-piece',
  'koyla-lal',
  'chanda-baki',
  'aiub-vip',
  'happy-2027',
  'hookah-bar',
  'hot-paratha',
  'bomb-futao',
  'pet-full',
  'ammu-call',
  'dhaka-king',
  'bhalo-thako',
  'coke-studio',
  'chhad-adda',
  'fire-falls',
  'kacchi-koi',
  'selfie-time',
  'dj-bass',
  'best-squad',
  'zero-backlog',
  'chilled-mojo',
  'naga-alert',
  'cheers-2027',
  'shobai-asho',
]);
const VALID_CHAT_REACTS = new Set(['fire', 'laugh', 'heart', 'chicken', 'boom']);

const VALID_FEAST_ITEMS = new Set([
  'leg',
  'wings',
  'paratha',
  'kebab',
  'chutney',
  'salad',
  'drink',
  'cake',
]);
const DEFAULT_FEAST_TOTAL = 642;
const DEFAULT_FEAST_ITEMS = {
  leg: 184,
  wings: 112,
  paratha: 148,
  kebab: 76,
  chutney: 44,
  salad: 28,
  drink: 34,
  cake: 16,
};

// Pre-seeded with the 8 real friends verified live tonight before Firestore free daily quota hit
const VERIFIED_TONIGHT_GUESTS = [
  {
    id: 'guest-live-siam',
    passCode: 'AIUB-VIP-0046',
    tier: 'aiub-vip',
    name: 'Siam',
    location: 'AIUB Campus, Kuratoli',
    role: 'Grill Master',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:50:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:50:00.000Z'),
    isAiubStudent: true,
    isLive: true,
  },
  {
    id: 'guest-live-amira-std',
    passCode: 'EBBQ-0111',
    tier: 'standard',
    name: 'Amira',
    location: 'Dhaka',
    role: 'Only Here to Eat',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:45:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:45:00.000Z'),
    isLive: true,
  },
  {
    id: 'guest-live-abir',
    passCode: 'EBBQ-0110',
    tier: 'standard',
    name: 'Abir',
    location: 'Dhaka',
    role: 'Only Here to Eat',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:40:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:40:00.000Z'),
    isLive: true,
  },
  {
    id: 'guest-live-ammu',
    passCode: 'EBBQ-0109',
    tier: 'standard',
    name: 'Ammu',
    location: 'Dhaka',
    role: 'Only Here to Eat',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:35:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:35:00.000Z'),
    isLive: true,
  },
  {
    id: 'guest-live-amira-vip',
    passCode: 'AIUB-VIP-0045',
    tier: 'aiub-vip',
    name: 'Amira',
    location: 'AIUB Campus, Kuratoli',
    role: 'Grill Master',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:30:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:30:00.000Z'),
    isAiubStudent: true,
    isLive: true,
  },
  {
    id: 'guest-live-sumon',
    passCode: 'AIUB-VIP-0044',
    tier: 'aiub-vip',
    name: 'Md sumon sheik',
    location: 'AIUB Campus, Kuratoli',
    role: 'Grill Master',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:25:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:25:00.000Z'),
    isAiubStudent: true,
    isLive: true,
  },
  {
    id: 'guest-live-shopnil',
    passCode: 'AIUB-VIP-0043',
    tier: 'aiub-vip',
    name: 'Shopnil',
    location: 'AIUB Campus, Kuratoli',
    role: 'Grill Master',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:20:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:20:00.000Z'),
    isAiubStudent: true,
    isLive: true,
  },
  {
    id: 'guest-live-farhan',
    passCode: 'AIUB-VIP-0042',
    tier: 'aiub-vip',
    name: 'farhan',
    location: 'AIUB Campus, Kuratoli',
    role: 'Grill Master',
    shoutout: '',
    cheers: 1,
    joinedAt: '2026-12-31T16:15:00.000Z',
    joinedAtMs: Date.parse('2026-12-31T16:15:00.000Z'),
    isAiubStudent: true,
    isLive: true,
  },
];

const DEFAULT_CHAT_SEED = [
  {
    id: 'seed-chat-1',
    senderName: 'Swapnil',
    senderTier: 'aiub-vip',
    senderPassCode: 'AIUB-VIP-0001',
    senderRole: 'Grill Master',
    senderDept: 'Host • CSE',
    text: 'Shobai chole asho! 31st Night Dhaka E-BBQ LIVE — Hookah Bar chalao, pet bhore khao & chat koro! 🔥🎆',
    reactions: { fire: 14, laugh: 3, heart: 19, chicken: 8, boom: 7 },
    createdAt: '2026-12-31T14:20:00.000Z',
    createdAtMs: Date.parse('2026-12-31T14:20:00.000Z'),
  },
  {
    id: 'seed-chat-2',
    senderName: 'Nusrat Jahan',
    senderTier: 'aiub-vip',
    senderPassCode: 'AIUB-VIP-0018',
    senderRole: 'Vibe Coordinator',
    senderDept: 'EEE • AIUB',
    text: 'Jara age pass niso tara refresh dilei নাম auto live list-e chole ashbe! Cholo 2027 blast kori 👑',
    reactions: { fire: 9, laugh: 2, heart: 11, chicken: 4, boom: 5 },
    createdAt: '2026-12-31T14:35:00.000Z',
    createdAtMs: Date.parse('2026-12-31T14:35:00.000Z'),
  },
  {
    id: 'seed-chat-3',
    senderName: 'Rafi Ahmed',
    senderTier: 'standard',
    senderPassCode: 'EBBQ-0092',
    senderRole: 'Only Here to Eat',
    stickerId: 'leg-piece',
    reactions: { fire: 6, laugh: 12, heart: 4, chicken: 17, boom: 2 },
    createdAt: '2026-12-31T14:48:00.000Z',
    createdAtMs: Date.parse('2026-12-31T14:48:00.000Z'),
  },
  {
    id: 'seed-chat-4',
    senderName: 'Zarif Hasan',
    senderTier: 'standard',
    senderPassCode: 'EBBQ-0104',
    senderRole: 'Chanda Baki',
    text: 'Koyla full lal! Chanda bKash server down tai virtual chocolate bomb futacchi 😂💣',
    reactions: { fire: 8, laugh: 15, heart: 3, chicken: 5, boom: 10 },
    createdAt: '2026-12-31T14:58:00.000Z',
    createdAtMs: Date.parse('2026-12-31T14:58:00.000Z'),
  },
  {
    id: 'seed-chat-5',
    senderName: 'Tasnim Tabassum',
    senderTier: 'aiub-vip',
    senderPassCode: 'AIUB-VIP-0039',
    senderRole: 'Rooftop DJ',
    senderDept: 'BBA • AIUB',
    text: 'Feast Table theke 3ta paratha ar 2ta Naga wings kheye fellam already 😭🔥 Happy New Year 2027 everyone!',
    reactions: { fire: 11, laugh: 6, heart: 14, chicken: 9, boom: 8 },
    createdAt: '2026-12-31T15:08:00.000Z',
    createdAtMs: Date.parse('2026-12-31T15:08:00.000Z'),
  },
];

function normalizeVotes(raw) {
  const out = {};
  for (const [pollId, defaults] of Object.entries(DEFAULT_POLL_VOTES)) {
    out[pollId] = { ...defaults };
    const existing = raw?.[pollId];
    if (existing && typeof existing === 'object') {
      for (const optId of Object.keys(defaults)) {
        if (typeof existing[optId] === 'number' && Number.isFinite(existing[optId])) {
          out[pollId][optId] = existing[optId];
        }
      }
    }
  }
  return out;
}

// Authoritative shared in-memory state (Cloud Run runs with --max=1 so all friends share this exact warm instance)
const MEM = {
  guests: VERIFIED_TONIGHT_GUESTS.map((g) => ({ ...g })),
  vipAdded: 5, // AIUB-VIP-0042..0046
  standardAdded: 3, // EBBQ-0109..0111
  deviceLocks: new Map(), // deviceId -> guestId
  seedCheers: {},
  chatMessages: DEFAULT_CHAT_SEED.map((m) => ({ ...m, reactions: { ...m.reactions } })),
  seedChatReactions: {},
  feastRaw: { total: 0, leg: 0, wings: 0, paratha: 0, kebab: 0, chutney: 0, salad: 0, drink: 0, cake: 0 },
  polls: normalizeVotes(null),
  pollLocks: new Map(), // `${deviceId}_${pollId}` -> optionId
  reactionsRaw: { fire: 0, chicken: 0, boom: 0, vibe: 0, drinks: 0, batash: 0 },
  lanterns: [],
  wishes: [],
  dedications: [],
  // 100% In-Memory ONLY (ZERO Firestore calls ever!)
  callPeers: new Map(), // peerId -> peer object
  callSignals: [], // { id, fromPeerId, toPeerId, type, payload, createdAtMs }
  liveGame: {
    mode: 'idle',
    roundId: '',
    letter: 'D',
    category: 'both',
    askedBy: 'Swapnil',
    targetName: 'Everyone on Call',
    promptText: '',
    startedAtMs: 0,
    revealed: false,
    winnerName: '',
    winningGuess: '',
    guesses: [],
    scores: { Swapnil: 10 },
  },
};

// Quota-safe Firestore backoff & one-time hydration
let firestoreBackoffUntil = 0;
let hydratedFromDb = false;
let hydratingPromise = null;

function isQuotaError(err) {
  if (!err) return false;
  if (err.code === 8) return true;
  return /RESOURCE_EXHAUSTED|Quota exceeded/i.test(String(err.message || err));
}

function canTouchFirestore() {
  return Date.now() >= firestoreBackoffUntil;
}

function onDbErr(err) {
  if (isQuotaError(err)) {
    firestoreBackoffUntil = Date.now() + 10 * 60 * 1000;
    console.warn('[firestore-backoff] Quota exhausted; serving live in-memory store for 10m.');
  } else {
    console.warn('[firestore-warn]', err?.message || err);
  }
}

function formatGuestPublic(g) {
  return {
    id: g.id,
    passCode: g.passCode,
    tier: g.tier,
    name: g.name,
    location: g.location,
    ...(g.department ? { department: g.department } : {}),
    role: g.role,
    shoutout: g.shoutout || '',
    cheers: Number(g.cheers || 1),
    joinedAt: g.joinedAt,
    ...(g.isAiubStudent ? { isAiubStudent: true } : {}),
    isLive: true,
  };
}

function formatChatPublic(m) {
  const rx = m.reactions || {};
  return {
    id: m.id,
    senderName: m.senderName || 'Dhaka Friend',
    senderTier: m.senderTier === 'aiub-vip' ? 'aiub-vip' : 'standard',
    senderPassCode: m.senderPassCode || '',
    senderRole: m.senderRole || 'Only Here to Eat',
    ...(m.senderDept ? { senderDept: m.senderDept } : {}),
    ...(m.text ? { text: m.text } : {}),
    ...(m.stickerId ? { stickerId: m.stickerId } : {}),
    ...(m.replyTo && m.replyTo.id ? { replyTo: m.replyTo } : {}),
    reactions: {
      fire: Number(rx.fire || 0),
      laugh: Number(rx.laugh || 0),
      heart: Number(rx.heart || 0),
      chicken: Number(rx.chicken || 0),
      boom: Number(rx.boom || 0),
    },
    createdAt: m.createdAt,
  };
}

function buildFeastPayload() {
  const items = {};
  for (const [k, def] of Object.entries(DEFAULT_FEAST_ITEMS)) {
    items[k] = def + Number(MEM.feastRaw[k] || 0);
  }
  const totalServed = DEFAULT_FEAST_TOTAL + Number(MEM.feastRaw.total || 0);
  return { totalServed, items };
}

function buildReactionsPayload() {
  const reactions = {
    fire: DEFAULT_REACTIONS.fire + Number(MEM.reactionsRaw.fire || 0),
    chicken: DEFAULT_REACTIONS.chicken + Number(MEM.reactionsRaw.chicken || 0),
    boom: DEFAULT_REACTIONS.boom + Number(MEM.reactionsRaw.boom || 0),
    vibe: DEFAULT_REACTIONS.vibe + Number(MEM.reactionsRaw.vibe || 0),
    drinks: DEFAULT_REACTIONS.drinks + Number(MEM.reactionsRaw.drinks || 0),
  };
  const batashCount = DEFAULT_BATASH + Number(MEM.reactionsRaw.batash || 0);
  return { reactions, batashCount };
}

function mergeGuestLists(dbGuests) {
  const byKey = new Map();
  for (const g of MEM.guests) {
    byKey.set(String(g.passCode || g.id).toUpperCase(), g);
  }
  for (const dg of dbGuests) {
    const key = String(dg.passCode || dg.id).toUpperCase();
    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, dg);
    } else if (existing.id.startsWith('guest-live-') && !dg.id.startsWith('guest-live-')) {
      byKey.set(key, dg);
    }
  }
  const merged = Array.from(byKey.values());
  merged.sort((a, b) => Number(b.joinedAtMs || 0) - Number(a.joinedAtMs || 0));
  MEM.guests = merged.slice(0, 250);
}

async function hydrateOnce() {
  if (hydratedFromDb || !canTouchFirestore()) return;
  if (hydratingPromise) return hydratingPromise;
  hydratingPromise = (async () => {
    try {
      const [
        guestsSnap,
        countersDoc,
        chatSnap,
        feastDoc,
        pollsDoc,
        reactionsDoc,
        lanternsSnap,
        wishesSnap,
        dedicationsSnap,
        locksSnap,
      ] = await Promise.all([
        db.collection('guests').orderBy('joinedAtMs', 'desc').limit(150).get(),
        db.collection('meta').doc('counters').get(),
        db.collection('chat_messages').orderBy('createdAtMs', 'desc').limit(80).get(),
        db.collection('meta').doc('feast').get(),
        db.collection('meta').doc('polls').get(),
        db.collection('meta').doc('reactions').get(),
        db.collection('lanterns').orderBy('createdAtMs', 'desc').limit(30).get(),
        db.collection('wishes').orderBy('createdAtMs', 'desc').limit(40).get(),
        db.collection('dedications').orderBy('createdAtMs', 'desc').limit(20).get(),
        db.collection('device_locks').limit(200).get(),
      ]);

      const dbGuests = guestsSnap.docs.map((d) => {
        const data = d.data() || {};
        return {
          id: data.id || d.id,
          passCode: data.passCode,
          tier: data.tier === 'aiub-vip' ? 'aiub-vip' : 'standard',
          name: data.name || 'Guest',
          location: data.location || 'Dhaka',
          ...(data.department ? { department: data.department } : {}),
          role: data.role || 'Only Here to Eat',
          shoutout: data.shoutout || '',
          cheers: Number(data.cheers || 1),
          joinedAt: data.joinedAt || new Date().toISOString(),
          joinedAtMs: Number(data.joinedAtMs || Date.parse(data.joinedAt || '') || Date.now()),
          ...(data.isAiubStudent ? { isAiubStudent: true } : {}),
          isLive: true,
        };
      });
      if (dbGuests.length > 0) mergeGuestLists(dbGuests);

      if (countersDoc.exists) {
        const c = countersDoc.data() || {};
        MEM.vipAdded = Math.max(MEM.vipAdded, Number(c.vipAdded || 0));
        MEM.standardAdded = Math.max(MEM.standardAdded, Number(c.standardAdded || 0));
      }

      if (!chatSnap.empty) {
        const byId = new Map();
        for (const m of MEM.chatMessages) byId.set(m.id, m);
        for (const d of chatSnap.docs) {
          const data = d.data() || {};
          const msg = {
            ...formatChatPublic({ id: data.id || d.id, ...data }),
            createdAtMs: Number(data.createdAtMs || Date.parse(data.createdAt || '') || Date.now()),
          };
          byId.set(msg.id, msg);
        }
        MEM.chatMessages = Array.from(byId.values())
          .sort((a, b) => Number(a.createdAtMs || 0) - Number(b.createdAtMs || 0))
          .slice(-100);
      }

      if (feastDoc.exists) {
        const f = feastDoc.data() || {};
        for (const k of Object.keys(MEM.feastRaw)) {
          MEM.feastRaw[k] = Math.max(MEM.feastRaw[k], Number(f[k] || 0));
        }
      }

      if (pollsDoc.exists) {
        const pv = normalizeVotes(pollsDoc.data());
        for (const [pollId, opts] of Object.entries(pv)) {
          for (const [optId, val] of Object.entries(opts)) {
            MEM.polls[pollId][optId] = Math.max(MEM.polls[pollId][optId] || 0, val);
          }
        }
      }

      if (reactionsDoc.exists) {
        const rx = reactionsDoc.data() || {};
        for (const k of Object.keys(MEM.reactionsRaw)) {
          MEM.reactionsRaw[k] = Math.max(MEM.reactionsRaw[k], Number(rx[k] || 0));
        }
      }

      if (!lanternsSnap.empty) {
        const seen = new Set(MEM.lanterns.map((x) => x.id));
        for (const d of lanternsSnap.docs) {
          const data = d.data() || {};
          const id = data.id || d.id;
          if (seen.has(id)) continue;
          MEM.lanterns.push({
            id,
            name: data.name || 'Dhaka Friend',
            wish: data.wish || '',
            createdAt: data.createdAt || new Date().toISOString(),
            createdAtMs: Number(data.createdAtMs || Date.now()),
            color: data.color || 'gold',
          });
        }
        MEM.lanterns.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
        MEM.lanterns = MEM.lanterns.slice(0, 30);
      }

      if (!wishesSnap.empty) {
        const seen = new Set(MEM.wishes.map((x) => x.id));
        for (const d of wishesSnap.docs) {
          const data = d.data() || {};
          const id = data.id || d.id;
          if (seen.has(id)) continue;
          MEM.wishes.push({
            id,
            name: data.name || 'Dhaka Friend',
            message: data.message || '',
            color: data.color || 'gold',
            tag: data.tag || '2027 Vibe',
            likes: Number(data.likes || 0),
            createdAt: data.createdAt || new Date().toISOString(),
            createdAtMs: Number(data.createdAtMs || Date.now()),
          });
        }
        MEM.wishes.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
        MEM.wishes = MEM.wishes.slice(0, 40);
      }

      if (!dedicationsSnap.empty) {
        const seen = new Set(MEM.dedications.map((x) => x.id));
        for (const d of dedicationsSnap.docs) {
          const data = d.data() || {};
          const id = data.id || d.id;
          if (seen.has(id)) continue;
          MEM.dedications.push({
            id,
            from: data.from || 'DJ Fan',
            to: data.to || 'Whole Squad',
            songTitle: data.songTitle || 'Hookah Bar',
            note: data.note || '',
            createdAt: data.createdAt || new Date().toISOString(),
            createdAtMs: Number(data.createdAtMs || Date.now()),
          });
        }
        MEM.dedications.sort((a, b) => Number(b.createdAtMs || 0) - Number(a.createdAtMs || 0));
        MEM.dedications = MEM.dedications.slice(0, 20);
      }

      for (const d of locksSnap.docs) {
        const data = d.data() || {};
        if (data.guestId && !MEM.deviceLocks.has(d.id)) {
          MEM.deviceLocks.set(d.id, data.guestId);
        }
      }

      hydratedFromDb = true;
      console.log(`[hydrate] Loaded live Firestore state: guests=${MEM.guests.length}, chat=${MEM.chatMessages.length}`);
    } catch (err) {
      onDbErr(err);
    } finally {
      hydratingPromise = null;
    }
  })();
  return hydratingPromise;
}

// Kick off one-time background hydration on container start
void hydrateOnce();

function writeThrough(fn) {
  if (!canTouchFirestore()) return;
  try {
    Promise.resolve(fn()).catch(onDbErr);
  } catch (err) {
    onDbErr(err);
  }
}

function setCommonHeaders(res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  res.setHeader('Pragma', 'no-cache');
}

function send(res, status, data) {
  setCommonHeaders(res);
  res.statusCode = status;
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) {
        reject(new Error('Body too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function safeId(input) {
  return String(input || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 80);
}

function formatVipCode(num) {
  return `AIUB-VIP-${String(num).padStart(4, '0')}`;
}

function formatStandardCode(num) {
  return `EBBQ-${String(num).padStart(4, '0')}`;
}

function buildPollTotals(votes) {
  const totals = {};
  for (const [pollId, opts] of Object.entries(VALID_POLL_OPTIONS)) {
    const map = votes[pollId] || {};
    let sum = 0;
    for (const optId of opts) {
      sum += Number(map[optId] || 0);
    }
    totals[pollId] = sum;
  }
  return totals;
}

const PEER_TTL_MS = 28000;
function getActiveCallPeers() {
  const now = Date.now();
  const peers = [];
  for (const [pid, data] of MEM.callPeers.entries()) {
    if (now - Number(data.lastSeenMs || 0) > PEER_TTL_MS) {
      MEM.callPeers.delete(pid);
      continue;
    }
    peers.push({
      peerId: data.peerId,
      name: data.name,
      tier: data.tier,
      role: data.role,
      passCode: data.passCode,
      muted: Boolean(data.muted),
      handRaised: Boolean(data.handRaised),
      reaction: data.reaction || '',
      reactionAtMs: Number(data.reactionAtMs || 0),
      joinedAtMs: Number(data.joinedAtMs || now),
    });
  }
  // Prune stale signals older than 60s
  MEM.callSignals = MEM.callSignals.filter((s) => now - s.createdAtMs < 60000);
  peers.sort((a, b) => a.joinedAtMs - b.joinedAtMs);
  return peers;
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'OPTIONS') {
      setCommonHeaders(res);
      res.statusCode = 204;
      return res.end();
    }

    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/health' && req.method === 'GET') {
      return send(res, 200, {
        ok: true,
        db: DATABASE_ID,
        hydratedFromDb,
        quotaFallbackActive: !canTouchFirestore(),
        liveGuests: MEM.guests.length,
        liveChat: MEM.chatMessages.length,
        callPeers: getActiveCallPeers().length,
        now: new Date().toISOString(),
      });
    }

    // Opportunistically retry hydration in background only after backoff expires
    if (!hydratedFromDb && canTouchFirestore()) {
      void hydrateOnce();
    }

    // ---- GUESTS ----
    if (path === '/guests' && req.method === 'GET') {
      const deviceId = safeId(url.searchParams.get('deviceId'));
      const lockedGuestId = deviceId ? MEM.deviceLocks.get(deviceId) : null;
      const myPass = lockedGuestId
        ? MEM.guests.find((g) => g.id === lockedGuestId) || null
        : null;

      const vipCount = INITIAL_VIP_TOTAL + MEM.vipAdded;
      const standardCount = INITIAL_STANDARD_TOTAL + MEM.standardAdded;
      return send(res, 200, {
        guests: MEM.guests.map(formatGuestPublic),
        vipCount,
        standardCount,
        totalCount: vipCount + standardCount,
        nextVipCode: formatVipCode(vipCount + 1),
        nextStandardCode: formatStandardCode(standardCount + 1),
        seedCheers: MEM.seedCheers,
        myPass: myPass ? formatGuestPublic(myPass) : null,
        storageMode: 'cloud',
        serverNowUtc: new Date().toISOString(),
      });
    }

    if (path === '/guests' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const deviceId = safeId(body.deviceId);
      const tier = body.tier === 'aiub-vip' ? 'aiub-vip' : 'standard';
      const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 32);
      if (!name) return send(res, 400, { error: 'Please enter your name.' });
      if (tier === 'aiub-vip' && body.isAiubStudent !== true) {
        return send(res, 400, { error: 'Please confirm the checkbox: Yes, I am an AIUB student.' });
      }
      const locationRaw = String(body.location || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const location = locationRaw || (tier === 'aiub-vip' ? 'AIUB Campus, Kuratoli' : 'Dhaka');
      const department = String(body.department || '').trim().replace(/\s+/g, ' ').slice(0, 28);
      const shoutout = String(body.shoutout || '').trim().replace(/\s+/g, ' ').slice(0, 90);
      const role = VALID_ROLES.has(body.role)
        ? body.role
        : tier === 'aiub-vip'
          ? 'Grill Master'
          : 'Only Here to Eat';

      if (deviceId && MEM.deviceLocks.has(deviceId)) {
        const existingId = MEM.deviceLocks.get(deviceId);
        const existing = MEM.guests.find((g) => g.id === existingId);
        if (existing) {
          const vipCount = INITIAL_VIP_TOTAL + MEM.vipAdded;
          const standardCount = INITIAL_STANDARD_TOTAL + MEM.standardAdded;
          return send(res, 409, {
            alreadyClaimed: true,
            guest: formatGuestPublic(existing),
            vipCount,
            totalCount: vipCount + standardCount,
            nextVipCode: formatVipCode(vipCount + 1),
            nextStandardCode: formatStandardCode(standardCount + 1),
          });
        }
      }

      let passCode;
      if (tier === 'aiub-vip') {
        MEM.vipAdded += 1;
        passCode = formatVipCode(INITIAL_VIP_TOTAL + MEM.vipAdded);
      } else {
        MEM.standardAdded += 1;
        passCode = formatStandardCode(INITIAL_STANDARD_TOTAL + MEM.standardAdded);
      }

      const nowMs = Date.now();
      const guestId = `guest-${crypto.randomUUID().slice(0, 8)}`;
      const guest = {
        id: guestId,
        passCode,
        tier,
        name,
        location,
        ...(tier === 'aiub-vip' && department ? { department } : {}),
        role,
        shoutout,
        cheers: 1,
        joinedAt: new Date(nowMs).toISOString(),
        joinedAtMs: nowMs,
        ...(tier === 'aiub-vip' ? { isAiubStudent: true } : {}),
        isLive: true,
      };

      MEM.guests = [guest, ...MEM.guests].slice(0, 250);
      if (deviceId) MEM.deviceLocks.set(deviceId, guestId);

      const vipAddedSnap = MEM.vipAdded;
      const stdAddedSnap = MEM.standardAdded;
      writeThrough(async () => {
        await Promise.all([
          db.collection('meta').doc('counters').set({ vipAdded: vipAddedSnap, standardAdded: stdAddedSnap }, { merge: true }),
          db.collection('guests').doc(guestId).set(guest),
          ...(deviceId ? [db.collection('device_locks').doc(deviceId).set({ guestId, passCode, createdAt: guest.joinedAt })] : []),
        ]);
      });

      const vipCount = INITIAL_VIP_TOTAL + MEM.vipAdded;
      const standardCount = INITIAL_STANDARD_TOTAL + MEM.standardAdded;
      return send(res, 201, {
        alreadyClaimed: false,
        guest: formatGuestPublic(guest),
        vipCount,
        totalCount: vipCount + standardCount,
        nextVipCode: formatVipCode(vipCount + 1),
        nextStandardCode: formatStandardCode(standardCount + 1),
      });
    }

    if (path === '/guests/sync' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const deviceId = safeId(body.deviceId);
      const tier = body.tier === 'aiub-vip' ? 'aiub-vip' : 'standard';
      const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 32);
      if (!name) return send(res, 400, { error: 'Please enter your name.' });
      const locationRaw = String(body.location || '').trim().replace(/\s+/g, ' ').slice(0, 40);
      const location = locationRaw || (tier === 'aiub-vip' ? 'AIUB Campus, Kuratoli' : 'Dhaka');
      const department = String(body.department || '').trim().replace(/\s+/g, ' ').slice(0, 28);
      const shoutout = String(body.shoutout || '').trim().replace(/\s+/g, ' ').slice(0, 90);
      const role = VALID_ROLES.has(body.role)
        ? body.role
        : tier === 'aiub-vip'
          ? 'Grill Master'
          : 'Only Here to Eat';
      const requestedPassCode = String(body.passCode || '').trim().toUpperCase().slice(0, 24);
      const requestedJoinedAt = String(body.joinedAt || '').trim();

      if (deviceId && MEM.deviceLocks.has(deviceId)) {
        const existingId = MEM.deviceLocks.get(deviceId);
        const existing = MEM.guests.find((g) => g.id === existingId);
        if (existing) {
          const vipCount = INITIAL_VIP_TOTAL + MEM.vipAdded;
          const standardCount = INITIAL_STANDARD_TOTAL + MEM.standardAdded;
          return send(res, 200, {
            synced: true,
            alreadySynced: true,
            guest: formatGuestPublic(existing),
            vipCount,
            totalCount: vipCount + standardCount,
            nextVipCode: formatVipCode(vipCount + 1),
            nextStandardCode: formatStandardCode(standardCount + 1),
          });
        }
      }

      const lowerName = name.toLowerCase();
      const takenCodes = new Set(MEM.guests.map((g) => String(g.passCode || '').toUpperCase()));
      const matched = MEM.guests.find(
        (g) => String(g.name || '').trim().toLowerCase() === lowerName && g.tier === tier
      );

      if (matched) {
        if (deviceId) {
          MEM.deviceLocks.set(deviceId, matched.id);
          writeThrough(() =>
            db.collection('device_locks').doc(deviceId).set({
              guestId: matched.id,
              passCode: matched.passCode,
              createdAt: matched.joinedAt,
            })
          );
        }
        const vipCount = INITIAL_VIP_TOTAL + MEM.vipAdded;
        const standardCount = INITIAL_STANDARD_TOTAL + MEM.standardAdded;
        return send(res, 200, {
          synced: true,
          alreadySynced: true,
          guest: formatGuestPublic(matched),
          vipCount,
          totalCount: vipCount + standardCount,
          nextVipCode: formatVipCode(vipCount + 1),
          nextStandardCode: formatStandardCode(standardCount + 1),
        });
      }

      let passCode;
      if (tier === 'aiub-vip') {
        const m = requestedPassCode.match(/^AIUB-VIP-(\d{4})$/);
        const parsedNum = m ? Number(m[1]) : 0;
        if (parsedNum > INITIAL_VIP_TOTAL && !takenCodes.has(requestedPassCode)) {
          passCode = formatVipCode(parsedNum);
          MEM.vipAdded = Math.max(MEM.vipAdded + 1, parsedNum - INITIAL_VIP_TOTAL);
        } else {
          MEM.vipAdded += 1;
          passCode = formatVipCode(INITIAL_VIP_TOTAL + MEM.vipAdded);
        }
      } else {
        const m = requestedPassCode.match(/^EBBQ-(\d{4})$/);
        const parsedNum = m ? Number(m[1]) : 0;
        if (parsedNum > INITIAL_STANDARD_TOTAL && !takenCodes.has(requestedPassCode)) {
          passCode = formatStandardCode(parsedNum);
          MEM.standardAdded = Math.max(MEM.standardAdded + 1, parsedNum - INITIAL_STANDARD_TOTAL);
        } else {
          MEM.standardAdded += 1;
          passCode = formatStandardCode(INITIAL_STANDARD_TOTAL + MEM.standardAdded);
        }
      }

      const nowMs = Date.now();
      const parsedJoinedMs = requestedJoinedAt ? Date.parse(requestedJoinedAt) : NaN;
      const safeJoinedAt = Number.isFinite(parsedJoinedMs)
        ? new Date(parsedJoinedMs).toISOString()
        : new Date(nowMs).toISOString();

      const guestId = `guest-${crypto.randomUUID().slice(0, 8)}`;
      const guest = {
        id: guestId,
        passCode,
        tier,
        name,
        location,
        ...(tier === 'aiub-vip' && department ? { department } : {}),
        role,
        shoutout,
        cheers: 1,
        joinedAt: safeJoinedAt,
        joinedAtMs: nowMs,
        ...(tier === 'aiub-vip' ? { isAiubStudent: true } : {}),
        isLive: true,
      };
      MEM.guests = [guest, ...MEM.guests].slice(0, 250);
      if (deviceId) MEM.deviceLocks.set(deviceId, guestId);

      const vipAddedSnap = MEM.vipAdded;
      const stdAddedSnap = MEM.standardAdded;
      writeThrough(async () => {
        await Promise.all([
          db.collection('meta').doc('counters').set({ vipAdded: vipAddedSnap, standardAdded: stdAddedSnap }, { merge: true }),
          db.collection('guests').doc(guestId).set(guest),
          ...(deviceId ? [db.collection('device_locks').doc(deviceId).set({ guestId, passCode, createdAt: guest.joinedAt })] : []),
        ]);
      });

      const vipCount = INITIAL_VIP_TOTAL + MEM.vipAdded;
      const standardCount = INITIAL_STANDARD_TOTAL + MEM.standardAdded;
      return send(res, 201, {
        synced: true,
        alreadySynced: false,
        guest: formatGuestPublic(guest),
        vipCount,
        totalCount: vipCount + standardCount,
        nextVipCode: formatVipCode(vipCount + 1),
        nextStandardCode: formatStandardCode(standardCount + 1),
      });
    }

    if (path === '/guests/cheer' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = safeId(body.id);
      if (!id) return send(res, 400, { error: 'Missing guest id.' });
      if (id.startsWith('seed-')) {
        MEM.seedCheers[id] = Number(MEM.seedCheers[id] || 0) + 1;
        writeThrough(() =>
          db.collection('seed_cheers').doc(id).set({ bonus: FieldValue.increment(1) }, { merge: true })
        );
        return send(res, 200, { id, bonus: MEM.seedCheers[id] });
      }
      const g = MEM.guests.find((x) => x.id === id);
      if (!g) return send(res, 404, { error: 'Guest not found.' });
      g.cheers = Number(g.cheers || 1) + 1;
      if (!id.startsWith('guest-live-')) {
        writeThrough(() => db.collection('guests').doc(id).update({ cheers: FieldValue.increment(1) }));
      }
      return send(res, 200, { guest: formatGuestPublic(g) });
    }

    // ---- POLLS ----
    if (path === '/polls' && req.method === 'GET') {
      const deviceId = safeId(url.searchParams.get('deviceId'));
      const myVotes = {};
      if (deviceId) {
        for (const pollId of Object.keys(VALID_POLL_OPTIONS)) {
          const opt = MEM.pollLocks.get(`${deviceId}_${pollId}`);
          if (opt) myVotes[pollId] = opt;
        }
      }
      return send(res, 200, { votes: MEM.polls, myVotes, totalVotes: buildPollTotals(MEM.polls) });
    }

    if (path === '/polls' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const pollId = safeId(body.pollId);
      const optionId = safeId(body.optionId);
      const deviceId = safeId(body.deviceId);
      if (!VALID_POLL_OPTIONS[pollId] || !VALID_POLL_OPTIONS[pollId].has(optionId)) {
        return send(res, 400, { error: 'Invalid poll option.' });
      }

      const lockKey = deviceId ? `${deviceId}_${pollId}` : '';
      if (lockKey && MEM.pollLocks.has(lockKey)) {
        return send(res, 200, {
          alreadyVoted: true,
          votes: MEM.polls,
          myVotes: { [pollId]: MEM.pollLocks.get(lockKey) },
          totalVotes: buildPollTotals(MEM.polls),
        });
      }

      MEM.polls[pollId][optionId] = Number(MEM.polls[pollId][optionId] || 0) + 1;
      if (lockKey) MEM.pollLocks.set(lockKey, optionId);

      const snapshotVotes = JSON.parse(JSON.stringify(MEM.polls));
      writeThrough(async () => {
        await Promise.all([
          db.collection('meta').doc('polls').set(snapshotVotes, { merge: true }),
          ...(lockKey
            ? [db.collection('poll_locks').doc(lockKey).set({ deviceId, pollId, optionId, createdAt: new Date().toISOString() })]
            : []),
        ]);
      });

      return send(res, 200, {
        alreadyVoted: false,
        votes: MEM.polls,
        myVotes: { [pollId]: optionId },
        totalVotes: buildPollTotals(MEM.polls),
      });
    }

    // ---- REACTIONS & BATASH ----
    if (path === '/reactions' && req.method === 'GET') {
      return send(res, 200, buildReactionsPayload());
    }

    if (path === '/reactions' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const key = String(body.key || '');
      if (key !== 'batash' && !VALID_REACTIONS.has(key)) {
        return send(res, 400, { error: 'Invalid reaction key.' });
      }
      MEM.reactionsRaw[key] = Number(MEM.reactionsRaw[key] || 0) + 1;
      writeThrough(() =>
        db.collection('meta').doc('reactions').set({ [key]: FieldValue.increment(1) }, { merge: true })
      );
      return send(res, 200, buildReactionsPayload());
    }

    // ---- LANTERNS ----
    if (path === '/lanterns' && req.method === 'GET') {
      return send(res, 200, { lanterns: MEM.lanterns });
    }

    if (path === '/lanterns' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim().slice(0, 24) || 'Dhaka Friend';
      const wish = String(body.wish || '').trim().slice(0, 100);
      if (!wish) return send(res, 400, { error: 'Write a short 2027 wish first!' });
      const colors = ['amber', 'ember', 'gold'];
      const nowMs = Date.now();
      const lantern = {
        id: `lantern-${crypto.randomUUID().slice(0, 8)}`,
        name,
        wish,
        createdAt: new Date(nowMs).toISOString(),
        createdAtMs: nowMs,
        color: colors[nowMs % colors.length],
      };
      MEM.lanterns = [lantern, ...MEM.lanterns].slice(0, 30);
      writeThrough(() => db.collection('lanterns').doc(lantern.id).set(lantern));
      return send(res, 201, { lantern, lanterns: MEM.lanterns });
    }

    // ---- NEON ROOFTOP WISH WALL ----
    if (path === '/wishes' && req.method === 'GET') {
      return send(res, 200, { wishes: MEM.wishes });
    }

    if (path === '/wishes' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim().slice(0, 26) || 'Dhaka Friend';
      const message = String(body.message || '').trim().slice(0, 140);
      if (!message) return send(res, 400, { error: 'Write a wish message first!' });
      const color = VALID_WISH_COLORS.has(body.color) ? body.color : 'gold';
      const tag = String(body.tag || '2027 Vibe').trim().slice(0, 20);
      const nowMs = Date.now();
      const wish = {
        id: `wish-${crypto.randomUUID().slice(0, 8)}`,
        name,
        message,
        color,
        tag,
        likes: 1,
        createdAt: new Date(nowMs).toISOString(),
        createdAtMs: nowMs,
      };
      MEM.wishes = [wish, ...MEM.wishes].slice(0, 40);
      writeThrough(() => db.collection('wishes').doc(wish.id).set(wish));
      return send(res, 201, { wish, wishes: MEM.wishes });
    }

    if (path === '/wishes/like' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = safeId(body.id);
      if (!id) return send(res, 400, { error: 'Missing wish id.' });
      const w = MEM.wishes.find((x) => x.id === id);
      if (!w) return send(res, 404, { error: 'Wish not found.' });
      w.likes = Number(w.likes || 0) + 1;
      writeThrough(() => db.collection('wishes').doc(id).update({ likes: FieldValue.increment(1) }));
      return send(res, 200, { likes: w.likes, id });
    }

    // ---- LIVE SONG DEDICATIONS ----
    if (path === '/dedications' && req.method === 'GET') {
      return send(res, 200, { dedications: MEM.dedications });
    }

    if (path === '/dedications' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const from = String(body.from || '').trim().slice(0, 26) || 'DJ Fan';
      const to = String(body.to || '').trim().slice(0, 26) || 'Whole Rooftop Squad';
      const songTitle = String(body.songTitle || '').trim().slice(0, 48) || 'Hookah Bar';
      const note = String(body.note || '').trim().slice(0, 90);
      const nowMs = Date.now();
      const dedication = {
        id: `ded-${crypto.randomUUID().slice(0, 8)}`,
        from,
        to,
        songTitle,
        note,
        createdAt: new Date(nowMs).toISOString(),
        createdAtMs: nowMs,
      };
      MEM.dedications = [dedication, ...MEM.dedications].slice(0, 20);
      writeThrough(() => db.collection('dedications').doc(dedication.id).set(dedication));
      return send(res, 201, { dedication, dedications: MEM.dedications });
    }

    // ---- LIVE ROOFTOP CHAT (100% Quota-Safe Shared Live Stream!) ----
    if (path === '/chat' && req.method === 'GET') {
      return send(res, 200, {
        messages: MEM.chatMessages.map(formatChatPublic),
        seedReactions: MEM.seedChatReactions,
        serverNowUtc: new Date().toISOString(),
      });
    }

    if (path === '/chat' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const senderName = String(body.senderName || '').trim().replace(/\s+/g, ' ').slice(0, 32);
      if (!senderName) return send(res, 400, { error: 'Please join the party to chat.' });
      const text = String(body.text || '').trim().slice(0, 240);
      const rawSticker = String(body.stickerId || '').trim();
      const stickerId = VALID_CHAT_STICKERS.has(rawSticker) ? rawSticker : '';
      if (!text && !stickerId) {
        return send(res, 400, { error: 'Write a message or pick a sticker first!' });
      }
      const senderTier = body.senderTier === 'aiub-vip' ? 'aiub-vip' : 'standard';
      const senderPassCode = String(body.senderPassCode || '').trim().slice(0, 24);
      const senderRole = VALID_ROLES.has(body.senderRole)
        ? body.senderRole
        : senderTier === 'aiub-vip'
          ? 'Grill Master'
          : 'Only Here to Eat';
      const senderDept = String(body.senderDept || '').trim().slice(0, 24);

      let replyTo = null;
      if (body.replyTo && typeof body.replyTo === 'object' && body.replyTo.id) {
        replyTo = {
          id: safeId(body.replyTo.id),
          senderName: String(body.replyTo.senderName || 'Guest').trim().slice(0, 28),
          preview: String(body.replyTo.preview || '').trim().slice(0, 72),
        };
      }

      const nowMs = Date.now();
      const msg = {
        id: `msg-${crypto.randomUUID().slice(0, 8)}`,
        senderName,
        senderTier,
        senderPassCode,
        senderRole,
        ...(senderDept ? { senderDept } : {}),
        ...(text ? { text } : {}),
        ...(stickerId ? { stickerId } : {}),
        ...(replyTo ? { replyTo } : {}),
        reactions: { fire: 0, laugh: 0, heart: 0, chicken: 0, boom: 0 },
        createdAt: new Date(nowMs).toISOString(),
        createdAtMs: nowMs,
      };
      MEM.chatMessages = [...MEM.chatMessages, msg].slice(-100);
      writeThrough(() => db.collection('chat_messages').doc(msg.id).set(msg));

      return send(res, 201, {
        message: formatChatPublic(msg),
        messages: MEM.chatMessages.map(formatChatPublic),
        seedReactions: MEM.seedChatReactions,
      });
    }

    if (path === '/chat/react' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = safeId(body.id);
      const emojiKey = String(body.emojiKey || '').trim();
      if (!id || !VALID_CHAT_REACTS.has(emojiKey)) {
        return send(res, 400, { error: 'Invalid reaction request.' });
      }
      const msg = MEM.chatMessages.find((m) => m.id === id);
      if (msg) {
        msg.reactions = msg.reactions || { fire: 0, laugh: 0, heart: 0, chicken: 0, boom: 0 };
        msg.reactions[emojiKey] = Number(msg.reactions[emojiKey] || 0) + 1;
        if (!id.startsWith('seed-chat-')) {
          writeThrough(() =>
            db.collection('chat_messages').doc(id).update({ [`reactions.${emojiKey}`]: FieldValue.increment(1) })
          );
        } else {
          writeThrough(() =>
            db.collection('seed_chat_reactions').doc(id).set({ [emojiKey]: FieldValue.increment(1) }, { merge: true })
          );
        }
        return send(res, 200, { id, emojiKey, reactions: { ...msg.reactions } });
      }
      if (id.startsWith('seed-chat-')) {
        MEM.seedChatReactions[id] = MEM.seedChatReactions[id] || { fire: 0, laugh: 0, heart: 0, chicken: 0, boom: 0 };
        MEM.seedChatReactions[id][emojiKey] = Number(MEM.seedChatReactions[id][emojiKey] || 0) + 1;
        writeThrough(() =>
          db.collection('seed_chat_reactions').doc(id).set({ [emojiKey]: FieldValue.increment(1) }, { merge: true })
        );
        return send(res, 200, { id, emojiKey, reactions: { ...MEM.seedChatReactions[id] } });
      }
      return send(res, 404, { error: 'Message not found.' });
    }

    // ---- BBQ FEAST COUNTER ----
    if (path === '/feast' && req.method === 'GET') {
      return send(res, 200, buildFeastPayload());
    }

    if (path === '/feast' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const itemId = String(body.itemId || '').trim();
      const count = Math.max(1, Math.min(6, Math.floor(Number(body.count || 1))));
      if (itemId === 'platter') {
        MEM.feastRaw.total += 5;
        MEM.feastRaw.leg += 1;
        MEM.feastRaw.paratha += 2;
        MEM.feastRaw.chutney += 1;
        MEM.feastRaw.drink += 1;
        writeThrough(() =>
          db.collection('meta').doc('feast').set(
            {
              total: FieldValue.increment(5),
              leg: FieldValue.increment(1),
              paratha: FieldValue.increment(2),
              chutney: FieldValue.increment(1),
              drink: FieldValue.increment(1),
            },
            { merge: true }
          )
        );
      } else if (VALID_FEAST_ITEMS.has(itemId)) {
        MEM.feastRaw.total += count;
        MEM.feastRaw[itemId] = Number(MEM.feastRaw[itemId] || 0) + count;
        writeThrough(() =>
          db.collection('meta').doc('feast').set(
            { total: FieldValue.increment(count), [itemId]: FieldValue.increment(count) },
            { merge: true }
          )
        );
      } else {
        return send(res, 400, { error: 'Invalid feast item.' });
      }
      return send(res, 200, buildFeastPayload());
    }

    // ---- LIVE WEBRTC VOICE CALL SIGNALING (100% In-Memory — ZERO Firestore Quota Usage!) ----
    if (path === '/call/peers' && req.method === 'GET') {
      const peers = getActiveCallPeers();
      return send(res, 200, { peers, count: peers.length });
    }

    if (path === '/call/join' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const peerId = safeId(body.peerId);
      if (!peerId) return send(res, 400, { error: 'Missing peerId.' });
      const now = Date.now();
      const peer = {
        peerId,
        name: String(body.name || 'Guest').trim().replace(/\s+/g, ' ').slice(0, 32),
        tier: body.tier === 'aiub-vip' ? 'aiub-vip' : 'standard',
        role: VALID_ROLES.has(body.role) ? body.role : 'Only Here to Eat',
        passCode: String(body.passCode || '').trim().slice(0, 24),
        muted: Boolean(body.muted),
        handRaised: false,
        reaction: '',
        reactionAtMs: 0,
        joinedAtMs: now,
        lastSeenMs: now,
      };
      MEM.callPeers.set(peerId, peer);
      const peers = getActiveCallPeers();
      return send(res, 200, { peer, peers });
    }

    if (path === '/call/heartbeat' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const peerId = safeId(body.peerId);
      if (!peerId) return send(res, 400, { error: 'Missing peerId.' });
      const now = Date.now();
      const existing = MEM.callPeers.get(peerId) || {
        peerId,
        name: String(body.name || 'Guest').trim().slice(0, 32),
        tier: 'standard',
        role: 'Only Here to Eat',
        passCode: '',
        muted: false,
        handRaised: false,
        reaction: '',
        reactionAtMs: 0,
        joinedAtMs: now,
      };
      existing.lastSeenMs = now;
      if (typeof body.muted === 'boolean') existing.muted = body.muted;
      if (typeof body.handRaised === 'boolean') existing.handRaised = body.handRaised;
      if (body.reaction && typeof body.reaction === 'string') {
        existing.reaction = body.reaction.slice(0, 8);
        existing.reactionAtMs = now;
      }
      MEM.callPeers.set(peerId, existing);

      const peers = getActiveCallPeers();
      const signals = [];
      const keep = [];
      for (const s of MEM.callSignals) {
        if (s.toPeerId === peerId) signals.push(s);
        else keep.push(s);
      }
      MEM.callSignals = keep;
      signals.sort((a, b) => a.createdAtMs - b.createdAtMs);
      return send(res, 200, { peers, signals });
    }

    if (path === '/call/signal' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const fromPeerId = safeId(body.fromPeerId);
      const toPeerId = safeId(body.toPeerId);
      const type = String(body.type || '').trim();
      if (!fromPeerId || !toPeerId || !['offer', 'answer', 'ice'].includes(type)) {
        return send(res, 400, { error: 'Invalid signal.' });
      }
      const sigId = `sig-${crypto.randomUUID().slice(0, 12)}`;
      MEM.callSignals.push({
        id: sigId,
        fromPeerId,
        toPeerId,
        type,
        payload: body.payload ?? null,
        createdAtMs: Date.now(),
      });
      if (MEM.callSignals.length > 400) {
        MEM.callSignals = MEM.callSignals.slice(-400);
      }
      return send(res, 201, { ok: true, id: sigId });
    }

    if (path === '/call/leave' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const peerId = safeId(body.peerId);
      if (peerId) {
        MEM.callPeers.delete(peerId);
        MEM.callSignals = MEM.callSignals.filter((s) => s.toPeerId !== peerId && s.fromPeerId !== peerId);
      }
      return send(res, 200, { ok: true });
    }

    // ---- LIVE SYNCED A–Z PLAYER NAME GUESS & PARTY GAME (100% In-Memory — ZERO Firestore Quota Usage!) ----
    if (path === '/game' && req.method === 'GET') {
      return send(res, 200, { game: MEM.liveGame, serverNowMs: Date.now() });
    }

    if (path === '/game' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = String(body.action || '').trim();
      const cur = MEM.liveGame;
      const scores = { ...(cur.scores || {}) };

      if (action === 'start') {
        const rawLetter = String(body.letter || 'D').toUpperCase().replace(/[^A-Z]/g, '');
        const letter = rawLetter.slice(0, 1) || 'D';
        const category = ['cricket', 'football', 'both'].includes(body.category)
          ? body.category
          : 'both';
        MEM.liveGame = {
          mode: 'az',
          roundId: `r-${Date.now().toString(36)}`,
          letter,
          category,
          askedBy: String(body.askedBy || 'Host').trim().slice(0, 28),
          targetName: String(body.targetName || 'Everyone on Call').trim().slice(0, 28),
          promptText: '',
          startedAtMs: Date.now(),
          revealed: false,
          winnerName: '',
          winningGuess: '',
          guesses: [],
          scores,
        };
      } else if (action === 'prompt') {
        MEM.liveGame = {
          ...cur,
          mode: 'prompt',
          roundId: `p-${Date.now().toString(36)}`,
          askedBy: String(body.askedBy || 'Host').trim().slice(0, 28),
          targetName: String(body.targetName || 'Everyone on Call').trim().slice(0, 28),
          promptText: String(body.promptText || '').trim().slice(0, 180),
          startedAtMs: Date.now(),
          revealed: false,
          winnerName: '',
          winningGuess: '',
          guesses: [],
          scores,
        };
      } else if (action === 'guess') {
        const name = String(body.name || 'Guest').trim().slice(0, 28);
        const text = String(body.text || '').trim().slice(0, 48);
        if (text) {
          const isCorrect = Boolean(body.isCorrect);
          const guess = {
            id: `g-${crypto.randomUUID().slice(0, 8)}`,
            name,
            text,
            isCorrect,
            createdAt: new Date().toISOString(),
          };
          const guesses = [...(Array.isArray(cur.guesses) ? cur.guesses : []), guess].slice(-15);
          let winnerName = cur.winnerName || '';
          let winningGuess = cur.winningGuess || '';
          let revealed = Boolean(cur.revealed);
          if (isCorrect && !winnerName) {
            winnerName = name;
            winningGuess = text;
            revealed = true;
            scores[name] = Number(scores[name] || 0) + 10;
          }
          MEM.liveGame = { ...cur, guesses, winnerName, winningGuess, revealed, scores };
        }
      } else if (action === 'award') {
        const winnerName = String(body.winnerName || '').trim().slice(0, 28);
        const winningGuess = String(body.winningGuess || '').trim().slice(0, 48);
        if (winnerName) {
          scores[winnerName] = Number(scores[winnerName] || 0) + 10;
        }
        MEM.liveGame = {
          ...cur,
          winnerName: winnerName || cur.winnerName,
          winningGuess: winningGuess || cur.winningGuess,
          revealed: true,
          scores,
        };
      } else if (action === 'reveal') {
        MEM.liveGame = { ...cur, revealed: true };
      }

      return send(res, 200, { game: MEM.liveGame, serverNowMs: Date.now() });
    }

    return send(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[store-error]', err);
    return send(res, 500, { error: err instanceof Error ? err.message : 'Internal error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`dhaka-ebbg-store listening on :${PORT} (db=${DATABASE_ID}, mode=in-memory+write-through)`);
});
