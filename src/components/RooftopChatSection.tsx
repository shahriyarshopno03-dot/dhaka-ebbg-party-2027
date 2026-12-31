'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MessageCircle,
  Smile,
  Sticker,
  Send,
  Crown,
  Reply,
  X,
  Volume2,
  VolumeX,
  Ticket,
  Sparkles,
} from 'lucide-react';
import {
  CHAT_REACT_META,
  CHAT_STICKERS,
  type ChatMessage,
  type ChatReactKey,
  type ChatReplyRef,
  type ChatStickerId,
  type GuestEntry,
} from '@/lib/types';

interface RooftopChatSectionProps {
  messages: ChatMessage[];
  lockedPass: GuestEntry | null;
  totalCount: number;
  sending: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onSendMessage: (payload: {
    text?: string;
    stickerId?: ChatStickerId;
    replyTo?: ChatReplyRef;
  }) => Promise<boolean>;
  onReactMessage: (id: string, emojiKey: ChatReactKey) => void;
  onOpenJoinStandard: () => void;
  onOpenJoinVip: () => void;
}

const EMOJI_CATEGORIES: { id: string; label: string; emojis: string[] }[] = [
  {
    id: 'party',
    label: '🎆 Party',
    emojis: ['🎆', '🎇', '🎉', '🎊', '🥳', '✨', '🍾', '🥂', '🎈', '🎶', '🎧', '🪩', '💣', '🧨'],
  },
  {
    id: 'bbq',
    label: '🍗 BBQ',
    emojis: ['🍗', '🍖', '🔥', '🌶️', '🫓', '🍢', '🥗', '🍋', '🥤', '🧊', '🎂', '😋', '🤤', '🍽️'],
  },
  {
    id: 'laugh',
    label: '😂 Vibe',
    emojis: ['😂', '🤣', '😭', '💀', '😎', '🤩', '🙌', '👏', '🤙', '🫡', '😏', '🤯', '🫣', '👀'],
  },
  {
    id: 'love',
    label: '❤️ Love',
    emojis: ['❤️', '🧡', '💛', '💖', '💕', '🫂', '🫶', '👑', '⭐', '🌟', '💎', '🦋', '🌹', '✌️'],
  },
  {
    id: 'dhaka',
    label: '🌙 Dhaka',
    emojis: ['🌙', '🌃', '🌉', '🏮', '💸', '📱', '☕', '🎓', '🏍️', '🚀', '💯', '✅', '⚡', '🎁'],
  },
];

const QUICK_CHIPS = [
  'Happy New Year 2027! 🎆',
  'Leg piece koi mama? 🍗',
  'Bomb futao bhai! 💣',
  'Hookah Bar full volume! 🎶',
  'Chanda bKash server down 😂',
];

function formatDhakaTimeShort(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 'Now';
  try {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Dhaka',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return 'Now';
  }
}

