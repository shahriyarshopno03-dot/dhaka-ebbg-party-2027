'use client';

import { Sparkles } from 'lucide-react';
import type { GuestEntry } from '@/lib/types';

interface LiveTickerBarProps {
  guests: GuestEntry[];
  totalCount: number;
  vipCount: number;
  batashCount: number;
}

export function LiveTickerBar({
  guests,
  totalCount,
  vipCount,
  batashCount,
}: LiveTickerBarProps) {
  const latest = guests[0];
  const latestVip = guests.find((g) => g.tier === 'aiub-vip');

  const items = [
    latest
      ? `${latest.tier === 'aiub-vip' ? '👑' : '🔥'} ${latest.name} joined from ${latest.location} (${latest.passCode})`
      : '🔥 Rooftop gates open tonight at 11:00 PM Dhaka Time',
    `🌀 ${batashCount.toLocaleString()} Batash fanned on the charcoal grill tonight`,
    `👑 ${vipCount} AIUB VIP Gold Passes claimed`,
    `🎟️ ${totalCount} total friends inside Dhaka E-BBQ 2027`,
    latestVip
      ? `✨ Latest AIUB VIP: ${latestVip.name} (${latestVip.department || 'AIUB'})`
      : '✨ Claim your numbered 24K Gold AIUB VIP Pass',
    '🎁 New: Send a free Virtual BBQ Treat link to your friend',
    '🗳️ Vote in Live Dhaka Polls & try the 10s Naga Challenge',
    '🎆 Tap anywhere on the sky to launch fireworks',
  ];

  return (
    <div
      aria-label="Live rooftop activity ticker"
      className="ticker-wrap relative z-20 w-full overflow-hidden border-b border-white/10 bg-black/25 backdrop-blur-md"
    >
      <div className="flex items-center">
        <div className="z-10 flex shrink-0 items-center gap-1.5 border-r border-white/15 bg-ember/95 px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-[#160B04]">
          <Sparkles className="h-3 w-3" />
          LIVE
        </div>
        <div className="relative flex-1 overflow-hidden py-1.5">
          <div className="ticker-track items-center gap-8 text-[11px] font-semibold text-cream/90">
            {[...items, ...items].map((text, idx) => (
              <span key={idx} className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap">
                <span>{text}</span>
                <span aria-hidden="true" className="text-gold/60">
                  •
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
