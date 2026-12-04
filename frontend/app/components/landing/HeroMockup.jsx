import { Box, keyframes, Typography } from "@mui/material";
import MicIcon from "@mui/icons-material/Mic";
import VideocamIcon from "@mui/icons-material/Videocam";
import FlagIcon from "@mui/icons-material/Flag";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import { tokens } from "../../utils/theme";

const rise = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: none; }
`;
const blink = keyframes`
  0%, 80%, 100% { opacity: 0.25; } 40% { opacity: 1; }
`;
const float = keyframes`
  0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); }
`;

const Avatar = ({ label, size, gradient }) => (
  <Box
    sx={{
      width: size,
      height: size,
      borderRadius: "50%",
      background: gradient,
      display: "grid",
      placeItems: "center",
      fontWeight: 800,
      fontSize: size * 0.36,
      color: "#fff",
      boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
    }}
  >
    {label}
  </Box>
);

const Bubble = ({ children, me, delay }) => (
  <Box
    sx={{
      alignSelf: me ? "flex-end" : "flex-start",
      maxWidth: "78%",
      px: 1.5,
      py: 1,
      borderRadius: 3,
      borderBottomRightRadius: me ? 6 : 24,
      borderBottomLeftRadius: me ? 24 : 6,
      background: me ? tokens.gradient : "rgba(30, 26, 38, 0.85)",
      backdropFilter: "blur(8px)",
      fontSize: 13,
      fontWeight: 600,
      color: "#fff",
      opacity: 0,
      animation: `${rise} 0.5s ease-out ${delay}s forwards`,
    }}
  >
    {children}
  </Box>
);

const DockButton = ({ children, danger }) => (
  <Box
    sx={{
      width: 38,
      height: 38,
      borderRadius: "50%",
      display: "grid",
      placeItems: "center",
      bgcolor: "rgba(255,255,255,0.1)",
      color: danger ? tokens.red : "#fff",
      "& svg": { fontSize: 18 },
    }}
  >
    {children}
  </Box>
);

/** Illustrative mock of the chat screen (no real people), shown on the landing page. */
const HeroMockup = () => (
  <Box
    aria-hidden
    sx={{
      position: "relative",
      width: "100%",
      maxWidth: 400,
      mx: "auto",
      animation: `${float} 7s ease-in-out infinite`,
    }}
  >
    {/* glow */}
    <Box
      sx={{
        position: "absolute",
        inset: "8% -6% -6%",
        background: tokens.gradient,
        filter: "blur(70px)",
        opacity: 0.35,
        borderRadius: 8,
      }}
    />
    <Box
      sx={{
        position: "relative",
        aspectRatio: "3 / 4",
        borderRadius: 6,
        overflow: "hidden",
        border: `1px solid ${tokens.borderStrong}`,
        background:
          "radial-gradient(120% 80% at 50% 20%, #3b1f4f 0%, #1a1324 55%, #0f0c15 100%)",
        boxShadow: "0 40px 100px rgba(0,0,0,0.55)",
      }}
    >
      {/* remote person */}
      <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pb: 14 }}>
        <Avatar label="CT" size={132} gradient="linear-gradient(135deg, #ff9a8b 0%, #e11d74 55%, #7c3aed 100%)" />
      </Box>

      {/* partner chip */}
      <Box
        sx={{
          position: "absolute",
          top: 14,
          left: 14,
          display: "flex",
          alignItems: "center",
          gap: 1,
          px: 1.25,
          py: 0.75,
          borderRadius: 999,
          bgcolor: tokens.glass,
          backdropFilter: "blur(10px)",
          border: `1px solid ${tokens.border}`,
        }}
      >
        <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: tokens.green }} />
        <Typography sx={{ fontSize: 12, fontWeight: 700 }}>CuriousTraveler</Typography>
        <Box sx={{ fontSize: 11, fontWeight: 700, color: tokens.primaryText, bgcolor: "rgba(99, 102, 241, 0.18)", px: 1, borderRadius: 999 }}>
          anime
        </Box>
      </Box>

      {/* self view */}
      <Box
        sx={{
          position: "absolute",
          top: 14,
          right: 14,
          width: 78,
          height: 104,
          borderRadius: 3,
          overflow: "hidden",
          border: "2px solid rgba(255,255,255,0.25)",
          background: "linear-gradient(160deg, #23313f 0%, #151a22 100%)",
          display: "grid",
          placeItems: "center",
        }}
      >
        <Avatar label="You" size={46} gradient="linear-gradient(135deg, #22d3ee 0%, #6366f1 100%)" />
      </Box>

      {/* chat overlay */}
      <Box
        sx={{
          position: "absolute",
          left: 12,
          right: 12,
          bottom: 72,
          display: "flex",
          flexDirection: "column",
          gap: 0.75,
        }}
      >
        <Bubble delay={0.6}>hey! you&apos;re into anime too? 👀</Bubble>
        <Bubble me delay={1.4}>only the good ones 😄 you?</Bubble>
        <Box
          sx={{
            alignSelf: "flex-start",
            display: "flex",
            gap: 0.5,
            px: 1.5,
            py: 1.25,
            borderRadius: 3,
            bgcolor: "rgba(30, 26, 38, 0.85)",
            opacity: 0,
            animation: `${rise} 0.4s ease-out 2.2s forwards`,
          }}
        >
          {[0, 0.2, 0.4].map((d) => (
            <Box key={d} sx={{ width: 6, height: 6, borderRadius: "50%", bgcolor: "#fff", animation: `${blink} 1.2s ${d}s infinite` }} />
          ))}
        </Box>
      </Box>

      {/* dock */}
      <Box
        sx={{
          position: "absolute",
          left: 12,
          right: 12,
          bottom: 12,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          p: 0.75,
          borderRadius: 999,
          bgcolor: tokens.glass,
          backdropFilter: "blur(12px)",
          border: `1px solid ${tokens.border}`,
        }}
      >
        <Box sx={{ display: "flex", gap: 0.75 }}>
          <DockButton>
            <MicIcon />
          </DockButton>
          <DockButton>
            <VideocamIcon />
          </DockButton>
        </Box>
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.5,
            px: 2.5,
            height: 38,
            borderRadius: 999,
            background: tokens.gradient,
            fontSize: 13,
            fontWeight: 800,
          }}
        >
          <SkipNextIcon sx={{ fontSize: 18 }} /> Next
        </Box>
        <DockButton danger>
          <FlagIcon />
        </DockButton>
      </Box>
    </Box>
  </Box>
);

export default HeroMockup;
