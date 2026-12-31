import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

const DEFAULT_CLOUD_STORE_URL = 'https://dhaka-ebbg-store-56487286996.asia-east1.run.app';

const FALLBACK_GAME = {
  mode: 'idle',
  roundId: '',
  letter: 'D',
  category: 'both',
  askedBy: 'Swapnil',
  targetName: 'Everyone on Call',
  promptText: '',
  startedAtMs: 0,
  revealed: false,
  winnerName: '',
  winningGuess: '',
  guesses: [],
  scores: { Swapnil: 10 },
};

function getStoreBase(): string | null {
  const url = (process.env.REMOTE_STORE_URL || DEFAULT_CLOUD_STORE_URL).trim();
  if (!url || url === 'disabled') return null;
  return url.replace(/\/+$/, '');
}

export async function GET() {
  const base = getStoreBase();
  if (base) {
    try {
      const res = await fetch(`${base}/game`, { cache: 'no-store' });
      if (res.ok) {
        return NextResponse.json(await res.json(), { headers: NO_STORE });
      }
    } catch {
      // fallback
    }
  }
  return NextResponse.json({ game: FALLBACK_GAME, serverNowMs: Date.now() }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const base = getStoreBase();
    if (base) {
      try {
        const res = await fetch(`${base}/game`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
          body: JSON.stringify(body),
        });
        if (res.ok) {
          return NextResponse.json(await res.json(), { headers: NO_STORE });
        }
      } catch {
        // fallback
      }
    }
    return NextResponse.json({ game: FALLBACK_GAME, local: true, serverNowMs: Date.now() }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Game update failed.' }, { status: 500, headers: NO_STORE });
  }
}
