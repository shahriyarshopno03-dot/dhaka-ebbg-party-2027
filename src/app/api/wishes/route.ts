import { NextResponse } from 'next/server';
import { addWish, getWishes, likeWish } from '@/lib/guest-store';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const wishes = await getWishes();
    return NextResponse.json({ wishes }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Unable to load wishes.' }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      message?: string;
      color?: string;
      tag?: string;
    };
    const result = await addWish({
      name: body.name ?? '',
      message: body.message ?? '',
      color: body.color,
      tag: body.tag,
    });
    return NextResponse.json(result, { status: 201, headers: NO_STORE });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to post wish.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { id?: string };
    if (!body.id) {
      return NextResponse.json({ error: 'Missing wish id.' }, { status: 400, headers: NO_STORE });
    }
    const updated = await likeWish(body.id);
    if (!updated) {
      return NextResponse.json({ error: 'Wish not found.' }, { status: 404, headers: NO_STORE });
    }
    return NextResponse.json(updated, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Unable to like wish.' }, { status: 500, headers: NO_STORE });
  }
}
