import { NextResponse } from 'next/server';
import { getReactions, incrementReaction } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const reactions = await getReactions();
    return NextResponse.json({ reactions });
  } catch {
    return NextResponse.json({ error: 'Unable to load reactions.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { key?: string };
    const reactions = await incrementReaction(body.key ?? '');
    return NextResponse.json({ reactions });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to send reaction.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
