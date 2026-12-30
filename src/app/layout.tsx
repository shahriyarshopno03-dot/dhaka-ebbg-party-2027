import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'https://dhaka-ebbg-2027.vercel.app'
  ),
  title: 'Dhaka E-BBQ Party 2027 | 31st Night Rooftop & AIUB VIP Passes',
  description:
    'Join the viral New Year’s Eve 2027 E-BBQ Party on a Dhaka rooftop (31 Dec 2026 – 1 Jan 2027, Dhaka Time UTC+6). Live interactive charcoal grill, midnight fireworks, time-locked surprises, Standard Passes & exclusive AIUB VIP Passes.',
  openGraph: {
    title: 'Dhaka E-BBQ Party 2027 — Standard & AIUB VIP Passes',
    description:
      'Ring in 2027 together! Fan the virtual embers, launch midnight fireworks, unlock 31st Night surprises, and claim your personalized Dhaka E-BBQ or AIUB VIP Pass.',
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
      'Live Dhaka rooftop grill, midnight fireworks, time-locked 31st Night drops & downloadable AIUB VIP Passes.',
    images: ['/images/og-banner.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#090E1D',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;1,800&family=Hind+Siliguri:wght@500;600;700&family=JetBrains+Mono:wght@500;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans bg-night text-cream min-h-screen antialiased selection:bg-ember selection:text-white">
        {children}
      </body>
    </html>
  );
}
