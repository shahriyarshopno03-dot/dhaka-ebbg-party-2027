'use client';

import { useMemo, useState } from 'react';
import { Users, Crown, Flame, Search, MapPin, MessageSquareQuote, RefreshCw } from 'lucide-react';
import type { GuestEntry } from '@/lib/types';

interface GuestListSectionProps {
  guests: GuestEntry[];
  totalCount: number;
  vipCount: number;
  lockedPass: GuestEntry | null;
  storageMode: 'cloud' | 'kv' | 'local';
  lastSyncedLabel: string;
  refreshing: boolean;
  onRefresh: () => void;
  onCheer: (guestId: string) => void;
  onJoinClick: () => void;
  onViewPassClick: () => void;
  onSyncEarlierPass: (input: {
    name: string;
    tier: 'standard' | 'aiub-vip';
    location: string;
    passCode?: string;
    shoutout?: string;
  }) => Promise<boolean>;
}

type FilterMode = 'all' | 'vip' | 'shoutouts';

export function GuestListSection({
  guests,
  totalCount,
  vipCount,
  lockedPass,
  storageMode,
  lastSyncedLabel,
  refreshing,
  onRefresh,
  onCheer,
  onJoinClick,
  onViewPassClick,
  onSyncEarlierPass,
}: GuestListSectionProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [cheeredIds, setCheeredIds] = useState<Record<string, boolean>>({});
  const [syncOpen, setSyncOpen] = useState(false);
  const [syncName, setSyncName] = useState('');
  const [syncTier, setSyncTier] = useState<'standard' | 'aiub-vip'>('standard');
  const [syncLocation, setSyncLocation] = useState('');
  const [syncCode, setSyncCode] = useState('');
  const [syncShoutout, setSyncShoutout] = useState('');
  const [syncBusy, setSyncBusy] = useState(false);

  const handleSyncSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!syncName.trim() || syncBusy) return;
    setSyncBusy(true);
    try {
      const ok = await onSyncEarlierPass({
        name: syncName.trim(),
        tier: syncTier,
        location: syncLocation.trim(),
        passCode: syncCode.trim() || undefined,
        shoutout: syncShoutout.trim() || undefined,
      });
      if (ok) {
        setSyncOpen(false);
        setSyncName('');
        setSyncLocation('');
        setSyncCode('');
        setSyncShoutout('');
      }
    } finally {
      setSyncBusy(false);
    }
  };

  // Live Top Squads Roll Call (tallies check-ins dynamically)
  const topSquads = useMemo(() => {
    const counts = new Map<string, number>();
    guests.forEach((g) => {
      if (g.tier === 'aiub-vip') return;
      const area = g.location.split(',')[0].trim();
      if (!area) return;
      counts.set(area, (counts.get(area) || 0) + 1);
    });
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
  }, [guests]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === 'vip' && g.tier !== 'aiub-vip') return false;
      if (filter === 'shoutouts' && !g.shoutout.trim()) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.location.toLowerCase().includes(q) ||
        g.role.toLowerCase().includes(q) ||
        (g.department || '').toLowerCase().includes(q) ||
        g.passCode.toLowerCase().includes(q)
      );
    });
  }, [guests, filter, search]);

  const handleCheerClick = (id: string) => {
    setCheeredIds((prev) => ({ ...prev, [id]: true }));
    onCheer(id);
  };

  return (
    <section id="guests" className="mx-auto max-w-[1260px] scroll-mt-24 px-4 py-8 sm:px-6 sm:py-12">
      <div className="studio-card p-5 sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Users className="h-5 w-5 text-ember" />
              <h2 className="text-2xl font-extrabold tracking-tight text-cream sm:text-[1.85rem]">
                Guest List &amp; Shoutouts
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  storageMode === 'cloud'
                    ? 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
                    : 'border-gold/35 bg-gold/10 text-gold-light'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    storageMode === 'cloud' ? 'animate-pulse bg-emerald-400' : 'bg-gold'
                  }`}
                />
                {storageMode === 'cloud' ? 'Live Sync ON' : 'Synced'}
              </span>
            </div>
            <p className="mt-1 text-sm text-slateMuted">
              Real-time check-ins visible to every friend across Dhaka &amp; AIUB.
              {lastSyncedLabel && (
                <span className="ml-2 font-mono text-[11px] text-gold-light/75">
                  • Updated {lastSyncedLabel}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25 active:scale-95"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/30 px-3.5 py-1.5 text-xs font-bold text-cream">
              <Users className="h-3.5 w-3.5 text-ember" />
              {totalCount} joined
            </span>
            <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full border border-gold-foil/40 bg-gold-foil/12 px-3.5 py-1.5 text-xs font-bold text-gold-light">
              <Crown className="h-3.5 w-3.5 text-gold" />
              {vipCount} AIUB VIP
            </span>
          </div>
        </div>

        {/* Live Squad Roll Call strip */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-y border-white/[0.08] py-3">
          <span className="mr-1 text-[10px] font-extrabold uppercase tracking-widest text-slateMuted">
            Top Squads:
          </span>
          <button
            type="button"
            onClick={() => {
              setFilter('vip');
              setSearch('');
            }}
            className="inline-flex items-center gap-1 rounded-full border border-gold-foil/35 bg-gold-foil/10 px-2.5 py-1 text-[11px] font-bold text-gold-light transition hover:bg-gold-foil/20"
          >
            <Crown className="h-3 w-3 text-gold" />
            AIUB VIP ({vipCount})
          </button>
          {topSquads.map(([area, count]) => (
            <button
              key={area}
              type="button"
              onClick={() => {
                setFilter('all');
                setSearch(area);
              }}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-night px-2.5 py-1 text-[11px] font-semibold text-cream/80 transition hover:border-ember/50"
            >
              <span>{area}</span>
              <span className="font-mono text-gold">{count}</span>
            </button>
          ))}
        </div>

        {/* Filter & Search bar */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'All Guests' },
                { id: 'vip', label: 'AIUB VIPs ★' },
                { id: 'shoutouts', label: 'Shoutouts' },
              ] as { id: FilterMode; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  filter === tab.id
                    ? tab.id === 'vip'
                      ? 'bg-gold text-[#140E02]'
                      : 'bg-ember text-[#160B04]'
                    : 'border border-white/12 bg-night text-slateMuted hover:text-cream'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slateMuted/60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, area, dept, role..."
              className="w-full rounded-xl border border-white/12 bg-night py-2 pl-9 pr-3 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Guest Cards Grid */}
        <div className="guest-scroll mt-5 grid max-h-[460px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2">
          {filtered.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-white/15 bg-night/60 p-8 text-center text-sm text-slateMuted">
              No guests match your search. Try clearing the filter!
            </div>
          ) : (
            filtered.map((guest) => {
              const isVip = guest.tier === 'aiub-vip';
              const initials = guest.name.slice(0, 1).toUpperCase();
              return (
                <article
                  key={guest.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    isVip
                      ? 'border-gold-foil/35 bg-gradient-to-br from-[#161410] to-[#0E1322]'
                      : 'border-white/[0.08] bg-night/80'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xl font-black ${
                            isVip
                              ? 'bg-gradient-to-br from-gold-light to-gold-foil text-[#140E02]'
                              : 'bg-ember/18 text-ember ring-1 ring-ember/35'
                          }`}
                        >
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="truncate text-sm font-bold text-cream">
                              {guest.name}
                            </h3>
                            {isVip && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#FCEAB0] to-[#E8BA4C] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#140E02]">
                                <Crown className="h-2.5 w-2.5" />
                                AIUB VIP
                              </span>
                            )}
                            {guest.isLive && (
                              <span className="inline-flex shrink-0 items-center rounded-full border border-emerald-400/45 bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-300">
                                NEW
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slateMuted">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3 text-ember" />
                              {guest.location}
                            </span>
                            {guest.department && (
                              <span className="font-mono text-[10px] text-gold-light/90">
                                {guest.department}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="shrink-0 font-mono text-[10px] font-bold text-slateMuted/75">
                        {guest.passCode}
                      </span>
                    </div>

                    {guest.shoutout && (
                      <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/[0.035] px-3 py-2 font-bangla text-xs leading-relaxed text-cream/90">
                        <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/70" />
                        <span>{guest.shoutout}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-gold-light">
                      {guest.role}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCheerClick(guest.id)}
                      className={`tabular-nums inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition active:scale-90 ${
                        cheeredIds[guest.id]
                          ? 'border-ember bg-ember/25 text-orange-100'
                          : 'border-white/12 bg-charcoal text-cream/85 hover:border-ember'
                      }`}
                    >
                      <Flame className="h-3 w-3 text-ember" />
                      {guest.cheers}
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slateMuted">
            <span>
              {lockedPass
                ? `Signed in on this device as ${lockedPass.name} (${lockedPass.passCode})`
                : 'Entry OPEN all night — friends can claim a pass anytime!'}
            </span>
            <button
              type="button"
              onClick={() => setSyncOpen((o) => !o)}
              className="rounded-full border border-gold/40 bg-gold/10 px-2.5 py-0.5 font-bangla text-[11px] font-bold text-gold-light transition hover:bg-gold/20"
            >
              {syncOpen ? 'Close Sync' : 'আগে পাস নিয়েছো? Sync Name'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {lockedPass && (
              <button
                type="button"
                onClick={onViewPassClick}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-gold-light transition hover:text-gold"
              >
                View My Pass →
              </button>
            )}
            <button
              type="button"
              onClick={onJoinClick}
              className="inline-flex items-center gap-1.5 rounded-full border border-ember/50 bg-ember/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-ember transition hover:bg-ember/25 hover:text-amber-100"
            >
              {lockedPass ? '+ Claim New Pass →' : 'Join the E-BBQ →'}
            </button>
          </div>
        </div>

        {syncOpen && (
          <form
            onSubmit={(e) => void handleSyncSubmit(e)}
            className="mt-4 rounded-2xl border border-gold/35 bg-black/40 p-4"
          >
            <p className="font-bangla text-xs font-bold text-gold-light">
              যারা আগে পাস নিয়েছিলে কিন্তু নাম লিস্টে দেখাচ্ছে না — এখানে নাম ও পাস কোড দিয়ে ১ ক্লিকে Live List-এ অ্যাড করে নাও!
            </p>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
              <input
                type="text"
                required
                value={syncName}
                onChange={(e) => setSyncName(e.target.value)}
                placeholder="Your Name *"
                maxLength={32}
                className="rounded-xl border border-white/15 bg-night px-3 py-2 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />
              <select
                value={syncTier}
                onChange={(e) => setSyncTier(e.target.value === 'aiub-vip' ? 'aiub-vip' : 'standard')}
                className="rounded-xl border border-white/15 bg-night px-3 py-2 text-xs text-cream focus:border-gold focus:outline-none"
              >
                <option value="standard">Standard Pass</option>
                <option value="aiub-vip">AIUB VIP Gold</option>
              </select>
              <input
                type="text"
                value={syncLocation}
                onChange={(e) => setSyncLocation(e.target.value)}
                placeholder="Area (e.g. Mirpur)"
                maxLength={40}
                className="rounded-xl border border-white/15 bg-night px-3 py-2 text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />
              <input
                type="text"
                value={syncCode}
                onChange={(e) => setSyncCode(e.target.value)}
                placeholder="Old Pass Code (optional)"
                maxLength={24}
                className="rounded-xl border border-white/15 bg-night px-3 py-2 font-mono text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />
              <button
                type="submit"
                disabled={syncBusy || !syncName.trim()}
                className="btn-3d-gold rounded-xl px-4 py-2 text-xs font-extrabold uppercase tracking-wide disabled:opacity-50"
              >
                {syncBusy ? 'Syncing...' : 'Sync to Live List'}
              </button>
            </div>
            <input
              type="text"
              value={syncShoutout}
              onChange={(e) => setSyncShoutout(e.target.value)}
              placeholder="Optional shoutout for everyone..."
              maxLength={90}
              className="mt-2.5 w-full rounded-xl border border-white/15 bg-night px-3 py-2 font-bangla text-xs text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
            />
          </form>
        )}
      </div>
    </section>
  );
}
