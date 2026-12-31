'use client';

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Crown,
  Hand,
  Headphones,
  Maximize2,
  MessageCircle,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  ShieldCheck,
  Smile,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from 'lucide-react';
import type { CallPeer, CallSignal, GuestEntry } from '@/lib/types';
import { audioEngine } from '@/lib/audio-engine';
import { LiveAddaGame } from './LiveAddaGame';

export interface VoiceCallHandle {
  joinCall: () => void;
  openCallScreen: () => void;
  leaveCall: () => void;
}

export interface VoiceCallPublicState {
  inCall: boolean;
  peers: CallPeer[];
  callSeconds: number;
}

interface RooftopVoiceCallProps {
  currentPass: GuestEntry | null;
  guests: GuestEntry[];
  onRequirePass: () => void;
  onCallStateChange?: (state: VoiceCallPublicState) => void;
  onPauseJukebox?: () => void;
  onSendChatNotice?: (text: string) => void;
  onToast: (msg: string) => void;
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

const CALL_REACTIONS = ['😂', '🔥', '❤️', '👏', '🎆', '🍗'];

function makePeerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `p-${crypto.randomUUID().slice(0, 10)}`;
  }
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

// Enhance Opus fmtp parameters for clearer speech, FEC packet-loss recovery & smart DTX
function tuneOpusSdp(sdp?: string): string | undefined {
  if (!sdp) return sdp;
  const lines = sdp.split('\r\n');
  let opusPt: string | null = null;
  for (const line of lines) {
    const m = line.match(/^a=rtpmap:(\d+)\s+opus\/48000/i);
    if (m) {
      opusPt = m[1];
      break;
    }
  }
  if (!opusPt) return sdp;
  const fmtpPrefix = `a=fmtp:${opusPt} `;
  let patched = false;
  const out = lines.map((line) => {
    if (!line.startsWith(fmtpPrefix)) return line;
    patched = true;
    const params = new Map<string, string>();
    line
      .slice(fmtpPrefix.length)
      .split(';')
      .forEach((pair) => {
        const [k, v] = pair.trim().split('=');
        if (k) params.set(k, v ?? '');
      });
    params.set('useinbandfec', '1');
    params.set('maxaveragebitrate', '64000');
    params.set('dtx', '1');
    const serialized = Array.from(params.entries())
      .map(([k, v]) => (v === '' ? k : `${k}=${v}`))
      .join(';');
    return `${fmtpPrefix}${serialized}`;
  });
  if (!patched) {
    out.push(`${fmtpPrefix}minptime=10;useinbandfec=1;maxaveragebitrate=64000;dtx=1`);
  }
  return out.join('\r\n');
}

function fmtDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

interface FloatingCallBurst {
  id: number;
  emoji: string;
  leftPct: number;
  sender?: string;
}

