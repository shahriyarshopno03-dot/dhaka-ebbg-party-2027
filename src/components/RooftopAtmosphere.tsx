'use client';

import type { RooftopThemeId } from '@/lib/types';

interface RooftopAtmosphereProps {
  theme: RooftopThemeId;
}

// Deterministic starfield so SSR & client match with zero hydration warnings
const STARS = Array.from({ length: 44 }, (_, i) => {
  const x = (i * 29.7 + 7) % 98;
  const y = (i * 19.3 + 4) % 62;
  const size = i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1.5;
  const duration = 2.4 + (i % 6) * 0.65;
  const delay = (i % 8) * 0.4;
  return { id: i, x, y, size, duration, delay };
});

// Gently rising glowing sky lanterns (ফানুশ)
const LANTERNS = [
  { id: 0, left: 6, size: 18, duration: 24, delay: -2 },
  { id: 1, left: 17, size: 14, duration: 29, delay: -11 },
  { id: 2, left: 29, size: 22, duration: 22, delay: -17 },
  { id: 3, left: 42, size: 15, duration: 31, delay: -6 },
  { id: 4, left: 56, size: 20, duration: 26, delay: -14 },
  { id: 5, left: 68, size: 13, duration: 28, delay: -21 },
  { id: 6, left: 79, size: 21, duration: 23, delay: -8 },
  { id: 7, left: 89, size: 16, duration: 27, delay: -19 },
  { id: 8, left: 94, size: 12, duration: 33, delay: -4 },
];

export function RooftopAtmosphere({ theme }: RooftopAtmosphereProps) {
  return (
    <div
      aria-hidden="true"
      data-atmosphere-theme={theme}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Rich multi-stop nocturnal sky gradient */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{
          background:
            'linear-gradient(180deg, var(--sky-top) 0%, var(--sky-mid) 36%, var(--sky-horizon) 76%, var(--sky-bottom) 100%)',
        }}
      />

      {/* Luminous festival aurora / rooftop glow orbs */}
      <div
        className="absolute -left-24 -top-20 h-[560px] w-[560px] rounded-full blur-[130px] transition-all duration-700"
        style={{ background: 'var(--glow-secondary)' }}
      />
      <div
        className="absolute -right-20 top-12 h-[620px] w-[620px] rounded-full blur-[140px] transition-all duration-700"
        style={{ background: 'var(--glow-primary)' }}
      />
      <div
        className="absolute bottom-0 left-1/2 h-[360px] w-[110vw] -translate-x-1/2 rounded-full blur-[110px] transition-all duration-700"
        style={{ background: 'var(--glow-horizon)' }}
      />

      {/* Subtle warm grid sheen for crisp depth */}
      <div
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255, 240, 200, 0.8) 1px, transparent 0)',
          backgroundSize: '44px 44px',
        }}
      />

      {/* Twinkling starfield */}
      {STARS.map((s) => (
        <span
          key={s.id}
          className="animate-twinkle-star absolute rounded-full bg-[#FFF7E2]"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            boxShadow: s.size >= 3 ? '0 0 8px rgba(255, 232, 168, 0.9)' : 'none',
            animationDuration: `${s.duration}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}

      {/* Glowing Crescent Moon */}
      <div className="absolute right-[7%] top-[9%] hidden sm:block">
        <div
          className="relative h-14 w-14 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #FFF8DF 0%, #FFD67A 72%, #E5A93D 100%)',
            boxShadow: '0 0 42px rgba(255, 214, 122, 0.45), 0 0 90px rgba(255, 192, 92, 0.22)',
          }}
        >
          <div
            className="absolute -right-2 -top-1.5 h-12 w-12 rounded-full transition-colors duration-700"
            style={{ background: 'var(--sky-top)' }}
          />
        </div>
      </div>

      {/* Drifting Dhaka 31st Night Sky Lanterns (ফানুশ) */}
      {LANTERNS.map((l) => (
        <div
          key={l.id}
          className="animate-lantern-rise absolute bottom-0"
          style={{
            left: `${l.left}%`,
            animationDuration: `${l.duration}s`,
            animationDelay: `${l.delay}s`,
          }}
        >
          <div
            className="relative rounded-t-full rounded-b-[4px]"
            style={{
              width: `${l.size}px`,
              height: `${l.size * 1.25}px`,
              background:
                'radial-gradient(circle at 50% 62%, #FFF3C4 0%, #FFAE47 58%, #E45E27 100%)',
              boxShadow: `0 0 ${l.size}px rgba(255, 166, 62, 0.65), 0 0 ${l.size * 2}px rgba(255, 118, 45, 0.35)`,
            }}
          >
            <div className="mx-auto h-1.5 w-2 rounded-full bg-white/80 blur-[1px] translate-y-2" />
          </div>
        </div>
      ))}

      {/* Iconic Dhaka Night Skyline & Hatirjheel Arch Horizon Silhouette */}
      <svg
        viewBox="0 0 1440 210"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[135px] w-full sm:h-[180px]"
      >
        {/* Hatirjheel illuminated arch bridge glow */}
        <path
          d="M900 185 Q1060 32 1220 185"
          fill="none"
          stroke="var(--arch-glow)"
          strokeWidth="6"
          strokeOpacity="0.48"
        />
        <path
          d="M915 185 Q1060 52 1205 185"
          fill="none"
          stroke="#FFF2D7"
          strokeWidth="1.5"
          strokeOpacity="0.45"
        />
        <path
          d="M840 185 L1280 185"
          stroke="var(--arch-glow)"
          strokeWidth="2.5"
          strokeOpacity="0.55"
        />
        {/* Vertical bridge cables */}
        {[960, 995, 1030, 1060, 1090, 1125, 1160].map((cx) => {
          const dist = Math.abs(cx - 1060) / 160;
          const topY = 108 + dist * dist * 68;
          return (
            <line
              key={cx}
              x1={cx}
              y1={topY}
              x2={cx}
              y2={185}
              stroke="var(--arch-glow)"
              strokeWidth="1"
              strokeOpacity="0.32"
            />
          );
        })}

        {/* Dhaka buildings silhouette */}
        <path
          fill="var(--skyline-fill)"
          fillOpacity="0.92"
          d="M0 210 L0 148 L48 148 L48 122 L86 122 L86 154 L118 154 L118 96 L168 96 L168 138 L210 138 L210 74 L264 74 L264 128 L310 128 L310 108 L362 108 L362 146 L406 146 L406 88 L466 88 L466 134 L520 134 L520 116 L572 116 L572 148 L628 148 L628 92 L674 92 L674 132 L728 132 L728 152 L790 152 L790 126 L844 126 L844 185 L1278 185 L1278 118 L1328 118 L1328 84 L1384 84 L1384 140 L1440 140 L1440 210 Z"
        />

        {/* Warm lit Dhaka apartment windows */}
        {[
          [130, 112], [148, 112], [130, 130], [224, 92], [244, 92], [224, 114], [244, 114],
          [224, 134], [326, 126], [344, 126], [420, 106], [442, 106], [420, 126], [442, 126],
          [536, 132], [552, 132], [642, 110], [658, 110], [642, 130], [806, 142], [822, 142],
          [1294, 136], [1310, 136], [1344, 102], [1362, 102], [1344, 124], [1362, 124],
        ].map(([wx, wy], i) => (
          <rect
            key={i}
            x={wx}
            y={wy}
            width="8"
            height="10"
            rx="1.5"
            fill="var(--skyline-window)"
            fillOpacity={0.35 + (i % 3) * 0.22}
          />
        ))}
      </svg>
    </div>
  );
}
