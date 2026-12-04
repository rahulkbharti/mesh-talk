import { Box, Typography } from "@mui/material";
import ForumRoundedIcon from "@mui/icons-material/ForumRounded";
import { Link } from "react-router-dom";
import { tokens } from "../utils/theme";

export const BrandMark = ({ size = 36 }) => (
  <Box
    aria-hidden
    sx={{
      width: size,
      height: size,
      borderRadius: size * 0.32 + "px",
      background: tokens.gradient,
      display: "grid",
      placeItems: "center",
      boxShadow: "0 6px 18px rgba(99, 102, 241, 0.35)",
      flexShrink: 0,
    }}
  >
    <ForumRoundedIcon sx={{ color: "#fff", fontSize: size * 0.52 }} />
  </Box>
);

/** Logo + wordmark, linking home. */
const Brand = ({ size = 36, hideWordmarkOnMobile = false }) => (
  <Box
    component={Link}
    to="/"
    aria-label="MeshTalk home"
    sx={{ display: "inline-flex", alignItems: "center", gap: 1.25, textDecoration: "none", color: "text.primary" }}
  >
    <BrandMark size={size} />
    <Typography
      component="span"
      sx={{
        fontWeight: 800,
        fontSize: size * 0.55,
        letterSpacing: "-0.02em",
        display: hideWordmarkOnMobile ? { xs: "none", sm: "inline" } : "inline",
      }}
    >
      MeshTalk
    </Typography>
  </Box>
);

export default Brand;
