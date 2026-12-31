import { NextResponse } from 'next/server';
import { addDedication, getDedications } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const dedications = await getDedications();
    return NextResponse.json({ dedications }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load dedications.' },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      from?: string;
      to?: string;
      songTitle?: string;
      note?: string;
    };
    const result = await addDedication({
      from: body.from ?? '',
      to: body.to ?? '',
      songTitle: body.songTitle ?? 'Hookah Bar',
      note: body.note,
    });
    return NextResponse.json(result, { status: 201, headers: NO_STORE });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to send dedication.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
