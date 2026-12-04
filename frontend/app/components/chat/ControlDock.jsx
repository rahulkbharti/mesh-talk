import { Box, Button, IconButton, Tooltip } from "@mui/material";
import MicRoundedIcon from "@mui/icons-material/MicRounded";
import MicOffRoundedIcon from "@mui/icons-material/MicOffRounded";
import VideocamRoundedIcon from "@mui/icons-material/VideocamRounded";
import VideocamOffRoundedIcon from "@mui/icons-material/VideocamOffRounded";
import SkipNextRoundedIcon from "@mui/icons-material/SkipNextRounded";
import CallEndRoundedIcon from "@mui/icons-material/CallEndRounded";
import OutlinedFlagRoundedIcon from "@mui/icons-material/OutlinedFlagRounded";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import StopRoundedIcon from "@mui/icons-material/StopRounded";
import { STATUS } from "../../hooks/useWebRTC";
import { tokens } from "../../utils/theme";

const round = (active = true, danger = false) => ({
  width: 48,
  height: 48,
  flexShrink: 0,
  color: danger ? tokens.red : active ? "#fff" : tokens.red,
  bgcolor: danger ? "rgba(255,90,95,0.12)" : active ? "rgba(255,255,255,0.08)" : "rgba(255,90,95,0.16)",
  border: `1px solid ${danger ? "rgba(255,90,95,0.3)" : tokens.border}`,
  "&:hover": { bgcolor: danger ? "rgba(255,90,95,0.2)" : "rgba(255,255,255,0.14)" },
});

const Kbd = ({ children }) => (
  <Box
    component="kbd"
    sx={{
      ml: 1,
      px: 0.75,
      py: 0.1,
      borderRadius: 1,
      fontSize: 11,
      fontFamily: "inherit",
      fontWeight: 700,
      bgcolor: "rgba(255,255,255,0.2)",
      display: { xs: "none", md: "inline" },
    }}
  >
    {children}
  </Box>
);

/** Primary actions, in thumb reach on phones. */
export default function ControlDock({
  status,
  isVideoMode,
  hasStream,
  isVideo,
  isAudio,
  toggleVideo,
  toggleAudio,
  onStart,
  onStop,
  onNext,
  onLeave,
  onReport,
  canStart,
  startLabel,
  sx,
}) {
  const inChat = status === STATUS.CONNECTING || status === STATUS.CONNECTED;
  const searching = status === STATUS.SEARCHING;

  let primary;
  if (inChat) {
    primary = (
      <Tooltip title="Next person (Esc)">
        <Button variant="contained" size="large" onClick={onNext} startIcon={<SkipNextRoundedIcon />} sx={{ minWidth: 132 }}>
          Next
          <Kbd>Esc</Kbd>
        </Button>
      </Tooltip>
    );
  } else if (searching) {
    primary = (
      <Button
        variant="outlined"
        size="large"
        onClick={onStop}
        startIcon={<StopRoundedIcon sx={{ color: tokens.primaryText }} />}
        sx={{ minWidth: 132 }}
      >
        Stop
      </Button>
    );
  } else {
    primary = (
      <Button
        variant="contained"
        size="large"
        onClick={onStart}
        disabled={!canStart}
        startIcon={<PlayArrowRoundedIcon />}
        sx={{ minWidth: 160 }}
      >
        {startLabel}
      </Button>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: { xs: 1, sm: 1.5 },
        ...sx,
      }}
    >
      {isVideoMode && hasStream && (
        <>
          <Tooltip title={isAudio ? "Mute" : "Unmute"}>
            <IconButton onClick={toggleAudio} sx={round(isAudio)} aria-label={isAudio ? "Mute microphone" : "Unmute microphone"}>
              {isAudio ? <MicRoundedIcon /> : <MicOffRoundedIcon />}
            </IconButton>
          </Tooltip>
          <Tooltip title={isVideo ? "Turn camera off" : "Turn camera on"}>
            <IconButton onClick={toggleVideo} sx={round(isVideo)} aria-label={isVideo ? "Turn camera off" : "Turn camera on"}>
              {isVideo ? <VideocamRoundedIcon /> : <VideocamOffRoundedIcon />}
            </IconButton>
          </Tooltip>
        </>
      )}

      {primary}

      {inChat && (
        <>
          <Tooltip title="End chat">
            <IconButton onClick={onLeave} sx={round(true, true)} aria-label="End chat">
              <CallEndRoundedIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Report">
            <IconButton onClick={onReport} sx={round(true, true)} aria-label="Report this person">
              <OutlinedFlagRoundedIcon />
            </IconButton>
          </Tooltip>
        </>
      )}
    </Box>
  );
}
