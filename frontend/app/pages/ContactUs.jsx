import { Box, Typography } from "@mui/material";
import ContactForm from "../components/ContactForm";
import { SimplePage } from "../components/LegalPage";
import { tokens } from "../utils/theme";

const ContactUs = () => (
  <SimplePage>
    <Box sx={{ maxWidth: 640 }}>
      <Typography variant="overline" sx={{ color: tokens.primaryText }}>
        Contact
      </Typography>
      <Typography variant="h2" component="h1" sx={{ fontSize: { xs: "2.2rem", md: "3rem" }, mt: 1 }}>
        We&apos;d love to hear from you
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 2, mb: 4, fontSize: "1.1rem" }}>
        Found a bug, have an idea, or need help? Send us a note.
      </Typography>
      <ContactForm />
    </Box>
  </SimplePage>
);

export default ContactUs;
