import { Box } from "@mui/material";

const GRADIENTS = [
  "linear-gradient(135deg, #ff9a8b 0%, #e11d74 60%, #7c3aed 100%)",
  "linear-gradient(135deg, #22d3ee 0%, #6366f1 100%)",
  "linear-gradient(135deg, #fbbf24 0%, #f43f5e 100%)",
  "linear-gradient(135deg, #34d399 0%, #0ea5e9 100%)",
  "linear-gradient(135deg, #a78bfa 0%, #ec4899 100%)",
  "linear-gradient(135deg, #f472b6 0%, #fb923c 100%)",
];

function hash(text) {
  let h = 0;
  for (const ch of String(text)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return h;
}

/** Colourful initial avatar; the same name always gets the same colours. */
export const NameAvatar = ({ name = "?", size = 36 }) => (
  <Box
    aria-hidden
    sx={{
      width: size,
      height: size,
      flexShrink: 0,
      borderRadius: "50%",
      background: GRADIENTS[hash(name) % GRADIENTS.length],
      display: "grid",
      placeItems: "center",
      color: "#fff",
      fontWeight: 800,
      fontSize: size * 0.42,
    }}
  >
    {String(name).trim().charAt(0).toUpperCase() || "?"}
  </Box>
);
