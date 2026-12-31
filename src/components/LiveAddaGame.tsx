'use client';

import { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Dices, Eye, Flame, MessageCircle, Send, Sparkles, Trophy, Users } from 'lucide-react';
import {
  ALPHABET,
  CALL_TRUTH_ROAST_PROMPTS,
  checkPlayerGuess,
  getPlayersForLetter,
  type PlayerCategory,
} from '@/lib/player-game-db';
import type { CallPeer, GuestEntry, LiveGameState } from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface LiveAddaGameProps {
  currentPass: GuestEntry | null;
  guests: GuestEntry[];
  callPeers?: CallPeer[];
  compact?: boolean;
  isActive?: boolean;
  onRequirePass: () => void;
  onPostQuestionToChat?: (summary: string) => void;
  onToast: (msg: string) => void;
}

const DEFAULT_STATE: LiveGameState = {
  mode: 'idle',
  roundId: '',
  letter: 'D',
  category: 'both',
  askedBy: 'Swapnil',
  targetName: 'Everyone on Call',
  promptText: '',
  startedAtMs: 0,
  revealed: false,
  winnerName: '',
  winningGuess: '',
  guesses: [],
  scores: { Swapnil: 10 },
};

export function LiveAddaGame({
  currentPass,
  guests,
  callPeers = [],
  compact = false,
  isActive = true,
  onRequirePass,
  onPostQuestionToChat,
  onToast,
}: LiveAddaGameProps) {
  const [game, setGame] = useState<LiveGameState>(DEFAULT_STATE);
  const [selectedLetter, setSelectedLetter] = useState('D');
  const [category, setCategory] = useState<PlayerCategory>('both');
  const [targetName, setTargetName] = useState('Everyone on Call');
  const [guessText, setGuessText] = useState('');
  const [busy, setBusy] = useState(false);

  const loadGame = useCallback(async () => {
    try {
      const res = await fetch('/api/game', { cache: 'no-store' });
      if (!res.ok) return;
      const data = (await res.json()) as { game?: LiveGameState };
      if (data.game) setGame(data.game);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!isActive) return;
    void loadGame();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadGame();
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [isActive, loadGame]);

  const sendAction = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      const res = await fetch('/api/game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { game?: LiveGameState; local?: boolean };
      if (data.game && !data.local) {
        setGame(data.game);
        return data.game;
      }
    } catch {
      // fallback optimistic below
    } finally {
      setBusy(false);
    }
    return null;
  };

  const handleStartLetter = async (letterToUse: string) => {
    if (!currentPass) {
      onRequirePass();
      return;
    }
    const L = letterToUse.toUpperCase().slice(0, 1) || 'D';
    setSelectedLetter(L);
    audioEngine.playWheelTick();
    const next = await sendAction({
      action: 'start',
      letter: L,
      category,
      askedBy: currentPass.name,
      targetName,
    });
    if (!next) {
      setGame((prev) => ({
        ...prev,
        mode: 'az',
        roundId: `local-${Date.now()}`,
        letter: L,
        category,
        askedBy: currentPass.name,
        targetName,
        revealed: false,
        winnerName: '',
        winningGuess: '',
        guesses: [],
      }));
    }
    onToast(`🎮 Live Question sent to everyone: Letter "${L}"!`);
  };

  const handleRandomLetter = () => {
    const L = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    void handleStartLetter(L);
  };

  const handleSpinTruthRoast = async () => {
    if (!currentPass) {
      onRequirePass();
      return;
    }
    const promptText =
      CALL_TRUTH_ROAST_PROMPTS[Math.floor(Math.random() * CALL_TRUTH_ROAST_PROMPTS.length)];
    audioEngine.playDjPad(0);
    const next = await sendAction({
      action: 'prompt',
      askedBy: currentPass.name,
      targetName,
      promptText,
    });
    if (!next) {
      setGame((prev) => ({
        ...prev,
        mode: 'prompt',
        roundId: `local-p-${Date.now()}`,
        askedBy: currentPass.name,
        targetName,
        promptText,
        revealed: false,
        winnerName: '',
        winningGuess: '',
        guesses: [],
      }));
    }
    onToast('🔥 New Truth / Roast Dare dropped live on screen!');
  };

  const handleSubmitGuess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPass) {
      onRequirePass();
      return;
    }
    const text = guessText.trim();
    if (!text) return;
    const isCorrect =
      game.mode === 'az'
        ? checkPlayerGuess(game.letter, game.category, text).matched
        : false;
    setGuessText('');
    if (isCorrect) audioEngine.playPassStamp();
    else audioEngine.playChatPop();

    const next = await sendAction({
      action: 'guess',
      name: currentPass.name,
      text,
      isCorrect,
    });
    if (!next) {
      setGame((prev) => ({
        ...prev,
        guesses: [
          ...prev.guesses,
          { id: `lg-${Date.now()}`, name: currentPass.name, text, isCorrect, createdAt: new Date().toISOString() },
        ].slice(-15),
        winnerName: isCorrect && !prev.winnerName ? currentPass.name : prev.winnerName,
        winningGuess: isCorrect && !prev.winnerName ? text : prev.winningGuess,
        revealed: isCorrect ? true : prev.revealed,
        scores: isCorrect
          ? { ...prev.scores, [currentPass.name]: (prev.scores[currentPass.name] || 0) + 10 }
          : prev.scores,
      }));
    }
    if (isCorrect) {
      onToast(`🏆 BOOM! ${currentPass.name} nailed "${text}" (+10 pts)!`);
    }
  };

  const handleReveal = async () => {
    audioEngine.playSoundboardSfx('bell');
    const next = await sendAction({ action: 'reveal' });
    if (!next) setGame((prev) => ({ ...prev, revealed: true }));
  };

  const handleAward = async (winnerName: string, winningGuess: string) => {
    audioEngine.playPassStamp();
    const next = await sendAction({ action: 'award', winnerName, winningGuess });
    if (!next) {
      setGame((prev) => ({
        ...prev,
        winnerName,
        winningGuess,
        revealed: true,
        scores: { ...prev.scores, [winnerName]: (prev.scores[winnerName] || 0) + 10 },
      }));
    }
    onToast(`⭐ Awarded +10 pts to ${winnerName}!`);
  };

  const legends = getPlayersForLetter(game.letter, game.category);
  const topScores = Object.entries(game.scores || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  const callerNames = Array.from(new Set(callPeers.map((p) => p.name).filter(Boolean)));
  const callerSet = new Set(callerNames);
  const targetOptions: { value: string; label: string }[] = [
    ...callerNames.map((n) => ({ value: n, label: `🎙️ ${n} (On Call)` })),
    { value: 'Everyone on Call', label: 'Everyone on Call' },
    ...Array.from(new Set(guests.slice(0, 14).map((g) => g.name)))
      .filter((n) => n && !callerSet.has(n) && n !== 'Everyone on Call')
      .map((n) => ({ value: n, label: n })),
  ];

  const handleShareToChat = () => {
    if (!onPostQuestionToChat) return;
    if (game.mode === 'prompt') {
      onPostQuestionToChat(`🔥 Call Truth/Roast for ${game.targetName}: "${game.promptText}"`);
    } else {
      const sport =
        game.category === 'cricket'
          ? 'Cricket'
          : game.category === 'football'
            ? 'Football'
            : 'Cricket/Football';
      onPostQuestionToChat(
        `🎮 A–Z Game (${game.askedBy} → ${game.targetName}): Name a ${sport} player starting with "${game.letter}"! Join the Call or guess here!`
      );
    }
    audioEngine.playChatPop();
    onToast('Posted game question to Live Chat! 💬');
  };

  return (
    <div
      className={
        compact
          ? 'rounded-2xl border border-gold/25 bg-[#0A1022]/90 p-3.5 text-left'
          : 'studio-card overflow-hidden p-4 sm:p-5'
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-[#1A1002] shadow-md">
              <Trophy className="h-4 w-4" />
            </span>
            <h3 className={`font-display font-black uppercase tracking-wide text-cream ${compact ? 'text-lg' : 'text-xl sm:text-2xl'}`}>
              {compact ? 'In-Call A–Z & Dare Game' : 'Live Call Game: A–Z Players'}
            </h3>
          </div>
          {!compact && (
            <p className="mt-0.5 font-bangla text-xs text-slateMuted">
              লাইভ কলে সবাই একই প্রশ্ন দেখবে! &ldquo;D দিয়ে কোন প্লেয়ার?&rdquo; — উত্তর গেস করো ও পয়েন্ট জেতো!
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={busy}
            onClick={handleRandomLetter}
            className="inline-flex items-center gap-1 rounded-full bg-gold px-3 py-1.5 text-[11px] font-black text-[#140E02] shadow transition hover:brightness-110 active:scale-95"
          >
            <Dices className="h-3.5 w-3.5" />
            Random A–Z
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleSpinTruthRoast}
            className="inline-flex items-center gap-1 rounded-full border border-rose-400/55 bg-rose-500/20 px-3 py-1.5 text-[11px] font-bold text-rose-200 transition hover:bg-rose-500/30 active:scale-95"
          >
            <Flame className="h-3.5 w-3.5" />
            Truth / Roast
          </button>
        </div>
      </div>

      {/* Synced Live Question Stage */}
      <div className={`mt-3 rounded-2xl border border-gold/35 bg-gradient-to-br from-[#1B1206]/90 via-[#11182F]/90 to-[#0C1329]/95 ${compact ? 'p-3' : 'p-4'}`}>
        {game.mode === 'prompt' ? (
          <div className="text-center">
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-rose-200 ring-1 ring-rose-400/40">
              🔥 Truth / Roast Challenge
            </span>
            <p className="mt-1.5 text-[11px] font-semibold text-gold-light">
              {game.askedBy} challenged <strong className="text-cream">{game.targetName}</strong>:
            </p>
            <p className="mt-2 font-bangla text-base font-bold text-cream sm:text-lg">
              {game.promptText}
            </p>
            {onPostQuestionToChat && (
              <button
                type="button"
                onClick={handleShareToChat}
                className="mt-2.5 inline-flex items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
              >
                <MessageCircle className="h-3 w-3" />
                Share to Chat
              </button>
            )}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <div className={`flex shrink-0 items-center justify-center rounded-2xl border-2 border-gold bg-gradient-to-br from-gold-light via-gold to-amber-600 font-display font-black text-[#1A1002] shadow-[0_0_28px_rgba(255,202,98,0.45)] ${compact ? 'h-12 w-12 text-3xl' : 'h-16 w-16 text-4xl'}`}>
                {game.letter}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-gold-light">
                  <span>{game.category === 'cricket' ? '🏏 Cricket' : game.category === 'football' ? '⚽ Football' : '⚽🏏 Cricket / Football'}</span>
                  <span>•</span>
                  <span className="text-emerald-300">LIVE FOR EVERYONE</span>
                </div>
                <p className="mt-0.5 text-sm font-extrabold text-cream sm:text-base">
                  {game.askedBy} asked <span className="text-gold">{game.targetName}</span>:
                </p>
                <p className="font-bangla text-xs text-amber-100/90">
                  &ldquo;<strong className="text-gold">{game.letter}</strong> দিয়ে একজন প্লেয়ারের নাম বলো!&rdquo;
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {onPostQuestionToChat && (
                <button
                  type="button"
                  onClick={handleShareToChat}
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-400/45 bg-cyan-500/15 px-3 py-1.5 text-[11px] font-bold text-cyan-200 transition hover:bg-cyan-500/25"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Share to Chat
                </button>
              )}
              <button
                type="button"
                onClick={handleReveal}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-cream transition hover:border-gold hover:bg-gold/20"
              >
                <Eye className="h-3.5 w-3.5 text-gold" />
                {game.revealed ? 'Answers Shown' : 'Reveal Legends'}
              </button>
            </div>
          </div>
        )}

        {/* Winner Celebration Banner */}
        {game.winnerName && (
          <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
            <span>
              <strong>{game.winnerName}</strong> won this round with{' '}
              <strong className="text-gold-light">&ldquo;{game.winningGuess}&rdquo;</strong> (+10 pts)!
            </span>
          </div>
        )}

        {/* Revealed Legends Chips */}
        {game.mode !== 'prompt' && game.revealed && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
            <span className="w-full text-[10px] font-bold uppercase tracking-wider text-gold-light">
              Legends for &ldquo;{game.letter}&rdquo;:
            </span>
            {legends.map((p) => (
              <span
                key={p.name}
                className="inline-flex items-center gap-1 rounded-full border border-gold/30 bg-black/40 px-2.5 py-1 text-[11px] font-bold text-cream"
              >
                <span>{p.sport === 'cricket' ? '🏏' : '⚽'}</span>
                <span>{p.name}</span>
                {p.hint && <span className="text-[10px] text-slateMuted">({p.hint})</span>}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Live Guess Input */}
      <form onSubmit={handleSubmitGuess} className="mt-3 flex items-center gap-2">
        <input
          type="text"
          value={guessText}
          onChange={(e) => setGuessText(e.target.value)}
          placeholder={
            game.mode === 'prompt'
              ? 'Type your funny answer or shoutout...'
              : `Type a player starting with "${game.letter}" (e.g. Dhoni, Di Maria)...`
          }
          maxLength={48}
          className="min-w-0 flex-1 rounded-xl border border-white/15 bg-black/35 px-3 py-2 text-xs text-cream placeholder:text-slateMuted/70 focus:border-gold focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy}
          className="btn-3d-gold inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-black uppercase"
        >
          <Send className="h-3.5 w-3.5" />
          Guess
        </button>
      </form>

      {/* Recent Guesses Feed */}
      {game.guesses.length > 0 && (
        <div className="guest-scroll mt-2.5 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
          {game.guesses.slice(-8).map((g) => (
            <div
              key={g.id}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${
                g.isCorrect
                  ? 'border-emerald-400/55 bg-emerald-500/20 font-extrabold text-emerald-100'
                  : 'border-white/12 bg-black/30 text-cream/85'
              }`}
            >
              <strong className="text-gold-light">{g.name}:</strong>
              <span>{g.text}</span>
              {g.isCorrect ? (
                <span>✅</span>
              ) : (
                <button
                  type="button"
                  title={`Award +10 to ${g.name}`}
                  onClick={() => void handleAward(g.name, g.text)}
                  className="ml-0.5 rounded-full bg-gold/20 px-1.5 text-[10px] font-bold text-gold-light hover:bg-gold hover:text-[#140E02]"
                >
                  +10
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Ask / Pick Letter Controls */}
      <div className="mt-3.5 border-t border-white/10 pt-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {(['both', 'football', 'cricket'] as PlayerCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase transition ${
                  category === cat
                    ? 'bg-gold text-[#140E02]'
                    : 'border border-white/12 bg-black/25 text-slateMuted hover:text-cream'
                }`}
              >
                {cat === 'both' ? 'All' : cat === 'football' ? '⚽ Football' : '🏏 Cricket'}
              </button>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 text-[11px] text-slateMuted">
            <Users className="h-3 w-3 text-gold" />
            <select
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              className="rounded-lg border border-white/15 bg-[#0C1329] px-2 py-1 text-[11px] font-semibold text-cream focus:border-gold focus:outline-none"
            >
              {targetOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  Ask: {opt.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Compact A-Z Picker Grid */}
        <div className={`grid gap-1 ${compact ? 'grid-cols-7 sm:grid-cols-9' : 'grid-cols-7 sm:grid-cols-9 md:grid-cols-[repeat(13,minmax(0,1fr))]'}`}>
          {ALPHABET.map((L) => {
            const active = game.mode !== 'prompt' && (game.letter === L || selectedLetter === L);
            return (
              <button
                key={L}
                type="button"
                disabled={busy}
                onClick={() => void handleStartLetter(L)}
                className={`rounded-lg py-1.5 text-[11px] font-black transition active:scale-90 ${
                  active
                    ? 'bg-gradient-to-br from-gold-light to-amber-500 text-[#1A1002] shadow-sm'
                    : 'border border-white/10 bg-black/30 text-cream/85 hover:border-gold/55 hover:text-gold-light'
                }`}
              >
                {L}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Scoreboard */}
      {topScores.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-gold-light">
            <Award className="h-3 w-3 text-gold" />
            Scores:
          </span>
          {topScores.map(([name, pts], idx) => (
            <span
              key={name}
              className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/30 px-2.5 py-0.5 text-[11px] font-bold text-cream"
            >
              <span>{idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '⭐'}</span>
              <span>{name}</span>
              <span className="tabular-nums text-gold">{pts}</span>
            </span>
          ))}
          {!currentPass && (
            <button
              type="button"
              onClick={onRequirePass}
              className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-gold-light underline-offset-2 hover:underline"
            >
              <Sparkles className="h-3 w-3" />
              Join to Play
            </button>
          )}
        </div>
      )}
    </div>
  );
}
