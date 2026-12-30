# Dhaka E-BBQ Party 2027

A mobile-first, interactive New Year's Eve 2027 E-BBQ rooftop web app (**31 Dec 2026 – 1 Jan 2027 • Dhaka Time, UTC+6**) featuring custom Dhaka illustrated artwork, live dual countdown, tap-to-fireworks + 12:00 AM preview show, mute-safe Web Audio music & grill sizzle, an interactive virtual charcoal grill, 5 time-locked automatic 31st Night surprise drops, a **two-tier Pass Studio** (Standard Entry + exclusive gold-foil **AIUB VIP Passes**), bulletproof 3x Retina PNG pass downloads (Messenger/Instagram WebView safe), a live guest list with cheers, a Virtual BBQ Plate builder, and a 31st Night Excuse Generator.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

## Instant Vercel Deployment

1. Install dependencies & verify build locally:
   ```bash
   npm run build
   ```
2. Deploy straight to Vercel in 1 command:
   ```bash
   npx vercel --prod
   ```
3. *(Optional)* Enable global shared guest persistence with **Vercel KV / Upstash Redis**:
   Set either pair of environment variables in Vercel Project Settings:
   - `KV_REST_API_URL` & `KV_REST_API_TOKEN`
   - or `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`

   Without Redis env vars, `/api/guests` and `/api/lanterns` seamlessly fall back to local JSON + in-memory storage pre-seeded with realistic Dhaka & AIUB guests so the site works instantly with zero errors.
4. *(Optional)* Set `NEXT_PUBLIC_SITE_URL` to your custom domain so OpenGraph preview URLs resolve to your exact live URL.
