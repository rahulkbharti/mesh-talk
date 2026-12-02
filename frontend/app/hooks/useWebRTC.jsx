import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

export const STATUS = {
  OFFLINE: "offline", // not connected to the server (yet)
  IDLE: "idle",
  SEARCHING: "searching",
  CONNECTING: "connecting", // matched, setting up the peer-to-peer connection
  CONNECTED: "connected",
  PARTNER_LEFT: "partner-left",
  FAILED: "failed", // the peer-to-peer connection could not be established
  BANNED: "banned",
};

export const MAX_MESSAGE_LENGTH = 1000;

const FALLBACK_ICE_SERVERS = [
  { urls: ["stun:stun.l.google.com:19302", "stun:stun.cloudflare.com:3478"] },
];
const CONNECT_TIMEOUT_MS = 20_000;
const TYPING_SEND_INTERVAL_MS = 1_500;
const TYPING_DISPLAY_MS = 3_000;
const MESSAGE_SOUND = `${import.meta.env.BASE_URL}23.mp3`;

let messageSeq = 0;

/**
 * Matchmaking + WebRTC for one-to-one chats with strangers.
 *
 * Signaling goes through the server (`find`, `signal`, `leave`, ...); media and
 * chat messages go peer-to-peer (data channel), never through the server.
 *
 * @param {string} serverUrl  Socket.IO backend URL
 * @param {{username: string, interests: string[], chatType: "video"|"text"}} profile
 * @param {MediaStream|null} localStream  camera/mic stream (video mode only)
 */
