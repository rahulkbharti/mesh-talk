import { Box, keyframes } from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";

const beat = keyframes`
  0%, 100% { transform: scale(1); }
  15% { transform: scale(1.18); }
  30% { transform: scale(1); }
  45% { transform: scale(1.12); }
`;

const ripple = keyframes`
  from { transform: scale(0.6); opacity: 0.55; }
  to { transform: scale(1.6); opacity: 0; }
`;

/**
 * Self-contained animated heart (replaces hot-linked GIFs, which could vanish,
 * track visitors, or slow the page).
 * `active` speeds the beat up and adds ripples, for "searching" states.
 */
const PulseHeart = ({ size = 160, active = false }) => (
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
            borderColor: "primary.main",
            animation: `${ripple} 2.4s ease-out ${i * 0.8}s infinite`,
            "@media (prefers-reduced-motion: reduce)": { animation: "none", opacity: 0.2 },
          }}
        />
      ))}
    <FavoriteIcon
      sx={{
        fontSize: size * 0.55,
        color: "primary.main",
        filter: "drop-shadow(0 6px 24px rgba(233, 30, 99, 0.45))",
        animation: `${beat} ${active ? 1.1 : 1.8}s ease-in-out infinite`,
        "@media (prefers-reduced-motion: reduce)": { animation: "none" },
      }}
    />
  </Box>
);

export default PulseHeart;
