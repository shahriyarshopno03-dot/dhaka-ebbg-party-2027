import { NextResponse } from 'next/server';
import { castPollVote, getPollsPayload } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

function readCookieDeviceId(req: Request): string | null {
  const cookieHeader = req.headers.get('cookie') || '';
  const match = cookieHeader.match(/(?:^|;\s*)ebq_device_id=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const deviceId = searchParams.get('deviceId') || readCookieDeviceId(req);
    const payload = await getPollsPayload(deviceId);
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load polls.' },
      { status: 500, headers: NO_STORE }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      pollId?: string;
      optionId?: string;
      deviceId?: string;
    };
    const deviceId = (body.deviceId || readCookieDeviceId(req) || '').trim();
    const payload = await castPollVote(body.pollId ?? '', body.optionId ?? '', deviceId);
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to record vote.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}
