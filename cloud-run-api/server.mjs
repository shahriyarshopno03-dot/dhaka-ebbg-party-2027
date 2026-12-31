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

function buildFeastPayload(raw = {}) {
  const items = {};
  for (const [k, def] of Object.entries(DEFAULT_FEAST_ITEMS)) {
    items[k] = def + Number(raw[k] || 0);
  }
  const totalServed = DEFAULT_FEAST_TOTAL + Number(raw.total || 0);
  return { totalServed, items };
}

function formatChatMessage(d) {
  const data = d.data() || {};
  const rx = data.reactions || {};
  return {
    id: data.id || d.id,
    senderName: data.senderName || 'Dhaka Friend',
    senderTier: data.senderTier === 'aiub-vip' ? 'aiub-vip' : 'standard',
    senderPassCode: data.senderPassCode || '',
    senderRole: data.senderRole || 'Only Here to Eat',
    ...(data.senderDept ? { senderDept: data.senderDept } : {}),
    ...(data.text ? { text: data.text } : {}),
    ...(data.stickerId ? { stickerId: data.stickerId } : {}),
    ...(data.replyTo && data.replyTo.id ? { replyTo: data.replyTo } : {}),
    reactions: {
      fire: Number(rx.fire || 0),
      laugh: Number(rx.laugh || 0),
      heart: Number(rx.heart || 0),
      chicken: Number(rx.chicken || 0),
      boom: Number(rx.boom || 0),
    },
    createdAt: data.createdAt,
  };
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
      return send(res, 200, { ok: true, db: DATABASE_ID, now: new Date().toISOString() });
    }

    // ---- GUESTS ----
    if (path === '/guests' && req.method === 'GET') {
      const deviceId = safeId(url.searchParams.get('deviceId'));
      const [guestsSnap, countersDoc, seedCheersSnap, lockDoc] = await Promise.all([
        db.collection('guests').orderBy('joinedAtMs', 'desc').limit(200).get(),
        db.collection('meta').doc('counters').get(),
        db.collection('seed_cheers').get(),
        deviceId ? db.collection('device_locks').doc(deviceId).get() : Promise.resolve(null),
      ]);

      const guests = guestsSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          passCode: data.passCode,
          tier: data.tier,
          name: data.name,
          location: data.location,
          ...(data.department ? { department: data.department } : {}),
          role: data.role,
          shoutout: data.shoutout || '',
          cheers: Number(data.cheers || 1),
          joinedAt: data.joinedAt,
          ...(data.isAiubStudent ? { isAiubStudent: true } : {}),
          isLive: true,
        };
      });

      const counters = countersDoc.exists ? countersDoc.data() || {} : {};
      const vipAdded = Number(counters.vipAdded || 0);
      const standardAdded = Number(counters.standardAdded || 0);

      const seedCheers = {};
      for (const doc of seedCheersSnap.docs) {
        seedCheers[doc.id] = Number(doc.data()?.bonus || 0);
      }

      let myPass = null;
      if (lockDoc && lockDoc.exists) {
        const lockedGuestId = lockDoc.data()?.guestId;
        if (lockedGuestId) {
          myPass = guests.find((g) => g.id === lockedGuestId) || null;
          if (!myPass) {
            const gDoc = await db.collection('guests').doc(lockedGuestId).get();
            if (gDoc.exists) {
              const data = gDoc.data();
              myPass = {
                id: data.id || gDoc.id,
                passCode: data.passCode,
                tier: data.tier,
                name: data.name,
                location: data.location,
                ...(data.department ? { department: data.department } : {}),
                role: data.role,
                shoutout: data.shoutout || '',
                cheers: Number(data.cheers || 1),
                joinedAt: data.joinedAt,
                ...(data.isAiubStudent ? { isAiubStudent: true } : {}),
                isLive: true,
              };
            }
          }
        }
      }

      const vipCount = INITIAL_VIP_TOTAL + vipAdded;
      const standardCount = INITIAL_STANDARD_TOTAL + standardAdded;
      return send(res, 200, {
        guests,
        vipCount,
        standardCount,
        totalCount: vipCount + standardCount,
        nextVipCode: formatVipCode(vipCount + 1),
        nextStandardCode: formatStandardCode(standardCount + 1),
        seedCheers,
        myPass,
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

      const result = await db.runTransaction(async (tx) => {
        const countersRef = db.collection('meta').doc('counters');
        const lockRef = deviceId ? db.collection('device_locks').doc(deviceId) : null;

        const [countersSnap, lockSnap] = await Promise.all([
          tx.get(countersRef),
          lockRef ? tx.get(lockRef) : Promise.resolve(null),
        ]);

        const counters = countersSnap.exists ? countersSnap.data() || {} : {};
        let vipAdded = Number(counters.vipAdded || 0);
        let standardAdded = Number(counters.standardAdded || 0);

        if (lockSnap && lockSnap.exists) {
          const existingId = lockSnap.data()?.guestId;
          if (existingId) {
            const existingSnap = await tx.get(db.collection('guests').doc(existingId));
            if (existingSnap.exists) {
              const ex = existingSnap.data();
              const vipCount = INITIAL_VIP_TOTAL + vipAdded;
              const standardCount = INITIAL_STANDARD_TOTAL + standardAdded;
              return {
                alreadyClaimed: true,
                guest: {
                  id: ex.id || existingSnap.id,
                  passCode: ex.passCode,
                  tier: ex.tier,
                  name: ex.name,
                  location: ex.location,
                  ...(ex.department ? { department: ex.department } : {}),
                  role: ex.role,
                  shoutout: ex.shoutout || '',
                  cheers: Number(ex.cheers || 1),
                  joinedAt: ex.joinedAt,
                  ...(ex.isAiubStudent ? { isAiubStudent: true } : {}),
                  isLive: true,
                },
                vipCount,
                totalCount: vipCount + standardCount,
                nextVipCode: formatVipCode(vipCount + 1),
                nextStandardCode: formatStandardCode(standardCount + 1),
              };
            }
          }
        }

        let passCode;
        if (tier === 'aiub-vip') {
          vipAdded += 1;
          passCode = formatVipCode(INITIAL_VIP_TOTAL + vipAdded);
        } else {
          standardAdded += 1;
          passCode = formatStandardCode(INITIAL_STANDARD_TOTAL + standardAdded);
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
        };

        tx.set(countersRef, { vipAdded, standardAdded }, { merge: true });
        tx.set(db.collection('guests').doc(guestId), guest);
        if (lockRef) {
          tx.set(lockRef, { guestId, passCode, createdAt: guest.joinedAt });
        }

        const vipCount = INITIAL_VIP_TOTAL + vipAdded;
        const standardCount = INITIAL_STANDARD_TOTAL + standardAdded;
        return {
          alreadyClaimed: false,
          guest: { ...guest, isLive: true },
          vipCount,
          totalCount: vipCount + standardCount,
          nextVipCode: formatVipCode(vipCount + 1),
          nextStandardCode: formatStandardCode(standardCount + 1),
        };
      });

      return send(res, result.alreadyClaimed ? 409 : 201, result);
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

      const result = await db.runTransaction(async (tx) => {
        const countersRef = db.collection('meta').doc('counters');
        const lockRef = deviceId ? db.collection('device_locks').doc(deviceId) : null;
        const guestsQuery = db.collection('guests').orderBy('joinedAtMs', 'desc').limit(200);

        const [countersSnap, lockSnap, guestsSnap] = await Promise.all([
          tx.get(countersRef),
          lockRef ? tx.get(lockRef) : Promise.resolve(null),
          tx.get(guestsQuery),
        ]);

        const counters = countersSnap.exists ? countersSnap.data() || {} : {};
        let vipAdded = Number(counters.vipAdded || 0);
        let standardAdded = Number(counters.standardAdded || 0);

        const formatGuestDoc = (ex, docId) => ({
          id: ex.id || docId,
          passCode: ex.passCode,
          tier: ex.tier,
          name: ex.name,
          location: ex.location,
          ...(ex.department ? { department: ex.department } : {}),
          role: ex.role,
          shoutout: ex.shoutout || '',
          cheers: Number(ex.cheers || 1),
          joinedAt: ex.joinedAt,
          ...(ex.isAiubStudent ? { isAiubStudent: true } : {}),
          isLive: true,
        });

        // 1) Device already locked to an existing cloud guest
        if (lockSnap && lockSnap.exists) {
          const existingId = lockSnap.data()?.guestId;
          if (existingId) {
            const existingSnap = await tx.get(db.collection('guests').doc(existingId));
            if (existingSnap.exists) {
              const vipCount = INITIAL_VIP_TOTAL + vipAdded;
              const standardCount = INITIAL_STANDARD_TOTAL + standardAdded;
              return {
                synced: true,
                alreadySynced: true,
                guest: formatGuestDoc(existingSnap.data(), existingSnap.id),
                vipCount,
                totalCount: vipCount + standardCount,
                nextVipCode: formatVipCode(vipCount + 1),
                nextStandardCode: formatStandardCode(standardCount + 1),
              };
            }
          }
        }

        // 2) Deduplicate if same name + tier already exists in cloud
        const lowerName = name.toLowerCase();
        const takenCodes = new Set();
        let matchedDoc = null;
        for (const d of guestsSnap.docs) {
          const data = d.data() || {};
          if (data.passCode) takenCodes.add(String(data.passCode).toUpperCase());
          if (
            !matchedDoc &&
            String(data.name || '').trim().toLowerCase() === lowerName &&
            data.tier === tier
          ) {
            matchedDoc = d;
          }
        }

        if (matchedDoc) {
          const matchedGuest = formatGuestDoc(matchedDoc.data(), matchedDoc.id);
          if (lockRef) {
            tx.set(lockRef, {
              guestId: matchedGuest.id,
              passCode: matchedGuest.passCode,
              createdAt: matchedGuest.joinedAt,
            });
          }
          const vipCount = INITIAL_VIP_TOTAL + vipAdded;
          const standardCount = INITIAL_STANDARD_TOTAL + standardAdded;
          return {
            synced: true,
            alreadySynced: true,
            guest: matchedGuest,
            vipCount,
            totalCount: vipCount + standardCount,
            nextVipCode: formatVipCode(vipCount + 1),
            nextStandardCode: formatStandardCode(standardCount + 1),
          };
        }

        // 3) Preserve original passCode if valid, above seed base, and untaken
        let passCode;
        if (tier === 'aiub-vip') {
          const m = requestedPassCode.match(/^AIUB-VIP-(\d{4})$/);
          const parsedNum = m ? Number(m[1]) : 0;
          if (parsedNum > INITIAL_VIP_TOTAL && !takenCodes.has(requestedPassCode)) {
            passCode = formatVipCode(parsedNum);
            vipAdded = Math.max(vipAdded + 1, parsedNum - INITIAL_VIP_TOTAL);
          } else {
            vipAdded += 1;
            passCode = formatVipCode(INITIAL_VIP_TOTAL + vipAdded);
          }
        } else {
          const m = requestedPassCode.match(/^EBBQ-(\d{4})$/);
          const parsedNum = m ? Number(m[1]) : 0;
          if (parsedNum > INITIAL_STANDARD_TOTAL && !takenCodes.has(requestedPassCode)) {
            passCode = formatStandardCode(parsedNum);
            standardAdded = Math.max(standardAdded + 1, parsedNum - INITIAL_STANDARD_TOTAL);
          } else {
            standardAdded += 1;
            passCode = formatStandardCode(INITIAL_STANDARD_TOTAL + standardAdded);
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
        };

        tx.set(countersRef, { vipAdded, standardAdded }, { merge: true });
        tx.set(db.collection('guests').doc(guestId), guest);
        if (lockRef) {
          tx.set(lockRef, { guestId, passCode, createdAt: guest.joinedAt });
        }

        const vipCount = INITIAL_VIP_TOTAL + vipAdded;
        const standardCount = INITIAL_STANDARD_TOTAL + standardAdded;
        return {
          synced: true,
          alreadySynced: false,
          guest: { ...guest, isLive: true },
          vipCount,
          totalCount: vipCount + standardCount,
          nextVipCode: formatVipCode(vipCount + 1),
          nextStandardCode: formatStandardCode(standardCount + 1),
        };
      });

      return send(res, result.alreadySynced ? 200 : 201, result);
    }

    if (path === '/guests/cheer' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = safeId(body.id);
      if (!id) return send(res, 400, { error: 'Missing guest id.' });
      if (id.startsWith('seed-')) {
        const ref = db.collection('seed_cheers').doc(id);
        await ref.set({ bonus: FieldValue.increment(1) }, { merge: true });
        const snap = await ref.get();
        return send(res, 200, { id, bonus: Number(snap.data()?.bonus || 1) });
      }
      const ref = db.collection('guests').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return send(res, 404, { error: 'Guest not found.' });
      await ref.update({ cheers: FieldValue.increment(1) });
      const updated = await ref.get();
      return send(res, 200, { guest: { ...updated.data(), isLive: true } });
    }

    // ---- POLLS ----
    if (path === '/polls' && req.method === 'GET') {
      const deviceId = safeId(url.searchParams.get('deviceId'));
      const [pollsDoc, locksSnap] = await Promise.all([
        db.collection('meta').doc('polls').get(),
        deviceId
          ? db.collection('poll_locks').where('deviceId', '==', deviceId).get()
          : Promise.resolve(null),
      ]);
      const votes = normalizeVotes(pollsDoc.exists ? pollsDoc.data() : null);
      const myVotes = {};
      if (locksSnap) {
        for (const doc of locksSnap.docs) {
          const d = doc.data();
          if (d.pollId && d.optionId) myVotes[d.pollId] = d.optionId;
        }
      }
      return send(res, 200, { votes, myVotes, totalVotes: buildPollTotals(votes) });
    }

    if (path === '/polls' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const pollId = safeId(body.pollId);
      const optionId = safeId(body.optionId);
      const deviceId = safeId(body.deviceId);
      if (!VALID_POLL_OPTIONS[pollId] || !VALID_POLL_OPTIONS[pollId].has(optionId)) {
        return send(res, 400, { error: 'Invalid poll option.' });
      }

      const result = await db.runTransaction(async (tx) => {
        const pollsRef = db.collection('meta').doc('polls');
        const lockRef = deviceId
          ? db.collection('poll_locks').doc(`${deviceId}_${pollId}`)
          : null;
        const [pollsSnap, lockSnap] = await Promise.all([
          tx.get(pollsRef),
          lockRef ? tx.get(lockRef) : Promise.resolve(null),
        ]);
        const votes = normalizeVotes(pollsSnap.exists ? pollsSnap.data() : null);

        if (lockSnap && lockSnap.exists) {
          return {
            alreadyVoted: true,
            votes,
            myVotes: { [pollId]: lockSnap.data()?.optionId || optionId },
            totalVotes: buildPollTotals(votes),
          };
        }

        votes[pollId][optionId] = Number(votes[pollId][optionId] || 0) + 1;
        tx.set(pollsRef, votes, { merge: true });
        if (lockRef) {
          tx.set(lockRef, { deviceId, pollId, optionId, createdAt: new Date().toISOString() });
        }
        return {
          alreadyVoted: false,
          votes,
          myVotes: { [pollId]: optionId },
          totalVotes: buildPollTotals(votes),
        };
      });
      return send(res, 200, result);
    }

    // ---- REACTIONS & BATASH ----
    if (path === '/reactions' && req.method === 'GET') {
      const snap = await db.collection('meta').doc('reactions').get();
      const raw = snap.exists ? snap.data() || {} : {};
      const reactions = {
        fire: DEFAULT_REACTIONS.fire + Number(raw.fire || 0),
        chicken: DEFAULT_REACTIONS.chicken + Number(raw.chicken || 0),
        boom: DEFAULT_REACTIONS.boom + Number(raw.boom || 0),
        vibe: DEFAULT_REACTIONS.vibe + Number(raw.vibe || 0),
        drinks: DEFAULT_REACTIONS.drinks + Number(raw.drinks || 0),
      };
      const batashCount = DEFAULT_BATASH + Number(raw.batash || 0);
      return send(res, 200, { reactions, batashCount });
    }

    if (path === '/reactions' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const key = String(body.key || '');
      if (key !== 'batash' && !VALID_REACTIONS.has(key)) {
        return send(res, 400, { error: 'Invalid reaction key.' });
      }
      const ref = db.collection('meta').doc('reactions');
      await ref.set({ [key]: FieldValue.increment(1) }, { merge: true });
      const snap = await ref.get();
      const raw = snap.data() || {};
      const reactions = {
        fire: DEFAULT_REACTIONS.fire + Number(raw.fire || 0),
        chicken: DEFAULT_REACTIONS.chicken + Number(raw.chicken || 0),
        boom: DEFAULT_REACTIONS.boom + Number(raw.boom || 0),
        vibe: DEFAULT_REACTIONS.vibe + Number(raw.vibe || 0),
        drinks: DEFAULT_REACTIONS.drinks + Number(raw.drinks || 0),
      };
      const batashCount = DEFAULT_BATASH + Number(raw.batash || 0);
      return send(res, 200, { reactions, batashCount });
    }

    // ---- LANTERNS ----
    if (path === '/lanterns' && req.method === 'GET') {
      const snap = await db.collection('lanterns').orderBy('createdAtMs', 'desc').limit(30).get();
      const lanterns = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          wish: data.wish,
          createdAt: data.createdAt,
          color: data.color || 'gold',
        };
      });
      return send(res, 200, { lanterns });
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
      await db.collection('lanterns').doc(lantern.id).set(lantern);
      const snap = await db.collection('lanterns').orderBy('createdAtMs', 'desc').limit(30).get();
      const lanterns = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          wish: data.wish,
          createdAt: data.createdAt,
          color: data.color || 'gold',
        };
      });
      return send(res, 201, { lantern, lanterns });
    }

    // ---- NEON ROOFTOP WISH WALL ----
    if (path === '/wishes' && req.method === 'GET') {
      const snap = await db.collection('wishes').orderBy('createdAtMs', 'desc').limit(40).get();
      const wishes = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          message: data.message,
          color: data.color || 'gold',
          tag: data.tag || '2027 Vibe',
          likes: Number(data.likes || 0),
          createdAt: data.createdAt,
        };
      });
      return send(res, 200, { wishes });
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
      await db.collection('wishes').doc(wish.id).set(wish);
      const snap = await db.collection('wishes').orderBy('createdAtMs', 'desc').limit(40).get();
      const wishes = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          name: data.name,
          message: data.message,
          color: data.color || 'gold',
          tag: data.tag || '2027 Vibe',
          likes: Number(data.likes || 0),
          createdAt: data.createdAt,
        };
      });
      return send(res, 201, { wish, wishes });
    }

    if (path === '/wishes/like' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = safeId(body.id);
      if (!id) return send(res, 400, { error: 'Missing wish id.' });
      const ref = db.collection('wishes').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return send(res, 404, { error: 'Wish not found.' });
      await ref.update({ likes: FieldValue.increment(1) });
      const updated = await ref.get();
      return send(res, 200, { likes: Number(updated.data()?.likes || 1), id });
    }

    // ---- LIVE SONG DEDICATIONS ----
    if (path === '/dedications' && req.method === 'GET') {
      const snap = await db.collection('dedications').orderBy('createdAtMs', 'desc').limit(20).get();
      const dedications = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          from: data.from,
          to: data.to,
          songTitle: data.songTitle,
          note: data.note || '',
          createdAt: data.createdAt,
        };
      });
      return send(res, 200, { dedications });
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
      await db.collection('dedications').doc(dedication.id).set(dedication);
      const snap = await db.collection('dedications').orderBy('createdAtMs', 'desc').limit(20).get();
      const dedications = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: data.id || d.id,
          from: data.from,
          to: data.to,
          songTitle: data.songTitle,
          note: data.note || '',
          createdAt: data.createdAt,
        };
      });
      return send(res, 201, { dedication, dedications });
    }

    // ---- LIVE ROOFTOP CHAT ----
    if (path === '/chat' && req.method === 'GET') {
      const [chatSnap, seedReactSnap] = await Promise.all([
        db.collection('chat_messages').orderBy('createdAtMs', 'desc').limit(80).get(),
        db.collection('seed_chat_reactions').get(),
      ]);
      const messages = chatSnap.docs.map(formatChatMessage).reverse();
      const seedReactions = {};
      for (const doc of seedReactSnap.docs) {
        const d = doc.data() || {};
        seedReactions[doc.id] = {
          fire: Number(d.fire || 0),
          laugh: Number(d.laugh || 0),
          heart: Number(d.heart || 0),
          chicken: Number(d.chicken || 0),
          boom: Number(d.boom || 0),
        };
      }
      return send(res, 200, { messages, seedReactions, serverNowUtc: new Date().toISOString() });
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
      await db.collection('chat_messages').doc(msg.id).set(msg);
      const [chatSnap, seedReactSnap] = await Promise.all([
        db.collection('chat_messages').orderBy('createdAtMs', 'desc').limit(80).get(),
        db.collection('seed_chat_reactions').get(),
      ]);
      const messages = chatSnap.docs.map(formatChatMessage).reverse();
      const seedReactions = {};
      for (const doc of seedReactSnap.docs) {
        const d = doc.data() || {};
        seedReactions[doc.id] = {
          fire: Number(d.fire || 0),
          laugh: Number(d.laugh || 0),
          heart: Number(d.heart || 0),
          chicken: Number(d.chicken || 0),
          boom: Number(d.boom || 0),
        };
      }
      return send(res, 201, { message: msg, messages, seedReactions });
    }

    if (path === '/chat/react' && req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = safeId(body.id);
      const emojiKey = String(body.emojiKey || '').trim();
      if (!id || !VALID_CHAT_REACTS.has(emojiKey)) {
        return send(res, 400, { error: 'Invalid reaction request.' });
      }
      if (id.startsWith('seed-chat-')) {
        const ref = db.collection('seed_chat_reactions').doc(id);
        await ref.set({ [emojiKey]: FieldValue.increment(1) }, { merge: true });
        const snap = await ref.get();
        const d = snap.data() || {};
        return send(res, 200, {
          id,
          emojiKey,
          reactions: {
            fire: Number(d.fire || 0),
            laugh: Number(d.laugh || 0),
            heart: Number(d.heart || 0),
            chicken: Number(d.chicken || 0),
            boom: Number(d.boom || 0),
          },
        });
      }
      const ref = db.collection('chat_messages').doc(id);
      const snap = await ref.get();
      if (!snap.exists) return send(res, 404, { error: 'Message not found.' });
      await ref.update({ [`reactions.${emojiKey}`]: FieldValue.increment(1) });
      const updated = await ref.get();
      const rx = updated.data()?.reactions || {};
      return send(res, 200, {
        id,
        emojiKey,
        reactions: {
          fire: Number(rx.fire || 0),
          laugh: Number(rx.laugh || 0),
          heart: Number(rx.heart || 0),
          chicken: Number(rx.chicken || 0),
          boom: Number(rx.boom || 0),
        },
      });
    }

    // ---- BBQ FEAST COUNTER ----
    if (path === '/feast' && req.method === 'GET') {
      const snap = await db.collection('meta').doc('feast').get();
      return send(res, 200, buildFeastPayload(snap.exists ? snap.data() : {}));
    }

    if (path === '/feast' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const itemId = String(body.itemId || '').trim();
      const count = Math.max(1, Math.min(6, Math.floor(Number(body.count || 1))));
      const ref = db.collection('meta').doc('feast');
      if (itemId === 'platter') {
        await ref.set(
          {
            total: FieldValue.increment(5),
            leg: FieldValue.increment(1),
            paratha: FieldValue.increment(2),
            chutney: FieldValue.increment(1),
            drink: FieldValue.increment(1),
          },
          { merge: true }
        );
      } else if (VALID_FEAST_ITEMS.has(itemId)) {
        await ref.set(
          {
            total: FieldValue.increment(count),
            [itemId]: FieldValue.increment(count),
          },
          { merge: true }
        );
      } else {
        return send(res, 400, { error: 'Invalid feast item.' });
      }
      const snap = await ref.get();
      return send(res, 200, buildFeastPayload(snap.exists ? snap.data() : {}));
    }

    // ---- LIVE WEBRTC VOICE CALL SIGNALING ----
    const PEER_TTL_MS = 28000;

    async function loadActiveCallPeers() {
      const now = Date.now();
      const snap = await db.collection('call_peers').limit(30).get();
      const peers = [];
      const expiredRefs = [];
      for (const d of snap.docs) {
        const data = d.data() || {};
        if (now - Number(data.lastSeenMs || 0) > PEER_TTL_MS) {
          expiredRefs.push(d.ref);
          continue;
        }
        peers.push({
          peerId: data.peerId || d.id,
          name: data.name || 'Guest',
          tier: data.tier === 'aiub-vip' ? 'aiub-vip' : 'standard',
          role: data.role || 'Only Here to Eat',
          passCode: data.passCode || '',
          muted: Boolean(data.muted),
          handRaised: Boolean(data.handRaised),
          reaction: data.reaction || '',
          reactionAtMs: Number(data.reactionAtMs || 0),
          joinedAtMs: Number(data.joinedAtMs || now),
        });
      }
      if (expiredRefs.length > 0) {
        const batch = db.batch();
        for (const r of expiredRefs) batch.delete(r);
        batch.commit().catch(() => {});
      }
      peers.sort((a, b) => a.joinedAtMs - b.joinedAtMs);
      return peers;
    }

    if (path === '/call/peers' && req.method === 'GET') {
      const peers = await loadActiveCallPeers();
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
      await db.collection('call_peers').doc(peerId).set(peer);
      const peers = await loadActiveCallPeers();
      return send(res, 200, { peer, peers });
    }

    if (path === '/call/heartbeat' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const peerId = safeId(body.peerId);
      if (!peerId) return send(res, 400, { error: 'Missing peerId.' });
      const now = Date.now();
      const patch = { lastSeenMs: now };
      if (typeof body.muted === 'boolean') patch.muted = body.muted;
      if (typeof body.handRaised === 'boolean') patch.handRaised = body.handRaised;
      if (body.reaction && typeof body.reaction === 'string') {
        patch.reaction = body.reaction.slice(0, 8);
        patch.reactionAtMs = now;
      }
      await db.collection('call_peers').doc(peerId).set(patch, { merge: true });

      const [peers, sigSnap] = await Promise.all([
        loadActiveCallPeers(),
        db.collection('call_signals').where('toPeerId', '==', peerId).limit(40).get(),
      ]);

      const signals = [];
      if (!sigSnap.empty) {
        const batch = db.batch();
        for (const d of sigSnap.docs) {
          const data = d.data() || {};
          signals.push({
            id: d.id,
            fromPeerId: data.fromPeerId,
            toPeerId: data.toPeerId,
            type: data.type,
            payload: data.payload,
            createdAtMs: Number(data.createdAtMs || 0),
          });
          batch.delete(d.ref);
        }
        await batch.commit().catch(() => {});
        signals.sort((a, b) => a.createdAtMs - b.createdAtMs);
      }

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
      await db.collection('call_signals').doc(sigId).set({
        fromPeerId,
        toPeerId,
        type,
        payload: body.payload ?? null,
        createdAtMs: Date.now(),
      });
      return send(res, 201, { ok: true, id: sigId });
    }

    if (path === '/call/leave' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const peerId = safeId(body.peerId);
      if (peerId) {
        await db.collection('call_peers').doc(peerId).delete().catch(() => {});
        const leftSigs = await db.collection('call_signals').where('toPeerId', '==', peerId).limit(30).get();
        if (!leftSigs.empty) {
          const batch = db.batch();
          for (const d of leftSigs.docs) batch.delete(d.ref);
          await batch.commit().catch(() => {});
        }
      }
      return send(res, 200, { ok: true });
    }

    // ---- LIVE SYNCED A–Z PLAYER NAME GUESS & PARTY GAME ----
    const DEFAULT_GAME = {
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
    };

    if (path === '/game' && req.method === 'GET') {
      const snap = await db.collection('meta').doc('live_game').get();
      const state = snap.exists ? { ...DEFAULT_GAME, ...(snap.data() || {}) } : DEFAULT_GAME;
      return send(res, 200, { game: state, serverNowMs: Date.now() });
    }

    if (path === '/game' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = String(body.action || '').trim();
      const ref = db.collection('meta').doc('live_game');

      const result = await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref);
        const cur = snap.exists ? { ...DEFAULT_GAME, ...(snap.data() || {}) } : { ...DEFAULT_GAME };
        const scores = { ...(cur.scores || {}) };

        if (action === 'start') {
          const rawLetter = String(body.letter || 'D').toUpperCase().replace(/[^A-Z]/g, '');
          const letter = rawLetter.slice(0, 1) || 'D';
          const category = ['cricket', 'football', 'both'].includes(body.category)
            ? body.category
            : 'both';
          const next = {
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
          tx.set(ref, next);
          return next;
        }

        if (action === 'prompt') {
          const next = {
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
          tx.set(ref, next);
          return next;
        }

        if (action === 'guess') {
          const name = String(body.name || 'Guest').trim().slice(0, 28);
          const text = String(body.text || '').trim().slice(0, 48);
          if (!text) return cur;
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
          const next = { ...cur, guesses, winnerName, winningGuess, revealed, scores };
          tx.set(ref, next);
          return next;
        }

        if (action === 'award') {
          const winnerName = String(body.winnerName || '').trim().slice(0, 28);
          const winningGuess = String(body.winningGuess || '').trim().slice(0, 48);
          if (winnerName) {
            scores[winnerName] = Number(scores[winnerName] || 0) + 10;
          }
          const next = {
            ...cur,
            winnerName: winnerName || cur.winnerName,
            winningGuess: winningGuess || cur.winningGuess,
            revealed: true,
            scores,
          };
          tx.set(ref, next);
          return next;
        }

        if (action === 'reveal') {
          const next = { ...cur, revealed: true };
          tx.set(ref, next);
          return next;
        }

        return cur;
      });

      return send(res, 200, { game: result, serverNowMs: Date.now() });
    }

    return send(res, 404, { error: 'Not found' });
  } catch (err) {
    console.error('[store-error]', err);
    return send(res, 500, { error: err instanceof Error ? err.message : 'Internal error' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`dhaka-ebbg-store listening on :${PORT} (db=${DATABASE_ID})`);
});
