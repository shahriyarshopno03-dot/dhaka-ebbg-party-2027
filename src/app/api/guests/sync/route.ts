import { NextResponse } from 'next/server';
import { syncExistingGuest } from '@/lib/guest-store';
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

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      tier?: PassTier;
      name?: string;
      location?: string;
      department?: string;
      role?: string;
      shoutout?: string;
      passCode?: string;
      joinedAt?: string;
      isAiubStudent?: boolean;
      deviceId?: string;
    };

    const cookieDevice = readCookieFromHeader(req.headers.get('cookie'), 'ebq_device_id');
    const deviceId = (body.deviceId || cookieDevice || '').trim().slice(0, 80);

    const result = await syncExistingGuest({
      tier: body.tier === 'aiub-vip' ? 'aiub-vip' : 'standard',
      name: body.name ?? '',
      location: body.location,
      department: body.department,
      role: body.role,
      shoutout: body.shoutout,
      passCode: body.passCode,
      joinedAt: body.joinedAt,
      isAiubStudent: body.isAiubStudent,
      deviceId: deviceId || undefined,
    });

    const headers = new Headers(NO_STORE);
    if (deviceId) {
      headers.append(
        'Set-Cookie',
        `ebq_device_id=${encodeURIComponent(deviceId)}; Path=/; Max-Age=31536000; SameSite=Lax`
      );
    }

    return NextResponse.json(result, { status: result.alreadySynced ? 200 : 201, headers });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to sync pass.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
