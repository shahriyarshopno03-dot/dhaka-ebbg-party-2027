'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Crown,
  Hand,
  Headphones,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Radio,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import type { CallPeer, CallSignal, GuestEntry } from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';

interface RooftopVoiceCallProps {
  currentPass: GuestEntry | null;
  onRequirePass: () => void;
  onPeerCountChange?: (count: number) => void;
  onToast: (msg: string) => void;
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
  ],
};

const CALL_REACTIONS = ['👏', '😂', '🔥', '🎆', '🍗'];

function makePeerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `p-${crypto.randomUUID().slice(0, 10)}`;
  }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function RooftopVoiceCall({
  currentPass,
  onRequirePass,
  onPeerCountChange,
  onToast,
}: RooftopVoiceCallProps) {
  const [peers, setPeers] = useState<CallPeer[]>([]);
  const [inCall, setInCall] = useState(false);
  const [joining, setJoining] = useState(false);
  const [muted, setMuted] = useState(false);
  const [listenOnly, setListenOnly] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [speakingMap, setSpeakingMap] = useState<Record<string, boolean>>({});
  const [callSeconds, setCallSeconds] = useState(0);
  const [connStatus, setConnStatus] = useState<'idle' | 'connecting' | 'hd' | 'listen'>('idle');
  const [myPeerId, setMyPeerId] = useState('');

  const myPeerIdRef = useRef('');
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const remoteAudiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analysersRef = useRef<Map<string, { analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> }>>(
    new Map()
  );
  const pendingReactionRef = useRef<string | null>(null);
  const mutedRef = useRef(false);
  const handRef = useRef(false);
  const inCallRef = useRef(false);
  const passRef = useRef<GuestEntry | null>(currentPass);

  useEffect(() => {
    passRef.current = currentPass;
  }, [currentPass]);
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);
  useEffect(() => {
    handRef.current = handRaised;
  }, [handRaised]);
  useEffect(() => {
    inCallRef.current = inCall;
  }, [inCall]);

  useEffect(() => {
    onPeerCountChange?.(peers.length);
  }, [peers.length, onPeerCountChange]);

  const attachAnalyser = useCallback((peerId: string, stream: MediaStream) => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume().catch(() => {});
      }
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;
      src.connect(analyser);
      const data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      analysersRef.current.set(peerId, { analyser, data });
    } catch {
      // ignore if audio context unavailable
    }
  }, []);

  const postSignal = useCallback(
    async (toPeerId: string, type: 'offer' | 'answer' | 'ice', payload: unknown) => {
      if (!myPeerIdRef.current) return;
      try {
        await fetch('/api/call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'signal',
            fromPeerId: myPeerIdRef.current,
            toPeerId,
            type,
            payload,
          }),
        });
      } catch {
        // ignore transient network blip
      }
    },
    []
  );

  const closePeerConnection = useCallback((peerId: string) => {
    const pc = pcsRef.current.get(peerId);
    if (pc) {
      try {
        pc.onicecandidate = null;
        pc.ontrack = null;
        pc.close();
      } catch {
        // ignore
      }
      pcsRef.current.delete(peerId);
    }
    const audioEl = remoteAudiosRef.current.get(peerId);
    if (audioEl) {
      try {
        audioEl.srcObject = null;
        audioEl.remove();
      } catch {
        // ignore
      }
      remoteAudiosRef.current.delete(peerId);
    }
    analysersRef.current.delete(peerId);
  }, []);

  const createPeerConnection = useCallback(
    (otherPeerId: string): RTCPeerConnection => {
      const existing = pcsRef.current.get(otherPeerId);
      if (existing) return existing;

      const pc = new RTCPeerConnection(ICE_CONFIG);
      pcsRef.current.set(otherPeerId, pc);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      } else {
        // Listen-only transceiver so we can still receive remote HD voice
        pc.addTransceiver('audio', { direction: 'recvonly' });
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          void postSignal(otherPeerId, 'ice', e.candidate.toJSON());
        }
      };

      pc.ontrack = (e) => {
        const stream = e.streams[0];
        if (!stream) return;
        let audioEl = remoteAudiosRef.current.get(otherPeerId);
        if (!audioEl) {
          audioEl = document.createElement('audio');
          audioEl.autoplay = true;
          audioEl.setAttribute('playsinline', 'true');
          audioEl.style.display = 'none';
          document.body.appendChild(audioEl);
          remoteAudiosRef.current.set(otherPeerId, audioEl);
        }
        audioEl.srcObject = stream;
        void audioEl.play().catch(() => {});
        attachAnalyser(otherPeerId, stream);
        setConnStatus('hd');
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          closePeerConnection(otherPeerId);
        }
      };

      return pc;
    },
    [attachAnalyser, closePeerConnection, postSignal]
  );

  const handleIncomingSignal = useCallback(
    async (sig: CallSignal) => {
      if (!inCallRef.current) return;
      const pc = createPeerConnection(sig.fromPeerId);
      try {
        if (sig.type === 'offer') {
          await pc.setRemoteDescription(new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await postSignal(sig.fromPeerId, 'answer', answer);
        } else if (sig.type === 'answer') {
          if (pc.signalingState !== 'stable') {
            await pc.setRemoteDescription(new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit));
          }
        } else if (sig.type === 'ice' && sig.payload) {
          await pc.addIceCandidate(new RTCIceCandidate(sig.payload as RTCIceCandidateInit));
        }
      } catch {
        // ignore negotiation race
      }
    },
    [createPeerConnection, postSignal]
  );

  const leaveCall = useCallback(
    async (silent = false) => {
      const pid = myPeerIdRef.current;
      inCallRef.current = false;
      setInCall(false);
      setConnStatus('idle');
      setCallSeconds(0);
      setSpeakingMap({});
      setHandRaised(false);

      for (const otherId of Array.from(pcsRef.current.keys())) {
        closePeerConnection(otherId);
      }
      if (localStreamRef.current) {
        for (const t of localStreamRef.current.getTracks()) t.stop();
        localStreamRef.current = null;
      }
      analysersRef.current.clear();

      if (pid) {
        myPeerIdRef.current = '';
        setMyPeerId('');
        try {
          await fetch('/api/call', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'leave', peerId: pid }),
          });
        } catch {
          // ignore
        }
        setPeers((prev) => prev.filter((p) => p.peerId !== pid));
      }
      if (!silent) {
        onToast('Left the Rooftop Voice Stage 👋');
      }
    },
    [closePeerConnection, onToast]
  );

  const joinCall = async () => {
    if (!currentPass) {
      onRequirePass();
      return;
    }
    if (joining || inCall) return;
    setJoining(true);
    setConnStatus('connecting');

    let gotMic = false;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          sampleRate: 48000,
        },
        video: false,
      });
      localStreamRef.current = stream;
      gotMic = true;
      setListenOnly(false);
      setMuted(false);
    } catch {
      localStreamRef.current = null;
      setListenOnly(true);
      setMuted(true);
    }

    const pid = makePeerId();
    myPeerIdRef.current = pid;
    setMyPeerId(pid);
    if (gotMic && localStreamRef.current) {
      attachAnalyser(pid, localStreamRef.current);
    }

    try {
      const res = await fetch('/api/call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          peerId: pid,
          name: currentPass.name,
          tier: currentPass.tier,
          role: currentPass.role,
          passCode: currentPass.passCode,
          muted: !gotMic,
        }),
      });
      const data = (await res.json()) as { peers?: CallPeer[] };
      inCallRef.current = true;
      setInCall(true);
      setConnStatus(gotMic ? 'hd' : 'listen');
      audioEngine.playPassStamp();

      const nextPeers = Array.isArray(data.peers) ? data.peers : [];
      setPeers(nextPeers);

      // Deterministic offerer rule (myPeerId < otherPeerId) avoids SDP glare
      for (const other of nextPeers) {
        if (other.peerId === pid) continue;
        if (pid < other.peerId) {
          const pc = createPeerConnection(other.peerId);
          const offer = await pc.createOffer({ offerToReceiveAudio: true });
          await pc.setLocalDescription(offer);
          await postSignal(other.peerId, 'offer', offer);
        }
      }

      if (gotMic) {
        onToast('🎙️ Connected to HD Voice Stage! Shobai shunte pacche!');
      } else {
        onToast('🎧 Joined in Listen-Only mode (mic unavailable/denied).');
      }
    } catch {
      await leaveCall(true);
      onToast('Could not connect to Voice Stage right now. Try again!');
    } finally {
      setJoining(false);
    }
  };

  // Poll active call peers when idle (every 8s when tab visible) OR run heartbeat + signal sync when in call (every 2s)
  useEffect(() => {
    let active = true;
    const pollIdle = async () => {
      if (inCallRef.current || document.visibilityState !== 'visible') return;
      try {
        const res = await fetch('/api/call', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as { peers?: CallPeer[] };
        if (active && Array.isArray(data.peers)) {
          setPeers(data.peers);
        }
      } catch {
        // ignore
      }
    };
    void pollIdle();
    const idleTimer = window.setInterval(pollIdle, 8000);
    return () => {
      active = false;
      window.clearInterval(idleTimer);
    };
  }, []);

  useEffect(() => {
    if (!inCall) return;
    let active = true;
    const beat = async () => {
      const pid = myPeerIdRef.current;
      if (!pid || !inCallRef.current) return;
      const reaction = pendingReactionRef.current || undefined;
      pendingReactionRef.current = null;
      try {
        const res = await fetch('/api/call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'heartbeat',
            peerId: pid,
            muted: mutedRef.current,
            handRaised: handRef.current,
            ...(reaction ? { reaction } : {}),
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { peers?: CallPeer[]; signals?: CallSignal[] };
        if (!active) return;
        const nextPeers = Array.isArray(data.peers) ? data.peers : [];
        setPeers(nextPeers);

        // Clean up departed peers
        const activeIds = new Set(nextPeers.map((p) => p.peerId));
        for (const knownId of Array.from(pcsRef.current.keys())) {
          if (!activeIds.has(knownId)) closePeerConnection(knownId);
        }

        // Initiate offers to newly joined peers where we are the deterministic offerer
        for (const other of nextPeers) {
          if (other.peerId === pid) continue;
          if (!pcsRef.current.has(other.peerId) && pid < other.peerId) {
            const pc = createPeerConnection(other.peerId);
            const offer = await pc.createOffer({ offerToReceiveAudio: true });
            await pc.setLocalDescription(offer);
            await postSignal(other.peerId, 'offer', offer);
          }
        }

        // Consume incoming SDP/ICE signals
        if (Array.isArray(data.signals)) {
          for (const sig of data.signals) {
            await handleIncomingSignal(sig);
          }
        }
      } catch {
        // ignore
      }
    };
    const timer = window.setInterval(beat, 2000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [inCall, closePeerConnection, createPeerConnection, handleIncomingSignal, postSignal]);

  // Speaking level ring detector (120ms lightweight check)
  useEffect(() => {
    if (!inCall) return;
    const timer = window.setInterval(() => {
      const next: Record<string, boolean> = {};
      analysersRef.current.forEach((entry, pid) => {
        if (pid === myPeerIdRef.current && mutedRef.current) {
          next[pid] = false;
          return;
        }
        entry.analyser.getByteFrequencyData(entry.data);
        let sum = 0;
        for (let i = 2; i < Math.min(28, entry.data.length); i++) {
          sum += entry.data[i];
        }
        next[pid] = sum / 26 > 26;
      });
      setSpeakingMap(next);
    }, 120);
    return () => window.clearInterval(timer);
  }, [inCall]);

  // Call duration timer
  useEffect(() => {
    if (!inCall) return;
    const timer = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [inCall]);

  // Graceful beacon leave when closing tab/page
  useEffect(() => {
    const onLeave = () => {
      const pid = myPeerIdRef.current;
      if (!pid || !navigator.sendBeacon) return;
      const blob = new Blob([JSON.stringify({ action: 'leave', peerId: pid })], {
        type: 'application/json',
      });
      navigator.sendBeacon('/api/call', blob);
    };
    window.addEventListener('pagehide', onLeave);
    window.addEventListener('beforeunload', onLeave);
    return () => {
      window.removeEventListener('pagehide', onLeave);
      window.removeEventListener('beforeunload', onLeave);
      if (inCallRef.current) {
        void leaveCall(true);
      }
    };
  }, [leaveCall]);

  const toggleMute = () => {
    if (listenOnly) {
      onToast('🎧 You are in Listen-Only mode (enable microphone permission to speak).');
      return;
    }
    const next = !muted;
    setMuted(next);
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getAudioTracks()) {
        track.enabled = !next;
      }
    }
  };

  const toggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    audioEngine.playChatPop();
    onToast(next ? '✋ Hand raised on the stage!' : 'Hand lowered.');
  };

  const sendCallReaction = (emoji: string) => {
    pendingReactionRef.current = emoji;
    audioEngine.playReactionPop();
    setPeers((prev) =>
      prev.map((p) =>
        p.peerId === myPeerIdRef.current ? { ...p, reaction: emoji, reactionAtMs: Date.now() } : p
      )
    );
  };

  const fmtDuration = (s: number) =>
    `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const nowMs = Date.now();

  return (
    <div className="studio-card overflow-hidden p-4 sm:p-5">
      {/* Stage Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-[#051812] shadow-[0_0_24px_rgba(16,185,129,0.4)]">
            <Radio className="h-5 w-5" />
            {peers.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-red-500 text-[8px] font-black text-white ring-2 ring-[#0C1329]">
                {peers.length}
              </span>
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-black uppercase tracking-wide text-cream sm:text-2xl">
                Rooftop HD Voice Stage
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                  inCall
                    ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/50'
                    : 'bg-white/10 text-gold-light ring-1 ring-white/15'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${inCall ? 'animate-pulse bg-emerald-400' : 'bg-gold'}`} />
                {inCall ? (connStatus === 'listen' ? 'Listen Only' : `HD 48kHz • ${fmtDuration(callSeconds)}`) : 'Live Voice Room'}
              </span>
            </div>
            <p className="font-bangla text-xs text-slateMuted">
              বন্ধুদের সাথে সরাসরি লাইভ কলে আড্ডা দাও — ক্রিস্টাল ক্লিয়ার ভয়েস! 🎙️
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-black/30 px-2.5 py-1 text-[11px] font-bold text-cream">
            <Users className="h-3.5 w-3.5 text-emerald-400" />
            <span className="tabular-nums">{peers.length}</span> on stage
          </span>
          {!inCall ? (
            <button
              type="button"
              disabled={joining}
              onClick={joinCall}
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 px-4 py-2 text-xs font-black uppercase tracking-wide text-[#041812] shadow-[0_0_24px_rgba(16,185,129,0.45)] transition hover:brightness-110 active:scale-95 disabled:opacity-60"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              {joining ? 'Joining...' : 'Join Voice'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void leaveCall(false)}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-400/60 bg-red-600/85 px-4 py-2 text-xs font-black uppercase tracking-wide text-white shadow-lg transition hover:bg-red-500 active:scale-95"
            >
              <PhoneOff className="h-3.5 w-3.5" />
              Leave
            </button>
          )}
        </div>
      </div>

      {/* Live Speakers Avatar Grid */}
      <div className="mt-4">
        {peers.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-black/25 px-4 py-6 text-center">
            <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/35">
              <Volume2 className="h-6 w-6" />
            </div>
            <p className="text-sm font-extrabold text-cream">
              The Rooftop Mic Is Open!
            </p>
            <p className="mt-1 max-w-sm font-bangla text-xs text-slateMuted">
              প্রথম জন হয়ে <strong className="text-emerald-300">Join Voice</strong>-এ ট্যাপ করো, তারপর বন্ধুদের কলে ডাকো আর A–Z প্লেয়ার গেম খেলো!
            </p>
            {!currentPass && (
              <button
                type="button"
                onClick={onRequirePass}
                className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/15 px-3.5 py-1.5 text-[11px] font-bold text-gold-light hover:bg-gold/25"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Claim Free Pass to Speak
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
            {peers.map((peer) => {
              const isMe = peer.peerId === myPeerId;
              const isSpeaking = Boolean(speakingMap[peer.peerId]) && !peer.muted;
              const isVip = peer.tier === 'aiub-vip';
              const showReaction = peer.reaction && peer.reactionAtMs && nowMs - peer.reactionAtMs < 4500;
              return (
                <div
                  key={peer.peerId}
                  className={`relative flex flex-col items-center rounded-2xl border p-3 text-center transition-all ${
                    isSpeaking
                      ? 'border-emerald-400 bg-emerald-500/15 shadow-[0_0_26px_rgba(16,185,129,0.4)]'
                      : isVip
                        ? 'border-gold/45 bg-gold/[0.06]'
                        : 'border-white/12 bg-black/30'
                  }`}
                >
                  {showReaction && (
                    <span className="animate-sticker-bounce absolute -top-2 right-2 rounded-full border border-white/25 bg-[#0C1329] px-1.5 py-0.5 text-base shadow-lg">
                      {peer.reaction}
                    </span>
                  )}
                  {peer.handRaised && (
                    <span
                      title="Hand raised"
                      className="absolute left-2 top-2 rounded-full bg-amber-500/90 px-1.5 py-0.5 text-[11px] shadow"
                    >
                      ✋
                    </span>
                  )}

                  <div
                    className={`relative flex h-12 w-12 items-center justify-center rounded-full text-lg font-black transition-transform ${
                      isSpeaking ? 'scale-105 ring-4 ring-emerald-400/75' : 'ring-2 ring-white/15'
                    } ${
                      isVip
                        ? 'bg-gradient-to-br from-gold-light via-gold to-amber-600 text-[#1A1002]'
                        : 'bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-white'
                    }`}
                  >
                    {peer.name.slice(0, 1).toUpperCase()}
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-[#0C1329] ${
                        peer.muted ? 'bg-red-600 text-white' : 'bg-emerald-500 text-[#041812]'
                      }`}
                    >
                      {peer.muted ? <MicOff className="h-2.5 w-2.5" /> : <Mic className="h-2.5 w-2.5" />}
                    </span>
                  </div>

                  <div className="mt-2 flex max-w-full items-center gap-1">
                    {isVip && <Crown className="h-3 w-3 shrink-0 text-gold" />}
                    <span className="truncate text-xs font-extrabold text-cream">
                      {peer.name}
                      {isMe ? ' (You)' : ''}
                    </span>
                  </div>
                  <span className="truncate text-[10px] font-semibold text-slateMuted">
                    {isSpeaking ? '🟢 Speaking...' : peer.role}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* In-Call Dock Controls */}
      {inCall && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-extrabold transition active:scale-95 ${
                listenOnly
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  : muted
                    ? 'border-red-400/60 bg-red-600/25 text-red-200'
                    : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
              }`}
            >
              {listenOnly ? (
                <>
                  <Headphones className="h-3.5 w-3.5" /> Listen Only
                </>
              ) : muted ? (
                <>
                  <MicOff className="h-3.5 w-3.5" /> Unmute
                </>
              ) : (
                <>
                  <Mic className="h-3.5 w-3.5" /> Mic ON
                </>
              )}
            </button>

            <button
              type="button"
              onClick={toggleHand}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition active:scale-95 ${
                handRaised
                  ? 'border-amber-300 bg-amber-400/25 text-amber-200'
                  : 'border-white/15 bg-black/30 text-cream hover:border-amber-300/50'
              }`}
            >
              <Hand className="h-3.5 w-3.5" />
              {handRaised ? 'Lower Hand' : 'Raise Hand'}
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {CALL_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => sendCallReaction(emoji)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/30 text-base transition hover:border-gold/60 hover:bg-white/10 active:scale-90"
                aria-label={`React ${emoji} in call`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
