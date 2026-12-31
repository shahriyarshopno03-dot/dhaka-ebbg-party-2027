import { NextResponse } from 'next/server';
import { getReactionsPayload, incrementReaction } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const payload = await getReactionsPayload();
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load reactions.' },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { key?: string };
    const payload = await incrementReaction(body.key ?? '');
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to send reaction.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
