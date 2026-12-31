import { NextResponse } from 'next/server';
import { getFeastStats, recordFeastEat } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const stats = await getFeastStats();
    return NextResponse.json(stats, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Unable to load feast stats.' }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { itemId?: string; count?: number };
    const itemId = String(body.itemId || '').trim();
    if (!itemId) {
      return NextResponse.json({ error: 'Missing feast item.' }, { status: 400, headers: NO_STORE });
    }
    const stats = await recordFeastEat(itemId, body.count ?? 1);
    return NextResponse.json(stats, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Unable to record bite.' }, { status: 500, headers: NO_STORE });
  }
}