export const RooftopVoiceCall = forwardRef<VoiceCallHandle, RooftopVoiceCallProps>(
  function RooftopVoiceCall(
    {
      currentPass,
      guests,
      onRequirePass,
      onCallStateChange,
      onPauseJukebox,
      onSendChatNotice,
      onToast,
    },
    ref
  ) {
    const [peers, setPeers] = useState<CallPeer[]>([]);
    const [inCall, setInCall] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [showGameInCall, setShowGameInCall] = useState(false);
    const [showReactBar, setShowReactBar] = useState(false);
    const [joining, setJoining] = useState(false);
    const [muted, setMuted] = useState(false);
    const [speakerMuted, setSpeakerMuted] = useState(false);
    const [speakerBoost, setSpeakerBoost] = useState<0.65 | 1>(1);
    const [noiseFilter, setNoiseFilter] = useState(true);
    const [listenOnly, setListenOnly] = useState(false);
    const [handRaised, setHandRaised] = useState(false);
    const [volumeMap, setVolumeMap] = useState<Record<string, number>>({});
    const [callSeconds, setCallSeconds] = useState(0);
    const [connStatus, setConnStatus] = useState<'idle' | 'connecting' | 'hd' | 'listen'>('idle');
    const [myPeerId, setMyPeerId] = useState('');
    const [bannerDismissed, setBannerDismissed] = useState(false);
    const [bursts, setBursts] = useState<FloatingCallBurst[]>([]);

    const myPeerIdRef = useRef('');
    const localStreamRef = useRef<MediaStream | null>(null);
    const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());
    const pendingIceRef = useRef<Map<string, RTCIceCandidateInit[]>>(new Map());
    const restartTimersRef = useRef<Map<string, number>>(new Map());
    const remoteAudiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
    const audioCtxRef = useRef<AudioContext | null>(null);
    const analysersRef = useRef<Map<string, { analyser: AnalyserNode; data: Uint8Array<ArrayBuffer> }>>(
      new Map()
    );
    const pendingReactionRef = useRef<string | null>(null);
    const seenPeerIdsRef = useRef<Set<string>>(new Set());
    const seenReactionsRef = useRef<Map<string, number>>(new Map());
    const mutedRef = useRef(false);
    const handRef = useRef(false);
    const inCallRef = useRef(false);
    const speakerMutedRef = useRef(false);
    const speakerBoostRef = useRef<0.65 | 1>(1);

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
      speakerMutedRef.current = speakerMuted;
      speakerBoostRef.current = speakerBoost;
      remoteAudiosRef.current.forEach((el) => {
        el.muted = speakerMuted;
        el.volume = speakerBoost;
      });
    }, [speakerMuted, speakerBoost]);

    useEffect(() => {
      onCallStateChange?.({ inCall, peers, callSeconds });
    }, [inCall, peers, callSeconds, onCallStateChange]);

    const spawnBurst = useCallback((emoji: string, sender?: string) => {
      const id = Date.now() + Math.floor(Math.random() * 10000);
      const leftPct = 18 + Math.random() * 64;
      setBursts((prev) => [...prev.slice(-10), { id, emoji, leftPct, sender }]);
      window.setTimeout(() => {
        setBursts((prev) => prev.filter((b) => b.id !== id));
      }, 2400);
    }, []);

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
        analyser.smoothingTimeConstant = 0.62;
        src.connect(analyser);
        const data = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
        analysersRef.current.set(peerId, { analyser, data });
      } catch {
        // ignore if audio context blocked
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
      pendingIceRef.current.delete(peerId);
      const rt = restartTimersRef.current.get(peerId);
      if (rt) {
        window.clearTimeout(rt);
        restartTimersRef.current.delete(peerId);
      }
      const pc = pcsRef.current.get(peerId);
      if (pc) {
        try {
          pc.onicecandidate = null;
          pc.ontrack = null;
          pc.oniceconnectionstatechange = null;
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
          audioEl.muted = speakerMutedRef.current;
          audioEl.volume = speakerBoostRef.current;
          audioEl.srcObject = stream;
          void audioEl.play().catch(() => {});
          attachAnalyser(otherPeerId, stream);
          setConnStatus('hd');
        };

        pc.oniceconnectionstatechange = () => {
          const state = pc.iceConnectionState;
          if (state === 'connected' || state === 'completed') {
            const rt = restartTimersRef.current.get(otherPeerId);
            if (rt) {
              window.clearTimeout(rt);
              restartTimersRef.current.delete(otherPeerId);
            }
          } else if (state === 'disconnected') {
            if (!restartTimersRef.current.has(otherPeerId)) {
              const timer = window.setTimeout(() => {
                restartTimersRef.current.delete(otherPeerId);
                if (
                  inCallRef.current &&
                  pc.iceConnectionState === 'disconnected' &&
                  myPeerIdRef.current &&
                  myPeerIdRef.current < otherPeerId
                ) {
                  pc.createOffer({ iceRestart: true, offerToReceiveAudio: true })
                    .then(async (offer) => {
                      const tuned = { ...offer, sdp: tuneOpusSdp(offer.sdp) };
                      await pc.setLocalDescription(tuned);
                      await postSignal(otherPeerId, 'offer', tuned);
                    })
                    .catch(() => {});
                }
              }, 3500);
              restartTimersRef.current.set(otherPeerId, timer);
            }
          } else if (state === 'failed' || state === 'closed') {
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
        const flushBufferedIce = async () => {
          const queued = pendingIceRef.current.get(sig.fromPeerId);
          if (!queued || queued.length === 0) return;
          pendingIceRef.current.delete(sig.fromPeerId);
          for (const cand of queued) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(cand));
            } catch {
              // ignore stale candidate
            }
          }
        };
        try {
          if (sig.type === 'offer') {
            await pc.setRemoteDescription(
              new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit)
            );
            await flushBufferedIce();
            const answer = await pc.createAnswer();
            const tuned = { ...answer, sdp: tuneOpusSdp(answer.sdp) };
            await pc.setLocalDescription(tuned);
            await postSignal(sig.fromPeerId, 'answer', tuned);
          } else if (sig.type === 'answer') {
            if (pc.signalingState !== 'stable') {
              await pc.setRemoteDescription(
                new RTCSessionDescription(sig.payload as RTCSessionDescriptionInit)
              );
              await flushBufferedIce();
            }
          } else if (sig.type === 'ice' && sig.payload) {
            const candidate = sig.payload as RTCIceCandidateInit;
            if (!pc.remoteDescription) {
              const list = pendingIceRef.current.get(sig.fromPeerId) || [];
              list.push(candidate);
              pendingIceRef.current.set(sig.fromPeerId, list);
            } else {
              await pc.addIceCandidate(new RTCIceCandidate(candidate));
            }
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
        setExpanded(false);
        setShowGameInCall(false);
        setShowReactBar(false);
        setConnStatus('idle');
        setCallSeconds(0);
        setVolumeMap({});
        setHandRaised(false);
        seenPeerIdsRef.current.clear();

        for (const otherId of Array.from(pcsRef.current.keys())) {
          closePeerConnection(otherId);
        }
        if (localStreamRef.current) {
          for (const t of localStreamRef.current.getTracks()) t.stop();
          localStreamRef.current = null;
        }
        analysersRef.current.clear();

        if (!silent) {
          audioEngine.playCallLeaveChime();
          onToast('Call ended 👋');
        }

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
      },
      [closePeerConnection, onToast]
    );

    const joinCall = useCallback(async () => {
      if (!currentPass) {
        onRequirePass();
        return;
      }
      if (inCallRef.current) {
        setExpanded(true);
        return;
      }
      if (joining) return;

      setJoining(true);
      setExpanded(true);
      setBannerDismissed(false);
      setConnStatus('connecting');
      onPauseJukebox?.();
      audioEngine.playCallRingTone();

      let gotMic = false;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: noiseFilter,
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
      seenPeerIdsRef.current = new Set([pid]);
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
        if (!res.ok) throw new Error('Call join failed');
        const data = (await res.json()) as { peers?: CallPeer[] };
        inCallRef.current = true;
        setInCall(true);
        setConnStatus(gotMic ? 'hd' : 'listen');
        audioEngine.playCallJoinChime();

        const nextPeers = Array.isArray(data.peers) ? data.peers : [];
        // Ensure local peer always renders immediately in call UI even if signaling is delayed
        const hasMe = nextPeers.some((p) => p.peerId === pid);
        const mergedPeers = hasMe
          ? nextPeers
          : [
              ...nextPeers,
              {
                peerId: pid,
                name: currentPass.name,
                tier: currentPass.tier,
                role: currentPass.role,
                passCode: currentPass.passCode,
                muted: !gotMic,
                handRaised: false,
                joinedAtMs: Date.now(),
              },
            ];
        setPeers(mergedPeers);
        for (const p of mergedPeers) seenPeerIdsRef.current.add(p.peerId);

        for (const other of mergedPeers) {
          if (other.peerId === pid) continue;
          if (pid < other.peerId) {
            const pc = createPeerConnection(other.peerId);
            const offer = await pc.createOffer({ offerToReceiveAudio: true });
            const tuned = { ...offer, sdp: tuneOpusSdp(offer.sdp) };
            await pc.setLocalDescription(tuned);
            await postSignal(other.peerId, 'offer', tuned);
          }
        }

        if (gotMic) {
          onToast('🎙️ Connected — HD 48kHz Opus Voice!');
        } else {
          onToast('🎧 Joined Listen-Only (mic unavailable).');
        }
      } catch {
        // Keep friendly error toast and exit cleanly
        await leaveCall(true);
        onToast('Could not connect to call right now. Try again!');
      } finally {
        setJoining(false);
      }
    }, [
      attachAnalyser,
      createPeerConnection,
      currentPass,
      joining,
      leaveCall,
      noiseFilter,
      onPauseJukebox,
      onRequirePass,
      onToast,
      postSignal,
    ]);

    useImperativeHandle(ref, () => ({
      joinCall: () => void joinCall(),
      openCallScreen: () => {
        if (inCallRef.current) setExpanded(true);
        else void joinCall();
      },
      leaveCall: () => void leaveCall(false),
    }));

    // Idle peer polling (8s when tab visible)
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

    // Active call 2s heartbeat & SDP/ICE signaling sync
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
              name: currentPass?.name,
              tier: currentPass?.tier,
              role: currentPass?.role,
              passCode: currentPass?.passCode,
              muted: mutedRef.current,
              handRaised: handRef.current,
              ...(reaction ? { reaction } : {}),
            }),
          });
          if (!res.ok) return;
          const data = (await res.json()) as { peers?: CallPeer[]; signals?: CallSignal[] };
          if (!active) return;
          const nextPeers = Array.isArray(data.peers) ? data.peers : [];
          const hasMe = nextPeers.some((p) => p.peerId === pid);
          const mergedPeers =
            hasMe || !currentPass
              ? nextPeers
              : [
                  ...nextPeers,
                  {
                    peerId: pid,
                    name: currentPass.name,
                    tier: currentPass.tier,
                    role: currentPass.role,
                    passCode: currentPass.passCode,
                    muted: mutedRef.current,
                    handRaised: handRef.current,
                    joinedAtMs: Date.now(),
                  },
                ];

          // Detect newly joined callers & remote reactions
          for (const p of mergedPeers) {
            if (p.peerId !== pid && !seenPeerIdsRef.current.has(p.peerId)) {
              seenPeerIdsRef.current.add(p.peerId);
              audioEngine.playCallJoinChime();
              onToast(`🎙️ ${p.name} joined the call!`);
            }
            if (p.reaction && p.reactionAtMs) {
              const prevTs = seenReactionsRef.current.get(p.peerId) || 0;
              if (p.reactionAtMs > prevTs && p.peerId !== pid) {
                seenReactionsRef.current.set(p.peerId, p.reactionAtMs);
                spawnBurst(p.reaction, p.name);
              }
            }
          }

          setPeers(mergedPeers);

          const activeIds = new Set(mergedPeers.map((p) => p.peerId));
          for (const knownId of Array.from(pcsRef.current.keys())) {
            if (!activeIds.has(knownId)) closePeerConnection(knownId);
          }

          for (const other of mergedPeers) {
            if (other.peerId === pid) continue;
            if (!pcsRef.current.has(other.peerId) && pid < other.peerId) {
              const pc = createPeerConnection(other.peerId);
              const offer = await pc.createOffer({ offerToReceiveAudio: true });
              const tuned = { ...offer, sdp: tuneOpusSdp(offer.sdp) };
              await pc.setLocalDescription(tuned);
              await postSignal(other.peerId, 'offer', tuned);
            }
          }

          if (Array.isArray(data.signals)) {
            for (const sig of data.signals) {
              await handleIncomingSignal(sig);
            }
          }
        } catch {
          // ignore transient blip
        }
      };
      const timer = window.setInterval(beat, 2000);
      return () => {
        active = false;
        window.clearInterval(timer);
      };
    }, [inCall, currentPass, closePeerConnection, createPeerConnection, handleIncomingSignal, onToast, postSignal, spawnBurst]);

    // Real-time normalized voice amplitude (90ms) for Messenger-style ripple rings
    useEffect(() => {
      if (!inCall) return;
      const timer = window.setInterval(() => {
        const next: Record<string, number> = {};
        analysersRef.current.forEach((entry, pid) => {
          if (pid === myPeerIdRef.current && mutedRef.current) {
            next[pid] = 0;
            return;
          }
          entry.analyser.getByteFrequencyData(entry.data);
          let sum = 0;
          const bins = Math.min(28, entry.data.length);
          for (let i = 2; i < bins; i++) sum += entry.data[i];
          const avg = sum / Math.max(1, bins - 2);
          next[pid] = avg > 18 ? Math.min(1, (avg - 18) / 85) : 0;
        });
        setVolumeMap(next);
      }, 90);
      return () => window.clearInterval(timer);
    }, [inCall]);

    // Call duration timer
    useEffect(() => {
      if (!inCall) return;
      const timer = window.setInterval(() => setCallSeconds((s) => s + 1), 1000);
      return () => window.clearInterval(timer);
    }, [inCall]);

    // Lock background scroll while Full-Screen Call Stage is open
    useEffect(() => {
      if (!((inCall || joining) && expanded)) return;
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prev;
      };
    }, [inCall, joining, expanded]);

    // Cleanup on tab close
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
        if (inCallRef.current) void leaveCall(true);
      };
    }, [leaveCall]);

    const toggleMute = () => {
      if (listenOnly) {
        onToast('🎧 Listen-Only mode — allow mic in browser settings to speak.');
        return;
      }
      const next = !muted;
      setMuted(next);
      if (localStreamRef.current) {
        for (const t of localStreamRef.current.getAudioTracks()) t.enabled = !next;
      }
    };

    const toggleSpeaker = () => {
      if (!speakerMuted && speakerBoost === 1) {
        setSpeakerMuted(true);
        onToast('🔇 Call audio muted');
      } else if (speakerMuted) {
        setSpeakerMuted(false);
        setSpeakerBoost(0.65);
        onToast('🔉 Speaker 65%');
      } else {
        setSpeakerBoost(1);
        onToast('🔊 Speaker 100% HD');
      }
    };

    const toggleNoiseFilter = async () => {
      const next = !noiseFilter;
      setNoiseFilter(next);
      const track = localStreamRef.current?.getAudioTracks()[0];
      if (track && typeof track.applyConstraints === 'function') {
        try {
          await track.applyConstraints({
            noiseSuppression: next,
            echoCancellation: true,
            autoGainControl: true,
          });
        } catch {
          // unsupported browser constraint
        }
      }
      onToast(next ? '✨ Crisp Voice Noise Filter ON' : 'Natural Mic Mode (Filter OFF)');
    };

    const toggleHand = () => {
      const next = !handRaised;
      setHandRaised(next);
      audioEngine.playChatPop();
      onToast(next ? '✋ Hand raised on call!' : 'Hand lowered.');
    };

    const sendCallReaction = (emoji: string) => {
      pendingReactionRef.current = emoji;
      audioEngine.playReactionPop();
      spawnBurst(emoji, currentPass?.name || 'You');
      setPeers((prev) =>
        prev.map((p) =>
          p.peerId === myPeerIdRef.current ? { ...p, reaction: emoji, reactionAtMs: Date.now() } : p
        )
      );
      setShowReactBar(false);
    };

    const activeSpeaker = peers.find(
      (p) => (volumeMap[p.peerId] || 0) > 0.14 && !p.muted
    );

    const gridCols =
      peers.length <= 1
        ? 'grid-cols-1 max-w-[300px]'
        : peers.length === 2
          ? 'grid-cols-2 max-w-[560px]'
          : peers.length <= 4
            ? 'grid-cols-2 max-w-[580px]'
            : 'grid-cols-2 sm:grid-cols-3 max-w-[760px]';

    return (
      <>
        {/* ═══ UI SURFACE 1: PERSISTENT STICKY TOP CALL BAR (Messenger / Instagram style) ═══ */}
        {inCall && !expanded && (
          <div className="fixed inset-x-0 top-16 z-[46] px-2.5 pt-2 sm:top-[74px] sm:px-4">
            <div className="mx-auto flex max-w-[980px] items-center justify-between gap-2 rounded-2xl border border-emerald-400/60 bg-gradient-to-r from-[#064E3B]/96 via-[#065F46]/96 to-[#047857]/96 px-3 py-2 text-white shadow-[0_12px_36px_rgba(16,185,129,0.35)]">
              <button
                type="button"
                onClick={() => setExpanded(true)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <span className="flex h-3.5 items-end gap-[2px]">
                    <span className="animate-eq-bar h-3 w-[2.5px] rounded-full bg-emerald-200" />
                    <span className="animate-eq-bar h-3.5 w-[2.5px] rounded-full bg-white" style={{ animationDelay: '0.15s' }} />
                    <span className="animate-eq-bar h-2.5 w-[2.5px] rounded-full bg-emerald-200" style={{ animationDelay: '0.3s' }} />
                  </span>
                </span>
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold leading-tight">
                    Rooftop Call • <span className="tabular-nums font-mono">{fmtDuration(callSeconds)}</span> • {peers.length} live
                  </div>
                  <div className="truncate text-[10px] font-medium text-emerald-100/90">
                    {activeSpeaker ? `🟢 ${activeSpeaker.name} is speaking…` : 'Tap to return to full call'}
                  </div>
                </div>
              </button>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Unmute mic' : 'Mute mic'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full transition active:scale-90 ${
                    muted ? 'bg-red-500 text-white' : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  {muted ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExpanded(true);
                    setShowGameInCall(true);
                  }}
                  aria-label="Open in-call game"
                  className="hidden h-8 items-center gap-1 rounded-full bg-amber-400 px-2.5 text-[11px] font-black text-[#1A1002] transition hover:brightness-110 active:scale-95 sm:inline-flex"
                >
                  <Trophy className="h-3 w-3" />
                  Game
                </button>
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  aria-label="Expand call screen"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30 active:scale-90"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => void leaveCall(false)}
                  aria-label="End call"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white shadow hover:bg-red-500 active:scale-90"
                >
                  <PhoneOff className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Peer Incoming Banner when user is NOT in the call */}
        {!inCall && peers.length > 0 && !bannerDismissed && (
          <div className="fixed inset-x-0 top-16 z-[46] px-2.5 pt-2 sm:top-[74px] sm:px-4">
            <div className="mx-auto flex max-w-[780px] items-center justify-between gap-2 rounded-2xl border border-emerald-400/55 bg-[#063A2E]/96 px-3 py-2 text-white shadow-[0_10px_30px_rgba(16,185,129,0.28)]">
              <div className="flex min-w-0 items-center gap-2">
                <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-300" />
                <p className="truncate text-xs font-bold">
                  🎙️ <span className="text-emerald-200">{peers[0].name}</span>
                  {peers.length > 1 ? ` + ${peers.length - 1} others` : ''} on live Voice Call
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void joinCall()}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-black text-[#041812] shadow hover:brightness-110 active:scale-95"
                >
                  <PhoneCall className="h-3 w-3" />
                  Join Call
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  aria-label="Dismiss call alert"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══ UI SURFACE 2: FULL-SCREEN MESSENGER / INSTAGRAM LUXURY CALL STAGE ═══ */}
        {(inCall || joining) && expanded && (
          <div
            data-no-firework="true"
            role="dialog"
            aria-modal="true"
            aria-label="Dhaka E-BBQ Group Voice Call"
            className="fixed inset-0 z-[55] flex flex-col justify-between overflow-hidden bg-[#050816] text-white"
          >
            {/* Ambient Aurora Mesh Orbs (100% opaque backdrop underneath = zero bleed-through!) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute left-1/2 top-[-80px] h-[360px] w-[360px] -translate-x-1/2 rounded-full bg-emerald-500/20 blur-[110px] sm:h-[460px] sm:w-[460px]" />
              <div className="absolute bottom-[-90px] right-[-60px] h-[340px] w-[340px] rounded-full bg-indigo-600/20 blur-[120px] sm:h-[440px] sm:w-[440px]" />
              <div className="absolute bottom-[18%] left-[-80px] h-[260px] w-[260px] rounded-full bg-amber-500/10 blur-[110px]" />
            </div>

            {/* Floating reaction bursts inside Call Screen */}
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
              {bursts.map((b) => (
                <div
                  key={b.id}
                  className="animate-yum-float absolute bottom-36 flex flex-col items-center"
                  style={{ left: `${b.leftPct}%` }}
                >
                  <span className="text-4xl drop-shadow-xl">{b.emoji}</span>
                  {b.sender && (
                    <span className="mt-0.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white/95">
                      {b.sender.split(/\s+/)[0]}
                    </span>
                  )}
                </div>
              ))}
            </div>

            {/* Sleek Frosted Call Top Header */}
            <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-white/[0.03] px-4 py-3.5 backdrop-blur-md sm:px-6">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20 active:scale-95"
              >
                <MessageCircle className="h-3.5 w-3.5 text-emerald-300" />
                <span>Chat</span>
              </button>

              <div className="flex min-w-0 flex-col items-center text-center">
                <h2 className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base">
                  Dhaka E-BBQ Call
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-emerald-200/90">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  <span className="tabular-nums font-mono">
                    {connStatus === 'connecting' ? 'Connecting…' : fmtDuration(callSeconds)}
                  </span>
                  <span className="rounded bg-emerald-500/20 px-1.5 py-[1px] font-mono text-[9px] font-black uppercase text-emerald-300 ring-1 ring-emerald-400/35">
                    {connStatus === 'listen' ? 'Listen' : 'HD'}
                  </span>
                  <span className="text-white/50">•</span>
                  <span className="text-white/80">{peers.length} live</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowGameInCall((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-black transition active:scale-95 ${
                  showGameInCall
                    ? 'bg-gold text-[#1A1002] shadow-[0_0_18px_rgba(255,202,98,0.45)]'
                    : 'border border-gold/50 bg-gold/15 text-gold-light hover:bg-gold/25'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Game</span>
              </button>
            </div>

            {/* Center Stage: Frameless Luxury Avatars (1–2 peers) or Frosted Cards (3+) */}
            <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-center lg:gap-8">
              <div className="flex flex-1 flex-col items-center justify-center">
                {peers.length <= 2 ? (
                  <div
                    className={`flex w-full items-center justify-center gap-8 sm:gap-14 ${
                      peers.length === 2 ? 'flex-row flex-wrap' : 'flex-col'
                    }`}
                  >
                    {peers.map((peer) => {
                      const isMe = peer.peerId === myPeerId;
                      const amp = peer.muted ? 0 : volumeMap[peer.peerId] || 0;
                      const isSpeaking = amp > 0.12;
                      const isVip = peer.tier === 'aiub-vip';
                      const ring1Scale = 1 + amp * 0.25;
                      const ring2Scale = 1 + amp * 0.45;

                      return (
                        <div key={peer.peerId} className="relative flex flex-col items-center text-center">
                          {peer.handRaised && (
                            <span className="mb-2 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-black text-[#1A1002] shadow">
                              ✋ Hand Raised
                            </span>
                          )}

                          {/* Avatar + Soft Breathing Halo + Acoustic Ripple Rings */}
                          <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute inset-1 animate-pulse rounded-full blur-2xl ${
                                isVip ? 'bg-gold/25' : 'bg-emerald-400/20'
                              }`}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400/45 transition-transform duration-100"
                              style={{
                                transform: `scale(${ring2Scale})`,
                                opacity: isSpeaking ? Math.min(0.65, amp) : 0,
                              }}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-2 rounded-full border-2 border-emerald-300/80 transition-transform duration-100"
                              style={{
                                transform: `scale(${ring1Scale})`,
                                opacity: isSpeaking ? Math.min(0.95, amp + 0.2) : 0,
                              }}
                            />

                            <div
                              className={`relative flex h-28 w-28 items-center justify-center rounded-full text-5xl font-black shadow-[0_20px_50px_rgba(0,0,0,0.6)] transition-all sm:h-32 sm:w-32 ${
                                isSpeaking
                                  ? 'ring-4 ring-emerald-400'
                                  : isVip
                                    ? 'ring-[3px] ring-gold/80'
                                    : 'ring-[3px] ring-white/25'
                              } ${
                                isVip
                                  ? 'bg-gradient-to-br from-gold-light via-gold to-amber-600 text-[#1A1002]'
                                  : 'bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-white'
                              }`}
                            >
                              {peer.name.slice(0, 1).toUpperCase()}

                              <span
                                className={`absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full shadow-lg ring-[3px] ring-[#050816] ${
                                  peer.muted
                                    ? 'bg-red-500 text-white'
                                    : 'bg-emerald-500 text-[#041812]'
                                }`}
                              >
                                {peer.muted ? (
                                  <MicOff className="h-4 w-4" />
                                ) : (
                                  <Mic className="h-4 w-4" />
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center gap-1.5">
                            {isVip && <Crown className="h-4 w-4 shrink-0 text-gold" />}
                            <span className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                              {peer.name}
                              {isMe ? ' (You)' : ''}
                            </span>
                          </div>

                          <div className="mt-1.5 flex h-5 items-center justify-center gap-[3px]">
                            {isSpeaking ? (
                              [0.45, 0.9, 1, 0.7, 0.5].map((mul, idx) => (
                                <span
                                  key={idx}
                                  className="w-[3.5px] rounded-full bg-emerald-400 transition-all duration-100"
                                  style={{ height: `${Math.max(5, Math.round(amp * 18 * mul))}px` }}
                                />
                              ))
                            ) : (
                              <span className="text-xs font-medium text-white/60">
                                {peer.muted ? 'Mic muted' : peer.role}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className={`grid w-full gap-4 sm:gap-5 ${gridCols}`}>
                    {peers.map((peer) => {
                      const isMe = peer.peerId === myPeerId;
                      const amp = peer.muted ? 0 : volumeMap[peer.peerId] || 0;
                      const isSpeaking = amp > 0.12;
                      const isVip = peer.tier === 'aiub-vip';
                      const ring1Scale = 1 + amp * 0.24;
                      const ring2Scale = 1 + amp * 0.42;

                      return (
                        <div
                          key={peer.peerId}
                          className="relative flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.05] px-4 py-5 text-center backdrop-blur-md"
                        >
                          {peer.handRaised && (
                            <span className="absolute left-3 top-3 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-[#1A1002] shadow">
                              ✋ Raised
                            </span>
                          )}

                          <div className="relative flex h-24 w-24 items-center justify-center sm:h-28 sm:w-28">
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400/50 transition-transform duration-100"
                              style={{
                                transform: `scale(${ring2Scale})`,
                                opacity: isSpeaking ? Math.min(0.65, amp) : 0,
                              }}
                            />
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-300/80 transition-transform duration-100"
                              style={{
                                transform: `scale(${ring1Scale})`,
                                opacity: isSpeaking ? Math.min(0.95, amp + 0.2) : 0,
                              }}
                            />

                            <div
                              className={`relative flex h-20 w-20 items-center justify-center rounded-full text-3xl font-black shadow-2xl transition-all sm:h-24 sm:w-24 ${
                                isSpeaking
                                  ? 'ring-4 ring-emerald-400'
                                  : isVip
                                    ? 'ring-2 ring-gold/75'
                                    : 'ring-2 ring-white/20'
                              } ${
                                isVip
                                  ? 'bg-gradient-to-br from-gold-light via-gold to-amber-600 text-[#1A1002]'
                                  : 'bg-gradient-to-br from-cyan-400 via-blue-500 to-indigo-600 text-white'
                              }`}
                            >
                              {peer.name.slice(0, 1).toUpperCase()}

                              <span
                                className={`absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full ring-2 ring-[#050816] ${
                                  peer.muted
                                    ? 'bg-red-500 text-white'
                                    : 'bg-emerald-500 text-[#041812]'
                                }`}
                              >
                                {peer.muted ? (
                                  <MicOff className="h-3.5 w-3.5" />
                                ) : (
                                  <Mic className="h-3.5 w-3.5" />
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 flex max-w-full items-center gap-1">
                            {isVip && <Crown className="h-3.5 w-3.5 shrink-0 text-gold" />}
                            <span className="truncate text-sm font-extrabold text-white">
                              {peer.name}
                              {isMe ? ' (You)' : ''}
                            </span>
                          </div>

                          <div className="mt-1 flex h-4 items-center justify-center gap-[3px]">
                            {isSpeaking ? (
                              [0.45, 0.9, 1, 0.7, 0.5].map((mul, idx) => (
                                <span
                                  key={idx}
                                  className="w-[3px] rounded-full bg-emerald-400 transition-all duration-100"
                                  style={{ height: `${Math.max(4, Math.round(amp * 14 * mul))}px` }}
                                />
                              ))
                            ) : (
                              <span className="text-[11px] font-medium text-white/60">
                                {peer.muted ? 'Muted' : peer.role}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Sleek Invite Button only (no noisy Bangla sentence) */}
                {peers.length <= 1 && onSendChatNotice && (
                  <div className="mt-7 flex justify-center">
                    <button
                      type="button"
                      onClick={() => {
                        onSendChatNotice(
                          `📞 Ami Dhaka E-BBQ Live Voice Call-e achi! Shobai join dao + A–Z player game kheli! 🎙️🔥`
                        );
                        audioEngine.playChatPop();
                        onToast('Call invite sent to Live Chat! 📞');
                      }}
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-5 py-2.5 text-xs font-extrabold text-emerald-200 shadow-[0_8px_28px_rgba(16,185,129,0.22)] backdrop-blur-md transition hover:bg-emerald-500/25 active:scale-95"
                    >
                      <PhoneCall className="h-3.5 w-3.5" />
                      Invite friends in Chat
                    </button>
                  </div>
                )}
              </div>

              {/* Built-In In-Call Synced Adda Game Panel */}
              {showGameInCall && (
                <div className="guest-scroll mt-5 w-full shrink-0 lg:mt-0 lg:max-h-[calc(100vh-220px)] lg:w-[420px] lg:overflow-y-auto">
                  <LiveAddaGame
                    currentPass={currentPass}
                    guests={guests}
                    callPeers={peers}
                    compact
                    isActive={expanded && showGameInCall}
                    onRequirePass={onRequirePass}
                    onPostQuestionToChat={onSendChatNotice}
                    onToast={onToast}
                  />
                </div>
              )}
            </div>

            {/* Subtle Encryption Pill tucked right above the dock */}
            <div className="relative z-10 flex justify-center pb-2.5">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium text-white/45">
                <ShieldCheck className="h-3 w-3 text-emerald-400/75" />
                Encrypted HD 48kHz Opus • {noiseFilter ? 'Noise Filter ON' : 'Natural Audio'}
              </span>
            </div>

            {/* Luxury Frosted Messenger / Instagram Bottom Control Dock */}
            <div className="relative z-20 rounded-t-[30px] border-t border-white/12 bg-[#0B1022]/95 px-3 pb-6 pt-4 shadow-[0_-18px_50px_rgba(0,0,0,0.65)] backdrop-blur-2xl sm:px-6">
              {showReactBar && (
                <div className="mx-auto mb-3.5 flex w-fit items-center gap-1.5 rounded-full border border-white/15 bg-[#121A33] px-3 py-1.5 shadow-2xl">
                  {CALL_REACTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => sendCallReaction(emoji)}
                      className="flex h-10 w-10 items-center justify-center rounded-full text-2xl transition hover:scale-125 hover:bg-white/10 active:scale-95"
                      aria-label={`React ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* 6-Button Balanced Utility Row */}
              <div className="mx-auto grid max-w-[560px] grid-cols-6 gap-1.5 sm:flex sm:items-center sm:justify-center sm:gap-5">
                {/* 1. Mute / Unmute */}
                <button
                  type="button"
                  onClick={toggleMute}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 sm:h-14 sm:w-14 ${
                      listenOnly
                        ? 'bg-cyan-500/25 text-cyan-200 ring-1 ring-cyan-400/50'
                        : muted
                          ? 'bg-white text-[#0D1326]'
                          : 'bg-white/12 text-white hover:bg-white/22'
                    }`}
                  >
                    {listenOnly ? (
                      <Headphones className="h-5 w-5" />
                    ) : muted ? (
                      <MicOff className="h-5 w-5" />
                    ) : (
                      <Mic className="h-5 w-5" />
                    )}
                  </span>
                  <span className="text-[10px] font-bold text-white/75">
                    {listenOnly ? 'Listen' : muted ? 'Unmute' : 'Mute'}
                  </span>
                </button>

                {/* 2. Speaker / Deafen */}
                <button
                  type="button"
                  onClick={toggleSpeaker}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 sm:h-14 sm:w-14 ${
                      speakerMuted
                        ? 'bg-red-500/30 text-red-200 ring-1 ring-red-400/60'
                        : 'bg-white/12 text-white hover:bg-white/22'
                    }`}
                  >
                    {speakerMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                  </span>
                  <span className="text-[10px] font-bold text-white/75">
                    {speakerMuted ? 'Muted' : speakerBoost < 1 ? '65%' : 'Speaker'}
                  </span>
                </button>

                {/* 3. Crisp Voice Noise Filter */}
                <button
                  type="button"
                  onClick={() => void toggleNoiseFilter()}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 sm:h-14 sm:w-14 ${
                      noiseFilter
                        ? 'bg-emerald-500/25 text-emerald-200 ring-1 ring-emerald-400/50'
                        : 'bg-white/12 text-white/75 hover:bg-white/22'
                    }`}
                  >
                    <Sparkles className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] font-bold text-white/75">Crisp</span>
                </button>

                {/* 4. Raise Hand */}
                <button
                  type="button"
                  onClick={toggleHand}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 sm:h-14 sm:w-14 ${
                      handRaised
                        ? 'bg-amber-400 text-[#1A1002]'
                        : 'bg-white/12 text-white hover:bg-white/22'
                    }`}
                  >
                    <Hand className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] font-bold text-white/75">Hand</span>
                </button>

                {/* 5. React */}
                <button
                  type="button"
                  onClick={() => setShowReactBar((v) => !v)}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 sm:h-14 sm:w-14 ${
                      showReactBar
                        ? 'bg-pink-500 text-white'
                        : 'bg-white/12 text-white hover:bg-white/22'
                    }`}
                  >
                    <Smile className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] font-bold text-white/75">React</span>
                </button>

                {/* 6. Adda Game */}
                <button
                  type="button"
                  onClick={() => setShowGameInCall((v) => !v)}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full transition active:scale-90 sm:h-14 sm:w-14 ${
                      showGameInCall
                        ? 'bg-gold text-[#1A1002]'
                        : 'bg-white/12 text-white hover:bg-white/22'
                    }`}
                  >
                    <Trophy className="h-5 w-5" />
                  </span>
                  <span className="text-[10px] font-bold text-white/75">Game</span>
                </button>
              </div>

              {/* Signature Centered Messenger Crimson Red End Call Button */}
              <div className="mt-4 flex flex-col items-center gap-1">
                <button
                  type="button"
                  onClick={() => void leaveCall(false)}
                  aria-label="End Call"
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-[0_10px_28px_rgba(239,68,68,0.55)] transition hover:brightness-110 active:scale-90 sm:h-16 sm:w-16"
                >
                  <PhoneOff className="h-6 w-6" />
                </button>
                <span className="text-[10px] font-bold text-red-300/90">End Call</span>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }
);
