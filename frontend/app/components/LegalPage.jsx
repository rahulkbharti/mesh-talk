import { Box, Button, Container, Typography } from "@mui/material";
import { Link } from "react-router-dom";
import Brand from "./Brand";
import { tokens } from "../utils/theme";

/** Header + narrow reading column shared by the policy and contact pages. */
export const SimplePage = ({ children }) => (
  <Box sx={{ bgcolor: "background.default", minHeight: "100vh" }}>
    <Box component="header" sx={{ borderBottom: `1px solid ${tokens.border}` }}>
      <Container maxWidth="md" sx={{ display: "flex", alignItems: "center", height: 68 }}>
        <Brand size={32} />
        <Box sx={{ flex: 1 }} />
        <Button component={Link} to="/connection" variant="contained" size="small" sx={{ minHeight: 38 }}>
          Start chatting
        </Button>
      </Container>
    </Box>
    <Container component="main" maxWidth="md" sx={{ py: { xs: 5, md: 8 } }}>
      {children}
    </Container>
  </Box>
);

/**
 * @param {{ title: string, effective: string, intro?: React.ReactNode, sections: {heading: string, body: React.ReactNode}[] }} props
 */
const LegalPage = ({ title, effective, intro, sections }) => (
  <SimplePage>
    <Box sx={{ maxWidth: 720 }}>
      <Typography variant="overline" sx={{ color: tokens.primaryText }}>
        Effective {effective}
      </Typography>
      <Typography variant="h2" component="h1" sx={{ fontSize: { xs: "2.2rem", md: "3rem" }, mt: 1 }}>
        {title}
      </Typography>
      {intro && (
        <Typography color="text.secondary" sx={{ mt: 2, fontSize: "1.1rem", lineHeight: 1.7 }}>
          {intro}
        </Typography>
      )}
      {sections.map(({ heading, body }, i) => (
        <Box key={heading} component="section" sx={{ mt: 5 }}>
          <Typography variant="h5" component="h2" sx={{ fontSize: "1.25rem" }}>
            <Box component="span" sx={{ color: tokens.primaryText, mr: 1 }}>
              {String(i + 1).padStart(2, "0")}
            </Box>
            {heading}
          </Typography>
          <Typography
            component="div"
            color="text.secondary"
            sx={{ mt: 1.5, lineHeight: 1.75, "& ul": { pl: 2.5, my: 0 }, "& li": { mb: 1 }, "& strong": { color: "text.primary" } }}
          >
            {body}
          </Typography>
        </Box>
      ))}
    </Box>
  </SimplePage>
);

export default LegalPage;
