'use client';

import { Sparkles, Music2, Heart } from 'lucide-react';
import type { GuestEntry, SongDedication } from '@/lib/types';

interface LiveTickerBarProps {
  guests: GuestEntry[];
  totalCount: number;
  vipCount: number;
  batashCount: number;
  feastTotal?: number;
  nowPlayingTitle: string;
  isMusicPlaying: boolean;
  latestDedication?: SongDedication;
}

export function LiveTickerBar({
  guests,
  totalCount,
  vipCount,
  batashCount,
  feastTotal = 642,
  nowPlayingTitle,
  isMusicPlaying,
  latestDedication,
}: LiveTickerBarProps) {
  const latest = guests.find((g) => g.isLive) || guests[0];
  const latestVip = guests.find((g) => g.tier === 'aiub-vip');

  const items = [
    `${isMusicPlaying ? '🎶 Playing Now' : '🎵 Ready'}: ${nowPlayingTitle}`,
    latestDedication
      ? `💖 ${latestDedication.from} dedicated ${latestDedication.songTitle} to ${latestDedication.to}`
      : '🎶 Dedicate a Hindi or English song from the Jukebox!',
    `💬 Live Rooftop Chat & 31st Night Stickers OPEN — join the adda!`,
    `🍗 ${feastTotal.toLocaleString()} BBQ items eaten at the Feast Table tonight!`,
    `💣 Drop a Chocolate Bomb or Lodi Potka from the Rooftop!`,
    latest
      ? `${latest.tier === 'aiub-vip' ? '👑' : '🔥'} ${latest.name} joined from ${latest.location} (${latest.passCode})`
      : '🔥 Rooftop gates open tonight at 11:00 PM Dhaka Time',
    `🌀 ${batashCount.toLocaleString()} Batash fanned on the charcoal grill tonight`,
    `👑 ${vipCount} AIUB VIP Gold Passes claimed • ${totalCount} total guests LIVE`,
    latestVip
      ? `✨ AIUB VIP: ${latestVip.name} (${latestVip.department || 'AIUB'})`
      : '✨ Claim your numbered 24K Gold AIUB VIP Pass',
  ];

  return (
    <div
      aria-label="Live rooftop activity ticker"
      className="ticker-wrap relative z-20 w-full overflow-hidden border-b border-white/10 bg-black/30 backdrop-blur-md"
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
                {idx % items.length === 0 && <Music2 className="h-3 w-3 text-gold" />}
                {idx % items.length === 1 && <Heart className="h-3 w-3 text-pink-400" />}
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
