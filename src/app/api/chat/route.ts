import { NextResponse } from 'next/server';
import { getChatPayload, postChatMessage, reactToChatMessage } from '@/lib/guest-store';
import type { ChatReactKey, ChatReplyRef, ChatStickerId, PartyRole, PassTier } from '@/lib/types';

export const dynamic = 'force-dynamic';

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const payload = await getChatPayload();
    return NextResponse.json(payload, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Unable to load chat.' }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      senderName?: string;
      senderTier?: PassTier;
      senderPassCode?: string;
      senderRole?: PartyRole;
      senderDept?: string;
      text?: string;
      stickerId?: ChatStickerId;
      replyTo?: ChatReplyRef;
    };
    const result = await postChatMessage({
      senderName: body.senderName ?? '',
      senderTier: body.senderTier === 'aiub-vip' ? 'aiub-vip' : 'standard',
      senderPassCode: body.senderPassCode ?? '',
      senderRole: body.senderRole || 'Only Here to Eat',
      senderDept: body.senderDept,
      text: body.text,
      stickerId: body.stickerId,
      replyTo: body.replyTo,
    });
    return NextResponse.json(result, { status: 201, headers: NO_STORE });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to send message.';
    return NextResponse.json({ error: message }, { status: 400, headers: NO_STORE });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = (await req.json()) as { id?: string; emojiKey?: ChatReactKey };
    if (!body.id || !body.emojiKey) {
      return NextResponse.json({ error: 'Missing reaction fields.' }, { status: 400, headers: NO_STORE });
    }
    const result = await reactToChatMessage(body.id, body.emojiKey);
    if (!result) {
      return NextResponse.json({ error: 'Message not found.' }, { status: 404, headers: NO_STORE });
    }
    return NextResponse.json(result, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: 'Unable to react.' }, { status: 500, headers: NO_STORE });
  }
}
