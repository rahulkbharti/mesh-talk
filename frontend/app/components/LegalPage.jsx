import { Box, Button, Container, Paper, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Link } from "react-router-dom";

/**
 * Shared layout for policy pages.
 * @param {{ title: string, effective: string, intro?: React.ReactNode, sections: {heading: string, body: React.ReactNode}[] }} props
 */
const LegalPage = ({ title, effective, intro, sections }) => (
  <Box sx={{ bgcolor: "background.default", minHeight: "100vh", py: { xs: 4, md: 8 } }}>
    <Container maxWidth="md">
      <Button component={Link} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        Back to MeshTalk
      </Button>
      <Paper sx={{ p: { xs: 3, md: 4 }, borderRadius: 3 }}>
        <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 700 }}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary" gutterBottom>
          Effective {effective}
        </Typography>
        {intro && (
          <Typography variant="body1" sx={{ mt: 2 }}>
            {intro}
          </Typography>
        )}
        {sections.map(({ heading, body }, i) => (
          <Box key={heading} component="section" sx={{ mt: 4 }}>
            <Typography variant="h5" component="h2" gutterBottom>
              {i + 1}. {heading}
            </Typography>
            <Typography variant="body1" component="div" sx={{ "& li": { mb: 0.5 } }}>
              {body}
            </Typography>
          </Box>
        ))}
      </Paper>
    </Container>
  </Box>
);

export default LegalPage;
