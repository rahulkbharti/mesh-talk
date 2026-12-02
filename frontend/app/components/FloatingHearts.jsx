import { useMemo } from "react";
import { Box, keyframes } from "@mui/material";
import FavoriteIcon from "@mui/icons-material/Favorite";

const rise = keyframes`
  0% { transform: translateY(0) rotate(0deg); opacity: 0; }
  10% { opacity: 1; }
  100% { transform: translateY(-110vh) rotate(240deg); opacity: 0; }
`;

/**
 * Soft hearts drifting up *behind* the content (the old version floated over
 * text, buttons and dialogs). Hidden for people who prefer reduced motion.
 */
const FloatingHearts = ({ count = 10 }) => {
  const hearts = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        duration: 12 + Math.random() * 10,
        delay: -Math.random() * 20,
        size: 10 + Math.random() * 18,
      })),
    [count],
  );

  return (
    <Box
      aria-hidden
      sx={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 0,
        "@media (prefers-reduced-motion: reduce)": { display: "none" },
      }}
    >
      {hearts.map((h) => (
        <FavoriteIcon
          key={h.id}
          sx={{
            position: "absolute",
            bottom: -40,
            left: `${h.left}%`,
            fontSize: h.size,
            color: "rgba(225, 29, 116, 0.18)",
            animation: `${rise} ${h.duration}s linear ${h.delay}s infinite`,
          }}
        />
      ))}
    </Box>
  );
};

export default FloatingHearts;
