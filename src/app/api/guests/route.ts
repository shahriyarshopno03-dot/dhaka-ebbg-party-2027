import { NextResponse } from 'next/server';
import { cheerGuest, createGuest, getGuestsPayload } from '@/lib/guest-store';
import type { PassTier } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const payload = await getGuestsPayload();
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: 'Unable to load guest list.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      tier?: PassTier;
      name?: string;
      location?: string;
      department?: string;
      role?: string;
      shoutout?: string;
      isAiubStudent?: boolean;
    };

    const result = await createGuest({
      tier: body.tier === 'aiub-vip' ? 'aiub-vip' : 'standard',
      name: body.name ?? '',
      location: body.location,
      department: body.department,
      role: body.role,
      shoutout: body.shoutout,
      isAiubStudent: body.isAiubStudent,
    });

    return NextResponse.json(result, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not issue pass.';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: 'Missing guest id.' }, { status: 400 });
    }
    const updated = await cheerGuest(body.id);
    if (!updated) {
      return NextResponse.json({ error: 'Guest not found.' }, { status: 404 });
    }
    return NextResponse.json({ guest: updated });
  } catch {
    return NextResponse.json({ error: 'Unable to send cheer.' }, { status: 500 });
  }
}
