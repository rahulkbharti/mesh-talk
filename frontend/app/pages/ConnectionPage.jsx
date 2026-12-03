import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Badge, Box, Button, IconButton, Typography, useMediaQuery } from "@mui/material";
import InterestsOutlinedIcon from "@mui/icons-material/InterestsOutlined";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import useWebRTC, { STATUS } from "../hooks/useWebRTC";
import useMediaDevice from "../hooks/useMediaDevice";
import useOtherTabs from "../hooks/useOtherTabs";
import { setChatType } from "../modules/intrest/intrestSlice";
import Brand from "../components/Brand";
import OnlinePill from "../components/OnlinePill";
import Stage from "../components/chat/Stage";
import ControlDock from "../components/chat/ControlDock";
import { MessageInput, MessageList } from "../components/chat/Messages";
import { NameAvatar } from "../components/chat/parts";
import { AgeGateDialog, InterestsDialog, ReportDialog } from "../components/ChatDialogs";
import theme, { tokens } from "../utils/theme";
import { readJSON, writeJSON } from "../utils/storage";

const SOCKET_SERVER = import.meta.env.VITE_BACKEND;
const AGE_KEY = "meshtalk.ageConfirmed";

const MEDIA_ERRORS = {
  denied: "Camera or mic is blocked. Allow it in your browser's site settings, or use text chat.",
  "not-found": "No camera or microphone found. Connect one, or use text chat.",
  "in-use": "Your camera is busy in another app. Close it and retry, or use text chat.",
  insecure: "Video needs a secure (https) connection. Use text chat, or open the https site.",
  unknown: "We couldn't start your camera. Retry, or use text chat.",
};

function useSearchTimer(status) {
  const [startedAt, setStartedAt] = useState(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setStartedAt(status === STATUS.SEARCHING ? Date.now() : null);
  }, [status]);
  useEffect(() => {
    if (!startedAt) return undefined;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [startedAt]);
  return startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;
}

