import { NextResponse } from 'next/server';
import { cheerGuest, createGuest, getGuestsPayload } from '@/lib/guest-store';
import type { PassTier } from '@/lib/types';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

function readCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const deviceId =
      searchParams.get('deviceId') ||
      readCookieFromHeader(req.headers.get('cookie'), 'ebq_device_id');
    const payload = await getGuestsPayload(deviceId);
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load guest list.' },
      { status: 500, headers: NO_STORE }
    );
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
      deviceId?: string;
      isAdditionalPass?: boolean;
    };

    const isAdditional = Boolean(body.isAdditionalPass);
    const cookieDevice = readCookieFromHeader(req.headers.get('cookie'), 'ebq_device_id');
    const deviceId = isAdditional
      ? (
          (body.deviceId || '').trim().slice(0, 80) ||
          `extra-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
        )
      : (body.deviceId || cookieDevice || '').trim().slice(0, 80);

    const result = await createGuest({
      tier: body.tier === 'aiub-vip' ? 'aiub-vip' : 'standard',
      name: body.name ?? '',
      location: body.location,
      department: body.department,
      role: body.role,
      shoutout: body.shoutout,
      isAiubStudent: body.isAiubStudent,
      deviceId: deviceId || undefined,
    });

    const headers = new Headers(NO_STORE);
    if (deviceId && !isAdditional) {
      headers.append(
        'Set-Cookie',
        `ebq_device_id=${encodeURIComponent(deviceId)}; Path=/; Max-Age=31536000; SameSite=Lax`
      );
    }

    if (result.alreadyClaimed) {
      return NextResponse.json(result, { status: 409, headers });
    }
    return NextResponse.json(result, { status: 201, headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not issue pass.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: 'Missing guest id.' }, { status: 400, headers: NO_STORE });
    }
    const updated = await cheerGuest(body.id);
    if (!updated) {
      return NextResponse.json({ error: 'Guest not found.' }, { status: 404, headers: NO_STORE });
    }
    return NextResponse.json({ guest: updated }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: 'Unable to send cheer.' },
      { status: 500, headers: NO_STORE }
    );
  }
}
