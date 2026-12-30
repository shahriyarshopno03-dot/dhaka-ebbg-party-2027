'use client';

import { useEffect, useRef, useState } from 'react';
import { Flame } from 'lucide-react';
import type {
  GuestEntry,
  GuestsResponse,
  LanternWish,
  PartyRole,
  PlateConfig,
} from '@/lib/types';
import {
  GRILL_START_MS,
  MIDNIGHT_2027_MS,
  parseDemoOffsetMs,
} from '@/lib/dhaka-time';
import {
  INITIAL_STANDARD_TOTAL,
  INITIAL_VIP_TOTAL,
  SEED_GUESTS,
  SEED_LANTERNS,
} from '@/lib/seed-guests';
import { audioEngine } from '@/lib/audio-engine';
import { FireworksSkyCanvas, type FireworksSkyHandle } from './FireworksSkyCanvas';
import { Navbar } from './Navbar';
import { HeroSection } from './HeroSection';
import { InteractiveGrillSection } from './InteractiveGrillSection';
import { TimeLockedDropsSection } from './TimeLockedDropsSection';
import { PassStationSection } from './PassStationSection';
import { PassModal, type PassModalTarget } from './PassModal';
import { GuestListSection } from './GuestListSection';
import { FunExtrasSection } from './FunExtrasSection';

