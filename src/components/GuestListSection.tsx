'use client';

import { useMemo, useState } from 'react';
import { Users, Crown, Flame, Search, MapPin, MessageSquareQuote } from 'lucide-react';
import type { GuestEntry } from '@/lib/types';

interface GuestListSectionProps {
  guests: GuestEntry[];
  totalCount: number;
  vipCount: number;
  onCheer: (guestId: string) => void;
}

type FilterMode = 'all' | 'vip' | 'shoutouts';

export function GuestListSection({
  guests,
  totalCount,
  vipCount,
  onCheer,
}: GuestListSectionProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [search, setSearch] = useState('');
  const [cheeredIds, setCheeredIds] = useState<Record<string, boolean>>({});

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
    <section id="guests" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-white/10 bg-charcoal/90 p-5 shadow-2xl sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Users className="h-6 w-6 text-ember" />
              <h2 className="font-display text-3xl font-extrabold uppercase tracking-wide text-cream sm:text-4xl">
                Live Guest List &amp; Shoutouts
              </h2>
            </div>
            <p className="mt-1 text-sm text-cream/75">
              Friends from Dhaka, across Bangladesh &amp; verified AIUB VIP guests joining tonight.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-night px-3.5 py-1.5 text-xs font-bold text-cream ring-1 ring-white/15">
              <Users className="h-3.5 w-3.5 text-ember" />
              {totalCount} joined
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gold-foil/45 bg-gold-foil/15 px-3.5 py-1.5 text-xs font-bold text-gold-light">
              <Crown className="h-3.5 w-3.5 text-gold" />
              {vipCount} AIUB VIP
            </span>
          </div>
        </div>

        {/* Filter & Search bar */}
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                      : 'bg-ember text-[#180A04]'
                    : 'border border-white/15 bg-night text-cream/80 hover:border-white/35'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cream/45" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, area, dept, role..."
              className="w-full rounded-xl border border-white/15 bg-night py-2 pl-9 pr-3 text-xs text-cream placeholder:text-cream/40 focus:border-gold focus:outline-none"
            />
          </div>
        </div>

        {/* Guest Cards Grid */}
        <div className="guest-scroll mt-5 grid max-h-[480px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2">
          {filtered.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-white/15 bg-night/60 p-8 text-center text-sm text-cream/65">
              No guests match your filter yet. Try clearing the search!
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
                      ? 'border-gold-foil/45 bg-gradient-to-br from-[#12100B] to-[#0E1322]'
                      : 'border-white/10 bg-night/80'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-xl font-extrabold ${
                            isVip
                              ? 'bg-gradient-to-br from-gold-light to-gold-foil text-[#140E02]'
                              : 'bg-ember/20 text-ember ring-1 ring-ember/40'
                          }`}
                        >
                          {initials}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="truncate text-sm font-extrabold text-cream">
                              {guest.name}
                            </h3>
                            {isVip && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-[#FCEAB0] to-[#E8BA4C] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-[#140E02]">
                                <Crown className="h-2.5 w-2.5" />
                                AIUB VIP
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-cream/65">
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

                      <span className="shrink-0 font-mono text-[10px] font-bold text-cream/55">
                        {guest.passCode}
                      </span>
                    </div>

                    {guest.shoutout && (
                      <p className="mt-3 flex items-start gap-2 rounded-xl bg-white/[0.04] px-3 py-2 font-bangla text-xs leading-relaxed text-cream/85">
                        <MessageSquareQuote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold/75" />
                        <span>{guest.shoutout}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                    <span className="rounded-full bg-white/[0.07] px-2.5 py-0.5 text-[11px] font-bold text-gold-light">
                      {guest.role}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCheerClick(guest.id)}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                        cheeredIds[guest.id]
                          ? 'border-ember bg-ember/25 text-orange-100'
                          : 'border-white/15 bg-charcoal text-cream/85 hover:border-ember'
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
      </div>
    </section>
  );
}