const ConnectionPage = () => {
  const isDesktop = useMediaQuery(theme.breakpoints.up("md"));
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const profile = useSelector((state) => state.userData);
  const isVideoMode = profile.chatType === "video";

  const [ageConfirmed, setAgeConfirmed] = useState(() => readJSON(AGE_KEY, false) === true);
  const [draft, setDraft] = useState("");
  const [interestsOpen, setInterestsOpen] = useState(false);
  const interestsAtOpenRef = useRef(null);
  const [reportOpen, setReportOpen] = useState(false);

  const media = useMediaDevice(isVideoMode && ageConfirmed);
  const otherTabs = useOtherTabs();
  const rtc = useWebRTC(SOCKET_SERVER, profile, isVideoMode ? media.stream : null);
  const { status, partner, messages, partnerTyping, start, next, sendMessage, notifyTyping } = rtc;
  const elapsed = useSearchTimer(status);

  const inChat = status === STATUS.CONNECTING || status === STATUS.CONNECTED;
  const canChangeMode = !inChat && status !== STATUS.SEARCHING;
  const hasStream = Boolean(media.stream);
  const mediaReady = !isVideoMode || hasStream;
  const canStart = ageConfirmed && mediaReady && ![STATUS.OFFLINE, STATUS.BANNED].includes(status);
  const startLabel =
    status === STATUS.OFFLINE
      ? "Connecting…"
      : isVideoMode && media.loading
        ? "Starting camera…"
        : status === STATUS.PARTNER_LEFT || status === STATUS.FAILED
          ? "Find someone new"
          : "Start";

  // Esc = next person (the classic shortcut).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && inChat && !reportOpen && !interestsOpen) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inChat, next, reportOpen, interestsOpen]);

  const send = useCallback(
    (text) => {
      if (sendMessage(text)) setDraft("");
    },
    [sendMessage],
  );

  // The server matches on the interests sent when the search started, so if they
  // changed while searching, search again once the dialog closes.
  const interestsKey = JSON.stringify(profile.interests);
  const openInterests = () => {
    interestsAtOpenRef.current = interestsKey;
    setInterestsOpen(true);
  };
  useEffect(() => {
    if (interestsOpen || interestsAtOpenRef.current === null) return;
    const changed = interestsKey !== interestsAtOpenRef.current;
    interestsAtOpenRef.current = null;
    if (changed && status === STATUS.SEARCHING) start();
  }, [interestsOpen, interestsKey, status, start]);

  const onDraftChange = (value) => {
    setDraft(value);
    notifyTyping();
  };

  const acceptAge = () => {
    writeJSON(AGE_KEY, true);
    setAgeConfirmed(true);
  };

  const mobileTextChat = !isDesktop && !isVideoMode && inChat;
  const mobileVideoOverlay = !isDesktop && isVideoMode && inChat;

  const messageListProps = { messages, partner, partnerTyping, status, onSend: send };

  return (
    <Box
      sx={{
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.default",
        overflow: "hidden",
      }}
    >
      {/* Top bar */}
      <Box
        component="header"
        sx={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: { xs: 2, md: 3 },
          height: { xs: 60, md: 68 },
        }}
      >
        <Brand size={32} />
        <Box sx={{ flex: 1 }} />
        <OnlinePill count={status === STATUS.OFFLINE ? null : rtc.onlineUsers} compact={!isDesktop} />
        {isDesktop ? (
          <Button variant="outlined" startIcon={<InterestsOutlinedIcon />} onClick={openInterests}>
            Interests{profile.interests.length ? ` · ${profile.interests.length}` : ""}
          </Button>
        ) : (
          <IconButton aria-label="Interests" onClick={openInterests} sx={{ border: `1px solid ${tokens.border}` }}>
            <Badge badgeContent={profile.interests.length} color="primary">
              <InterestsOutlinedIcon />
            </Badge>
          </IconButton>
        )}
      </Box>

      {/* Body */}
      <Box sx={{ flex: 1, minHeight: 0, display: "flex", gap: 2, px: { xs: 1.5, md: 3 }, pb: { xs: 1.5, md: 3 } }}>
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: { xs: 1.5, md: 2 } }}>
          {isVideoMode && media.error && (
            <Alert
              severity="warning"
              sx={{ flexShrink: 0 }}
              action={
                <Box sx={{ display: "flex", gap: 0.5 }}>
                  <Button color="inherit" size="small" onClick={media.retry} sx={{ minHeight: 30 }}>
                    Retry
                  </Button>
                  <Button color="inherit" size="small" onClick={() => dispatch(setChatType("text"))} sx={{ minHeight: 30 }}>
                    Text chat
                  </Button>
                </Box>
              }
            >
              {MEDIA_ERRORS[media.error]}
            </Alert>
          )}

          {isVideoMode && otherTabs > 0 && (
            <Alert severity="warning" sx={{ flexShrink: 0 }}>
              MeshTalk is open in another tab on this device. Two tabs on one device hear each other and
              cause loud echo. Close the other tab, or test from a second device in another room (or with
              headphones).
            </Alert>
          )}
          {isVideoMode && media.stream && !media.echoCancellation && (
            <Alert severity="info" sx={{ flexShrink: 0 }}>
              Your browser couldn&apos;t turn on echo cancellation. Use headphones so the other person
              doesn&apos;t hear an echo.
            </Alert>
          )}

          <Stage
            sx={mobileTextChat ? { flexShrink: 0 } : { flex: 1, minHeight: 0 }}
            compact={mobileTextChat}
            isVideoMode={isVideoMode}
            isMobile={!isDesktop}
            status={status}
            serverError={rtc.serverError}
            partner={partner}
            profile={profile}
            hasStream={hasStream}
            isVideo={rtc.isVideo}
            localVideoRef={rtc.localVideoRef}
            remoteVideoRef={rtc.remoteVideoRef}
            bannedUntil={rtc.bannedUntil}
            elapsed={elapsed}
            canChangeMode={canChangeMode}
            onModeChange={(mode) => dispatch(setChatType(mode))}
            onEditInterests={openInterests}
            overlayChat={mobileVideoOverlay ? <MessageList variant="overlay" {...messageListProps} sx={{ flex: "1 1 auto" }} /> : null}
          />

          {mobileTextChat && <MessageList {...messageListProps} sx={{ flex: 1, minHeight: 0, px: 0.5 }} />}

          <ControlDock
            sx={{ flexShrink: 0 }}
            status={status}
            isVideoMode={isVideoMode}
            hasStream={hasStream}
            isVideo={rtc.isVideo}
            isAudio={rtc.isAudio}
            toggleVideo={rtc.toggleVideo}
            toggleAudio={rtc.toggleAudio}
            onStart={rtc.start}
            onStop={rtc.stop}
            onNext={next}
            onLeave={rtc.leave}
            onReport={() => setReportOpen(true)}
            canStart={canStart}
            startLabel={startLabel}
          />

          {!isDesktop && inChat && (
            <MessageInput value={draft} onChange={onDraftChange} onSubmit={() => send(draft)} disabled={status !== STATUS.CONNECTED} sx={{ flexShrink: 0 }} />
          )}
        </Box>

        {/* Desktop chat panel */}
        {isDesktop && (
          <Box
            component="aside"
            sx={{
              width: { md: 340, lg: 380 },
              flexShrink: 0,
              display: "flex",
              flexDirection: "column",
              borderRadius: 6,
              bgcolor: tokens.surface,
              border: `1px solid ${tokens.border}`,
              overflow: "hidden",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 2.5, py: 2, borderBottom: `1px solid ${tokens.border}` }}>
              {inChat && partner ? (
                <>
                  <NameAvatar name={partner.username} size={36} />
                  <Box sx={{ minWidth: 0 }}>
                    <Typography sx={{ fontWeight: 700 }} noWrap>
                      {partner.username}
                    </Typography>
                    <Typography variant="caption" sx={{ color: status === STATUS.CONNECTED ? tokens.green : "text.secondary", fontWeight: 700 }}>
                      {status === STATUS.CONNECTED ? "● Connected" : "Connecting…"}
                    </Typography>
                  </Box>
                </>
              ) : (
                <Typography sx={{ fontWeight: 700 }}>Chat</Typography>
              )}
            </Box>
            <MessageList {...messageListProps} sx={{ flex: 1, minHeight: 0 }} />
            <Box sx={{ p: 2, borderTop: `1px solid ${tokens.border}` }}>
              <MessageInput value={draft} onChange={onDraftChange} onSubmit={() => send(draft)} disabled={status !== STATUS.CONNECTED} />
            </Box>
          </Box>
        )}
      </Box>

      <InterestsDialog open={interestsOpen} onClose={() => setInterestsOpen(false)} />
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} onSubmit={rtc.report} />
      <AgeGateDialog open={!ageConfirmed} onAccept={acceptAge} onDecline={() => navigate("/")} />
    </Box>
  );
};

export default ConnectionPage;
