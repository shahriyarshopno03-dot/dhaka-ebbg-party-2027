import { NextResponse } from 'next/server';
import { addLantern, getLanterns } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const lanterns = await getLanterns();
    return NextResponse.json({ lanterns });
  } catch {
    return NextResponse.json({ error: 'Unable to load lanterns.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { name?: string; wish?: string };
    const result = await addLantern(body.name ?? '', body.wish ?? '');
    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not release lantern.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
