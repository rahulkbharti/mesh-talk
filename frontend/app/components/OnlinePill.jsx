import { Box, keyframes } from "@mui/material";
import { tokens } from "../utils/theme";

const ping = keyframes`
  0% { transform: scale(1); opacity: 0.7; }
  80%, 100% { transform: scale(2.4); opacity: 0; }
`;

/**
 * "● 12 online" with a live dot. Renders nothing until we have a real number,
 * so visitors never see a fake or broken-looking count.
 */
const OnlinePill = ({ count, compact = false }) => {
  if (count === null || count === undefined || count < 1) return null;
  return (
    <Box
      role="status"
      aria-label={`${count} people online`}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        px: compact ? 1.25 : 1.5,
        py: 0.5,
        borderRadius: 999,
        bgcolor: "rgba(47, 211, 138, 0.1)",
        border: "1px solid rgba(47, 211, 138, 0.25)",
        color: tokens.text,
        fontSize: compact ? 12 : 13,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      <Box sx={{ position: "relative", width: 8, height: 8 }}>
        <Box sx={{ position: "absolute", inset: 0, borderRadius: "50%", bgcolor: tokens.green }} />
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            bgcolor: tokens.green,
            animation: `${ping} 1.8s cubic-bezier(0, 0, 0.2, 1) infinite`,
          }}
        />
      </Box>
      {count.toLocaleString()} online
    </Box>
  );
};

export default OnlinePill;
