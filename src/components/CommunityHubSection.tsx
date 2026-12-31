'use client';

import { useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Download,
  Gift,
  Sparkles,
  Share2,
  Eye,
} from 'lucide-react';
import {
  GIFT_TREAT_ITEMS,
  POLL_QUESTIONS,
  type GiftTreatData,
  type GiftTreatItemId,
  type PollsResponse,
} from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface CommunityHubSectionProps {
  polls: PollsResponse;
  inviteUrl: string;
  defaultSenderName: string;
  onVotePoll: (pollId: string, optionId: string) => void;
  onOpenGiftCard: (gift: GiftTreatData, giftUrl: string) => void;
  onPreviewGiftUnwrap: (gift: GiftTreatData) => void;
  onToast: (msg: string) => void;
}

const QUICK_NOTES = [
  'Happy New Year 2027! Chanda baki rakhish na 😂',
  'Treat ta Virtual, kintu bhalobasha 100% real!',
  'AIUB squad-er jonno special 31st night feast 👑',
  'Basay ghumas na, chole ash Dhaka E-BBQ te!',
];

export function CommunityHubSection({
  polls,
  inviteUrl,
  defaultSenderName,
  onVotePoll,
  onOpenGiftCard,
  onPreviewGiftUnwrap,
  onToast,
}: CommunityHubSectionProps) {
  const [activePollId, setActivePollId] = useState(POLL_QUESTIONS[0].id);
  const [senderName, setSenderName] = useState('');
  const [recipientName, setRecipientName] = useState('');
  const [itemId, setItemId] = useState<GiftTreatItemId>('leg');
  const [note, setNote] = useState(QUICK_NOTES[0]);
  const [copiedGift, setCopiedGift] = useState(false);

  const activePoll = POLL_QUESTIONS.find((q) => q.id === activePollId) || POLL_QUESTIONS[0];
  const pollCounts = polls.votes[activePoll.id] || {};
  const myChoice = polls.myVotes[activePoll.id];
  const totalForPoll =
    polls.totalVotes[activePoll.id] ??
    activePoll.options.reduce((sum, o) => sum + (pollCounts[o.id] || 0), 0);

  const activeTreat = GIFT_TREAT_ITEMS.find((t) => t.id === itemId) || GIFT_TREAT_ITEMS[0];

  const buildGiftPayload = (): GiftTreatData => ({
    from: (senderName.trim() || defaultSenderName || 'Your Dhaka Friend').slice(0, 28),
    to: (recipientName.trim() || 'Bestie').slice(0, 28),
    itemId: activeTreat.id,
    itemLabel: activeTreat.label,
    itemEmoji: activeTreat.emoji,
    note: (note.trim() || 'Happy New Year 2027! Enjoy your hot BBQ treat!').slice(0, 96),
  });

  const buildGiftUrl = (gift: GiftTreatData): string => {
    const base = inviteUrl.replace(/\/$/, '');
    const params = new URLSearchParams({
      giftFrom: gift.from,
      giftTo: gift.to,
      giftItem: gift.itemId,
      giftNote: gift.note,
    });
    return `${base}/?${params.toString()}`;
  };

  const handleShareGift = async () => {
    const gift = buildGiftPayload();
    const url = buildGiftUrl(gift);
    const text = `🎁 ${gift.from} sent you a ${gift.itemEmoji} ${gift.itemLabel} for 31st Night Dhaka E-BBQ 2027! Tap to unwrap: ${url}`;
    audioEngine.playReactionPop();
    try {
      if (navigator.share) {
        await navigator.share({
          title: `BBQ Treat for ${gift.to}!`,
          text,
          url,
        });
        onToast('Gift treat link shared! 🎁');
        return;
      }
    } catch {
      // fall through
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedGift(true);
      onToast('Gift treat link copied! Send on Messenger 🎁');
      setTimeout(() => setCopiedGift(false), 2200);
    } catch {
      onToast('Tap Preview or Download PNG to send!');
    }
  };

  return (
    <section
      id="community"
      className="mx-auto max-w-[1260px] scroll-mt-24 px-4 py-8 sm:px-6 sm:py-12"
    >
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-gold">
            Interactive Rooftop Live Hub
          </span>
          <h2 className="mt-1 font-display text-4xl font-black uppercase tracking-tight text-cream sm:text-5xl">
            Live Polls &amp; BBQ Treat Gifting
          </h2>
        </div>
        <p className="font-bangla text-sm font-semibold text-gold-light/90">
          ভোট দাও আর বন্ধুকে ফ্রি বারবিকিউ ট্রিট পাঠাও!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Live Dhaka & AIUB Rooftop Polls */}
        <div className="studio-card flex flex-col justify-between p-5 sm:p-7 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember/20 text-ember ring-1 ring-ember/40">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="font-display text-2xl font-black uppercase tracking-wide text-cream">
                    Live Rooftop Polls
                  </h3>
                  <span className="font-bangla text-[11px] font-semibold text-gold-light">
                    ছাদের লাইভ পোল
                  </span>
                </div>
              </div>
              <span className="tabular-nums rounded-full border border-white/15 bg-black/30 px-3 py-1 font-mono text-[11px] font-bold text-gold-light">
                {totalForPoll} votes
              </span>
            </div>

            {/* Poll selector tabs */}
            <div className="mt-4 inline-flex rounded-xl border border-white/12 bg-black/30 p-1">
              {POLL_QUESTIONS.map((q) => {
                const active = q.id === activePoll.id;
                const voted = Boolean(polls.myVotes[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setActivePollId(q.id)}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      active ? 'bg-ember text-[#160B04]' : 'text-slateMuted hover:text-cream'
                    }`}
                  >
                    <span>{q.shortLabel}</span>
                    {voted && <Check className="h-3 w-3" />}
                  </button>
                );
              })}
            </div>

            <div className="mt-5">
              <h4 className="text-lg font-extrabold leading-snug text-cream sm:text-xl">
                {activePoll.question}
              </h4>
              <p className="mt-1 font-bangla text-xs font-semibold text-gold-light/85">
                {activePoll.banglaSub}
              </p>
            </div>

            <div className="mt-4 space-y-2.5">
              {activePoll.options.map((opt) => {
                const count = pollCounts[opt.id] || 0;
                const pct = totalForPoll > 0 ? Math.round((count / totalForPoll) * 100) : 0;
                const isSelected = myChoice === opt.id;
                const hasVoted = Boolean(myChoice);

                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      if (!hasVoted) {
                        audioEngine.playReactionPop();
                        onVotePoll(activePoll.id, opt.id);
                      } else {
                        onToast('You already voted in this poll!');
                      }
                    }}
                    className={`group relative w-full overflow-hidden rounded-2xl border px-4 py-3 text-left transition ${
                      isSelected
                        ? 'border-gold bg-gold/10 shadow-[0_0_20px_rgba(255,202,98,0.18)]'
                        : 'border-white/14 bg-black/28 hover:border-ember/60'
                    }`}
                  >
                    {/* Animated percentage bar */}
                    <div
                      aria-hidden="true"
                      className={`absolute inset-y-0 left-0 transition-all duration-700 ${
                        isSelected
                          ? 'bg-gradient-to-r from-gold/35 to-ember/30'
                          : 'bg-white/[0.08]'
                      }`}
                      style={{ width: hasVoted ? `${pct}%` : '0%' }}
                    />
                    <div className="relative flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-bold text-cream">
                        <span>{opt.emoji}</span>
                        <span>{opt.label}</span>
                        {isSelected && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-gold px-2 py-0.5 text-[10px] font-black text-[#140E02]">
                            <Check className="h-2.5 w-2.5" /> YOU
                          </span>
                        )}
                      </span>
                      <span className="tabular-nums font-mono text-xs font-bold text-gold-light">
                        {hasVoted ? `${pct}% (${count})` : 'Vote →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="mt-4 text-[11px] font-medium text-slateMuted">
            {myChoice
              ? '✓ Vote locked for this device. Switch tabs above to vote in more polls!'
              : 'Tap an option to vote and reveal live Dhaka rooftop percentages.'}
          </p>
        </div>

        {/* Right: Send a Virtual BBQ Treat to a Friend */}
        <div className="studio-card p-5 sm:p-7 lg:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold ring-1 ring-gold/45">
                <Gift className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-2xl font-black uppercase tracking-wide text-cream">
                  Send a BBQ Treat
                </h3>
                <span className="font-bangla text-[11px] font-semibold text-gold-light">
                  বন্ধুকে চিকেন ট্রিট পাঠাও
                </span>
              </div>
            </div>
            <span className="rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
              ৳0 FREE
            </span>
          </div>

          {/* 5 Treat Selector Pills */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {GIFT_TREAT_ITEMS.map((t) => {
              const active = t.id === itemId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setItemId(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'border-gold bg-gold text-[#140E02] shadow-md'
                      : 'border-white/14 bg-black/28 text-cream/90 hover:border-gold/50'
                  }`}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Inputs */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="gift-from"
                className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-slateMuted"
              >
                Your Name
              </label>
              <input
                id="gift-from"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={defaultSenderName || 'e.g. Swapnil'}
                maxLength={28}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="gift-to"
                className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-slateMuted"
              >
                Friend&apos;s Name
              </label>
              <input
                id="gift-to"
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Rafi / Tanha"
                maxLength={28}
                className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3">
            <label
              htmlFor="gift-note"
              className="mb-1 block text-[10px] font-bold uppercase tracking-widest text-slateMuted"
            >
              Personal Note
            </label>
            <input
              id="gift-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={96}
              className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 font-bangla text-sm text-cream placeholder:text-slateMuted/60 focus:border-gold focus:outline-none"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {QUICK_NOTES.slice(0, 3).map((qn, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setNote(qn)}
                  className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-bangla text-[10px] text-slateMuted transition hover:border-gold/40 hover:text-gold-light"
                >
                  {qn.slice(0, 26)}…
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => void handleShareGift()}
              className="btn-3d-gold inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold uppercase tracking-wide"
            >
              {copiedGift ? (
                <>
                  <Check className="h-4 w-4" />
                  Gift Link Copied!
                </>
              ) : (
                <>
                  <Share2 className="h-4 w-4" />
                  Send Gift Link
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const gift = buildGiftPayload();
                onOpenGiftCard(gift, buildGiftUrl(gift));
              }}
              className="btn-3d-ember inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-xs font-extrabold uppercase tracking-wide"
            >
              <Download className="h-4 w-4" />
              Treat Card PNG
            </button>
          </div>

          <button
            type="button"
            onClick={() => onPreviewGiftUnwrap(buildGiftPayload())}
            className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-black/25 py-2 text-xs font-bold text-gold-light transition hover:border-gold/55 hover:bg-black/40"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Gift Box Reveal
            <Sparkles className="h-3 w-3 text-ember" />
          </button>
        </div>
      </div>
    </section>
  );
}
