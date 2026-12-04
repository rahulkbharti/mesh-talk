import { Box, Button, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import SearchOffRoundedIcon from "@mui/icons-material/SearchOffRounded";
import PulseMark from "../components/PulseMark";

const NotFound = () => (
  <Box
    sx={{
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      p: 3,
      textAlign: "center",
      bgcolor: "background.default",
    }}
  >
    <PulseMark size={120} icon={SearchOffRoundedIcon} />
    <Typography variant="h4">Page not found</Typography>
    <Typography color="text.secondary">This page wandered off. Let&apos;s get you back.</Typography>
    <Button component={Link} to="/" variant="contained">
      Go home
    </Button>
  </Box>
);

export default NotFound;
