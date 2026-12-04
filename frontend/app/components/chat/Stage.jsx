import { Box, Button, Chip, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import BlockIcon from "@mui/icons-material/Block";
import VideocamOffOutlinedIcon from "@mui/icons-material/VideocamOffOutlined";
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined";
import HeadphonesOutlinedIcon from "@mui/icons-material/HeadphonesOutlined";
import PulseMark from "../PulseMark";
import { STATUS } from "../../hooks/useWebRTC";
import { tokens } from "../../utils/theme";
import { NameAvatar } from "./parts";
import { formatElapsed } from "./chatUtils";

const INTEREST_WAIT_SECONDS = 8;

function headline(status, serverError) {
  switch (status) {
    case STATUS.OFFLINE:
      return serverError === "too_many_connections"
        ? ["Too many tabs open", "Close other MeshTalk tabs and try again."]
        : serverError
          ? ["Waking up the server…", "The first visit can take up to a minute. Hang tight."]
          : ["Connecting…", "Getting things ready."];
    case STATUS.IDLE:
      return ["Ready when you are", "Tap Start to meet someone new."];
    case STATUS.SEARCHING:
      return ["Looking for someone…", ""];
    case STATUS.CONNECTING:
      return ["Found someone!", "Connecting you now…"];
    case STATUS.PARTNER_LEFT:
      return ["They left the chat", "No worries, plenty more people to meet."];
    case STATUS.FAILED:
      return ["Couldn't connect to them", "Their network blocked the connection. Try someone else."];
    case STATUS.BANNED:
      return ["You're temporarily banned", "Several people reported you. Please read the Community Guidelines."];
    default:
      return ["", ""];
  }
}

const glassChip = {
  display: "inline-flex",
  alignItems: "center",
  gap: 1,
  px: 1,
  py: 0.75,
  pr: 1.5,
  borderRadius: 999,
  bgcolor: tokens.glass,
  backdropFilter: "blur(12px)",
  border: `1px solid ${tokens.border}`,
};

function PartnerChip({ partner }) {
  const common = partner.commonInterests.slice(0, 2);
  return (
    <Box sx={glassChip}>
      <NameAvatar name={partner.username} size={28} />
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 14, lineHeight: 1.2 }} noWrap>
          {partner.username}
        </Typography>
        <Typography sx={{ fontSize: 12, color: "text.secondary", lineHeight: 1.2 }} noWrap>
          {common.length ? `You both like ${common.join(", ")}` : "Random match"}
        </Typography>
      </Box>
    </Box>
  );
}

/** Interests + mode picker shown while idle. */
function Setup({ profile, canChangeMode, onModeChange, onEditInterests }) {
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, mt: 1 }}>
      {canChangeMode && (
        <ToggleButtonGroup
          size="small"
          exclusive
          value={profile.chatType}
          onChange={(_e, value) => value && onModeChange(value)}
          aria-label="Chat mode"
        >
          <ToggleButton value="video" aria-label="Video chat">
            <VideocamOutlinedIcon fontSize="small" sx={{ mr: 0.75 }} /> Video
          </ToggleButton>
          <ToggleButton value="text" aria-label="Text chat">
            <ChatBubbleOutlineIcon fontSize="small" sx={{ mr: 0.75 }} /> Text
          </ToggleButton>
        </ToggleButtonGroup>
      )}
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 0.75, maxWidth: 420 }}>
        {profile.interests.length ? (
          profile.interests.slice(0, 5).map((i) => <Chip key={i} label={i} size="small" color="primary" />)
        ) : (
          <Typography variant="body2" color="text.secondary">
            No interests set: you&apos;ll meet anyone.
          </Typography>
        )}
        {profile.interests.length > 5 && (
          <Typography variant="body2" color="text.secondary">
            +{profile.interests.length - 5}
          </Typography>
        )}
        <Button size="small" variant="text" startIcon={<EditOutlinedIcon />} onClick={onEditInterests} sx={{ minHeight: 30 }}>
          {profile.interests.length ? "Edit" : "Add interests"}
        </Button>
      </Box>
      {profile.chatType === "video" && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
          <HeadphonesOutlinedIcon sx={{ fontSize: 16 }} /> Tip: headphones give you echo-free audio
        </Typography>
      )}
    </Box>
  );
}

/**
 * The main video area. Shows the partner's video when connected; otherwise the
 * user's own camera (video mode) or a status card, plus setup controls.
 */
