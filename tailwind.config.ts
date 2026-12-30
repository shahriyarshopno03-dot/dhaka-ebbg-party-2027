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
        night: '#090E1D',
        charcoal: '#12182B',
        elevated: '#171F36',
        ember: '#FF6428',
        'ember-deep': '#B83D12',
        gold: '#F8C146',
        'gold-foil': '#E8BA4C',
        'gold-light': '#F8DC88',
        cream: '#FFF4DC',
        obsidian: '#0A0C14',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Barlow Condensed', 'Impact', 'sans-serif'],
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        bangla: ['var(--font-bangla)', 'Hind Siliguri', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      keyframes: {
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        simmer: {
          '0%': { transform: 'scale(1)' },
          '100%': { transform: 'scale(1.06)' },
        },
        sparkRise: {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.7)' },
          '25%': { opacity: '1' },
          '100%': { opacity: '0', transform: 'translateY(-64px) scale(1.15)' },
        },
        smokeDrift: {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.85)' },
          '40%': { opacity: '0.55' },
          '100%': { opacity: '0', transform: 'translateY(-78px) translateX(18px) scale(1.6)' },
        },
        fairyTwinkle: {
          '0%, 100%': { opacity: '0.78', transform: 'scale(0.96)' },
          '50%': { opacity: '1', transform: 'scale(1.08)' },
        },
        shakeFlip: {
          '0%, 100%': { transform: 'rotate(0deg) scale(1)' },
          '25%': { transform: 'rotate(-2.2deg) scale(1.04)' },
          '75%': { transform: 'rotate(2.2deg) scale(1.04)' },
        },
        lanternUp: {
          '0%': { transform: 'translateY(30px) scale(0.9)', opacity: '0' },
          '15%': { opacity: '1' },
          '85%': { opacity: '0.95' },
          '100%': { transform: 'translateY(-220px) translateX(16px) scale(1.05)', opacity: '0' },
        },
      },
      animation: {
        'float-slow': 'floatSlow 4.5s ease-in-out infinite',
        simmer: 'simmer 10s ease-in-out infinite alternate',
        'spark-rise': 'sparkRise 1.1s ease-out forwards',
        'smoke-drift': 'smokeDrift 1.8s ease-out forwards',
        'fairy-twinkle': 'fairyTwinkle 2.6s ease-in-out infinite',
        'shake-flip': 'shakeFlip 0.42s ease-in-out',
        'lantern-up': 'lanternUp 6.5s ease-in-out forwards',
      },
    },
  },
  plugins: [],
};

export default config;
