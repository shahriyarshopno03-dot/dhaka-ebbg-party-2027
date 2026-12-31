'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  RefreshCw,
  ArrowDown,
  CheckCheck,
  PhoneCall,
  Trophy,
} from 'lucide-react';
import {
  CHAT_REACT_META,
  CHAT_STICKERS,
  type CallPeer,
  type ChatMessage,
  type ChatReactKey,
  type ChatReplyRef,
  type ChatStickerCategory,
  type ChatStickerId,
  type GuestEntry,
} from '@/lib/types';

interface RooftopChatSectionProps {
  messages: ChatMessage[];
  guests: GuestEntry[];
  lockedPass: GuestEntry | null;
  totalCount: number;
  sending: boolean;
  soundEnabled: boolean;
  callPeers?: CallPeer[];
  inCall?: boolean;
  callSeconds?: number;
  showGameInChat?: boolean;
  onStartOrJoinCall?: () => void;
  onOpenCallScreen?: () => void;
  onToggleGameInChat?: () => void;
  onToggleSound: () => void;
  onRefreshChat?: () => void;
  onStickerEffect?: (stickerId: ChatStickerId) => void;
  onSendMessage: (payload: {
    text?: string;
    stickerId?: ChatStickerId;
    replyTo?: ChatReplyRef;
  }) => Promise<boolean>;
  onReactMessage: (id: string, emojiKey: ChatReactKey) => void;
  onOpenJoinStandard: () => void;
  onOpenJoinVip: () => void;
  onJumpToGuests?: () => void;
}

type ChatFilterMode = 'all' | 'vip' | 'stickers';

const EMOJI_CATEGORIES: { id: string; label: string; emojis: string[] }[] = [
  {
    id: 'party',
    label: '🎆 Party',
    emojis: ['🎆', '🎇', '🎉', '🎊', '🥳', '✨', '🍾', '🥂', '🎈', '🎶', '🎧', '🪩', '💣', '🧨', '💃', '🕺', '🎸', '🏆'],
  },
  {
    id: 'bbq',
    label: '🍗 BBQ',
    emojis: ['🍗', '🍖', '🔥', '🌶️', '🫓', '🍢', '🥗', '🍋', '🥤', '🧊', '🎂', '😋', '🤤', '🍽️', '🍕', '🧋', '☕', '🍟'],
  },
  {
    id: 'laugh',
    label: '😂 Vibe',
    emojis: ['😂', '🤣', '😭', '💀', '😎', '🤩', '🙌', '👏', '🤙', '🫡', '😏', '🤯', '🫣', '👀', '🥹', '🫠', '🤭', '😜'],
  },
  {
    id: 'love',
    label: '❤️ Love',
    emojis: ['❤️', '🧡', '💛', '💖', '💕', '🫂', '🫶', '👑', '⭐', '🌟', '💎', '🦋', '🌹', '✌️', '🫰', '🤝', '💐', '🔥'],
  },
  {
    id: 'dhaka',
    label: '🇧🇩 Dhaka',
    emojis: ['🇧🇩', '🌙', '🌃', '🌉', '🏮', '💸', '📱', '🎓', '🏍️', '🚀', '💯', '✅', '⚡', '🎁', '📸', '🎤', '🫶', '🏆'],
  },
];