export default function Stage({
  isVideoMode,
  isMobile,
  compact,
  status,
  serverError,
  partner,
  profile,
  hasStream,
  isVideo,
  localVideoRef,
  remoteVideoRef,
  bannedUntil,
  elapsed,
  canChangeMode,
  onModeChange,
  onEditInterests,
  overlayChat,
  sx,
}) {
  const connected = status === STATUS.CONNECTED;
  const inChat = connected || status === STATUS.CONNECTING;
  const remoteVisible = isVideoMode && connected;
  const [title, subtitle] = headline(status, serverError);
  const showSetup = [STATUS.IDLE, STATUS.PARTNER_LEFT, STATUS.FAILED].includes(status);
  const searching = status === STATUS.SEARCHING;

  // Mobile text chat: collapse to a slim header so the conversation gets the space.
  if (compact) {
    return (
      <Box sx={{ px: 2, py: 1.25, display: "flex", alignItems: "center", gap: 1.5, borderBottom: `1px solid ${tokens.border}`, ...sx }}>
        {partner && <PartnerChip partner={partner} />}
        <Box sx={{ flex: 1 }} />
        <Typography variant="caption" sx={{ color: connected ? tokens.green : "text.secondary", fontWeight: 700 }}>
          {connected ? "● Connected" : "Connecting…"}
        </Typography>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        borderRadius: { xs: 5, md: 6 },
        bgcolor: tokens.surface,
        background: "radial-gradient(120% 90% at 50% 0%, #241a31 0%, #15121b 60%, #110e16 100%)",
        border: `1px solid ${connected ? "rgba(99, 102, 241, 0.55)" : tokens.border}`,
        boxShadow: connected ? "0 0 0 4px rgba(99, 102, 241, 0.12)" : "none",
        transition: "border-color .3s, box-shadow .3s",
        ...sx,
      }}
    >
      {isVideoMode && (
        <>
          {/* Partner's video */}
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
              bgcolor: "#000",
              opacity: remoteVisible ? 1 : 0,
              transition: "opacity .4s",
            }}
          />

          {/* Your video: full-screen preview while waiting, small tile when connected */}
          <Box
            sx={
              remoteVisible
                ? {
                    position: "absolute",
                    zIndex: 3,
                    top: 12,
                    right: 12,
                    width: { xs: 92, md: 176 },
                    height: { xs: 124, md: 132 },
                    borderRadius: 3,
                    overflow: "hidden",
                    border: "2px solid rgba(255,255,255,0.22)",
                    boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
                    bgcolor: tokens.surfaceRaised,
                  }
                : { position: "absolute", inset: 0, zIndex: 0, bgcolor: "transparent" }
            }
          >
            <Box
              component="video"
              ref={localVideoRef}
              autoPlay
              playsInline
              muted
              sx={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: "scaleX(-1)",
                opacity: hasStream && isVideo ? (remoteVisible ? 1 : 0.55) : 0,
                filter: remoteVisible ? "none" : "saturate(0.85)",
                transition: "opacity .3s",
              }}
            />
            {hasStream && !isVideo && (
              <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "text.secondary" }}>
                <VideocamOffOutlinedIcon />
              </Box>
            )}
          </Box>
        </>
      )}

      {/* Readability scrim over the preview */}
      {isVideoMode && !remoteVisible && hasStream && (
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: 1,
            background: "radial-gradient(70% 60% at 50% 50%, rgba(12,10,16,0.75) 0%, rgba(12,10,16,0.35) 100%)",
          }}
        />
      )}

      {/* Partner name + shared interests */}
      {inChat && partner && (
        <Box sx={{ position: "absolute", zIndex: 4, top: 12, left: 12, maxWidth: { xs: "calc(100% - 128px)", md: "60%" } }}>
          <PartnerChip partner={partner} />
        </Box>
      )}

      {/* Status / setup */}
      {!remoteVisible && (
        <Box
          role="status"
          aria-live="polite"
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: 2,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
            gap: 1,
            p: 3,
          }}
        >
          {status === STATUS.BANNED ? (
            <BlockIcon sx={{ fontSize: 56, color: tokens.red }} />
          ) : connected && partner ? (
            <NameAvatar name={partner.username} size={isMobile ? 84 : 112} />
          ) : (
            <PulseMark size={isMobile ? 104 : 140} active={searching || status === STATUS.CONNECTING} />
          )}
          <Typography variant="h5" component="p" sx={{ mt: 1, fontSize: { xs: "1.25rem", md: "1.5rem" } }}>
            {connected && partner ? `You're chatting with ${partner.username}` : title}
          </Typography>
          {(subtitle || connected) && (
            <Typography color="text.secondary" sx={{ maxWidth: 380 }}>
              {connected ? "Text chat. Say hi! 👋" : subtitle}
            </Typography>
          )}

          {searching && (
            <>
              <Typography sx={{ fontVariantNumeric: "tabular-nums", fontWeight: 700, color: tokens.primaryText }}>
                {formatElapsed(elapsed)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 340 }}>
                {profile.interests.length === 0
                  ? "Matching you with anyone who's around."
                  : elapsed < INTEREST_WAIT_SECONDS
                    ? `Looking for people into ${profile.interests.slice(0, 3).join(", ")}.`
                    : "Nobody with your interests yet, so we're widening the search to everyone."}
              </Typography>
            </>
          )}

          {status === STATUS.BANNED && bannedUntil && (
            <Typography variant="body2" color="text.secondary">
              You can try again after {new Date(bannedUntil).toLocaleString()}.
            </Typography>
          )}

          {showSetup && (
            <Setup
              profile={profile}
              canChangeMode={canChangeMode}
              onModeChange={onModeChange}
              onEditInterests={onEditInterests}
            />
          )}
        </Box>
      )}

      {/* Mobile: messages float over the video */}
      {overlayChat && (
        <Box sx={{ position: "absolute", zIndex: 4, left: 12, right: 12, bottom: 12, maxHeight: "50%", display: "flex", flexDirection: "column" }}>
          {overlayChat}
        </Box>
      )}
    </Box>
  );
}
