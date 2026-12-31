import type { Metadata, Viewport } from 'next';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource/barlow-condensed/900.css';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/outfit/800.css';
import '@fontsource/hind-siliguri/400.css';
import '@fontsource/hind-siliguri/500.css';
import '@fontsource/hind-siliguri/600.css';
import '@fontsource/hind-siliguri/700.css';
import '@fontsource/permanent-marker/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './globals.css';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'https://dhaka-ebbg-party-2027.vercel.app');

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Dhaka E-BBQ Party 2027 | 31st Night Rooftop & AIUB VIP Passes',
  description:
    'Dhaka’s virtual rooftop New Year’s Eve 2027 cookout (31 Dec 2026 – 1 Jan 2027, UTC+6). Live interactive charcoal grill, DJ mood bar, midnight fireworks, time-locked surprises, Standard Passes & gold-foil AIUB VIP Passes.',
  openGraph: {
    title: 'Dhaka E-BBQ Party 2027 — Standard & AIUB VIP Passes',
    description:
      'Ring in 2027 together! Fan the embers, launch midnight fireworks, send live rooftop reactions, unlock 31st Night surprises, and claim your personalized party pass.',
    images: [
      {
        url: '/images/og-banner.png',
        width: 1200,
        height: 630,
        alt: 'Dhaka E-BBQ Party 2027 Rooftop BBQ Chef Mascot',
      },
    ],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Dhaka E-BBQ Party 2027 | Welcome 2027',
    description:
      'Live Dhaka rooftop grill, midnight fireworks, DJ moods, time-locked 31st Night drops & downloadable AIUB VIP Passes.',
    images: ['/images/og-banner.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#0E1A3D',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="twilight">
      <body className="font-sans bg-[var(--sky-top)] text-cream min-h-screen antialiased selection:bg-ember selection:text-white">
        {children}
      </body>
    </html>
  );
}
