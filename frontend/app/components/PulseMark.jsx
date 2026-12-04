import { Box, keyframes } from "@mui/material";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import { tokens } from "../utils/theme";

const breathe = keyframes`
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.06); }
`;

const ripple = keyframes`
  from { transform: scale(0.6); opacity: 0.55; }
  to { transform: scale(1.6); opacity: 0; }
`;

/**
 * Animated status mark: an icon in a gradient circle that gently "breathes".
 * `active` adds radar-style ripples, for "searching" states.
 * Pure CSS (no GIFs), and still for people who prefer reduced motion.
 */
const PulseMark = ({ size = 160, active = false, icon: Icon = ForumRoundedIcon }) => (
  <Box
    aria-hidden
    sx={{
      position: "relative",
      width: size,
      height: size,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    }}
  >
    {active &&
      [0, 1, 2].map((i) => (
        <Box
          key={i}
          sx={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            border: "2px solid",
            borderColor: tokens.primaryText,
            animation: `${ripple} 2.4s ease-out ${i * 0.8}s infinite`,
            "@media (prefers-reduced-motion: reduce)": { animation: "none", opacity: 0.2 },
          }}
        />
      ))}
    <Box
      sx={{
        width: size * 0.55,
        height: size * 0.55,
        borderRadius: "50%",
        display: "grid",
        placeItems: "center",
        background: tokens.gradient,
        boxShadow: tokens.glow,
        animation: `${breathe} ${active ? 1.6 : 3}s ease-in-out infinite`,
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    >
      <Icon sx={{ color: "#fff", fontSize: size * 0.27 }} />
    </Box>
  </Box>
);

export default PulseMark;