export function RooftopChatSection({
  messages,
  lockedPass,
  totalCount,
  sending,
  soundEnabled,
  onToggleSound,
  onSendMessage,
  onReactMessage,
  onOpenJoinStandard,
  onOpenJoinVip,
}: RooftopChatSectionProps) {
  const [text, setText] = useState('');
  const [drawer, setDrawer] = useState<'none' | 'emoji' | 'sticker'>('none');
  const [emojiCat, setEmojiCat] = useState('party');
  const [replyTo, setReplyTo] = useState<ChatReplyRef | null>(null);
  const [activeReactPicker, setActiveReactPicker] = useState<string | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevCountRef = useRef(messages.length);

  // Smooth scroll to bottom on new message if user was near bottom
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 180;
    if (messages.length > prevCountRef.current && isNearBottom) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!lockedPass) return;
    const clean = text.trim();
    if (!clean || sending) return;
    const ok = await onSendMessage({ text: clean, replyTo: replyTo || undefined });
    if (ok) {
      setText('');
      setReplyTo(null);
      setDrawer('none');
      requestAnimationFrame(() => {
        if (feedRef.current) {
          feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
        }
      });
    }
  };

  const handleSendSticker = async (stickerId: ChatStickerId) => {
    if (!lockedPass || sending) return;
    const ok = await onSendMessage({ stickerId, replyTo: replyTo || undefined });
    if (ok) {
      setReplyTo(null);
      setDrawer('none');
      requestAnimationFrame(() => {
        if (feedRef.current) {
          feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
        }
      });
    }
  };

  const handleQuickChip = async (chip: string) => {
    if (!lockedPass || sending) return;
    const ok = await onSendMessage({ text: chip, replyTo: replyTo || undefined });
    if (ok) {
      setReplyTo(null);
      requestAnimationFrame(() => {
        if (feedRef.current) {
          feedRef.current.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
        }
      });
    }
  };

  const appendEmoji = (emoji: string) => {
    setText((prev) => (prev + emoji).slice(0, 240));
    inputRef.current?.focus();
  };

  const activeCategory = EMOJI_CATEGORIES.find((c) => c.id === emojiCat) || EMOJI_CATEGORIES[0];

  return (
    <section id="chat" className="mx-auto max-w-[1260px] scroll-mt-24 px-4 py-8 sm:px-6 sm:py-12">
      <div className="studio-card overflow-hidden">
        {/* Chat Header */}
        <div className="flex flex-col gap-3 border-b border-white/12 bg-black/35 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ember to-gold text-[#140B04] shadow-lg">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-extrabold tracking-tight text-cream sm:text-2xl">
                  Live Rooftop Chat
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-emerald-200">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  Live • {totalCount} Joined
                </span>
              </div>
              <p className="font-bangla text-xs text-slateMuted">
                জয়েন করা সবাই এখানে লাইভ আড্ডা দাও — স্টিকার, ইমোজি ও রিপ্লাই সহ! 💬🔥
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {lockedPass && (
              <span className="inline-flex max-w-[200px] items-center gap-1.5 truncate rounded-full border border-gold/40 bg-gold/10 px-3 py-1.5 text-[11px] font-bold text-gold-light">
                {lockedPass.tier === 'aiub-vip' && <Crown className="h-3 w-3 shrink-0 text-gold" />}
                <span className="truncate">{lockedPass.name}</span>
              </span>
            )}
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Mute chat sound' : 'Enable chat sound'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/35 text-cream/85 transition hover:border-gold"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4 text-gold" /> : <VolumeX className="h-4 w-4 text-slateMuted" />}
            </button>
          </div>
        </div>

        {/* Live Message Stream */}
        <div
          ref={feedRef}
          className="guest-scroll flex max-h-[440px] min-h-[300px] flex-col gap-3 overflow-y-auto px-3.5 py-4 sm:max-h-[480px] sm:px-6"
        >
          {messages.map((msg) => {
            const isMine = Boolean(
              lockedPass &&
                ((msg.senderPassCode && msg.senderPassCode === lockedPass.passCode) ||
                  (msg.senderName === lockedPass.name && msg.senderTier === lockedPass.tier))
            );
            const isVip = msg.senderTier === 'aiub-vip';
            const sticker = msg.stickerId
              ? CHAT_STICKERS.find((s) => s.id === msg.stickerId)
              : null;
            const totalReacts = CHAT_REACT_META.reduce(
              (sum, r) => sum + Number(msg.reactions?.[r.key] || 0),
              0
            );
            const pickerOpen = activeReactPicker === msg.id;

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`flex max-w-[92%] items-end gap-2 sm:max-w-[76%] ${
                    isMine ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  {/* Avatar */}
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-base font-black shadow ${
                      isVip
                        ? 'bg-gradient-to-br from-gold-light to-gold-foil text-[#140E02] ring-1 ring-gold'
                        : 'bg-ember/25 text-ember ring-1 ring-ember/40'
                    }`}
                  >
                    {msg.senderName.slice(0, 1).toUpperCase()}
                  </span>

                  {/* Bubble or Sticker */}
                  <div className="min-w-0">
                    <div
                      className={`mb-1 flex flex-wrap items-center gap-1.5 px-1 text-[10px] ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <span className="font-bold text-cream/95">{msg.senderName}</span>
                      {isVip && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-[#FCEAB0] to-[#E8BA4C] px-1.5 py-[1px] text-[9px] font-black uppercase text-[#140E02]">
                          <Crown className="h-2.5 w-2.5" />
                          AIUB VIP
                        </span>
                      )}
                      <span className="text-slateMuted">{msg.senderRole}</span>
                      <span className="font-mono text-[9px] text-slateMuted/75">
                        {formatDhakaTimeShort(msg.createdAt)}
                      </span>
                    </div>

                    {sticker ? (
                      <div
                        className="animate-sticker-bounce relative overflow-hidden rounded-2xl border border-white/25 px-4 py-3 text-center shadow-xl"
                        style={{ background: sticker.gradient }}
                      >
                        {msg.replyTo && (
                          <div className="mb-2 rounded-lg bg-black/30 px-2 py-1 text-left text-[10px] text-white/90">
                            <span className="font-bold">↩ {msg.replyTo.senderName}:</span>{' '}
                            {msg.replyTo.preview}
                          </div>
                        )}
                        <div className="text-5xl drop-shadow-md">{sticker.emoji}</div>
                        <div className="mt-1 font-display text-xl font-black uppercase leading-none tracking-wide text-white drop-shadow">
                          {sticker.title}
                        </div>
                        <div className="mt-0.5 font-bangla text-[11px] font-bold text-amber-100">
                          {sticker.bangla}
                        </div>
                      </div>
                    ) : (
                      <div
                        className={`rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed shadow-md ${
                          isMine
                            ? 'rounded-br-sm border-gold/45 bg-gradient-to-br from-ember/35 to-gold/20 text-cream'
                            : isVip
                              ? 'rounded-bl-sm border-gold-foil/40 bg-gradient-to-br from-[#231C11]/95 to-[#11182D]/95 text-cream'
                              : 'rounded-bl-sm border-white/12 bg-black/45 text-cream/95'
                        }`}
                      >
                        {msg.replyTo && (
                          <div className="mb-1.5 rounded-lg border-l-2 border-gold/80 bg-white/[0.06] px-2.5 py-1 text-[11px] text-slateMuted">
                            <span className="font-bold text-gold-light">
                              {msg.replyTo.senderName}
                            </span>
                            <p className="truncate">{msg.replyTo.preview}</p>
                          </div>
                        )}
                        <p className="break-words font-bangla whitespace-pre-wrap">{msg.text}</p>
                      </div>
                    )}

                    {/* Inline Reactions & Reply action row */}
                    <div
                      className={`mt-1 flex flex-wrap items-center gap-1 px-0.5 ${
                        isMine ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      {totalReacts > 0 &&
                        CHAT_REACT_META.filter((r) => (msg.reactions?.[r.key] || 0) > 0).map(
                          (r) => (
                            <button
                              key={r.key}
                              type="button"
                              onClick={() => onReactMessage(msg.id, r.key)}
                              className="tabular-nums inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/45 px-2 py-0.5 text-[10px] font-bold text-cream/90 transition hover:border-gold active:scale-90"
                            >
                              <span>{r.emoji}</span>
                              <span>{msg.reactions[r.key]}</span>
                            </button>
                          )
                        )}

                      <button
                        type="button"
                        onClick={() => setActiveReactPicker(pickerOpen ? null : msg.id)}
                        className="inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold text-slateMuted transition hover:border-gold/50 hover:text-gold-light"
                      >
                        <Smile className="h-3 w-3" />+
                      </button>

                      {lockedPass && (
                        <button
                          type="button"
                          onClick={() => {
                            const preview = sticker
                              ? `${sticker.emoji} ${sticker.title}`
                              : (msg.text || '').slice(0, 56);
                            setReplyTo({
                              id: msg.id,
                              senderName: msg.senderName,
                              preview,
                            });
                            inputRef.current?.focus();
                          }}
                          className="inline-flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-bold text-slateMuted transition hover:border-ember/50 hover:text-cream"
                        >
                          <Reply className="h-3 w-3" />
                          Reply
                        </button>
                      )}
                    </div>

                    {/* Quick 5-emoji react bar */}
                    {pickerOpen && (
                      <div
                        className={`mt-1 inline-flex items-center gap-1 rounded-full border border-gold/40 bg-[#0D1326]/95 px-2 py-1 shadow-xl ${
                          isMine ? 'float-right' : ''
                        }`}
                      >
                        {CHAT_REACT_META.map((r) => (
                          <button
                            key={r.key}
                            type="button"
                            onClick={() => {
                              onReactMessage(msg.id, r.key);
                              setActiveReactPicker(null);
                            }}
                            title={r.label}
                            className="rounded-full p-1 text-base transition hover:scale-125"
                          >
                            {r.emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Composer Area */}
        <div className="border-t border-white/12 bg-black/45 p-3 sm:p-4">
          {lockedPass ? (
            <div className="space-y-2.5">
              {/* Reply Banner */}
              {replyTo && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-gold/35 bg-gold/10 px-3 py-1.5 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-gold-light">Replying to {replyTo.senderName}: </span>
                    <span className="truncate font-bangla text-cream/85">{replyTo.preview}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    aria-label="Cancel reply"
                    className="rounded-full p-0.5 text-slateMuted hover:text-cream"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {/* Quick 1-Tap Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleQuickChip(chip)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-cream/90 transition hover:border-gold/55 hover:bg-gold/15"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Popover Drawer: Emoji Picker */}
              {drawer === 'emoji' && (
                <div className="rounded-2xl border border-gold/35 bg-[#0C1225]/95 p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex gap-1 overflow-x-auto">
                      {EMOJI_CATEGORIES.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setEmojiCat(cat.id)}
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                            emojiCat === cat.id
                              ? 'bg-gold text-[#140E02]'
                              : 'bg-white/[0.06] text-cream/80 hover:bg-white/[0.12]'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDrawer('none')}
                      className="rounded-full p-1 text-slateMuted hover:text-cream"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-1 sm:grid-cols-7">
                    {activeCategory.emojis.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => appendEmoji(em)}
                        className="flex h-9 w-full items-center justify-center rounded-xl text-xl transition hover:scale-125 hover:bg-white/10"
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Popover Drawer: 31st Night Dhaka Sticker Pack */}
              {drawer === 'sticker' && (
                <div className="rounded-2xl border border-ember/40 bg-[#0C1225]/95 p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-bangla text-xs font-bold text-gold-light">
                      <Sparkles className="h-3.5 w-3.5 text-ember" />
                      ৩১স্ট নাইট স্টিকার প্যাক — ট্যাপ করলেই সেন্ড!
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrawer('none')}
                      className="rounded-full p-1 text-slateMuted hover:text-cream"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {CHAT_STICKERS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        disabled={sending}
                        onClick={() => void handleSendSticker(st.id)}
                        className="flex flex-col items-center rounded-xl border border-white/20 p-2.5 text-center shadow transition hover:-translate-y-0.5 hover:brightness-110 active:scale-95"
                        style={{ background: st.gradient }}
                      >
                        <span className="text-3xl">{st.emoji}</span>
                        <span className="mt-1 font-display text-sm font-black uppercase leading-none text-white">
                          {st.title}
                        </span>
                        <span className="mt-0.5 font-bangla text-[10px] font-bold text-amber-100">
                          {st.bangla}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input Row */}
              <form onSubmit={(e) => void handleSubmit(e)} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawer((d) => (d === 'emoji' ? 'none' : 'emoji'))}
                  aria-label="Open emoji picker"
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition ${
                    drawer === 'emoji'
                      ? 'border-gold bg-gold text-[#140E02]'
                      : 'border-white/15 bg-night text-gold-light hover:border-gold'
                  }`}
                >
                  <Smile className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setDrawer((d) => (d === 'sticker' ? 'none' : 'sticker'))}
                  aria-label="Open sticker pack"
                  className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-extrabold transition ${
                    drawer === 'sticker'
                      ? 'border-ember bg-ember text-[#140B04]'
                      : 'border-white/15 bg-night text-ember hover:border-ember'
                  }`}
                >
                  <Sticker className="h-4 w-4" />
                  <span className="hidden sm:inline">Stickers</span>
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message in Bangla or English..."
                  maxLength={240}
                  className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-night px-3.5 font-bangla text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !text.trim()}
                  className="btn-3d-ember inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-extrabold uppercase tracking-wide disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-gold/35 bg-gradient-to-r from-ember/15 via-black/30 to-gold/15 p-4 text-center sm:flex-row sm:text-left">
              <div>
                <p className="text-sm font-extrabold text-cream">
                  Want to chat, drop emojis &amp; send 31st Night stickers?
                </p>
                <p className="font-bangla text-xs text-gold-light/90">
                  ফ্রি পাস নিয়ে ৫ সেকেন্ডেই লাইভ আড্ডায় জয়েন করো! (আগে পাস নিয়ে থাকলে নিচের Guest List থেকে Sync করো)
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenJoinStandard}
                  className="btn-3d-ember inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide"
                >
                  <Ticket className="h-3.5 w-3.5" />
                  Join &amp; Chat
                </button>
                <button
                  type="button"
                  onClick={onOpenJoinVip}
                  className="btn-3d-gold inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide"
                >
                  <Crown className="h-3.5 w-3.5" />
                  AIUB VIP
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
