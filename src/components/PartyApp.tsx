'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Music2, X } from 'lucide-react';
import {
  DEFAULT_BATASH_COUNT,
  DEFAULT_FEAST_STATS,
  DEFAULT_POLL_VOTES,
  DEFAULT_REACTIONS,
  GIFT_TREAT_ITEMS,
  POLL_QUESTIONS,
  ROOFTOP_THEMES,
  type ChatMessage,
  type ChatReactKey,
  type ChatReplyRef,
  type ChatStickerId,
  type FeastItemId,
  type FeastStats,
  type FortuneResult,
  type GiftTreatData,
  type GiftTreatItemId,
  type GuestEntry,
  type GuestsResponse,
  type LanternWish,
  type LetterCardData,
  type PartyRole,
  type PartyRoomId,
  type PassTier,
  type PlateConfig,
  type PollsResponse,
  type ReactionCounts,
  type ReactionKey,
  type RooftopThemeId,
  type RooftopWish,
  type SelfieFrameConfig,
  type SongDedication,
  type TimeCapsuleData,
  type WishColor,
} from '@/lib/types';
import { MIDNIGHT_2027_MS, parseDemoOffsetMs } from '@/lib/dhaka-time';
import {
  INITIAL_STANDARD_TOTAL,
  INITIAL_VIP_TOTAL,
  SEED_GUESTS,
  SEED_LANTERNS,
} from '@/lib/seed-guests';
import {
  getLockedLocalPass,
  getOrCreateDeviceId,
  saveLockedLocalPass,
} from '@/lib/device-lock';
import { audioEngine } from '@/lib/audio-engine';
import { RooftopAtmosphere } from './RooftopAtmosphere';
import { FireworksSkyCanvas, type FireworksSkyHandle } from './FireworksSkyCanvas';
import { MidnightShowOverlay } from './MidnightShowOverlay';
import { Navbar } from './Navbar';
import { LiveTickerBar } from './LiveTickerBar';
import { InviteWelcomeBanner } from './InviteWelcomeBanner';
import { HeroSection } from './HeroSection';
import { RooftopJukebox, type JukeboxControlHandle } from './RooftopJukebox';
import { FloatingMiniPlayer } from './FloatingMiniPlayer';
import { InteractiveGrillSection } from './InteractiveGrillSection';
import { BbqFeastSection } from './BbqFeastSection';
import {
  RooftopVoiceCall,
  type VoiceCallHandle,
  type VoiceCallPublicState,
} from './RooftopVoiceCall';
import { LiveAddaGame } from './LiveAddaGame';
import { RooftopChatSection } from './RooftopChatSection';
import { CommunityHubSection } from './CommunityHubSection';
import { TimeLockedDropsSection } from './TimeLockedDropsSection';
import { PassStationSection } from './PassStationSection';
import { RooftopStudioSection } from './RooftopStudioSection';
import { ClaimPassModal } from './ClaimPassModal';
import { PassModal, type PassModalTarget } from './PassModal';
import { GiftUnwrapModal } from './GiftUnwrapModal';
import { GuestListSection } from './GuestListSection';
import { MidnightRitualsSection } from './MidnightRitualsSection';
import { FunExtrasSection } from './FunExtrasSection';

function mergeGuests(primary: GuestEntry[], localExtras: GuestEntry[]): GuestEntry[] {
  const seen = new Set<string>();
  const out: GuestEntry[] = [];
  for (const g of [...localExtras, ...primary]) {
    if (seen.has(g.passCode) || seen.has(g.id)) continue;
    seen.add(g.passCode);
    seen.add(g.id);
    out.push(g);
  }
  return out;
}

function defaultPollsState(): PollsResponse {
  const totalVotes: Record<string, number> = {};
  for (const q of POLL_QUESTIONS) {
    const map = DEFAULT_POLL_VOTES[q.id] || {};
    totalVotes[q.id] = q.options.reduce((sum, opt) => sum + (map[opt.id] || 0), 0);
  }
  return {
    votes: {
      feast: { ...DEFAULT_POLL_VOTES.feast },
      chanda: { ...DEFAULT_POLL_VOTES.chanda },
      spot: { ...DEFAULT_POLL_VOTES.spot },
    },
    myVotes: {},
    totalVotes,
  };
}

const VALID_THEME_IDS = new Set<RooftopThemeId>(ROOFTOP_THEMES.map((t) => t.id));
const VALID_GIFT_IDS = new Set<GiftTreatItemId>(GIFT_TREAT_ITEMS.map((g) => g.id));

const FALLBACK_WISHES: RooftopWish[] = [
  {
    id: 'seed-wish-1',
    name: 'Swapnil • AIUB',
    message: 'Shobai mile 2027 ta best year banabo ইনশাআল্লাহ! 🔥',
    color: 'gold',
    tag: '2027 Vibe',
    likes: 24,
    createdAt: '2026-12-31T12:00:00.000Z',
  },
];

const FALLBACK_CHAT_MESSAGES: ChatMessage[] = [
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
  },
];

