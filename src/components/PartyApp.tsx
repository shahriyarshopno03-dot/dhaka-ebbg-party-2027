'use client';

import { useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import {
  DEFAULT_BATASH_COUNT,
  DEFAULT_REACTIONS,
  type DjMood,
  type FortuneResult,
  type GuestEntry,
  type GuestsResponse,
  type LanternWish,
  type PartyRole,
  type PassTier,
  type PlateConfig,
  type ReactionCounts,
  type ReactionKey,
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
import { FireworksSkyCanvas, type FireworksSkyHandle } from './FireworksSkyCanvas';
import { MidnightShowOverlay } from './MidnightShowOverlay';
import { Navbar } from './Navbar';
import { InviteWelcomeBanner } from './InviteWelcomeBanner';
import { HeroSection } from './HeroSection';
import { RooftopVibeStrip } from './RooftopVibeStrip';
import { InteractiveGrillSection } from './InteractiveGrillSection';
import { TimeLockedDropsSection } from './TimeLockedDropsSection';
import { PassStationSection } from './PassStationSection';
import { ClaimPassModal } from './ClaimPassModal';
import { PassModal, type PassModalTarget } from './PassModal';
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

export function PartyApp() {
  const skyRef = useRef<FireworksSkyHandle | null>(null);
  const autoFiredMidnight = useRef(false);

  const [demoOffsetMs, setDemoOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [inviteUrl, setInviteUrl] = useState('https://dhaka-ebbg-party-2027.vercel.app');
  const [inviterName, setInviterName] = useState('');
  const [deviceId, setDeviceId] = useState('');

  const [guests, setGuests] = useState<GuestEntry[]>(SEED_GUESTS);
  const [totalCount, setTotalCount] = useState(INITIAL_VIP_TOTAL + INITIAL_STANDARD_TOTAL);
  const [vipCount, setVipCount] = useState(INITIAL_VIP_TOTAL);
  const [nextVipCode, setNextVipCode] = useState('AIUB-VIP-0042');
  const [nextStandardCode, setNextStandardCode] = useState('EBBQ-0109');

  const [lanterns, setLanterns] = useState<LanternWish[]>(SEED_LANTERNS);
  const [reactions, setReactions] = useState<ReactionCounts>(DEFAULT_REACTIONS);
  const [batashCount, setBatashCount] = useState(DEFAULT_BATASH_COUNT);

  // Strict 1-Pass-Per-Device locked pass
  const [lockedPass, setLockedPass] = useState<GuestEntry | null>(null);
  const [claimOpen, setClaimOpen] = useState(false);
  const [claimMode, setClaimMode] = useState<PassTier>('standard');
  const [modalTarget, setModalTarget] = useState<PassModalTarget | null>(null);

  const [audioPlaying, setAudioPlaying] = useState(false);
  const [djMood, setDjMood] = useState<DjMood>('lofi');
  const [showActive, setShowActive] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((curr) => (curr === msg ? '' : curr)), 2600);
  };

  useEffect(() => {
    let activeDeviceId = '';
    let localLocked: GuestEntry | null = null;

    if (typeof window !== 'undefined') {
      setInviteUrl(window.location.origin);
      const params = new URLSearchParams(window.location.search);
      const offset = parseDemoOffsetMs(params.get('demoTime'));
      setDemoOffsetMs(offset);
      setNowMs(Date.now() + offset);

      const rawInviter = params.get('invitedBy');
      if (rawInviter) {
        const clean = rawInviter.trim().replace(/\s+/g, ' ').slice(0, 32);
        if (clean) setInviterName(clean);
      }

      activeDeviceId = getOrCreateDeviceId();
      setDeviceId(activeDeviceId);
      localLocked = getLockedLocalPass();
      if (localLocked) {
        setLockedPass(localLocked);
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
    };

    void loadAll();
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
    const shareText = `Join Dhaka E-BBQ Party 2027! Live grill, sky-name fireworks, DJ moods & 1-per-device official passes: ${shareTarget}`;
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
  };

  const handleChangeMood = (mood: DjMood) => {
    const next = audioEngine.setMood(mood);
    setAudioPlaying(next.playing);
    setDjMood(next.mood);
  };

  const handleOpenPlate = (plate: PlateConfig, name: string) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'plate', plate, guestName: name });
  };

  const handleOpenFortune = (fortune: FortuneResult, name: string) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'fortune', fortune, guestName: name });
  };

  return (
    <div className="relative min-h-screen bg-night text-cream">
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
        onToggleAudio={handleToggleAudio}
        onShare={handleShare}
      />

      <InviteWelcomeBanner
        inviterName={inviterName}
        onDismiss={() => setInviterName('')}
      />

      <main>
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
          reactions={reactions}
          onToggleAudio={handleToggleAudio}
          onChangeMood={handleChangeMood}
          onReact={handleReact}
        />

        <InteractiveGrillSection
          nowMs={nowMs}
          batashCount={batashCount}
          onBatash={handleBatash}
          onHeatChange={(ratio) => audioEngine.setHeatLevel(ratio)}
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
        />
      </main>

      <footer className="mt-8 border-t border-white/[0.08] bg-[#080B17]">
        <div className="mx-auto flex max-w-[1220px] flex-col items-center justify-between gap-3 px-4 py-7 text-center sm:flex-row sm:px-6 sm:text-left">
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

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFDE93] px-4 py-2 text-xs font-extrabold text-[#161004] shadow-2xl"
        >
          {toastMsg}
        </div>
      )}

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