const useWebRTC = (serverUrl, profile, localStream) => {
  const socketRef = useRef(null);
  const pcRef = useRef(null);
  const channelRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const connectTimerRef = useRef(null);
  const typingTimerRef = useRef(null);
  const lastTypingSentRef = useRef(0);
  const profileRef = useRef(profile);
  const streamRef = useRef(localStream);
  const remoteStreamRef = useRef(null);
  const localVideoEl = useRef(null);
  const remoteVideoEl = useRef(null);

  const [status, setStatus] = useState(STATUS.OFFLINE);
  const statusRef = useRef(STATUS.OFFLINE);
  const [serverError, setServerError] = useState(null); // null | "unreachable" | "too_many_connections"
  const [partner, setPartner] = useState(null); // { username, commonInterests }
  const [messages, setMessages] = useState([]);
  const [partnerTyping, setPartnerTyping] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState(0);
  const [bannedUntil, setBannedUntil] = useState(null);
  const [isVideo, setIsVideo] = useState(true);
  const [isAudio, setIsAudio] = useState(true);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    streamRef.current = localStream;
    if (localVideoEl.current) localVideoEl.current.srcObject = localStream ?? null;
    setIsVideo(true);
    setIsAudio(true);
  }, [localStream]);

  // Callback refs, so <video> elements that mount later still get their stream.
  const localVideoRef = useCallback((node) => {
    localVideoEl.current = node;
    if (node) {
      // Never play your own mic back to you (set directly: React's `muted`
      // prop has historically been unreliable).
      node.muted = true;
      node.defaultMuted = true;
      node.volume = 0;
      node.srcObject = streamRef.current ?? null;
    }
  }, []);
  const remoteVideoRef = useCallback((node) => {
    remoteVideoEl.current = node;
    if (node) node.srcObject = remoteStreamRef.current;
  }, []);

  const updateStatus = useCallback((next) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const addMessage = useCallback((from, text) => {
    messageSeq += 1;
    setMessages((prev) => [...prev, { id: messageSeq, from, text, timestamp: new Date() }]);
  }, []);

  const teardownPeer = useCallback(() => {
    clearTimeout(connectTimerRef.current);
    clearTimeout(typingTimerRef.current);

    const channel = channelRef.current;
    channelRef.current = null;
    if (channel) {
      channel.onopen = channel.onmessage = channel.onclose = null;
      try {
        channel.close();
      } catch {
        /* already closed */
      }
    }

    const pc = pcRef.current;
    pcRef.current = null;
    if (pc) {
      pc.onicecandidate = pc.ontrack = pc.onconnectionstatechange = pc.ondatachannel = null;
      try {
        pc.close();
      } catch {
        /* already closed */
      }
    }

    pendingCandidatesRef.current = [];
    remoteStreamRef.current = null;
    if (remoteVideoEl.current) remoteVideoEl.current.srcObject = null;
    setPartnerTyping(false);
  }, []);

  /** Gives up on the current peer connection (ICE failure, timeout, bad SDP). */
  const failConnection = useCallback(() => {
    if (!pcRef.current) return;
    const wasConnected = statusRef.current === STATUS.CONNECTED;
    socketRef.current?.emit("leave");
    teardownPeer();
    if (wasConnected) {
      addMessage("system", "Connection lost.");
      updateStatus(STATUS.PARTNER_LEFT);
    } else {
      updateStatus(STATUS.FAILED);
    }
  }, [addMessage, teardownPeer, updateStatus]);

  const setupChannel = useCallback(
    (channel) => {
      channelRef.current = channel;
      channel.onopen = () => {
        if (channelRef.current !== channel) return;
        clearTimeout(connectTimerRef.current);
        updateStatus(STATUS.CONNECTED);
        navigator.vibrate?.([50, 50, 150]);
      };
      channel.onmessage = (event) => {
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }
        if (msg?.type === "typing") {
          setPartnerTyping(true);
          clearTimeout(typingTimerRef.current);
          typingTimerRef.current = setTimeout(() => setPartnerTyping(false), TYPING_DISPLAY_MS);
        } else if (msg?.type === "message" && typeof msg.text === "string") {
          const text = msg.text.trim().slice(0, MAX_MESSAGE_LENGTH);
          if (!text) return;
          clearTimeout(typingTimerRef.current);
          setPartnerTyping(false);
          addMessage("peer", text);
          new Audio(MESSAGE_SOUND).play().catch(() => {});
        }
      };
    },
    [addMessage, updateStatus],
  );

  const createPeer = useCallback(
    (role, iceServers) => {
      const pc = new RTCPeerConnection({
        iceServers: iceServers?.length ? iceServers : FALLBACK_ICE_SERVERS,
      });
      pcRef.current = pc;

      const stream = profileRef.current?.chatType === "video" ? streamRef.current : null;
      stream?.getTracks().forEach((track) => pc.addTrack(track, stream));

      pc.onicecandidate = ({ candidate }) => {
        if (candidate) socketRef.current?.emit("signal", { type: "candidate", data: candidate.toJSON() });
      };
      pc.ontrack = ({ streams }) => {
        const [remote] = streams;
        remoteStreamRef.current = remote ?? null;
        if (remoteVideoEl.current) remoteVideoEl.current.srcObject = remoteStreamRef.current;
      };
      pc.onconnectionstatechange = () => {
        if (pcRef.current === pc && pc.connectionState === "failed") failConnection();
      };

      if (role === "caller") {
        setupChannel(pc.createDataChannel("chat"));
        pc.createOffer()
          .then((offer) => pc.setLocalDescription(offer))
          .then(() => {
            if (pcRef.current === pc) {
              socketRef.current?.emit("signal", { type: "offer", data: pc.localDescription.toJSON() });
            }
          })
          .catch((err) => {
            console.warn("[rtc] offer failed:", err);
            if (pcRef.current === pc) failConnection();
          });
      } else {
        pc.ondatachannel = ({ channel }) => setupChannel(channel);
      }

      connectTimerRef.current = setTimeout(() => {
        if (pcRef.current === pc && statusRef.current !== STATUS.CONNECTED) failConnection();
      }, CONNECT_TIMEOUT_MS);
    },
    [failConnection, setupChannel],
  );

  const flushCandidates = useCallback(async (pc) => {
    const queued = pendingCandidatesRef.current;
    pendingCandidatesRef.current = [];
    for (const candidate of queued) {
      await pc.addIceCandidate(candidate).catch((err) => console.warn("[rtc] candidate:", err));
    }
  }, []);

  const handleSignal = useCallback(
    async ({ type, data } = {}) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        if (type === "offer") {
          await pc.setRemoteDescription(data);
          await flushCandidates(pc);
          await pc.setLocalDescription(await pc.createAnswer());
          if (pcRef.current === pc) {
            socketRef.current?.emit("signal", { type: "answer", data: pc.localDescription.toJSON() });
          }
        } else if (type === "answer") {
          if (pc.signalingState !== "have-local-offer") return;
          await pc.setRemoteDescription(data);
          await flushCandidates(pc);
        } else if (type === "candidate") {
          // Candidates can arrive before the offer/answer has been applied.
          if (pc.remoteDescription) await pc.addIceCandidate(data);
          else pendingCandidatesRef.current.push(data);
        }
      } catch (err) {
        console.warn(`[rtc] ${type} failed:`, err);
        if (type !== "candidate" && pcRef.current === pc) failConnection();
      }
    },
    [failConnection, flushCandidates],
  );

  // ------------------------------------------------------------------ socket
  useEffect(() => {
    if (!serverUrl) {
      setServerError("unreachable");
      return undefined;
    }
    const socket = io(serverUrl, { reconnectionDelayMax: 10_000 });
    socketRef.current = socket;

    socket.on("connect", () => {
      setServerError(null);
      if (statusRef.current === STATUS.OFFLINE) updateStatus(STATUS.IDLE);
    });
    socket.on("disconnect", () => {
      if (statusRef.current === STATUS.BANNED) return;
      if (pcRef.current) addMessage("system", "Lost connection to the server.");
      teardownPeer();
      updateStatus(STATUS.OFFLINE);
    });
    socket.on("connect_error", (err) => {
      if (err?.message === "banned") {
        setBannedUntil(err.data?.until ?? null);
        updateStatus(STATUS.BANNED);
        socket.disconnect();
        return;
      }
      setServerError(err?.message === "too_many_connections" ? "too_many_connections" : "unreachable");
      updateStatus(STATUS.OFFLINE);
    });
    socket.on("stats", (stats) => setOnlineUsers(Number(stats?.online) || 0));
    socket.on("matched", ({ role, partner: info, commonInterests, iceServers } = {}) => {
      teardownPeer();
      setMessages([]);
      setPartner({
        username: info?.username || "Stranger",
        commonInterests: Array.isArray(commonInterests) ? commonInterests : [],
      });
      updateStatus(STATUS.CONNECTING);
      createPeer(role, iceServers);
    });
    socket.on("signal", handleSignal);
    socket.on("partner-left", () => {
      const s = statusRef.current;
      if (s !== STATUS.CONNECTING && s !== STATUS.CONNECTED) return;
      teardownPeer();
      addMessage("system", "Stranger has left the chat.");
      updateStatus(STATUS.PARTNER_LEFT);
    });
    socket.on("banned", ({ until } = {}) => {
      teardownPeer();
      setBannedUntil(until ?? null);
      updateStatus(STATUS.BANNED);
    });
    socket.on("rate-limited", ({ event } = {}) => console.warn("[socket] rate limited:", event));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      teardownPeer();
    };
  }, [serverUrl, addMessage, createPeer, handleSignal, teardownPeer, updateStatus]);

  // ------------------------------------------------------------------ actions
  /** Find someone (also used for "next": the server ends any current chat). */
  const start = useCallback(() => {
    const socket = socketRef.current;
    if (!socket?.connected || statusRef.current === STATUS.BANNED) return;
    teardownPeer();
    setMessages([]);
    setPartner(null);
    socket.emit("find", profileRef.current);
    updateStatus(STATUS.SEARCHING);
  }, [teardownPeer, updateStatus]);

  const stop = useCallback(() => {
    socketRef.current?.emit("cancel");
    teardownPeer();
    updateStatus(STATUS.IDLE);
  }, [teardownPeer, updateStatus]);

  const leave = useCallback(() => {
    socketRef.current?.emit("leave");
    teardownPeer();
    addMessage("system", "You left the chat.");
    updateStatus(STATUS.IDLE);
  }, [addMessage, teardownPeer, updateStatus]);

  const report = useCallback(
    (reason) => {
      socketRef.current?.emit("report", { reason });
      teardownPeer();
      addMessage("system", "Thanks for reporting. You won't be matched with this person again.");
      updateStatus(STATUS.IDLE);
    },
    [addMessage, teardownPeer, updateStatus],
  );

  const sendMessage = useCallback(
    (text) => {
      const channel = channelRef.current;
      const clean = String(text ?? "").trim().slice(0, MAX_MESSAGE_LENGTH);
      if (!clean || channel?.readyState !== "open") return false;
      channel.send(JSON.stringify({ type: "message", text: clean }));
      lastTypingSentRef.current = 0;
      addMessage("me", clean);
      return true;
    },
    [addMessage],
  );

  const notifyTyping = useCallback(() => {
    const channel = channelRef.current;
    const now = Date.now();
    if (channel?.readyState !== "open" || now - lastTypingSentRef.current < TYPING_SEND_INTERVAL_MS) return;
    lastTypingSentRef.current = now;
    channel.send(JSON.stringify({ type: "typing" }));
  }, []);

  const toggleVideo = useCallback(() => {
    const next = !isVideo;
    streamRef.current?.getVideoTracks().forEach((t) => (t.enabled = next));
    setIsVideo(next);
  }, [isVideo]);

  const toggleAudio = useCallback(() => {
    const next = !isAudio;
    streamRef.current?.getAudioTracks().forEach((t) => (t.enabled = next));
    setIsAudio(next);
  }, [isAudio]);

  return {
    localVideoRef,
    remoteVideoRef,
    status,
    serverError,
    partner,
    messages,
    partnerTyping,
    onlineUsers,
    bannedUntil,
    start,
    next: start,
    stop,
    leave,
    report,
    sendMessage,
    notifyTyping,
    toggleVideo,
    toggleAudio,
    isVideo,
    isAudio,
  };
};

export default useWebRTC;