const QUICK_CHIPS = [
  'Happy New Year 2027! 🎆',
  'Leg piece koi mama? 🍗',
  'Bomb futao bhai! 💣',
  'Hookah Bar full volume! 🎶',
  'Chanda bKash server down 😂',
  'AIUB VIP squad present 👑',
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

function renderMessageText(text: string) {
  const parts = text.split(/(@[\w\u0980-\u09FF.-]+)/g);
  return parts.map((part, idx) =>
    part.startsWith('@') && part.length > 1 ? (
      <span
        key={idx}
        className="mx-0.5 inline-block rounded bg-gold/20 px-1 font-bold text-gold-light"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    )
  );
}

function formatCallDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RooftopChatSection({
  messages,
  guests,
  lockedPass,
  totalCount,
  sending,
  soundEnabled,
  callPeers = [],
  inCall = false,
  callSeconds = 0,
  showGameInChat = true,
  onStartOrJoinCall,
  onOpenCallScreen,
  onToggleGameInChat,
  onToggleSound,
  onRefreshChat,
  onStickerEffect,
  onSendMessage,
  onReactMessage,
  onOpenJoinStandard,
  onOpenJoinVip,
  onJumpToGuests,
}: RooftopChatSectionProps) {
  const [text, setText] = useState('');
  const [filter, setFilter] = useState<ChatFilterMode>('all');
  const [drawer, setDrawer] = useState<'none' | 'emoji' | 'sticker'>('none');
  const [emojiCat, setEmojiCat] = useState('party');
  const [stickerCat, setStickerCat] = useState<'all' | ChatStickerCategory>('all');
  const [replyTo, setReplyTo] = useState<ChatReplyRef | null>(null);
  const [activeReactPicker, setActiveReactPicker] = useState<string | null>(null);
  const [heartPopId, setHeartPopId] = useState<string | null>(null);
  const [showJumpDown, setShowJumpDown] = useState(false);
  const [unreadBelow, setUnreadBelow] = useState(0);
  const [refreshSpin, setRefreshSpin] = useState(false);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const prevCountRef = useRef(messages.length);
  const didInitScrollRef = useRef(false);

  const onlineSquad = useMemo(() => {
    const seen = new Set<string>();
    const out: GuestEntry[] = [];
    for (const g of guests) {
      const key = g.name.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(g);
      if (out.length >= 10) break;
    }
    return out;
  }, [guests]);

  const filteredMessages = useMemo(() => {
    if (filter === 'vip') return messages.filter((m) => m.senderTier === 'aiub-vip');
    if (filter === 'stickers') return messages.filter((m) => Boolean(m.stickerId));
    return messages;
  }, [messages, filter]);

  // Initial scroll to latest message cleanly
  useEffect(() => {
    if (didInitScrollRef.current) return;
    const el = feedRef.current;
    if (el && messages.length > 0) {
      el.scrollTop = el.scrollHeight;
      didInitScrollRef.current = true;
    }
  }, [messages.length]);

  // Smooth scroll to bottom on new message if near bottom, else show floating New Messages pill
  useEffect(() => {
    const el = feedRef.current;
    if (!el) return;
    const diff = messages.length - prevCountRef.current;
    if (diff > 0) {
      const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
      if (dist < 180) {
        el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
        setUnreadBelow(0);
      } else {
        setUnreadBelow((n) => n + diff);
      }
    }
    prevCountRef.current = messages.length;
  }, [messages.length]);

  const handleFeedScroll = () => {
    const el = feedRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowJumpDown(dist > 190);
    if (dist < 60) setUnreadBelow(0);
  };

  const scrollToLatest = () => {
    feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: 'smooth' });
    setUnreadBelow(0);
    setShowJumpDown(false);
  };

  const handleManualRefresh = () => {
    if (!onRefreshChat) return;
    setRefreshSpin(true);
    onRefreshChat();
    window.setTimeout(() => setRefreshSpin(false), 650);
  };

  const handleMentionClick = (name: string) => {
    if (!lockedPass) {
      onOpenJoinStandard();
      return;
    }
    const first = name.trim().split(/\s+/)[0].replace(/[^a-zA-Z0-9\u0980-\u09FF.-]/g, '');
    if (!first) return;
    setText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}@${first} `.slice(0, 240));
    inputRef.current?.focus();
  };

  const handleDoubleTapLove = (id: string) => {
    setHeartPopId(id);
    onReactMessage(id, 'heart');
    window.setTimeout(() => setHeartPopId((cur) => (cur === id ? null : cur)), 780);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!lockedPass) return;
    const clean = text.trim();
    if (!clean || sending) return;
    setText('');
    const currentReply = replyTo || undefined;
    setReplyTo(null);
    setDrawer('none');
    setFilter('all');
    const ok = await onSendMessage({ text: clean, replyTo: currentReply });
    if (ok) {
      requestAnimationFrame(scrollToLatest);
    }
  };

  const handleSendSticker = async (stickerId: ChatStickerId) => {
    if (!lockedPass || sending) return;
    const currentReply = replyTo || undefined;
    setReplyTo(null);
    setDrawer('none');
    setFilter('all');
    onStickerEffect?.(stickerId);
    const ok = await onSendMessage({ stickerId, replyTo: currentReply });
    if (ok) {
      requestAnimationFrame(scrollToLatest);
    }
  };

  const handleQuickChip = async (chip: string) => {
    if (!lockedPass || sending) return;
    const currentReply = replyTo || undefined;
    setReplyTo(null);
    setFilter('all');
    if (chip.includes('💣')) onStickerEffect?.('bomb-futao');
    const ok = await onSendMessage({ text: chip, replyTo: currentReply });
    if (ok) {
      requestAnimationFrame(scrollToLatest);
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
                জয়েন করা সবাই আড্ডা দাও — ডাবল-ট্যাপে ❤️, @মেনশন, স্টিকার ও ইমোজি!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Messenger/Instagram-style Live Call Button */}
            {(onStartOrJoinCall || onOpenCallScreen) && (
              <button
                type="button"
                onClick={() => (inCall ? onOpenCallScreen?.() : onStartOrJoinCall?.())}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-extrabold transition active:scale-95 ${
                  inCall
                    ? 'border-emerald-300 bg-emerald-500 text-[#031B11] shadow-[0_0_22px_rgba(16,185,129,0.55)] hover:bg-emerald-400'
                    : callPeers.length > 0
                      ? 'animate-pulse border-emerald-400/80 bg-emerald-500/25 text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:bg-emerald-500/35'
                      : 'border-emerald-400/60 bg-gradient-to-r from-emerald-500/30 to-teal-500/25 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.28)] hover:border-emerald-300 hover:bg-emerald-500/35'
                }`}
              >
                <PhoneCall className={`h-3.5 w-3.5 ${inCall || callPeers.length > 0 ? 'animate-pulse' : ''}`} />
                <span>
                  {inCall
                    ? `On Call · ${formatCallDuration(callSeconds)}`
                    : callPeers.length > 0
                      ? `Join Call (${callPeers.length})`
                      : 'Call'}
                </span>
              </button>
            )}

            {/* Adda Game Toggle Pill */}
            {onToggleGameInChat && (
              <button
                type="button"
                onClick={onToggleGameInChat}
                className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-extrabold transition active:scale-95 ${
                  showGameInChat
                    ? 'border-gold bg-gold/25 text-gold-light shadow-[0_0_14px_rgba(255,202,98,0.25)]'
                    : 'border-white/15 bg-black/35 text-cream/85 hover:border-gold/55 hover:text-gold-light'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Adda Game</span>
              </button>
            )}

            {/* Filter Tabs */}
            <div className="inline-flex rounded-full border border-white/12 bg-black/35 p-0.5 text-[11px] font-bold">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'vip', label: '👑 VIPs' },
                  { id: 'stickers', label: '🎨 Stickers' },
                ] as { id: ChatFilterMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-2.5 py-1 transition ${
                    filter === tab.id
                      ? tab.id === 'vip'
                        ? 'bg-gold text-[#140E02]'
                        : 'bg-ember text-[#140B04]'
                      : 'text-slateMuted hover:text-cream'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {onRefreshChat && (
              <button
                type="button"
                onClick={handleManualRefresh}
                aria-label="Refresh chat"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/35 text-emerald-300 transition hover:border-emerald-400/60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshSpin ? 'animate-spin' : ''}`} />
              </button>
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

        {/* Active Online Squad Mention Bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] bg-black/25 px-4 py-2 sm:px-6">
          <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
            ● Tap to @mention:
          </span>
          {onlineSquad.map((g) => {
            const isVip = g.tier === 'aiub-vip';
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => handleMentionClick(g.name)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold transition active:scale-95 ${
                  isVip
                    ? 'border-gold/40 bg-gold/10 text-gold-light hover:bg-gold/20'
                    : 'border-white/12 bg-white/[0.05] text-cream/90 hover:border-ember/60'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    g.isLive ? 'bg-emerald-400 shadow-[0_0_6px_#34D399]' : isVip ? 'bg-gold' : 'bg-ember'
                  }`}
                />
                <span>{g.name.split(/\s+/)[0]}</span>
              </button>
            );
          })}
        </div>

        {/* Pinned Host Rooftop Banner */}
        <div className="flex items-center gap-2 border-b border-gold/20 bg-gradient-to-r from-amber-500/[0.12] via-ember/[0.08] to-gold/[0.12] px-4 py-1.5 text-[11px] sm:px-6">
          <span className="shrink-0 font-black uppercase tracking-wider text-gold">📌 Pinned:</span>
          <span className="truncate font-bangla font-semibold text-amber-100/95">
            11:00 PM Grilling LIVE 🔥 • 12:00 AM Magic Door &amp; Worldwide 4K Fireworks TV 🎆 • HD ভয়েস কল ও A–Z গেম এখন চ্যাটের ভিতরেই!
          </span>
        </div>

        {/* Messenger/Instagram-Style In-Chat Call Strip */}
        {(onStartOrJoinCall || onOpenCallScreen) && (
          <div
            className={`flex flex-col gap-2 border-b px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 ${
              inCall || callPeers.length > 0
                ? 'border-emerald-400/35 bg-gradient-to-r from-emerald-600/20 via-teal-600/15 to-emerald-600/20'
                : 'border-white/[0.08] bg-gradient-to-r from-emerald-950/35 via-black/30 to-indigo-950/35'
            }`}
          >
            {inCall || callPeers.length > 0 ? (
              <>
                <div className="flex min-w-0 items-center gap-2.5">
                  {/* Stacked caller avatar initials */}
                  <div className="flex -space-x-2">
                    {(callPeers.length > 0 ? callPeers.slice(0, 4) : [{ peerId: 'self', name: lockedPass?.name || 'You', tier: lockedPass?.tier || 'standard' }]).map((p) => {
                      const isVipPeer = p.tier === 'aiub-vip';
                      return (
                        <span
                          key={p.peerId}
                          title={p.name}
                          className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-black ring-2 ring-[#071512] ${
                            isVipPeer
                              ? 'bg-gradient-to-br from-gold-light to-gold-foil text-[#140E02]'
                              : 'bg-emerald-500 text-[#031B11]'
                          }`}
                        >
                          {p.name.slice(0, 1).toUpperCase()}
                        </span>
                      );
                    })}
                  </div>
                  {/* Animated equalizer wave */}
                  <div className="flex h-4 items-end gap-[2px]" aria-hidden="true">
                    <span className="h-2.5 w-[2.5px] animate-pulse rounded-full bg-emerald-300" />
                    <span className="h-4 w-[2.5px] animate-pulse rounded-full bg-emerald-400 [animation-delay:120ms]" />
                    <span className="h-3 w-[2.5px] animate-pulse rounded-full bg-emerald-200 [animation-delay:240ms]" />
                    <span className="h-2 w-[2.5px] animate-pulse rounded-full bg-emerald-300 [animation-delay:320ms]" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-emerald-100">
                      {inCall
                        ? `You're live in Group Call · ${formatCallDuration(callSeconds)}`
                        : `${callPeers.length} friend${callPeers.length === 1 ? '' : 's'} talking live in HD Voice`}
                    </p>
                    <p className="truncate text-[10px] font-semibold text-emerald-200/80">
                      {callPeers.length > 0
                        ? callPeers.slice(0, 3).map((p) => p.name.split(/\s+/)[0]).join(', ') +
                          (callPeers.length > 3 ? ` +${callPeers.length - 3}` : '')
                        : 'Waiting for friends to hop in • HD 48kHz Opus'}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => (inCall ? onOpenCallScreen?.() : onStartOrJoinCall?.())}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-1.5 text-[11px] font-black text-[#031B11] shadow-[0_0_16px_rgba(52,211,153,0.45)] transition hover:bg-emerald-300 active:scale-95"
                  >
                    <PhoneCall className="h-3.5 w-3.5" />
                    {inCall ? 'Open Call' : 'Join Call'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex min-w-0 items-center gap-2 text-xs text-cream/90">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40">
                    <PhoneCall className="h-3.5 w-3.5" />
                  </span>
                  <p className="font-bangla text-[11px] leading-snug sm:truncate sm:text-xs">
                    Start <span className="font-bold text-emerald-200">HD Voice Call</span> &amp; play <span className="font-bold text-gold-light">A–Z Guess</span> together
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartOrJoinCall?.()}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/60 bg-emerald-500/20 px-3 py-1 text-[11px] font-extrabold text-emerald-200 transition hover:bg-emerald-500/35 active:scale-95"
                  >
                    <PhoneCall className="h-3 w-3" />
                    Start Call
                  </button>
                  {onToggleGameInChat && (
                    <button
                      type="button"
                      onClick={onToggleGameInChat}
                      className="inline-flex items-center gap-1 rounded-full border border-gold/45 bg-gold/15 px-3 py-1 text-[11px] font-extrabold text-gold-light transition hover:bg-gold/25 active:scale-95"
                    >
                      🎮 A–Z Game
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Live Message Stream */}
        <div className="relative">
          <div
            ref={feedRef}
            onScroll={handleFeedScroll}
            className="guest-scroll flex max-h-[440px] min-h-[300px] flex-col gap-3 overflow-y-auto px-3.5 py-4 sm:max-h-[480px] sm:px-6"
          >
            {filteredMessages.length === 0 ? (
              <div className="my-auto rounded-2xl border border-dashed border-white/15 bg-black/25 p-8 text-center text-sm text-slateMuted">
                No messages in this filter yet — drop a sticker or switch back to All!
              </div>
            ) : (
              filteredMessages.map((msg) => {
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
                      <div className="relative min-w-0">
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
                          <span className="inline-flex items-center gap-0.5 font-mono text-[9px] text-slateMuted/80">
                            {formatDhakaTimeShort(msg.createdAt)}
                            {isMine && <CheckCheck className="h-3 w-3 text-emerald-400" />}
                          </span>
                        </div>

                        {/* Floating double-tap heart burst */}
                        {heartPopId === msg.id && (
                          <span
                            aria-hidden="true"
                            className="animate-yum-float pointer-events-none absolute left-1/2 top-4 z-20 text-3xl drop-shadow-lg"
                          >
                            ❤️
                          </span>
                        )}

                        {sticker ? (
                          <div
                            onDoubleClick={() => handleDoubleTapLove(msg.id)}
                            title="Double-tap to ❤️"
                            className="animate-sticker-bounce relative cursor-pointer select-none overflow-hidden rounded-2xl border border-white/25 px-4 py-3 text-center shadow-xl"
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
                            onDoubleClick={() => handleDoubleTapLove(msg.id)}
                            title="Double-tap to ❤️"
                            className={`cursor-pointer rounded-2xl border px-3.5 py-2.5 text-sm leading-relaxed shadow-md transition ${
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
                            <p className="break-words font-bangla whitespace-pre-wrap">
                              {renderMessageText(msg.text || '')}
                            </p>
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
              })
            )}
          </div>

          {/* Floating Jump-to-Latest Pill */}
          {showJumpDown && (
            <button
              type="button"
              onClick={scrollToLatest}
              className="absolute bottom-3 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-gold/60 bg-[#0C1225]/95 px-3.5 py-1.5 text-[11px] font-extrabold text-gold-light shadow-xl backdrop-blur-md transition hover:bg-gold hover:text-[#140E02]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
              {unreadBelow > 0 ? `${unreadBelow} New Messages` : 'Jump to Latest'}
            </button>
          )}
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

              {/* Quick 1-Tap Chips (clean hidden scrollbar on mobile) */}
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={sending}
                    onClick={() => void handleQuickChip(chip)}
                    className="shrink-0 whitespace-nowrap rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-cream/90 transition hover:border-gold/55 hover:bg-gold/15 active:scale-95"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {/* Popover Drawer: Expanded Emoji Picker (90 emojis) */}
              {drawer === 'emoji' && (
                <div className="rounded-2xl border border-gold/35 bg-[#0C1225]/95 p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="no-scrollbar flex gap-1 overflow-x-auto">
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
                  <div className="grid grid-cols-6 gap-1 sm:grid-cols-9">
                    {activeCategory.emojis.map((em, idx) => (
                      <button
                        key={`${catKey(emojiCat)}-${idx}-${em}`}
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

              {/* Popover Drawer: 24-Card 31st Night Dhaka Sticker Pack with Categories */}
              {drawer === 'sticker' && (
                <div className="rounded-2xl border border-ember/40 bg-[#0C1225]/95 p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bangla text-xs font-bold text-gold-light">
                      <Sparkles className="h-3.5 w-3.5 text-ember" />
                      ২৪টা ৩১স্ট নাইট স্টিকার — ট্যাপ করলেই সেন্ড!
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrawer('none')}
                      className="rounded-full p-1 text-slateMuted hover:text-cream"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="no-scrollbar mb-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {(
                      [
                        { id: 'all', label: `All (${CHAT_STICKERS.length})` },
                        { id: 'party', label: '🔥 Party' },
                        { id: 'bbq', label: '🍗 BBQ' },
                        { id: 'adda', label: '😂 Adda' },
                        { id: 'vip', label: '👑 2027' },
                      ] as const
                    ).map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setStickerCat(cat.id)}
                        className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          stickerCat === cat.id
                            ? 'bg-ember text-[#140B04]'
                            : 'border border-white/12 bg-white/[0.05] text-cream/80 hover:border-gold/50'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                  <div className="guest-scroll grid max-h-[280px] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-4">
                    {CHAT_STICKERS.filter((s) => stickerCat === 'all' || s.category === stickerCat).map((st) => (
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
                <div className="relative min-w-0 flex-1">
                  <input
                    ref={inputRef}
                    type="text"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={`Message as ${lockedPass.name.split(/\s+/)[0]}...`}
                    maxLength={240}
                    className="h-11 w-full rounded-xl border border-white/15 bg-night px-3.5 pr-12 font-bangla text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
                  />
                  {text.length > 160 && (
                    <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slateMuted">
                      {text.length}/240
                    </span>
                  )}
                </div>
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
                  Want to chat, drop 90+ emojis &amp; send 24 stickers?
                </p>
                <p className="font-bangla text-xs text-gold-light/90">
                  ফ্রি পাস নিয়ে ৫ সেকেন্ডেই লাইভ আড্ডায় জয়েন করো! আগে পাস নিয়ে থাকলে{' '}
                  <a
                    href="#guests"
                    onClick={(e) => {
                      if (onJumpToGuests) {
                        e.preventDefault();
                        onJumpToGuests();
                      }
                    }}
                    className="font-bold text-gold underline hover:text-cream"
                  >
                    উপরের Guest List থেকে Sync করো
                  </a>
                  ।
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

function catKey(cat: string): string {
  return cat;
}
