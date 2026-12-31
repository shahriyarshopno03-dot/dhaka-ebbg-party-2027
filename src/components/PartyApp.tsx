'use client';

import { useEffect, useRef, useState } from 'react';
import { Flame, Music2, X } from 'lucide-react';
import {
  DEFAULT_BATASH_COUNT,
  DEFAULT_POLL_VOTES,
  DEFAULT_REACTIONS,
  GIFT_TREAT_ITEMS,
  POLL_QUESTIONS,
  ROOFTOP_THEMES,
  type DjMood,
  type FortuneResult,
  type GiftTreatData,
  type GiftTreatItemId,
  type GuestEntry,
  type GuestsResponse,
  type LanternWish,
  type PartyRole,
  type PassTier,
  type PlateConfig,
  type PollsResponse,
  type ReactionCounts,
  type ReactionKey,
  type RooftopThemeId,
  type TimeCapsuleData,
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
import { RooftopVibeStrip } from './RooftopVibeStrip';
import { InteractiveGrillSection } from './InteractiveGrillSection';
import { CommunityHubSection } from './CommunityHubSection';
import { TimeLockedDropsSection } from './TimeLockedDropsSection';
import { PassStationSection } from './PassStationSection';
import { ClaimPassModal } from './ClaimPassModal';
import { PassModal, type PassModalTarget } from './PassModal';
import { GiftUnwrapModal } from './GiftUnwrapModal';
import { GuestListSection } from './GuestListSection';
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

export function PartyApp() {
  const skyRef = useRef<FireworksSkyHandle | null>(null);
  const autoFiredMidnight = useRef(false);
  const userMutedRef = useRef(false);
  const moodRef = useRef<DjMood>('festive');

  const [demoOffsetMs, setDemoOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [inviteUrl, setInviteUrl] = useState('https://dhaka-ebbg-party-2027.vercel.app');
  const [inviterName, setInviterName] = useState('');
  const [deviceId, setDeviceId] = useState('');

  // Living rooftop theme
  const [theme, setTheme] = useState<RooftopThemeId>('twilight');

  const [guests, setGuests] = useState<GuestEntry[]>(SEED_GUESTS);
  const [totalCount, setTotalCount] = useState(INITIAL_VIP_TOTAL + INITIAL_STANDARD_TOTAL);
  const [vipCount, setVipCount] = useState(INITIAL_VIP_TOTAL);
  const [nextVipCode, setNextVipCode] = useState('AIUB-VIP-0042');
  const [nextStandardCode, setNextStandardCode] = useState('EBBQ-0109');

  const [lanterns, setLanterns] = useState<LanternWish[]>(SEED_LANTERNS);
  const [reactions, setReactions] = useState<ReactionCounts>(DEFAULT_REACTIONS);
  const [batashCount, setBatashCount] = useState(DEFAULT_BATASH_COUNT);
  const [polls, setPolls] = useState<PollsResponse>(() => defaultPollsState());

  // Strict 1-Pass-Per-Device locked pass
  const [lockedPass, setLockedPass] = useState<GuestEntry | null>(null);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimMode, setClaimMode] = useState<PassTier>('standard');
  const [modalTarget, setModalTarget] = useState<PassModalTarget | null>(null);

  // Virtual BBQ Gift Reveal Modal
  const [incomingGift, setIncomingGift] = useState<GiftTreatData | null>(null);

  // Auto-music state
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [djMood, setDjMood] = useState<DjMood>('festive');
  const [audioVolume, setAudioVolume] = useState(0.62);
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);
  const [musicPromptDismissed, setMusicPromptDismissed] = useState(false);

  const [showActive, setShowActive] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  };

  // Apply theme attribute & persist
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
    let activeDeviceId = '';
    let localLocked: GuestEntry | null = null;
    let cleanupGesture: (() => void) | null = null;

    if (typeof window !== 'undefined') {
      setInviteUrl(window.location.origin);
      const params = new URLSearchParams(window.location.search);
      const offset = parseDemoOffsetMs(params.get('demoTime'));
      setDemoOffsetMs(offset);
      setNowMs(Date.now() + offset);

      // Load saved theme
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

      // Personalized inviter welcome
      const rawInviter = params.get('invitedBy');
      if (rawInviter) {
        const clean = rawInviter.trim().replace(/\s+/g, ' ').slice(0, 32);
        if (clean) setInviterName(clean);
      }

      // Incoming Virtual BBQ Gift Treat deep link (?giftFrom=&giftTo=&giftItem=&giftNote=)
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
          note: (params.get('giftNote') || 'Happy New Year 2027! Enjoy your hot BBQ treat!').trim().slice(0, 96),
        });
      }

      activeDeviceId = getOrCreateDeviceId();
      setDeviceId(activeDeviceId);
      localLocked = getLockedLocalPass();
      if (localLocked) {
        setLockedPass(localLocked);
      }

      // Load local poll votes as instant fallback
      try {
        const rawPollVotes = localStorage.getItem('dhaka_ebbg_my_polls_2027');
        if (rawPollVotes) {
          const parsedMyVotes = JSON.parse(rawPollVotes) as Record<string, string>;
          setPolls((prev) => ({
            ...prev,
            myVotes: { ...prev.myVotes, ...parsedMyVotes },
          }));
        }
      } catch {
        // ignore
      }

      // Bulletproof Auto-Music: attempt immediate autoplay, else unlock on VERY FIRST gesture anywhere
      try {
        userMutedRef.current = localStorage.getItem('dhaka_ebbg_muted_2027') === '1';
      } catch {
        userMutedRef.current = false;
      }

      if (!userMutedRef.current) {
        void audioEngine.tryAutoStart().then((status) => {
          if (userMutedRef.current) return;
          if (status === 'playing') {
            setAudioPlaying(true);
            setNeedsAudioUnlock(false);
          } else {
            setNeedsAudioUnlock(true);
            const unlock = (ev: Event) => {
              const target = ev.target as HTMLElement | null;
              if (target?.closest('[data-audio-mute="true"]')) return;
              if (userMutedRef.current) {
                removeListeners();
                return;
              }
              const next = audioEngine.setPlaying(true, moodRef.current);
              setAudioPlaying(next.playing);
              setDjMood(next.mood);
              setNeedsAudioUnlock(false);
              removeListeners();
            };
            const removeListeners = () => {
              window.removeEventListener('pointerdown', unlock, true);
              window.removeEventListener('touchstart', unlock, true);
              window.removeEventListener('keydown', unlock, true);
            };
            window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
            window.addEventListener('touchstart', unlock, { capture: true, passive: true });
            window.addEventListener('keydown', unlock, { capture: true, passive: true });
            cleanupGesture = removeListeners;
          }
        });
      }
    }

    const loadAll = async () => {
      const localExtras = localLocked ? [localLocked] : [];
      try {
        const qs = activeDeviceId ? `?deviceId=${encodeURIComponent(activeDeviceId)}` : '';
        const res = await fetch(`/api/guests${qs}`, { cache: 'no-store' });
        if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
          const data = (await res.json()) as GuestsResponse;
          const serverLocked = data.myPass || localLocked;
          if (serverLocked) {
            setLockedPass(serverLocked);
            saveLockedLocalPass(serverLocked);
          }
          const extras = serverLocked ? [serverLocked] : localExtras;
          setGuests(mergeGuests(data.guests, extras));
          setTotalCount(data.totalCount);
          setVipCount(data.vipCount);
          setNextVipCode(data.nextVipCode);
          setNextStandardCode(data.nextStandardCode);
        }
      } catch {
        if (localExtras.length) setGuests((prev) => mergeGuests(prev, localExtras));
      }

      try {
        const lRes = await fetch('/api/lanterns', { cache: 'no-store' });
        if (lRes.ok && (lRes.headers.get('content-type') || '').includes('application/json')) {
          const lData = (await lRes.json()) as { lanterns?: LanternWish[] };
          if (Array.isArray(lData.lanterns) && lData.lanterns.length) setLanterns(lData.lanterns);
        }
      } catch {
        // keep seeded
      }

      try {
        const rRes = await fetch('/api/reactions', { cache: 'no-store' });
        if (rRes.ok && (rRes.headers.get('content-type') || '').includes('application/json')) {
          const rData = (await rRes.json()) as {
            reactions?: ReactionCounts;
            batashCount?: number;
          };
          if (rData.reactions) setReactions({ ...DEFAULT_REACTIONS, ...rData.reactions });
          if (typeof rData.batashCount === 'number') setBatashCount(rData.batashCount);
        }
      } catch {
        // keep defaults
      }

      try {
        const qs = activeDeviceId ? `?deviceId=${encodeURIComponent(activeDeviceId)}` : '';
        const pRes = await fetch(`/api/polls${qs}`, { cache: 'no-store' });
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
      } catch {
        // keep defaults
      }
    };

    void loadAll();
    return () => {
      cleanupGesture?.();
    };
  }, []);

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
    if (lockedPass) {
      setModalTarget({ kind: 'guest', guest: lockedPass });
      showToast('1 official pass per device — showing your locked pass!');
      return;
    }
    setClaimMode(mode);
    setClaimOpen(true);
  };

  const lockAndShowPass = (guest: GuestEntry, isVipBurst: boolean) => {
    setLockedPass(guest);
    saveLockedLocalPass(guest);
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
  };

  const handleClaimStandard = async (input: {
    name: string;
    location: string;
    role: PartyRole;
    shoutout: string;
  }) => {
    if (lockedPass) {
      setClaimOpen(false);
      setModalTarget({ kind: 'guest', guest: lockedPass });
      return;
    }

    let created: GuestEntry | null = null;
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: 'standard', deviceId, ...input }),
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
          showToast('Pass already claimed on this device!');
          lockAndShowPass(data.guest, false);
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
      };
      setTotalCount((c) => c + 1);
      setNextStandardCode(`EBBQ-${String(nextNum + 1).padStart(4, '0')}`);
    }

    lockAndShowPass(created, false);
  };

  const handleClaimVip = async (input: {
    name: string;
    department: string;
    location: string;
    role: PartyRole;
    shoutout: string;
    isAiubStudent: boolean;
  }) => {
    if (lockedPass) {
      setClaimOpen(false);
      setModalTarget({ kind: 'guest', guest: lockedPass });
      return;
    }
    if (!input.isAiubStudent) {
      throw new Error('Please check the confirmation box: Yes, I am an AIUB student.');
    }

    let created: GuestEntry | null = null;
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: 'aiub-vip', deviceId, ...input }),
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
          showToast('Pass already claimed on this device!');
          lockAndShowPass(data.guest, data.guest.tier === 'aiub-vip');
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
      };
      setTotalCount((c) => c + 1);
      setVipCount((c) => c + 1);
      setNextVipCode(`AIUB-VIP-${String(nextNum + 1).padStart(4, '0')}`);
    }

    lockAndShowPass(created, true);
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
        totalVotes: {
          ...prev.totalVotes,
          [pollId]: (prev.totalVotes[pollId] || 0) + 1,
        },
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
          const data = (await res.json()) as {
            reactions?: ReactionCounts;
            batashCount?: number;
          };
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
      // fallback below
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

  const defaultUserName = lockedPass?.name || '';

  const handleShare = async (): Promise<boolean> => {
    const shareTarget = defaultUserName
      ? `${inviteUrl.replace(/\/$/, '')}/?invitedBy=${encodeURIComponent(defaultUserName)}`
      : inviteUrl;
    const shareText = `Join Dhaka E-BBQ Party 2027! Live grill, sky-name fireworks, polls, BBQ treat gifting, auto DJ & official AIUB VIP passes: ${shareTarget}`;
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
      // fall through
    }
    try {
      await navigator.clipboard.writeText(shareTarget);
      showToast(defaultUserName ? 'Personalized invite copied!' : 'Invite link copied!');
      return true;
    } catch {
      return false;
    }
  };

  const handleToggleAudio = () => {
    const next = audioEngine.togglePlay();
    setAudioPlaying(next.playing);
    setDjMood(next.mood);
    moodRef.current = next.mood;
    setNeedsAudioUnlock(false);
    userMutedRef.current = !next.playing;
    try {
      if (!next.playing) localStorage.setItem('dhaka_ebbg_muted_2027', '1');
      else localStorage.removeItem('dhaka_ebbg_muted_2027');
    } catch {
      // ignore
    }
  };

  const handleChangeMood = (mood: DjMood) => {
    moodRef.current = mood;
    userMutedRef.current = false;
    setNeedsAudioUnlock(false);
    try {
      localStorage.removeItem('dhaka_ebbg_muted_2027');
    } catch {
      // ignore
    }
    const next = audioEngine.setMood(mood);
    setAudioPlaying(next.playing);
    setDjMood(next.mood);
  };

  const handleChangeVolume = (vol: number) => {
    const updated = audioEngine.setVolume(vol);
    setAudioVolume(updated);
  };

  const handleOpenPlate = (plate: PlateConfig, name: string) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'plate', plate, guestName: name });
  };

  const handleOpenFortune = (fortune: FortuneResult, name: string) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'fortune', fortune, guestName: name });
  };

  const handleOpenGiftCard = (gift: GiftTreatData, giftUrl: string) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'gift', gift, giftUrl });
  };

  const handleOpenCapsuleCard = (capsule: TimeCapsuleData) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'capsule', capsule });
  };

  return (
    <div className="relative min-h-screen text-cream">
      {/* Vibrant Living Dhaka 31st Night Rooftop Sky + Skyline + Sky Lanterns */}
      <RooftopAtmosphere theme={theme} />

      <FireworksSkyCanvas ref={skyRef} onShowChange={setShowActive} />

      <MidnightShowOverlay
        active={showActive}
        isMidnightReal={nowMs >= MIDNIGHT_2027_MS}
        userName={defaultUserName}
        onSpellWord={(word) => skyRef.current?.launchTextFirework(word)}
        onClose={() => skyRef.current?.stopShow()}
      />

      <Navbar
        audioPlaying={audioPlaying}
        needsAudioUnlock={needsAudioUnlock}
        theme={theme}
        onToggleAudio={handleToggleAudio}
        onCycleTheme={handleCycleTheme}
        onShare={handleShare}
      />

      <LiveTickerBar
        guests={guests}
        totalCount={totalCount}
        vipCount={vipCount}
        batashCount={batashCount}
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
          onOpenClaimStandard={() => openClaim('standard')}
          onOpenClaimVip={() => openClaim('aiub-vip')}
          onViewLockedPass={() =>
            lockedPass && setModalTarget({ kind: 'guest', guest: lockedPass })
          }
          onShareInvite={() => void handleShare()}
          onStartFireworksShow={() => skyRef.current?.startMidnightShow(24000)}
        />

        <RooftopVibeStrip
          audioPlaying={audioPlaying}
          djMood={djMood}
          audioVolume={audioVolume}
          theme={theme}
          reactions={reactions}
          onToggleAudio={handleToggleAudio}
          onChangeMood={handleChangeMood}
          onChangeVolume={handleChangeVolume}
          onChangeTheme={(next) => {
            applyTheme(next);
            const meta = ROOFTOP_THEMES.find((t) => t.id === next);
            if (meta) showToast(`Theme: ${meta.name}`);
          }}
          onReact={handleReact}
        />

        <InteractiveGrillSection
          nowMs={nowMs}
          batashCount={batashCount}
          onBatash={handleBatash}
          onHeatChange={(ratio) => audioEngine.setHeatLevel(ratio)}
        />

        <CommunityHubSection
          polls={polls}
          inviteUrl={inviteUrl}
          defaultSenderName={defaultUserName}
          onVotePoll={handleVotePoll}
          onOpenGiftCard={handleOpenGiftCard}
          onPreviewGiftUnwrap={(gift) => setIncomingGift(gift)}
          onToast={showToast}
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

        <TimeLockedDropsSection
          nowMs={nowMs}
          lanterns={lanterns}
          defaultName={defaultUserName}
          onAddLantern={handleAddLantern}
          onOpenDinnerReceipt={() =>
            handleOpenPlate(
              {
                glaze: 'Naga Fire',
                parathaCount: 2,
                chutney: true,
                salad: true,
                lime: true,
                coldDrink: true,
                spiceLevel: 4,
              },
              defaultUserName || 'Midnight Legend'
            )
          }
        />

        <GuestListSection
          guests={guests}
          totalCount={totalCount}
          vipCount={vipCount}
          lockedPass={lockedPass}
          onCheer={handleCheer}
          onJoinClick={() => openClaim('standard')}
          onViewPassClick={() =>
            lockedPass && setModalTarget({ kind: 'guest', guest: lockedPass })
          }
        />

        <FunExtrasSection
          defaultName={defaultUserName}
          onGeneratePlateCard={handleOpenPlate}
          onGenerateFortuneCard={handleOpenFortune}
          onGenerateCapsuleCard={handleOpenCapsuleCard}
        />
      </main>

      <footer
        className="relative z-10 mt-8 border-t border-white/12 backdrop-blur-md transition-colors duration-500"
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

      {/* Non-intrusive Auto-Music Unlock Pill (only shown before browser unlocks audio) */}
      {needsAudioUnlock && !audioPlaying && !musicPromptDismissed && (
        <div
          data-no-firework="true"
          className="fixed bottom-5 left-1/2 z-[48] flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-gold/65 bg-black/82 px-4 py-2 text-xs font-bold text-gold-light shadow-[0_8px_32px_rgba(255,165,62,0.35)] backdrop-blur-xl sm:bottom-auto sm:left-auto sm:right-6 sm:top-[122px] sm:translate-x-0"
        >
          <button
            type="button"
            onClick={() => {
              userMutedRef.current = false;
              const next = audioEngine.setPlaying(true, moodRef.current);
              setAudioPlaying(next.playing);
              setNeedsAudioUnlock(false);
            }}
            className="inline-flex items-center gap-2"
          >
            <Music2 className="h-4 w-4 animate-pulse text-ember" />
            <span>Tap for 31st Night Music</span>
          </button>
          <button
            type="button"
            data-audio-mute="true"
            aria-label="Dismiss music prompt"
            onClick={() => {
              setMusicPromptDismissed(true);
              userMutedRef.current = true;
              try {
                localStorage.setItem('dhaka_ebbg_muted_2027', '1');
              } catch {
                // ignore
              }
            }}
            className="ml-1 rounded-full p-0.5 text-slateMuted hover:text-cream"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFDE93] px-4 py-2 text-xs font-extrabold text-[#161004] shadow-2xl"
        >
          {toastMsg}
        </div>
      )}

      <GiftUnwrapModal
        gift={incomingGift}
        onClose={() => setIncomingGift(null)}
        onClaimPass={() => openClaim('standard')}
        onSendBack={() => {
          document.getElementById('community')?.scrollIntoView({ behavior: 'smooth' });
        }}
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
