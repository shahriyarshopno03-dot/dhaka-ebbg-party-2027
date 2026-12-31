import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

const DEFAULT_CLOUD_STORE_URL = 'https://dhaka-ebbg-store-56487286996.asia-east1.run.app';

function getStoreBase(): string | null {
  const url = (process.env.REMOTE_STORE_URL || DEFAULT_CLOUD_STORE_URL).trim();
  if (!url || url === 'disabled') return null;
  return url.replace(/\/+$/, '');
}

async function callProxy(path: string, body?: unknown) {
  const base = getStoreBase();
  if (!base) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await fetch(`${base}${path}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      signal: ctrl.signal,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET() {
  const data = await callProxy('/call/peers');
  if (data) return NextResponse.json(data, { headers: NO_STORE });
  return NextResponse.json({ peers: [], count: 0 }, { headers: NO_STORE });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { action?: string } & Record<string, unknown>;
    const action = String(body.action || '').trim();
    if (!['join', 'heartbeat', 'signal', 'leave'].includes(action)) {
      return NextResponse.json({ error: 'Invalid call action.' }, { status: 400, headers: NO_STORE });
    }
    const data = await callProxy(`/call/${action}`, body);
    if (data) return NextResponse.json(data, { headers: NO_STORE });
    return NextResponse.json({ ok: true, peers: [], signals: [], local: true }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Call signaling failed.' }, { status: 500, headers: NO_STORE });
  }
}