export function PartyApp() {
  const skyRef = useRef<FireworksSkyHandle | null>(null);
  const jukeboxControlRef = useRef<JukeboxControlHandle | null>(null);
  const voiceCallRef = useRef<VoiceCallHandle | null>(null);
  const autoFiredMidnight = useRef(false);
  const deviceIdRef = useRef('');
  const lockedPassRef = useRef<GuestEntry | null>(null);
  const autoSyncedRef = useRef(false);
  const lastMsgIdRef = useRef('');
  const chatSoundRef = useRef(true);

  const [demoOffsetMs, setDemoOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [inviteUrl, setInviteUrl] = useState('https://dhaka-ebbg-party-2027.vercel.app');
  const [inviterName, setInviterName] = useState('');
  const [deviceId, setDeviceId] = useState('');

  // Visual atmosphere modes & 5-Room Navigation
  const [theme, setTheme] = useState<RooftopThemeId>('twilight');
  const [discoMode, setDiscoMode] = useState(false);
  const [sparklerMode, setSparklerMode] = useState(false);
  const [activeRoom, setActiveRoom] = useState<PartyRoomId>('rooftop');
  const activeRoomRef = useRef<PartyRoomId>('rooftop');
  const [callPeerCount, setCallPeerCount] = useState(0);
  const [callUiState, setCallUiState] = useState<VoiceCallPublicState>({
    inCall: false,
    peers: [],
    callSeconds: 0,
  });
  const [showGameInChat, setShowGameInChat] = useState(true);

  const handleCallStateChange = useCallback((state: VoiceCallPublicState) => {
    setCallUiState(state);
    setCallPeerCount(state.peers.length);
  }, []);

  useEffect(() => {
    activeRoomRef.current = activeRoom;
  }, [activeRoom]);

  const selectRoom = useCallback((room: PartyRoomId, scrollId?: string) => {
    activeRoomRef.current = room;
    setActiveRoom(room);
    if (scrollId === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.setTimeout(() => {
      const targetEl =
        (scrollId && document.getElementById(scrollId)) ||
        document.getElementById('room-switcher');
      targetEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }, []);

  // Cloud-synced live data
  const [storageMode, setStorageMode] = useState<'cloud' | 'kv' | 'local'>('cloud');
  const [lastSyncedLabel, setLastSyncedLabel] = useState('');
  const [refreshingGuests, setRefreshingGuests] = useState(false);
  const [guests, setGuests] = useState<GuestEntry[]>(SEED_GUESTS);
  const [totalCount, setTotalCount] = useState(INITIAL_VIP_TOTAL + INITIAL_STANDARD_TOTAL);
  const [vipCount, setVipCount] = useState(INITIAL_VIP_TOTAL);
  const [nextVipCode, setNextVipCode] = useState('AIUB-VIP-0042');
  const [nextStandardCode, setNextStandardCode] = useState('EBBQ-0109');

  const [lanterns, setLanterns] = useState<LanternWish[]>(SEED_LANTERNS);
  const [reactions, setReactions] = useState<ReactionCounts>(DEFAULT_REACTIONS);
  const [batashCount, setBatashCount] = useState(DEFAULT_BATASH_COUNT);
  const [polls, setPolls] = useState<PollsResponse>(() => defaultPollsState());
  const [wishes, setWishes] = useState<RooftopWish[]>(FALLBACK_WISHES);
  const [dedications, setDedications] = useState<SongDedication[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(FALLBACK_CHAT_MESSAGES);
  const [chatSending, setChatSending] = useState(false);
  const [chatSoundEnabled, setChatSoundEnabled] = useState(true);
  const [feastStats, setFeastStats] = useState<FeastStats>(DEFAULT_FEAST_STATS);

  // Jukebox meta synced upward for Navbar, LiveTickerBar, and FloatingMiniPlayer
  const [musicMeta, setMusicMeta] = useState({
    title: 'Hookah Bar',
    artist: 'Himesh Reshammiya',
    playing: false,
    needsUnlock: true,
  });
  const [musicPromptDismissed, setMusicPromptDismissed] = useState(false);

  // Strict 1-Pass-Per-Device locked pass
  const [lockedPass, setLockedPass] = useState<GuestEntry | null>(null);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimMode, setClaimMode] = useState<PassTier>('standard');
  const [modalTarget, setModalTarget] = useState<PassModalTarget | null>(null);
  const [incomingGift, setIncomingGift] = useState<GiftTreatData | null>(null);

  const [showActive, setShowActive] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  }, []);

  const handlePlaybackMeta = useCallback(
    (meta: { title: string; artist: string; playing: boolean; needsUnlock: boolean }) => {
      setMusicMeta((prev) =>
        prev.title === meta.title &&
        prev.artist === meta.artist &&
        prev.playing === meta.playing &&
        prev.needsUnlock === meta.needsUnlock
          ? prev
          : meta
      );
    },
    []
  );

  const applyTheme = (nextTheme: RooftopThemeId) => {
    setTheme(nextTheme);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', nextTheme);
    }
    try {
      localStorage.setItem('dhaka_ebbg_theme_2027', nextTheme);
    } catch {
      // ignore
    }
  };

  const handleCycleTheme = () => {
    const idx = ROOFTOP_THEMES.findIndex((t) => t.id === theme);
    const next = ROOFTOP_THEMES[(idx + 1) % ROOFTOP_THEMES.length];
    applyTheme(next.id);
    showToast(`Theme: ${next.name} (${next.banglaLabel})`);
  };

  useEffect(() => {
    chatSoundRef.current = chatSoundEnabled;
  }, [chatSoundEnabled]);

  const syncChat = useCallback(async () => {
    try {
      const res = await fetch('/api/chat', { cache: 'no-store' });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { messages?: ChatMessage[] };
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          const newest = data.messages[data.messages.length - 1];
          if (
            lastMsgIdRef.current &&
            newest.id !== lastMsgIdRef.current &&
            !newest.id.startsWith('seed-chat-') &&
            newest.senderPassCode !== lockedPassRef.current?.passCode &&
            chatSoundRef.current
          ) {
            audioEngine.playChatPop();
          }
          lastMsgIdRef.current = newest.id;
          setChatMessages(data.messages);
        }
      }
    } catch {
      // keep existing chat state
    }
  }, []);

  const syncLiveData = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshingGuests(true);
    const activeDev = deviceIdRef.current;
    const localLocked = lockedPassRef.current;
    const localExtras = localLocked ? [localLocked] : [];
    const qs = activeDev ? `?deviceId=${encodeURIComponent(activeDev)}` : '';

    try {
      const res = await fetch(`/api/guests${qs}`, { cache: 'no-store' });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as GuestsResponse;
        setStorageMode(data.storageMode || 'cloud');

        // Auto-recover earlier localStorage pass holders who claimed before cloud DB went live!
        const alreadyInCloud =
          Boolean(data.myPass) ||
          Boolean(
            localLocked &&
              data.guests.some(
                (g) =>
                  g.isLive &&
                  (g.id === localLocked.id ||
                    (g.name.toLowerCase() === localLocked.name.toLowerCase() &&
                      g.tier === localLocked.tier))
              )
          );

        if (
          data.storageMode === 'cloud' &&
          localLocked &&
          !alreadyInCloud &&
          !autoSyncedRef.current
        ) {
          autoSyncedRef.current = true;
          try {
            const syncRes = await fetch('/api/guests/sync', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                deviceId: activeDev,
                tier: localLocked.tier,
                name: localLocked.name,
                location: localLocked.location,
                department: localLocked.department,
                role: localLocked.role,
                shoutout: localLocked.shoutout,
                passCode: localLocked.passCode,
                joinedAt: localLocked.joinedAt,
                isAiubStudent: localLocked.isAiubStudent,
              }),
            });
            if (syncRes.ok) {
              const syncData = (await syncRes.json()) as {
                guest?: GuestEntry;
                totalCount?: number;
                vipCount?: number;
                nextVipCode?: string;
                nextStandardCode?: string;
              };
              if (syncData.guest) {
                setLockedPass(syncData.guest);
                lockedPassRef.current = syncData.guest;
                saveLockedLocalPass(syncData.guest);
                setGuests(mergeGuests(data.guests, [syncData.guest]));
                if (syncData.totalCount) setTotalCount(syncData.totalCount);
                if (syncData.vipCount !== undefined) setVipCount(syncData.vipCount);
                if (syncData.nextVipCode) setNextVipCode(syncData.nextVipCode);
                if (syncData.nextStandardCode) setNextStandardCode(syncData.nextStandardCode);
                showToast('✓ Your earlier pass is now LIVE for everyone!');
                setLastSyncedLabel(
                  new Date().toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                );
              }
            }
          } catch {
            // allow retry on next poll if offline
            autoSyncedRef.current = false;
          }
        } else {
          const serverLocked = data.myPass || localLocked;
          if (serverLocked) {
            setLockedPass(serverLocked);
            lockedPassRef.current = serverLocked;
            saveLockedLocalPass(serverLocked);
          }
          const extras = serverLocked ? [serverLocked] : localExtras;
          setGuests(mergeGuests(data.guests, extras));
          setTotalCount(data.totalCount);
          setVipCount(data.vipCount);
          setNextVipCode(data.nextVipCode);
          setNextStandardCode(data.nextStandardCode);
          setLastSyncedLabel(
            new Date().toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })
          );
        }
      }
    } catch {
      if (localExtras.length) setGuests((prev) => mergeGuests(prev, localExtras));
    }

    try {
      const [lRes, rRes, pRes, wRes, dRes, fRes] = await Promise.all([
        fetch('/api/lanterns', { cache: 'no-store' }),
        fetch('/api/reactions', { cache: 'no-store' }),
        fetch(`/api/polls${qs}`, { cache: 'no-store' }),
        fetch('/api/wishes', { cache: 'no-store' }),
        fetch('/api/dedications', { cache: 'no-store' }),
        fetch('/api/feast', { cache: 'no-store' }),
      ]);

      if (lRes.ok && (lRes.headers.get('content-type') || '').includes('application/json')) {
        const lData = (await lRes.json()) as { lanterns?: LanternWish[] };
        if (Array.isArray(lData.lanterns) && lData.lanterns.length) setLanterns(lData.lanterns);
      }
      if (rRes.ok && (rRes.headers.get('content-type') || '').includes('application/json')) {
        const rData = (await rRes.json()) as { reactions?: ReactionCounts; batashCount?: number };
        if (rData.reactions) setReactions({ ...DEFAULT_REACTIONS, ...rData.reactions });
        if (typeof rData.batashCount === 'number') setBatashCount(rData.batashCount);
      }
      if (pRes.ok && (pRes.headers.get('content-type') || '').includes('application/json')) {
        const pData = (await pRes.json()) as PollsResponse;
        if (pData.votes) {
          setPolls((prev) => ({
            votes: pData.votes,
            myVotes: { ...prev.myVotes, ...(pData.myVotes || {}) },
            totalVotes: pData.totalVotes || prev.totalVotes,
          }));
        }
      }
      if (wRes.ok && (wRes.headers.get('content-type') || '').includes('application/json')) {
        const wData = (await wRes.json()) as { wishes?: RooftopWish[] };
        if (Array.isArray(wData.wishes) && wData.wishes.length) setWishes(wData.wishes);
      }
      if (dRes.ok && (dRes.headers.get('content-type') || '').includes('application/json')) {
        const dData = (await dRes.json()) as { dedications?: SongDedication[] };
        if (Array.isArray(dData.dedications)) setDedications(dData.dedications);
      }
      if (fRes.ok && (fRes.headers.get('content-type') || '').includes('application/json')) {
        const fData = (await fRes.json()) as FeastStats;
        if (typeof fData.totalServed === 'number') setFeastStats(fData);
      }
    } catch {
      // keep existing live UI state
    } finally {
      if (showSpinner) setRefreshingGuests(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setInviteUrl(window.location.origin);
      const params = new URLSearchParams(window.location.search);
      const offset = parseDemoOffsetMs(params.get('demoTime'));
      setDemoOffsetMs(offset);
      setNowMs(Date.now() + offset);

      try {
        const savedTheme = localStorage.getItem('dhaka_ebbg_theme_2027') as RooftopThemeId | null;
        if (savedTheme && VALID_THEME_IDS.has(savedTheme)) {
          setTheme(savedTheme);
          document.documentElement.setAttribute('data-theme', savedTheme);
        } else {
          document.documentElement.setAttribute('data-theme', 'twilight');
        }
      } catch {
        document.documentElement.setAttribute('data-theme', 'twilight');
      }

      const rawInviter = params.get('invitedBy');
      if (rawInviter) {
        const clean = rawInviter.trim().replace(/\s+/g, ' ').slice(0, 32);
        if (clean) setInviterName(clean);
      }

      const gFrom = params.get('giftFrom');
      const gTo = params.get('giftTo');
      if (gFrom && gTo) {
        const rawItem = (params.get('giftItem') || 'leg') as GiftTreatItemId;
        const safeItemId: GiftTreatItemId = VALID_GIFT_IDS.has(rawItem) ? rawItem : 'leg';
        const meta = GIFT_TREAT_ITEMS.find((t) => t.id === safeItemId) || GIFT_TREAT_ITEMS[0];
        setIncomingGift({
          from: gFrom.trim().slice(0, 28),
          to: gTo.trim().slice(0, 28),
          itemId: meta.id,
          itemLabel: meta.label,
          itemEmoji: meta.emoji,
          note: (params.get('giftNote') || 'Happy New Year 2027! Enjoy your hot BBQ treat!')
            .trim()
            .slice(0, 96),
        });
      }

      const activeDev = getOrCreateDeviceId();
      deviceIdRef.current = activeDev;
      setDeviceId(activeDev);

      const localLocked = getLockedLocalPass();
      if (localLocked) {
        lockedPassRef.current = localLocked;
        setLockedPass(localLocked);
      }

      try {
        const rawPollVotes = localStorage.getItem('dhaka_ebbg_my_polls_2027');
        if (rawPollVotes) {
          const parsedMyVotes = JSON.parse(rawPollVotes) as Record<string, string>;
          setPolls((prev) => ({ ...prev, myVotes: { ...prev.myVotes, ...parsedMyVotes } }));
        }
      } catch {
        // ignore
      }
    }

    void syncLiveData(false);
    void syncChat();

    // 20-second live cloud sync while tab is visible (ultra-lightweight & zero lag)
    const liveTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void syncLiveData(false);
      }
    }, 20000);

    // 4-second live chat sync ONLY when user is actively inside Call & Chat room!
    const chatTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible' && activeRoomRef.current === 'call-chat') {
        void syncChat();
      }
    }, 4000);

    return () => {
      window.clearInterval(liveTimer);
      window.clearInterval(chatTimer);
    };
  }, [syncLiveData, syncChat]);

  useEffect(() => {
    if (activeRoom === 'call-chat') {
      void syncChat();
    }
  }, [activeRoom, syncChat]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now() + demoOffsetMs;
      setNowMs(current);
      if (current >= MIDNIGHT_2027_MS && !autoFiredMidnight.current) {
        autoFiredMidnight.current = true;
        skyRef.current?.startMidnightShow(24000);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [demoOffsetMs]);

  const openClaim = (mode: PassTier) => {
    setClaimMode(mode);
    setClaimOpen(true);
  };

  const lockAndShowPass = (guest: GuestEntry, isVipBurst: boolean, isAdditional = false) => {
    const shouldSaveAsDevicePass =
      !isAdditional || (guest.tier === 'aiub-vip' && lockedPass?.tier !== 'aiub-vip');
    if (shouldSaveAsDevicePass) {
      setLockedPass(guest);
      lockedPassRef.current = guest;
      saveLockedLocalPass(guest);
    }
    setGuests((prev) => mergeGuests(prev, [guest]));
    setClaimOpen(false);
    audioEngine.playPassStamp();
    if (isVipBurst) {
      skyRef.current?.launchAt(window.innerWidth * 0.3, window.innerHeight * 0.25);
      skyRef.current?.launchAt(window.innerWidth * 0.7, window.innerHeight * 0.25);
    } else {
      skyRef.current?.launchAt(window.innerWidth * 0.5, window.innerHeight * 0.28);
    }
    setModalTarget({ kind: 'guest', guest });
    if (isAdditional) {
      showToast(`✓ New pass issued for ${guest.name} — live on Guest List!`);
    }
    // Refresh live shared cloud list right after pass creation
    window.setTimeout(() => void syncLiveData(false), 600);
  };

  const handleClaimStandard = async (input: {
    name: string;
    location: string;
    role: PartyRole;
    shoutout: string;
  }) => {
    const isAdditional = Boolean(lockedPass);
    const submitDeviceId = isAdditional
      ? `extra-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      : deviceId;

    let created: GuestEntry | null = null;
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier: 'standard',
          deviceId: submitDeviceId,
          isAdditionalPass: isAdditional,
          ...input,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = (await res.json()) as {
          alreadyClaimed?: boolean;
          guest?: GuestEntry;
          totalCount?: number;
          vipCount?: number;
          nextVipCode?: string;
          nextStandardCode?: string;
          error?: string;
        };
        if (res.status === 409 && data.guest) {
          showToast('Showing your existing pass!');
          lockAndShowPass(data.guest, false, false);
          return;
        }
        if (res.ok && data.guest) {
          created = data.guest;
          if (data.totalCount) setTotalCount(data.totalCount);
          if (data.vipCount !== undefined) setVipCount(data.vipCount);
          if (data.nextVipCode) setNextVipCode(data.nextVipCode);
          if (data.nextStandardCode) setNextStandardCode(data.nextStandardCode);
        } else if (res.status === 400) {
          throw new Error(data.error || 'Please check your pass details.');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Please ')) throw err;
    }

    if (!created) {
      const nextNum = parseInt(nextStandardCode.replace(/\D/g, ''), 10) || totalCount - vipCount + 1;
      created = {
        id: `local-std-${Date.now()}`,
        passCode: `EBBQ-${String(nextNum).padStart(4, '0')}`,
        tier: 'standard',
        name: input.name,
        location: input.location,
        role: input.role,
        shoutout: input.shoutout,
        cheers: 1,
        joinedAt: new Date().toISOString(),
        isLive: true,
      };
      setTotalCount((c) => c + 1);
      setNextStandardCode(`EBBQ-${String(nextNum + 1).padStart(4, '0')}`);
    }

    lockAndShowPass(created, false, isAdditional);
  };

  const handleClaimVip = async (input: {
    name: string;
    department: string;
    location: string;
    role: PartyRole;
    shoutout: string;
    isAiubStudent: boolean;
  }) => {
    if (!input.isAiubStudent) {
      throw new Error('Please check the confirmation box: Yes, I am an AIUB student.');
    }

    const isAdditional = Boolean(lockedPass);
    const submitDeviceId = isAdditional
      ? `extra-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
      : deviceId;

    let created: GuestEntry | null = null;
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tier: 'aiub-vip',
          deviceId: submitDeviceId,
          isAdditionalPass: isAdditional,
          ...input,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        const data = (await res.json()) as {
          alreadyClaimed?: boolean;
          guest?: GuestEntry;
          totalCount?: number;
          vipCount?: number;
          nextVipCode?: string;
          nextStandardCode?: string;
          error?: string;
        };
        if (res.status === 409 && data.guest) {
          showToast('Showing your existing pass!');
          lockAndShowPass(data.guest, data.guest.tier === 'aiub-vip', false);
          return;
        }
        if (res.ok && data.guest) {
          created = data.guest;
          if (data.totalCount) setTotalCount(data.totalCount);
          if (data.vipCount !== undefined) setVipCount(data.vipCount);
          if (data.nextVipCode) setNextVipCode(data.nextVipCode);
          if (data.nextStandardCode) setNextStandardCode(data.nextStandardCode);
        } else if (res.status === 400) {
          throw new Error(data.error || 'Please check your AIUB VIP details.');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Please ')) throw err;
    }

    if (!created) {
      const nextNum = parseInt(nextVipCode.replace(/\D/g, ''), 10) || vipCount + 1;
      created = {
        id: `local-vip-${Date.now()}`,
        passCode: `AIUB-VIP-${String(nextNum).padStart(4, '0')}`,
        tier: 'aiub-vip',
        name: input.name,
        department: input.department || undefined,
        location: input.location || 'AIUB Campus, Kuratoli',
        role: input.role,
        shoutout: input.shoutout,
        cheers: 1,
        joinedAt: new Date().toISOString(),
        isAiubStudent: true,
        isLive: true,
      };
      setTotalCount((c) => c + 1);
      setVipCount((c) => c + 1);
      setNextVipCode(`AIUB-VIP-${String(nextNum + 1).padStart(4, '0')}`);
    }

    lockAndShowPass(created, true, isAdditional);
  };

  const handleVotePoll = (pollId: string, optionId: string) => {
    setPolls((prev) => {
      if (prev.myVotes[pollId]) return prev;
      const nextPollVotes = {
        ...(prev.votes[pollId] || {}),
        [optionId]: ((prev.votes[pollId] || {})[optionId] || 0) + 1,
      };
      const nextMyVotes = { ...prev.myVotes, [pollId]: optionId };
      try {
        localStorage.setItem('dhaka_ebbg_my_polls_2027', JSON.stringify(nextMyVotes));
      } catch {
        // ignore
      }
      return {
        votes: { ...prev.votes, [pollId]: nextPollVotes },
        myVotes: nextMyVotes,
        totalVotes: { ...prev.totalVotes, [pollId]: (prev.totalVotes[pollId] || 0) + 1 },
      };
    });

    void fetch('/api/polls', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pollId, optionId, deviceId }),
    })
      .then(async (res) => {
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as PollsResponse;
          if (data.votes) {
            setPolls((prev) => ({
              votes: data.votes,
              myVotes: { ...prev.myVotes, ...(data.myVotes || {}) },
              totalVotes: data.totalVotes || prev.totalVotes,
            }));
          }
        }
      })
      .catch(() => {});
  };

  const handleCheer = (guestId: string) => {
    setGuests((prev) => prev.map((g) => (g.id === guestId ? { ...g, cheers: g.cheers + 1 } : g)));
    void fetch('/api/guests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: guestId }),
    }).catch(() => {});
  };

  const handleReact = (key: ReactionKey) => {
    setReactions((prev) => ({ ...prev, [key]: (prev[key] || 0) + 1 }));
    void fetch('/api/reactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    })
      .then(async (res) => {
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as { reactions?: ReactionCounts; batashCount?: number };
          if (data.reactions) setReactions({ ...DEFAULT_REACTIONS, ...data.reactions });
          if (typeof data.batashCount === 'number') setBatashCount(data.batashCount);
        }
      })
      .catch(() => {});
  };

  const handleBatash = () => {
    setBatashCount((c) => c + 1);
    void fetch('/api/reactions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'batash' }),
    })
      .then(async (res) => {
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as { batashCount?: number };
          if (typeof data.batashCount === 'number') setBatashCount(data.batashCount);
        }
      })
      .catch(() => {});
  };

  const handleAddLantern = async (name: string, wish: string): Promise<boolean> => {
    try {
      const res = await fetch('/api/lanterns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, wish }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as { lanterns?: LanternWish[] };
        if (Array.isArray(data.lanterns)) {
          setLanterns(data.lanterns);
          skyRef.current?.launchAt(window.innerWidth * 0.5, window.innerHeight * 0.25);
          return true;
        }
      }
    } catch {
      // fallback
    }
    const localLantern: LanternWish = {
      id: `local-lantern-${Date.now()}`,
      name: name.trim() || 'Dhaka Friend',
      wish: wish.trim(),
      createdAt: new Date().toISOString(),
      color: 'gold',
    };
    setLanterns((prev) => [localLantern, ...prev].slice(0, 24));
    skyRef.current?.launchAt(window.innerWidth * 0.5, window.innerHeight * 0.25);
    return true;
  };

  const handleAddWish = async (input: {
    name: string;
    message: string;
    color: WishColor;
    tag: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/wishes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { wishes?: RooftopWish[] };
        if (Array.isArray(data.wishes)) {
          setWishes(data.wishes);
          showToast('Pinned to Live Neon Wish Wall! ✨');
          return true;
        }
      }
    } catch {
      // fallback
    }
    setWishes((prev) => [
      {
        id: `local-wish-${Date.now()}`,
        name: input.name,
        message: input.message,
        color: input.color,
        tag: input.tag,
        likes: 1,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast('Pinned to Wish Wall! ✨');
    return true;
  };

  const handleLikeWish = (id: string) => {
    setWishes((prev) => prev.map((w) => (w.id === id ? { ...w, likes: w.likes + 1 } : w)));
    void fetch('/api/wishes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  };

  const handleDedicateSong = async (input: {
    from: string;
    to: string;
    songTitle: string;
    note: string;
  }) => {
    try {
      const res = await fetch('/api/dedications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { dedications?: SongDedication[] };
        if (Array.isArray(data.dedications)) {
          setDedications(data.dedications);
          showToast(`🎶 Dedicated ${input.songTitle} to ${input.to}!`);
          return;
        }
      }
    } catch {
      // fallback
    }
    setDedications((prev) => [
      {
        id: `local-ded-${Date.now()}`,
        ...input,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    showToast(`🎶 Dedicated ${input.songTitle} to ${input.to}!`);
  };

  const handleManualSyncEarlierPass = async (input: {
    name: string;
    tier: 'standard' | 'aiub-vip';
    location: string;
    passCode?: string;
    shoutout?: string;
  }): Promise<boolean> => {
    try {
      const res = await fetch('/api/guests/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          deviceId: deviceIdRef.current || deviceId,
          ...input,
        }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as {
          guest?: GuestEntry;
          alreadySynced?: boolean;
          totalCount?: number;
          vipCount?: number;
          nextVipCode?: string;
          nextStandardCode?: string;
        };
        if (data.guest) {
          setLockedPass(data.guest);
          lockedPassRef.current = data.guest;
          saveLockedLocalPass(data.guest);
          setGuests((prev) => mergeGuests(prev, [data.guest!]));
          if (data.totalCount) setTotalCount(data.totalCount);
          if (data.vipCount !== undefined) setVipCount(data.vipCount);
          if (data.nextVipCode) setNextVipCode(data.nextVipCode);
          if (data.nextStandardCode) setNextStandardCode(data.nextStandardCode);
          showToast(
            data.alreadySynced
              ? `✓ Found & linked ${data.guest.name} (${data.guest.passCode})!`
              : `✓ Synced ${data.guest.name} to Live Guest List!`
          );
          audioEngine.playPassStamp();
          return true;
        }
      }
    } catch {
      // ignore
    }
    showToast('Could not sync right now — please try again.');
    return false;
  };

  const handleSendChatMessage = async (payload: {
    text?: string;
    stickerId?: ChatStickerId;
    replyTo?: ChatReplyRef;
  }): Promise<boolean> => {
    const sender = lockedPassRef.current || lockedPass;
    if (!sender) {
      openClaim('standard');
      return false;
    }

    const tempId = `local-msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const optimistic: ChatMessage = {
      id: tempId,
      senderName: sender.name,
      senderTier: sender.tier,
      senderPassCode: sender.passCode,
      senderRole: sender.role,
      senderDept: sender.department,
      text: payload.text,
      stickerId: payload.stickerId,
      replyTo: payload.replyTo,
      reactions: { fire: 0, laugh: 0, heart: 0, chicken: 0, boom: 0 },
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, optimistic].slice(-90));
    lastMsgIdRef.current = tempId;
    if (chatSoundRef.current) audioEngine.playChatPop();

    setChatSending(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName: sender.name,
          senderTier: sender.tier,
          senderPassCode: sender.passCode,
          senderRole: sender.role,
          senderDept: sender.department,
          ...payload,
        }),
      });
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        const data = (await res.json()) as { messages?: ChatMessage[] };
        if (Array.isArray(data.messages) && data.messages.length > 0) {
          lastMsgIdRef.current = data.messages[data.messages.length - 1].id;
          setChatMessages(data.messages);
          return true;
        }
      }
    } catch {
      // keep optimistic message visible
    } finally {
      setChatSending(false);
    }
    return true;
  };

  const handleReactChatMessage = (id: string, emojiKey: ChatReactKey) => {
    if (chatSoundEnabled) audioEngine.playReactionPop();
    setChatMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              reactions: {
                ...m.reactions,
                [emojiKey]: Number(m.reactions?.[emojiKey] || 0) + 1,
              },
            }
          : m
      )
    );
    void fetch('/api/chat', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, emojiKey }),
    }).catch(() => {});
  };

  const handleEatFeastItem = (itemId: FeastItemId | 'platter', count = 1) => {
    setFeastStats((prev) => {
      if (itemId === 'platter') {
        return {
          totalServed: prev.totalServed + 5,
          items: {
            ...prev.items,
            leg: prev.items.leg + 1,
            paratha: prev.items.paratha + 2,
            chutney: prev.items.chutney + 1,
            drink: prev.items.drink + 1,
          },
        };
      }
      return {
        totalServed: prev.totalServed + count,
        items: { ...prev.items, [itemId]: (prev.items[itemId] || 0) + count },
      };
    });
    void fetch('/api/feast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, count }),
    })
      .then(async (res) => {
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as FeastStats;
          if (typeof data.totalServed === 'number') setFeastStats(data);
        }
      })
      .catch(() => {});
  };

  const handleBragFeastInChat = (summary: string) => {
    selectRoom('call-chat', 'chat');
    if (lockedPass) {
      void handleSendChatMessage({ text: summary });
      showToast('Posted your feast flex in Live Chat! 😋');
    } else {
      showToast('Claim your free pass to drop this in Live Chat!');
      openClaim('standard');
    }
  };

  const defaultUserName = lockedPass?.name || '';

  const handleShare = async (): Promise<boolean> => {
    const shareTarget = defaultUserName
      ? `${inviteUrl.replace(/\/$/, '')}/?invitedBy=${encodeURIComponent(defaultUserName)}`
      : inviteUrl;
    const shareText = `Join Dhaka E-BBQ Party 2027! Hookah Bar Vinyl Jukebox, Live Guest Sync, Selfie Frame, Dare Wheel & official AIUB VIP passes: ${shareTarget}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Dhaka E-BBQ Party 2027',
          text: shareText,
          url: shareTarget,
        });
        showToast(defaultUserName ? 'Personalized invite shared!' : 'Invite link shared!');
        return true;
      }
    } catch {
      // fallback
    }
    try {
      await navigator.clipboard.writeText(shareTarget);
      showToast(defaultUserName ? 'Personalized invite copied!' : 'Invite link copied!');
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="relative min-h-screen text-cream">
      <RooftopAtmosphere theme={theme} discoMode={discoMode} />

      <FireworksSkyCanvas ref={skyRef} onShowChange={setShowActive} sparklerMode={sparklerMode} />

      <MidnightShowOverlay
        active={showActive}
        isMidnightReal={nowMs >= MIDNIGHT_2027_MS}
        userName={defaultUserName}
        onSpellWord={(word) => skyRef.current?.launchTextFirework(word)}
        onLaunchBomb={() => skyRef.current?.launchChocolateBomb()}
        onLaunchPotka={() => skyRef.current?.launchChainCrackers()}
        onLaunchFireFalls={() => {
          skyRef.current?.launchFireFalls(4800);
          showToast('✨ Golden Fire Falls (ঝর্ণা) ON!');
        }}
        onClose={() => skyRef.current?.stopShow()}
      />

      {/* Global Messenger/Instagram-Style Live Call Bar & Full-Screen Call Stage */}
      <RooftopVoiceCall
        ref={voiceCallRef}
        currentPass={lockedPass}
        guests={guests}
        onRequirePass={() => openClaim('standard')}
        onCallStateChange={handleCallStateChange}
        onPauseJukebox={() => jukeboxControlRef.current?.pauseIfPlaying()}
        onSendChatNotice={(txt) => void handleSendChatMessage({ text: txt })}
        onToast={showToast}
      />

      <Navbar
        audioPlaying={musicMeta.playing}
        needsAudioUnlock={musicMeta.needsUnlock}
        nowPlayingTitle={musicMeta.title}
        theme={theme}
        activeRoom={activeRoom}
        callPeerCount={callPeerCount}
        onSelectRoom={selectRoom}
        onToggleAudio={() => jukeboxControlRef.current?.togglePlay()}
        onCycleTheme={handleCycleTheme}
        onShare={handleShare}
      />

      <LiveTickerBar
        guests={guests}
        totalCount={totalCount}
        vipCount={vipCount}
        batashCount={batashCount}
        feastTotal={feastStats.totalServed}
        nowPlayingTitle={musicMeta.title}
        isMusicPlaying={musicMeta.playing}
        latestDedication={dedications[0]}
      />

      <InviteWelcomeBanner
        inviterName={inviterName}
        onDismiss={() => setInviterName('')}
      />

      <main className="relative z-10">
        <HeroSection
          nowMs={nowMs}
          totalCount={totalCount}
          vipCount={vipCount}
          lockedPass={lockedPass}
          sparklerMode={sparklerMode}
          onToggleSparkler={() => {
            setSparklerMode((v) => {
              showToast(!v ? '✨ Sparkler Pen ON — drag across the sky!' : 'Sparkler Pen OFF');
              return !v;
            });
          }}
          onOpenClaimStandard={() => openClaim('standard')}
          onOpenClaimVip={() => openClaim('aiub-vip')}
          onViewLockedPass={() =>
            lockedPass && setModalTarget({ kind: 'guest', guest: lockedPass })
          }
          onShareInvite={() => void handleShare()}
          onStartFireworksShow={() => skyRef.current?.startMidnightShow(24000)}
          onLaunchBomb={() => {
            skyRef.current?.launchChocolateBomb();
            showToast('💣 চকলেট বোম BOOM!');
          }}
          onLaunchPotka={() => {
            skyRef.current?.launchChainCrackers();
            showToast('🧨 লড়ি পটকা ফাটছে!');
          }}
          onLaunchFireFalls={() => {
            skyRef.current?.launchFireFalls(4800);
            showToast('✨ গোল্ডেন ঝর্ণা (Fire Falls) চালু!');
          }}
        />

        {/* Ultra-Clean 5-Room Sticky Switcher Bar */}
        <div
          id="room-switcher"
          className="sticky top-16 z-20 border-y border-white/12 bg-[#090D1F]/92 py-2.5 shadow-[0_12px_32px_rgba(0,0,0,0.4)] sm:top-[74px] md:backdrop-blur-xl"
        >
          <div className="no-scrollbar mx-auto flex max-w-[1260px] items-center gap-2 overflow-x-auto px-3.5 sm:justify-center sm:px-6">
            {(
              [
                { id: 'rooftop', label: '🔥 Rooftop', sub: 'Wishes & Guests' },
                {
                  id: 'call-chat',
                  label: '🎙️ Call & Chat',
                  sub: 'HD Voice + A–Z Game',
                  badge: callPeerCount > 0 ? `${callPeerCount} LIVE` : 'LIVE',
                },
                { id: 'feast', label: '🍽️ BBQ Feast', sub: 'Hot Serving' },
                {
                  id: 'music',
                  label: '🎶 DJ Music',
                  sub: '24 Songs',
                  badge: musicMeta.playing ? 'ON' : undefined,
                },
                { id: 'arcade', label: '🎮 Arcade & Booth', sub: 'Polls & Selfies' },
              ] as { id: PartyRoomId; label: string; sub: string; badge?: string }[]
            ).map((room) => {
              const active = activeRoom === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectRoom(room.id)}
                  className={`group relative flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border px-3.5 py-2 text-left transition active:scale-95 sm:px-4 ${
                    active
                      ? 'border-gold bg-gradient-to-r from-ember/30 via-gold/25 to-amber-500/20 text-cream shadow-[0_0_24px_rgba(255,202,98,0.28)]'
                      : 'border-white/12 bg-black/30 text-cream/80 hover:border-gold/50 hover:text-cream'
                  }`}
                >
                  <span className="text-xs font-extrabold sm:text-[13px]">{room.label}</span>
                  <span className="hidden text-[10px] font-semibold text-gold-light/80 lg:inline">
                    {room.sub}
                  </span>
                  {room.badge && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide ${
                        room.id === 'call-chat'
                          ? 'bg-emerald-500/90 text-[#041812]'
                          : 'bg-gold text-[#140E02]'
                      }`}
                    >
                      {room.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ROOM 1: ROOFTOP (2026 Burn Ritual, Letter & Wish List Cards, Public Wish Board, Guests, Grill, Drops, AIUB VIP Passes) */}
        <div className={activeRoom === 'rooftop' ? 'block' : 'hidden'}>
          <MidnightRitualsSection
            wishes={wishes}
            defaultName={defaultUserName}
            isVip={lockedPass?.tier === 'aiub-vip'}
            inviteHost={inviteUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '')}
            onAddWish={handleAddWish}
            onLikeWish={handleLikeWish}
            onOpenWishCard={(letter: LetterCardData) =>
              setModalTarget({ kind: 'letter', letter })
            }
            onToast={showToast}
          />

          <GuestListSection
            guests={guests}
            totalCount={totalCount}
            vipCount={vipCount}
            lockedPass={lockedPass}
            storageMode={storageMode}
            lastSyncedLabel={lastSyncedLabel}
            refreshing={refreshingGuests}
            onRefresh={() => void syncLiveData(true)}
            onCheer={handleCheer}
            onJoinClick={() => openClaim('standard')}
            onViewPassClick={() =>
              lockedPass && setModalTarget({ kind: 'guest', guest: lockedPass })
            }
            onSyncEarlierPass={handleManualSyncEarlierPass}
          />

          <InteractiveGrillSection
            nowMs={nowMs}
            batashCount={batashCount}
            onBatash={handleBatash}
            onHeatChange={(ratio) => audioEngine.setHeatLevel(ratio)}
          />

          <TimeLockedDropsSection
            nowMs={nowMs}
            lanterns={lanterns}
            defaultName={defaultUserName}
            onAddLantern={handleAddLantern}
            onTriggerFireFalls={() => {
              skyRef.current?.launchFireFalls(4800);
              showToast('✨ Golden Fire Falls & Sky Plane!');
            }}
            onTriggerBomb={() => {
              skyRef.current?.launchChocolateBomb();
              showToast('💣 চকলেট বোম BOOM!');
            }}
            onBragLegendInChat={() => {
              selectRoom('call-chat', 'chat');
              if (lockedPass) {
                void handleSendChatMessage({
                  text: '🏆 Verified 2027 Midnight Survivor Trophy unlocked! শুভ নববর্ষ ২০২৭! 🎆',
                });
                showToast('Trophy flexed in Live Chat! 🏆');
              } else {
                openClaim('standard');
              }
            }}
            onOpenDinnerReceipt={() => {
              audioEngine.playPassStamp();
              setModalTarget({
                kind: 'plate',
                plate: {
                  glaze: 'Naga Fire',
                  parathaCount: 2,
                  chutney: true,
                  salad: true,
                  lime: true,
                  coldDrink: true,
                  spiceLevel: 4,
                },
                guestName: defaultUserName || 'Midnight Legend',
              });
            }}
          />

          <PassStationSection
            nextVipCode={nextVipCode}
            lockedPass={lockedPass}
            inviterName={inviterName}
            onOpenClaimVip={() => openClaim('aiub-vip')}
            onViewLockedPass={() =>
              lockedPass && setModalTarget({ kind: 'guest', guest: lockedPass })
            }
          />
        </div>

        {/* ROOM 2: CALL & CHAT (Messenger-Style In-Chat HD Call + 24-Sticker Live Chat + Toggleable A–Z Game) */}
        <div
          id="call-chat"
          className={activeRoom === 'call-chat' ? 'block' : 'hidden'}
        >
          <RooftopChatSection
            messages={chatMessages}
            guests={guests}
            lockedPass={lockedPass}
            totalCount={totalCount}
            sending={chatSending}
            soundEnabled={chatSoundEnabled}
            callPeers={callUiState.peers}
            inCall={callUiState.inCall}
            callSeconds={callUiState.callSeconds}
            showGameInChat={showGameInChat}
            onStartOrJoinCall={() => voiceCallRef.current?.joinCall()}
            onOpenCallScreen={() => voiceCallRef.current?.openCallScreen()}
            onToggleGameInChat={() => setShowGameInChat((v) => !v)}
            onToggleSound={() => setChatSoundEnabled((v) => !v)}
            onRefreshChat={() => void syncChat()}
            onStickerEffect={(stickerId) => {
              if (stickerId === 'bomb-futao') {
                skyRef.current?.launchChocolateBomb();
              } else if (stickerId === 'fire-falls') {
                skyRef.current?.launchFireFalls(4200);
              } else if (
                stickerId === 'happy-2027' ||
                stickerId === 'dhaka-king' ||
                stickerId === 'cheers-2027'
              ) {
                skyRef.current?.launchAt(window.innerWidth * 0.3, window.innerHeight * 0.25);
                skyRef.current?.launchAt(window.innerWidth * 0.7, window.innerHeight * 0.25);
              }
            }}
            onSendMessage={handleSendChatMessage}
            onReactMessage={handleReactChatMessage}
            onOpenJoinStandard={() => openClaim('standard')}
            onOpenJoinVip={() => openClaim('aiub-vip')}
            onJumpToGuests={() => selectRoom('rooftop', 'guests')}
          />

          {showGameInChat && (
            <div className="mx-auto max-w-[1260px] px-4 pb-8 sm:px-6">
              <LiveAddaGame
                currentPass={lockedPass}
                guests={guests}
                callPeers={callUiState.peers}
                isActive={activeRoom === 'call-chat' && showGameInChat}
                onRequirePass={() => openClaim('standard')}
                onPostQuestionToChat={(txt) => void handleSendChatMessage({ text: txt })}
                onToast={showToast}
              />
            </div>
          )}
        </div>

        {/* ROOM 3: BBQ FEAST (Photorealistic Serving Theater + 3-Style Thali + Unlimited ৳0 Buffet) */}
        <div className={activeRoom === 'feast' ? 'block' : 'hidden'}>
          <BbqFeastSection
            defaultName={defaultUserName}
            feastStats={feastStats}
            hasPass={Boolean(lockedPass)}
            onEatItem={handleEatFeastItem}
            onGeneratePlateCard={(plate: PlateConfig, name: string) => {
              audioEngine.playPassStamp();
              setModalTarget({ kind: 'plate', plate, guestName: name });
            }}
            onBragInChat={handleBragFeastInChat}
          />
        </div>

        {/* ROOM 4: DJ MUSIC (kept offscreen when inactive — NEVER display:none — so Hookah Bar keeps playing across rooms!) */}
        <div
          aria-hidden={activeRoom !== 'music'}
          className={
            activeRoom === 'music'
              ? 'block pb-8'
              : 'pointer-events-none fixed -left-[4000px] top-0 h-[220px] w-[360px] overflow-hidden opacity-[0.001]'
          }
        >
          <RooftopJukebox
            theme={theme}
            discoMode={discoMode}
            reactions={reactions}
            dedications={dedications}
            defaultName={defaultUserName}
            controlRef={jukeboxControlRef}
            onChangeTheme={(next) => {
              applyTheme(next);
              const meta = ROOFTOP_THEMES.find((t) => t.id === next);
              if (meta) showToast(`Theme: ${meta.name}`);
            }}
            onToggleDisco={() => {
              setDiscoMode((v) => {
                showToast(!v ? '🪩 Disco Spotlights ON!' : 'Disco Spotlights OFF');
                return !v;
              });
            }}
            onReact={handleReact}
            onDedicate={handleDedicateSong}
            onPlaybackMeta={handlePlaybackMeta}
            onToast={showToast}
          />
        </div>

        {/* ROOM 5: ARCADE & BOOTH (conditionally rendered to keep initial mobile DOM lightweight) */}
        {activeRoom === 'arcade' && (
          <div id="arcade-room">
            <CommunityHubSection
              polls={polls}
              inviteUrl={inviteUrl}
              defaultSenderName={defaultUserName}
              onVotePoll={handleVotePoll}
              onOpenGiftCard={(gift, giftUrl) => {
                audioEngine.playPassStamp();
                setModalTarget({ kind: 'gift', gift, giftUrl });
              }}
              onPreviewGiftUnwrap={(gift) => setIncomingGift(gift)}
              onToast={showToast}
            />

            <RooftopStudioSection
              wishes={wishes}
              defaultName={defaultUserName}
              onAddWish={handleAddWish}
              onLikeWish={handleLikeWish}
              onOpenSelfieCard={(selfie: SelfieFrameConfig) => {
                audioEngine.playPassStamp();
                setModalTarget({ kind: 'selfie', selfie });
              }}
            />

            <FunExtrasSection
              defaultName={defaultUserName}
              onGeneratePlateCard={(plate: PlateConfig, name: string) => {
                audioEngine.playPassStamp();
                setModalTarget({ kind: 'plate', plate, guestName: name });
              }}
              onGenerateFortuneCard={(fortune: FortuneResult, name: string) => {
                audioEngine.playPassStamp();
                setModalTarget({ kind: 'fortune', fortune, guestName: name });
              }}
              onGenerateCapsuleCard={(capsule: TimeCapsuleData) => {
                audioEngine.playPassStamp();
                setModalTarget({ kind: 'capsule', capsule });
              }}
            />
          </div>
        )}
      </main>

      <footer
        className="relative z-10 mt-8 border-t border-white/12 pb-20 transition-colors duration-500 sm:pb-8 md:backdrop-blur-md"
        style={{ background: 'var(--footer-bg)' }}
      >
        <div className="mx-auto flex max-w-[1260px] flex-col items-center justify-between gap-3 px-4 py-7 text-center sm:flex-row sm:px-6 sm:text-left">
          <div className="flex items-center gap-2 font-display text-2xl font-black uppercase italic text-cream">
            <Flame className="h-5 w-5 text-ember" />
            DHAKA <span className="text-ember">E-BBQ</span>
          </div>
          <p className="text-xs font-medium text-slateMuted">
            31 Dec 2026 – 1 Jan 2027 • Dhaka, Bangladesh (UTC+6)
          </p>
          <button
            type="button"
            onClick={() => void handleShare()}
            className="text-xs font-bold text-gold transition hover:text-gold-light"
          >
            Invite friends ↗
          </button>
        </div>
      </footer>

      {/* Floating Mini Player Dock (always handy to switch to DJ Music Room) */}
      <FloatingMiniPlayer
        trackTitle={musicMeta.title}
        trackArtist={musicMeta.artist}
        playing={musicMeta.playing}
        onPrev={() => jukeboxControlRef.current?.prev()}
        onTogglePlay={() => jukeboxControlRef.current?.togglePlay()}
        onNext={() => jukeboxControlRef.current?.next()}
        onJumpToJukebox={() => selectRoom('music', 'music')}
      />

      {/* Non-intrusive Auto-Music Unlock Pill (only shown before first gesture) */}
      {musicMeta.needsUnlock && !musicMeta.playing && !musicPromptDismissed && (
        <div
          data-no-firework="true"
          className="fixed bottom-20 left-1/2 z-[48] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-gold/65 bg-black/85 px-4 py-2 text-xs font-bold text-gold-light shadow-[0_8px_32px_rgba(255,165,62,0.38)] backdrop-blur-xl sm:bottom-auto sm:left-auto sm:right-6 sm:top-[122px] sm:translate-x-0"
        >
          <button
            type="button"
            onClick={() => jukeboxControlRef.current?.playTrackByIndex(0)}
            className="inline-flex items-center gap-2"
          >
            <Music2 className="h-4 w-4 animate-pulse text-ember" />
            <span>Tap to Play Hookah Bar 🔥</span>
          </button>
          <button
            type="button"
            data-audio-mute="true"
            aria-label="Dismiss music prompt"
            onClick={() => setMusicPromptDismissed(true)}
            className="ml-1 rounded-full p-0.5 text-slateMuted hover:text-cream"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFDE93] px-4 py-2 text-xs font-extrabold text-[#161004] shadow-2xl sm:bottom-6"
        >
          {toastMsg}
        </div>
      )}

      <GiftUnwrapModal
        gift={incomingGift}
        onClose={() => setIncomingGift(null)}
        onClaimPass={() => openClaim('standard')}
        onSendBack={() => selectRoom('arcade', 'community')}
        onTriggerBurst={() => {
          skyRef.current?.launchAt(window.innerWidth * 0.35, window.innerHeight * 0.3);
          skyRef.current?.launchAt(window.innerWidth * 0.65, window.innerHeight * 0.3);
        }}
      />

      <ClaimPassModal
        open={claimOpen}
        mode={claimMode}
        nextVipCode={nextVipCode}
        nextStandardCode={nextStandardCode}
        inviterName={inviterName}
        onSwitchMode={setClaimMode}
        onClose={() => setClaimOpen(false)}
        onClaimStandard={handleClaimStandard}
        onClaimVip={handleClaimVip}
      />

      <PassModal
        target={modalTarget}
        inviteUrl={inviteUrl}
        onClose={() => setModalTarget(null)}
      />
    </div>
  );
}
