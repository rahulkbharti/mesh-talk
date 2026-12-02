import { Box, Button, Container, Paper, Typography } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import { Link } from "react-router-dom";
import ContactForm from "../components/ContactForm";

const ContactUs = () => (
  <Box sx={{ bgcolor: "background.default", minHeight: "100vh", py: { xs: 4, md: 8 } }}>
    <Container maxWidth="md">
      <Button component={Link} to="/" startIcon={<ArrowBackIcon />} sx={{ mb: 2 }}>
        Back to MeshTalk
      </Button>
      <Paper sx={{ p: { xs: 3, md: 4 }, borderRadius: 3 }}>
        <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 700 }}>
          Contact Us
        </Typography>
        <Typography variant="h6" sx={{ mb: 2, opacity: 0.8 }}>
          Have questions or feedback? We&apos;d love to hear from you!
        </Typography>
        <ContactForm />
      </Paper>
    </Container>
  </Box>
);

export default ContactUs;
