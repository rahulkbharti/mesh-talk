import { useState } from "react";
import { Box, Button, Grid, TextField, Typography } from "@mui/material";

const CONTACT_EMAIL = import.meta.env.VITE_CONTACT_EMAIL;
const FEEDBACK_URL = import.meta.env.VITE_FEEDBACK_URL || "https://github.com/rahulkbharti/mesh-talk/issues";

/**
 * There is no mail backend, so the form opens the visitor's mail app with the
 * message pre-filled (to VITE_CONTACT_EMAIL). Without a configured address it
 * points to the public feedback page instead of pretending to send.
 */
const ContactForm = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  if (!CONTACT_EMAIL) {
    return (
      <Box sx={{ mt: 2, p: 3, borderRadius: 5, border: "1px solid rgba(255,255,255,0.08)", bgcolor: "background.paper" }}>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Bug reports, ideas and questions are welcome on our feedback page.
        </Typography>
        <Button variant="contained" href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer">
          Send feedback
        </Button>
      </Box>
    );
  }

  const onSubmit = (e) => {
    e.preventDefault();
    const subject = `MeshTalk: message from ${form.name.trim() || "a visitor"}`;
    const body = `${form.message.trim()}\n\nReply to: ${form.email.trim()}`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <Box component="form" onSubmit={onSubmit} autoComplete="off" sx={{ mt: 1, textAlign: "left" }}>
      <Grid container spacing={2}>
        <Grid item xs={12} sm={6}>
          <TextField name="name" required fullWidth label="Your Name" value={form.name} onChange={update("name")} inputProps={{ maxLength: 80 }} />
        </Grid>
        <Grid item xs={12} sm={6}>
          <TextField
            name="email"
            type="email"
            required
            fullWidth
            label="Email Address"
            autoComplete="email"
            value={form.email}
            onChange={update("email")}
          />
        </Grid>
        <Grid item xs={12}>
          <TextField
            name="message"
            required
            fullWidth
            label="Message"
            multiline
            rows={4}
            value={form.message}
            onChange={update("message")}
            inputProps={{ maxLength: 2000 }}
          />
        </Grid>
      </Grid>
      <Button
        type="submit"
        fullWidth
        variant="contained"
        size="large"
        sx={{ mt: 3, mb: 2 }}
      >
        Send Message
      </Button>
      <Typography variant="caption" color="text.secondary">
        This opens your email app with the message ready to send.
      </Typography>
    </Box>
  );
};

export default ContactForm;