const LS_GUESTS = 'dhaka-ebbg-2027-my-guests';
const LS_STD_PASS = 'dhaka-ebbg-2027-std-pass';
const LS_VIP_PASS = 'dhaka-ebbg-2027-vip-pass';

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
  const [inviteUrl, setInviteUrl] = useState('https://dhaka-ebbg-2027.vercel.app');

  const [guests, setGuests] = useState<GuestEntry[]>(SEED_GUESTS);
  const [totalCount, setTotalCount] = useState(INITIAL_VIP_TOTAL + INITIAL_STANDARD_TOTAL);
  const [vipCount, setVipCount] = useState(INITIAL_VIP_TOTAL);
  const [nextVipCode, setNextVipCode] = useState('AIUB-VIP-0042');
  const [nextStandardCode, setNextStandardCode] = useState('EBBQ-0109');

  const [lanterns, setLanterns] = useState<LanternWish[]>(SEED_LANTERNS);
  const [savedStdPass, setSavedStdPass] = useState<GuestEntry | null>(null);
  const [savedVipPass, setSavedVipPass] = useState<GuestEntry | null>(null);
  const [modalTarget, setModalTarget] = useState<PassModalTarget | null>(null);

  const [musicOn, setMusicOn] = useState(false);
  const [sizzleOn, setSizzleOn] = useState(false);
  const [showActive, setShowActive] = useState(false);

  // Hydrate URL, optional demo clock offset, localStorage, and live API
  useEffect(() => {
    if (typeof window !== 'undefined') {
      setInviteUrl(window.location.origin);
      const params = new URLSearchParams(window.location.search);
      const offset = parseDemoOffsetMs(params.get('demoTime'));
      setDemoOffsetMs(offset);
      setNowMs(Date.now() + offset);

      try {
        const sPass = localStorage.getItem(LS_STD_PASS);
        if (sPass) setSavedStdPass(JSON.parse(sPass) as GuestEntry);
        const vPass = localStorage.getItem(LS_VIP_PASS);
        if (vPass) setSavedVipPass(JSON.parse(vPass) as GuestEntry);
      } catch {
        // ignore storage errors
      }
    }

    const loadAll = async () => {
      let localExtras: GuestEntry[] = [];
      try {
        const raw = localStorage.getItem(LS_GUESTS);
        if (raw) localExtras = JSON.parse(raw) as GuestEntry[];
      } catch {
        // ignore
      }

      try {
        const res = await fetch('/api/guests', { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as GuestsResponse;
          setGuests(mergeGuests(data.guests, localExtras));
          setTotalCount(data.totalCount);
          setVipCount(data.vipCount);
          setNextVipCode(data.nextVipCode);
          setNextStandardCode(data.nextStandardCode);
        }
      } catch {
        if (localExtras.length) {
          setGuests((prev) => mergeGuests(prev, localExtras));
        }
      }

      try {
        const lRes = await fetch('/api/lanterns', { cache: 'no-store' });
        if (lRes.ok) {
          const lData = (await lRes.json()) as { lanterns?: LanternWish[] };
          if (Array.isArray(lData.lanterns) && lData.lanterns.length) {
            setLanterns(lData.lanterns);
          }
        }
      } catch {
        // keep seeded lanterns
      }
    };

    void loadAll();
  }, []);

  // 1-second authoritative Dhaka tick + automatic midnight blast
  useEffect(() => {
    const id = window.setInterval(() => {
      const current = Date.now() + demoOffsetMs;
      setNowMs(current);
      if (current >= MIDNIGHT_2027_MS && !autoFiredMidnight.current) {
        autoFiredMidnight.current = true;
        skyRef.current?.startMidnightShow(9000);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [demoOffsetMs]);

  const persistLocalGuest = (guest: GuestEntry) => {
    try {
      const raw = localStorage.getItem(LS_GUESTS);
      const prev = raw ? (JSON.parse(raw) as GuestEntry[]) : [];
      const next = [guest, ...prev.filter((g) => g.passCode !== guest.passCode)].slice(0, 20);
      localStorage.setItem(LS_GUESTS, JSON.stringify(next));
      if (guest.tier === 'aiub-vip') {
        localStorage.setItem(LS_VIP_PASS, JSON.stringify(guest));
      } else {
        localStorage.setItem(LS_STD_PASS, JSON.stringify(guest));
      }
    } catch {
      // ignore
    }
  };

  const handleClaimStandard = async (input: {
    name: string;
    location: string;
    role: PartyRole;
    shoutout: string;
  }) => {
    let created: GuestEntry | null = null;
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: 'standard', ...input }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as {
          guest?: GuestEntry;
          totalCount?: number;
          vipCount?: number;
          nextVipCode?: string;
          nextStandardCode?: string;
        };
        if (data.guest) {
          created = data.guest;
          if (data.totalCount) setTotalCount(data.totalCount);
          if (data.vipCount !== undefined) setVipCount(data.vipCount);
          if (data.nextVipCode) setNextVipCode(data.nextVipCode);
          if (data.nextStandardCode) setNextStandardCode(data.nextStandardCode);
        }
      } else if (res.status === 400 && ct.includes('application/json')) {
        const errData = (await res.json()) as { error?: string };
        throw new Error(errData.error || 'Please check your pass details.');
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Please ')) throw err;
      // Seamless localStorage fallback when API is unreachable/blocked
    }

    if (!created) {
      const nextNum = parseInt(nextStandardCode.replace(/\D/g, ''), 10) || totalCount - vipCount + 1;
      const passCode = `EBBQ-${String(nextNum).padStart(4, '0')}`;
      created = {
        id: `local-std-${Date.now()}`,
        passCode,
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

    setGuests((prev) => mergeGuests(prev, [created!]));
    setSavedStdPass(created);
    persistLocalGuest(created);
    audioEngine.playPassStamp();
    skyRef.current?.launchAt(window.innerWidth * 0.5, window.innerHeight * 0.28);
    setModalTarget({ kind: 'guest', guest: created });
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
    let created: GuestEntry | null = null;
    try {
      const res = await fetch('/api/guests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tier: 'aiub-vip', ...input }),
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const data = (await res.json()) as {
          guest?: GuestEntry;
          totalCount?: number;
          vipCount?: number;
          nextVipCode?: string;
          nextStandardCode?: string;
        };
        if (data.guest) {
          created = data.guest;
          if (data.totalCount) setTotalCount(data.totalCount);
          if (data.vipCount !== undefined) setVipCount(data.vipCount);
          if (data.nextVipCode) setNextVipCode(data.nextVipCode);
          if (data.nextStandardCode) setNextStandardCode(data.nextStandardCode);
        }
      } else if (res.status === 400 && ct.includes('application/json')) {
        const errData = (await res.json()) as { error?: string };
        throw new Error(errData.error || 'Please check your AIUB VIP details.');
      }
    } catch (err) {
      if (err instanceof Error && err.message.startsWith('Please ')) throw err;
      // Seamless localStorage fallback when API is unreachable/blocked
    }

    if (!created) {
      const nextNum = parseInt(nextVipCode.replace(/\D/g, ''), 10) || vipCount + 1;
      const passCode = `AIUB-VIP-${String(nextNum).padStart(4, '0')}`;
      created = {
        id: `local-vip-${Date.now()}`,
        passCode,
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

    setGuests((prev) => mergeGuests(prev, [created!]));
    setSavedVipPass(created);
    persistLocalGuest(created);
    audioEngine.playPassStamp();
    skyRef.current?.startMidnightShow(3600);
    setModalTarget({ kind: 'guest', guest: created });
  };

  const handleCheer = (guestId: string) => {
    setGuests((prev) =>
      prev.map((g) => (g.id === guestId ? { ...g, cheers: g.cheers + 1 } : g))
    );
    void fetch('/api/guests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: guestId }),
    }).catch(() => {
      // optimistic local update remains intact
    });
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
      // fall through to local lantern release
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

  const handleShare = async (): Promise<boolean> => {
    const shareText = `Join the Dhaka E-BBQ Party 2027! Fan the embers, launch fireworks, unlock 31st Night surprises & claim your Standard or AIUB VIP Pass: ${inviteUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Dhaka E-BBQ Party 2027',
          text: shareText,
          url: inviteUrl,
        });
        return true;
      }
    } catch {
      // fall through
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      return true;
    } catch {
      return false;
    }
  };

  const handleOpenPlate = (plate: PlateConfig, name: string) => {
    audioEngine.playPassStamp();
    setModalTarget({ kind: 'plate', plate, guestName: name });
  };

  const defaultUserName = savedVipPass?.name || savedStdPass?.name || '';

  return (
    <div className="relative min-h-screen bg-night text-cream">
      <FireworksSkyCanvas ref={skyRef} onShowChange={setShowActive} />

      <Navbar
        musicOn={musicOn}
        sizzleOn={sizzleOn}
        onToggleMusic={() => setMusicOn(audioEngine.toggleMusic())}
        onToggleSizzle={() => setSizzleOn(audioEngine.toggleSizzle(0.55))}
        onShare={handleShare}
      />

      <main>
        <HeroSection
          nowMs={nowMs}
          totalCount={totalCount}
          vipCount={vipCount}
          showActive={showActive}
          onStartFireworksShow={() => skyRef.current?.startMidnightShow(10000)}
          onStopFireworksShow={() => skyRef.current?.stopShow()}
        />

        <InteractiveGrillSection
          nowMs={nowMs}
          onHeatChange={(ratio) => audioEngine.setHeatLevel(ratio)}
        />

        <PassStationSection
          nextVipCode={nextVipCode}
          nextStandardCode={nextStandardCode}
          entryClosed={nowMs >= GRILL_START_MS}
          savedStandardPass={savedStdPass}
          savedVipPass={savedVipPass}
          onClaimStandard={handleClaimStandard}
          onClaimVip={handleClaimVip}
          onReopenPass={(guest) => setModalTarget({ kind: 'guest', guest })}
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
          onCheer={handleCheer}
        />

        <FunExtrasSection
          defaultName={defaultUserName}
          onGeneratePlateCard={handleOpenPlate}
        />
      </main>

      <footer className="border-t border-white/10 bg-[#060913] px-4 py-8 text-center">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-2">
          <div className="inline-flex items-center gap-2 font-display text-2xl font-extrabold uppercase tracking-wide text-cream">
            <Flame className="h-5 w-5 text-ember" />
            Dhaka E-BBQ Party 2027
          </div>
          <p className="text-xs text-cream/65">
            31 Dec 2026 – 1 Jan 2027 • Dhaka Time (UTC+6) • Standard &amp; Exclusive AIUB VIP Rooftop Access
          </p>
          <p className="font-bangla text-xs text-gold-light/75">
            হ্যাপি নিউ ইয়ার ২০২৭ — সবাই ভালো থেকো, আনন্দে থেকো! ✨
          </p>
        </div>
      </footer>

      <PassModal
        target={modalTarget}
        inviteUrl={inviteUrl}
        onClose={() => setModalTarget(null)}
      />
    </div>
  );
}
