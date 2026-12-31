import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        night: '#0A0E1C',
        charcoal: '#121729',
        elevated: '#182038',
        ember: '#FF692D',
        'ember-deep': '#A33116',
        gold: '#FFCA62',
        'gold-foil': '#E8BA4C',
        'gold-light': '#FCEAB0',
        cream: '#FFF2D7',
        slateMuted: '#B3B8CC',
        obsidian: '#0A0C14',
      },
      fontFamily: {
        display: ['"Barlow Condensed"', 'Impact', 'sans-serif'],
        sans: ['"Outfit"', '"Hind Siliguri"', 'system-ui', 'sans-serif'],
        bangla: ['"Hind Siliguri"', '"Outfit"', 'system-ui', 'sans-serif'],
        fun: ['"Permanent Marker"', 'cursive'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        sparkRise: {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.7)' },
          '25%': { opacity: '1' },
          '100%': { opacity: '0', transform: 'translateY(-72px) scale(1.15)' },
        },
        smokeDrift: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.85)' },
          '40%': { opacity: '0.5' },
          '100%': { opacity: '0', transform: 'translateY(-84px) translateX(20px) scale(1.65)' },
        },
        fairyTwinkle: {
          '0%, 100%': { opacity: '0.72', transform: 'scale(0.96)' },
          '50%': { opacity: '1', transform: 'scale(1.08)' },
        },
        shakeFlip: {
          '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
          '25%': { transform: 'rotate(-1.8deg) scale(1.03)' },
          '75%': { transform: 'rotate(1.8deg) scale(1.03)' },
        },
        goldSheen: {
          '0%': { transform: 'translateX(-140%) skewX(-22deg)' },
          '38%, 100%': { transform: 'translateX(260%) skewX(-22deg)' },
        },
        floatReaction: {
          '0%': { opacity: '0', transform: 'translateY(24px) scale(0.7)' },
          '15%': { opacity: '1', transform: 'translateY(-10px) scale(1.18)' },
          '100%': { opacity: '0', transform: 'translateY(-290px) translateX(var(--rx-drift, 14px)) scale(1.05)' },
        },
        eqBar: {
          '0%, 100%': { transform: 'scaleY(0.28)' },
          '50%': { transform: 'scaleY(1)' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 4.5s ease-in-out infinite',
        'spark-rise': 'sparkRise 1.15s ease-out forwards',
        'smoke-drift': 'smokeDrift 1.85s ease-out forwards',
        'fairy-twinkle': 'fairyTwinkle 2.8s ease-in-out infinite',
        'shake-flip': 'shakeFlip 0.42s ease-in-out',
        'gold-sheen': 'goldSheen 5.5s ease-in-out infinite',
        'float-reaction': 'floatReaction 2.1s cubic-bezier(0.2, 0.7, 0.3, 1) forwards',
        'eq-bar': 'eqBar 0.7s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};

export default config;
