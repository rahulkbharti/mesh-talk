import { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  AppBar,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  CssBaseline,
  Fade,
  IconButton,
  Paper,
  TextField,
  ThemeProvider,
  ToggleButton,
  ToggleButtonGroup,
  Toolbar,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import SendIcon from "@mui/icons-material/Send";
import InterestsIcon from "@mui/icons-material/Interests";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import ChatIcon from "@mui/icons-material/Chat";
import PersonAddAltIcon from "@mui/icons-material/PersonAddAlt";
import PersonOffIcon from "@mui/icons-material/PersonOff";
import FavoriteIcon from "@mui/icons-material/Favorite";
import HomeIcon from "@mui/icons-material/Home";
import FlagIcon from "@mui/icons-material/Flag";
import StopIcon from "@mui/icons-material/Stop";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import useWebRTC, { MAX_MESSAGE_LENGTH, STATUS } from "../hooks/useWebRTC";
import useMediaDevice from "../hooks/useMediaDevice";
import { setChatType } from "../modules/intrest/intrestSlice";
import FloatingHearts from "../components/FloatingHearts";
import PulseHeart from "../components/PulseHeart";
import { AgeGateDialog, InterestsDialog, ReportDialog } from "../components/ChatDialogs";
import darkPinkLoveTheme from "../utils/theme";
import { readJSON, writeJSON } from "../utils/storage";

const SOCKET_SERVER = import.meta.env.VITE_BACKEND;
const AGE_KEY = "meshtalk.ageConfirmed";

const MEDIA_ERRORS = {
  denied: "Camera/microphone access is blocked. Allow it in your browser's site settings, or switch to text chat.",
  "not-found": "No camera or microphone was found. Connect one, or switch to text chat.",
  "in-use": "Your camera is being used by another app. Close it and retry, or switch to text chat.",
  insecure: "Video needs a secure (https) connection. Switch to text chat or open the https version of this site.",
  unknown: "We couldn't start your camera. Retry, or switch to text chat.",
};

function headline(status, serverError) {
  switch (status) {
    case STATUS.OFFLINE:
      return serverError === "too_many_connections"
        ? ["Too many connections from your network", "Close other MeshTalk tabs and try again."]
        : serverError
          ? ["Waking up the server…", "This can take up to a minute on the first visit. We'll keep trying."]
          : ["Connecting to the server…", "Hang tight."];
    case STATUS.IDLE:
      return ["Ready to meet someone new?", "Add a few interests for better matches, then hit Start ✨"];
    case STATUS.SEARCHING:
      return ["Looking for someone…", "Matching on shared interests first, then anyone who's around."];
    case STATUS.CONNECTING:
      return ["Found someone! Connecting…", "Setting up a private peer-to-peer connection."];
    case STATUS.CONNECTED:
      return ["You're connected 🎉", "Say hi and see where the conversation goes 👋"];
    case STATUS.PARTNER_LEFT:
      return ["Your match has left 😔", "Ready for the next one? 🔁"];
    case STATUS.FAILED:
      return [
        "Couldn't connect to this person",
        "Their network blocked a direct connection. Try someone else.",
      ];
    case STATUS.BANNED:
      return ["You've been temporarily banned", "Several people reported you. Please review the Community Guidelines."];
    default:
      return ["", ""];
  }
}

const roundButtonSx = (on) => ({
  bgcolor: on ? "primary.main" : "background.default",
  color: on ? "white" : "text.secondary",
  width: { xs: 44, sm: 50 },
  height: { xs: 44, sm: 50 },
  "&:hover": { bgcolor: on ? "primary.dark" : "action.hover" },
});

const pillSx = { textTransform: "none", borderRadius: 3, px: { xs: 2, sm: 3 }, fontWeight: 600 };

const ConnectionPage = () => {
  const isMobile = useMediaQuery(darkPinkLoveTheme.breakpoints.down("sm"));
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const profile = useSelector((state) => state.userData);
  const isVideoMode = profile.chatType === "video";

  const [ageConfirmed, setAgeConfirmed] = useState(() => readJSON(AGE_KEY, false) === true);
  const [draft, setDraft] = useState("");
  const [interestsOpen, setInterestsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const chatContainerRef = useRef(null);

  const media = useMediaDevice(isVideoMode && ageConfirmed);
  const {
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
    next,
    stop,
    leave,
    report,
    sendMessage,
    notifyTyping,
    toggleAudio,
    toggleVideo,
    isAudio,
    isVideo,
  } = useWebRTC(SOCKET_SERVER, profile, isVideoMode ? media.stream : null);

  const inChat = status === STATUS.CONNECTING || status === STATUS.CONNECTED;
  const canChangeMode = !inChat && status !== STATUS.SEARCHING;
  const mediaReady = !isVideoMode || Boolean(media.stream);
  const canStart = ageConfirmed && mediaReady && ![STATUS.OFFLINE, STATUS.BANNED].includes(status);

  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [messages, partnerTyping]);

  // Esc = next person (the classic shortcut).
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && inChat && !reportOpen && !interestsOpen) next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inChat, next, reportOpen, interestsOpen]);

  const handleSend = useCallback(() => {
    if (sendMessage(draft)) setDraft("");
  }, [draft, sendMessage]);

  const acceptAge = () => {
    writeJSON(AGE_KEY, true);
    setAgeConfirmed(true);
  };

  const [title, subtitle] = headline(status, serverError);
  const showOverlay = !(isVideoMode && status === STATUS.CONNECTED);
  const panelHeight = isMobile ? "auto" : "calc(100vh - 100px)";

  return (
    <ThemeProvider theme={darkPinkLoveTheme}>
      <CssBaseline />
      <FloatingHearts />
      <Box
        sx={{
          minHeight: "100vh",
          bgcolor: "background.default",
          display: "flex",
          flexDirection: "column",
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Header */}
        <AppBar position="static" color="transparent" elevation={0} sx={{ pt: 2, px: { xs: 2, md: 4 } }}>
          <Container maxWidth="lg" disableGutters>
            <Toolbar sx={{ p: "0 !important", justifyContent: "space-between" }}>
              <Link to="/" style={{ textDecoration: "none" }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                  <Avatar sx={{ width: 40, height: 40, bgcolor: "primary.main", color: "white" }}>
                    <FavoriteIcon />
                  </Avatar>
                  <Typography variant="h6" noWrap sx={{ fontWeight: 700, color: "primary.main" }}>
                    MeshTalk
                  </Typography>
                </Box>
              </Link>
              <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Chip
                  icon={<FavoriteIcon fontSize="small" sx={{ color: "primary.main" }} />}
                  label={status === STATUS.OFFLINE ? "Connecting…" : `${onlineUsers.toLocaleString()} online`}
                  sx={{
                    bgcolor: "rgba(233, 30, 99, 0.1)",
                    color: "primary.main",
                    border: "1px solid",
                    borderColor: "primary.main",
                    fontWeight: 500,
                  }}
                />
                <Tooltip title="Back to Home">
                  <IconButton component={Link} to="/" sx={{ color: "primary.main" }} aria-label="Back to home">
                    <HomeIcon />
                  </IconButton>
                </Tooltip>
              </Box>
            </Toolbar>
          </Container>
        </AppBar>

        <Container
          maxWidth="lg"
          sx={{ flex: 1, py: 3, display: "flex", flexDirection: isMobile ? "column" : "row", gap: 3 }}
        >
          {/* Stage + controls */}
          <Box sx={{ flex: 2, display: "flex", flexDirection: "column", gap: 2, height: panelHeight }}>
            {isVideoMode && media.error && (
              <Alert
                severity="warning"
                action={
                  <Box sx={{ display: "flex", gap: 1 }}>
                    <Button color="inherit" size="small" onClick={media.retry}>
                      Retry
                    </Button>
                    <Button color="inherit" size="small" onClick={() => dispatch(setChatType("text"))}>
                      Text chat
                    </Button>
                  </Box>
                }
              >
                {MEDIA_ERRORS[media.error]}
              </Alert>
            )}

            <Paper
              elevation={6}
              sx={{
                flex: 1,
                borderRadius: 4,
                position: "relative",
                overflow: "hidden",
                minHeight: isMobile ? (isVideoMode ? 320 : 220) : 400,
                border: status === STATUS.CONNECTED ? "3px solid" : "1px solid",
                borderColor: status === STATUS.CONNECTED ? "primary.main" : "divider",
                boxShadow:
                  status === STATUS.CONNECTED
                    ? "0 8px 32px rgba(233, 30, 99, 0.3)"
                    : "0 4px 16px rgba(0, 0, 0, 0.2)",
                transition: "all 0.3s ease",
              }}
            >
              {isVideoMode && (
                <>
                  <Box
                    component="video"
                    ref={remoteVideoRef}
                    autoPlay
                    playsInline
                    sx={{
                      position: "absolute",
                      inset: 0,
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      bgcolor: "background.default",
                      visibility: status === STATUS.CONNECTED ? "visible" : "hidden",
                    }}
                  />
                  <Box
                    sx={{
                      position: "absolute",
                      bottom: 16,
                      right: 16,
                      width: isMobile ? 100 : 200,
                      height: isMobile ? 75 : 150,
                      borderRadius: 2,
                      overflow: "hidden",
                      border: "3px solid",
                      borderColor: "secondary.main",
                      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.4)",
                      bgcolor: "background.paper",
                      zIndex: 10,
                    }}
                  >
                    <Box
                      component="video"
                      ref={localVideoRef}
                      autoPlay
                      playsInline
                      muted
                      sx={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }}
                    />
                  </Box>
                </>
              )}

              {showOverlay && (
                <Box
                  sx={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                    p: 3,
                    // Keep the text clear of the self-view thumbnail on phones.
                    pb: isMobile && isVideoMode ? 12 : 3,
                    textAlign: "center",
                  }}
                  role="status"
                  aria-live="polite"
                >
                  <PulseHeart
                    size={isMobile ? 110 : 170}
                    active={status === STATUS.SEARCHING || status === STATUS.CONNECTING}
                  />
                  <Typography variant="h6">{title}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {subtitle}
                  </Typography>
                  {status === STATUS.SEARCHING && profile.interests.length > 0 && (
                    <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", justifyContent: "center", mt: 1 }}>
                      {profile.interests.map((i) => (
                        <Chip key={i} label={i} size="small" color="secondary" variant="outlined" />
                      ))}
                    </Box>
                  )}
                  {status === STATUS.BANNED && bannedUntil && (
                    <Typography variant="body2" color="text.secondary">
                      You can try again after {new Date(bannedUntil).toLocaleString()}.
                    </Typography>
                  )}
                  {!isVideoMode && status === STATUS.CONNECTED && partner && (
                    <Typography variant="body2" color="primary.main">
                      Chatting with {partner.username} by text 💬
                    </Typography>
                  )}
                </Box>
              )}
            </Paper>

            {/* Controls */}
            <Paper
              elevation={3}
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
                p: 2,
                borderRadius: 3,
              }}
            >
              <ToggleButtonGroup
                size="small"
                exclusive
                value={profile.chatType}
                disabled={!canChangeMode}
                onChange={(_e, value) => value && dispatch(setChatType(value))}
                aria-label="Chat mode"
              >
                <ToggleButton value="video" aria-label="Video chat">
                  <VideocamIcon fontSize="small" sx={{ mr: 0.5 }} /> Video
                </ToggleButton>
                <ToggleButton value="text" aria-label="Text chat">
                  <ChatIcon fontSize="small" sx={{ mr: 0.5 }} /> Text
                </ToggleButton>
              </ToggleButtonGroup>

              {isVideoMode && media.stream && (
                <>
                  <Tooltip title={isVideo ? "Turn off camera" : "Turn on camera"}>
                    <IconButton onClick={toggleVideo} sx={roundButtonSx(isVideo)} aria-label="Toggle camera">
                      {isVideo ? <VideocamIcon /> : <VideocamOffIcon />}
                    </IconButton>
                  </Tooltip>
                  <Tooltip title={isAudio ? "Mute microphone" : "Unmute microphone"}>
                    <IconButton onClick={toggleAudio} sx={roundButtonSx(isAudio)} aria-label="Toggle microphone">
                      {isAudio ? <MicIcon /> : <MicOffIcon />}
                    </IconButton>
                  </Tooltip>
                </>
              )}

              <Button
                variant="contained"
                color="secondary"
                startIcon={<InterestsIcon />}
                onClick={() => setInterestsOpen(true)}
                sx={pillSx}
              >
                {isMobile ? "Interests" : `My Interests${profile.interests.length ? ` (${profile.interests.length})` : ""}`}
              </Button>

              {inChat && (
                <>
                  <Tooltip title="Next person (Esc)">
                    <Button variant="outlined" color="secondary" startIcon={<SkipNextIcon />} onClick={next} sx={pillSx}>
                      {isMobile ? "Next" : "Next Person"}
                    </Button>
                  </Tooltip>
                  <Button variant="outlined" color="error" startIcon={<PersonOffIcon />} onClick={leave} sx={pillSx}>
                    {isMobile ? "End" : "Disconnect"}
                  </Button>
                  <Tooltip title="Report">
                    <IconButton color="error" onClick={() => setReportOpen(true)} aria-label="Report this person">
                      <FlagIcon />
                    </IconButton>
                  </Tooltip>
                </>
              )}

              {status === STATUS.SEARCHING && (
                <Button
                  variant="contained"
                  startIcon={<CircularProgress size={16} sx={{ color: "white" }} />}
                  endIcon={<StopIcon />}
                  onClick={stop}
                  sx={pillSx}
                >
                  Stop
                </Button>
              )}

              {!inChat && status !== STATUS.SEARCHING && (
                <Button
                  variant="contained"
                  startIcon={media.loading && isVideoMode ? <CircularProgress size={16} /> : <PersonAddAltIcon />}
                  onClick={start}
                  disabled={!canStart}
                  sx={pillSx}
                >
                  {status === STATUS.PARTNER_LEFT || status === STATUS.FAILED ? "Find someone new" : "Start"}
                </Button>
              )}
            </Paper>
          </Box>

          {/* Partner info + chat */}
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              gap: 2,
              minWidth: isMobile ? "100%" : 300,
              height: isMobile ? 460 : panelHeight,
            }}
          >
            {inChat && partner && (
              <Fade in timeout={500}>
                <Paper
                  sx={{
                    p: 2,
                    borderRadius: 3,
                    border: "2px solid",
                    borderColor: "primary.main",
                    boxShadow: "0 4px 16px rgba(233, 30, 99, 0.2)",
                  }}
                >
                  <Typography variant="body2" color="text.secondary">
                    You&apos;re talking to
                  </Typography>
                  <Typography variant="h6" sx={{ fontWeight: 600, color: "primary.main" }}>
                    {partner.username}
                  </Typography>
                  <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1, alignItems: "center" }}>
                    {partner.commonInterests.length > 0 ? (
                      <>
                        <Typography variant="body2" color="text.secondary">
                          You both like:
                        </Typography>
                        {partner.commonInterests.map((interest) => (
                          <Chip key={interest} label={interest} size="small" color="primary" />
                        ))}
                      </>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        Random match. Find out what you have in common!
                      </Typography>
                    )}
                  </Box>
                </Paper>
              </Fade>
            )}

            <Paper
              elevation={4}
              sx={{
                flex: 1,
                minHeight: 0,
                borderRadius: 3,
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                border: "1px solid",
                borderColor: "divider",
              }}
            >
              <Box
                sx={{
                  p: 2,
                  borderBottom: "2px solid",
                  borderColor: "divider",
                  display: "flex",
                  alignItems: "center",
                  bgcolor: "rgba(233, 30, 99, 0.05)",
                }}
              >
                <ChatIcon color="primary" sx={{ mr: 1 }} />
                <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                  Chat
                </Typography>
                <Chip
                  label={status.replace("-", " ")}
                  size="small"
                  color={status === STATUS.CONNECTED ? "success" : status === STATUS.FAILED ? "error" : "default"}
                  sx={{ ml: "auto", fontWeight: 500, textTransform: "capitalize" }}
                />
              </Box>

              <Box
                ref={chatContainerRef}
                aria-live="polite"
                sx={{
                  flex: 1,
                  p: 2,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: 1.5,
                  bgcolor: "background.default",
                }}
              >
                {messages.length === 0 && !partnerTyping ? (
                  <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
                    <Box>
                      <ChatIcon sx={{ fontSize: 60, color: "text.disabled", mb: 2 }} />
                      <Typography variant="body1" color="text.secondary">
                        {status === STATUS.CONNECTED
                          ? "Say hello to start the conversation! 👋"
                          : "Messages will appear here once connected"}
                      </Typography>
                    </Box>
                  </Box>
                ) : (
                  messages.map((msg) =>
                    msg.from === "system" ? (
                      <Typography key={msg.id} variant="caption" color="text.secondary" sx={{ alignSelf: "center" }}>
                        {msg.text}
                      </Typography>
                    ) : (
                      <Box key={msg.id} sx={{ alignSelf: msg.from === "me" ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                        <Paper
                          elevation={2}
                          sx={{
                            p: 1.5,
                            bgcolor: msg.from === "me" ? "primary.main" : "background.paper",
                            color: msg.from === "me" ? "white" : "text.primary",
                            borderRadius: 2,
                            borderTopLeftRadius: msg.from === "me" ? 8 : 0,
                            borderTopRightRadius: msg.from === "me" ? 0 : 8,
                            wordBreak: "break-word",
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          <Typography variant="body1">{msg.text}</Typography>
                          <Typography
                            variant="caption"
                            sx={{ display: "block", textAlign: msg.from === "me" ? "right" : "left", mt: 0.5, opacity: 0.7 }}
                          >
                            {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </Typography>
                        </Paper>
                      </Box>
                    ),
                  )
                )}
                {partnerTyping && (
                  <Typography variant="caption" color="text.secondary" sx={{ fontStyle: "italic" }}>
                    {partner?.username ?? "Stranger"} is typing…
                  </Typography>
                )}
              </Box>

              <Box
                component="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                sx={{ p: 2, borderTop: "2px solid", borderColor: "divider", display: "flex", gap: 1 }}
              >
                <TextField
                  disabled={status !== STATUS.CONNECTED}
                  fullWidth
                  size="small"
                  autoComplete="off"
                  placeholder={status === STATUS.CONNECTED ? "Type a message..." : "Connect to start chatting"}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    notifyTyping();
                  }}
                  inputProps={{ maxLength: MAX_MESSAGE_LENGTH, "aria-label": "Message" }}
                  sx={{ "& .MuiOutlinedInput-root": { borderRadius: 3 } }}
                />
                <IconButton
                  type="submit"
                  disabled={!draft.trim() || status !== STATUS.CONNECTED}
                  aria-label="Send message"
                  sx={{
                    bgcolor: "primary.main",
                    color: "white",
                    "&:hover": { bgcolor: "primary.dark" },
                    "&.Mui-disabled": { bgcolor: "action.disabledBackground", color: "action.disabled" },
                  }}
                >
                  <SendIcon />
                </IconButton>
              </Box>
            </Paper>
          </Box>
        </Container>
      </Box>

      <InterestsDialog open={interestsOpen} onClose={() => setInterestsOpen(false)} />
      <ReportDialog open={reportOpen} onClose={() => setReportOpen(false)} onSubmit={report} />
      <AgeGateDialog open={!ageConfirmed} onAccept={acceptAge} onDecline={() => navigate("/")} />
    </ThemeProvider>
  );
};

export default ConnectionPage;
