import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Link as MuiLink,
  Radio,
  RadioGroup,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import InterestsOutlinedIcon from "@mui/icons-material/InterestsOutlined";
import OutlinedFlagRoundedIcon from "@mui/icons-material/OutlinedFlagRounded";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  addInterest,
  MAX_INTEREST_LENGTH,
  MAX_INTERESTS,
  normalizeInterest,
  removeInterest,
} from "../modules/intrest/intrestSlice";
import theme, { tokens } from "../utils/theme";

function Title({ icon: Icon, tone = "primary", children, subtitle }) {
  const color = tone === "red" ? tokens.red : tokens.primaryText;
  const bg = tone === "red" ? "rgba(255,90,95,0.14)" : "rgba(99, 102, 241, 0.14)";
  return (
    <DialogTitle component="div" sx={{ display: "flex", gap: 2, alignItems: "flex-start", pt: 3 }}>
      <Box sx={{ width: 44, height: 44, borderRadius: "14px", display: "grid", placeItems: "center", bgcolor: bg, color, flexShrink: 0 }}>
        <Icon />
      </Box>
      <Box>
        <Typography component="h2" sx={{ fontWeight: 800, fontSize: "1.2rem", lineHeight: 1.3 }}>
          {children}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
    </DialogTitle>
  );
}

// Broad, popular interests concentrate people into the same buckets, which
// matters a lot for match quality while the user base is small.
const SUGGESTED_INTERESTS = [
  "music",
  "movies",
  "gaming",
  "anime",
  "memes",
  "sports",
  "travel",
  "books",
  "coding",
  "fitness",
  "art",
  "language exchange",
];

export function InterestsDialog({ open, onClose }) {
  const dispatch = useDispatch();
  const fullScreen = useMediaQuery(theme.breakpoints.down("sm"));
  const interests = useSelector((state) => state.userData.interests);
  const [draft, setDraft] = useState("");
  const full = interests.length >= MAX_INTERESTS;

  const add = (value) => {
    const interest = normalizeInterest(value);
    if (!interest || full) return;
    dispatch(addInterest(interest));
    setDraft("");
  };

  // Typing an interest and tapping Done (without Add) should still save it.
  const close = () => {
    if (draft.trim()) add(draft);
    onClose();
  };

  const suggestions = SUGGESTED_INTERESTS.filter((s) => !interests.includes(s));

  return (
    <Dialog
      open={open}
      onClose={close}
      fullWidth
      maxWidth="sm"
      fullScreen={fullScreen}
      PaperProps={{ sx: fullScreen ? { borderRadius: 0 } : undefined }}
    >
      <Title icon={InterestsOutlinedIcon} subtitle="People who share one come first. If nobody does within a few seconds, you meet anyone.">
        Your interests
      </Title>
      <DialogContent>
        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            add(draft);
          }}
          sx={{ display: "flex", gap: 1, mt: 1, mb: 3 }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder={full ? `Up to ${MAX_INTERESTS} interests` : "Type an interest, e.g. k-pop"}
            value={draft}
            disabled={full}
            onChange={(e) => setDraft(e.target.value)}
            inputProps={{ maxLength: MAX_INTEREST_LENGTH, "aria-label": "New interest" }}
            sx={{ "& .MuiOutlinedInput-root": { minHeight: 44 } }}
          />
          <Button type="submit" variant="contained" disabled={!draft.trim() || full} startIcon={<AddRoundedIcon />} sx={{ minHeight: 44 }}>
            Add
          </Button>
        </Box>

        <Typography variant="overline" color="text.secondary">
          Yours · {interests.length}/{MAX_INTERESTS}
        </Typography>
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1, mb: 3, minHeight: 36 }}>
          {interests.length ? (
            interests.map((interest) => (
              <Chip key={interest} label={interest} color="primary" onDelete={() => dispatch(removeInterest(interest))} />
            ))
          ) : (
            <Typography variant="body2" color="text.secondary" sx={{ py: 0.75 }}>
              None yet. You&apos;ll be matched with anyone.
            </Typography>
          )}
        </Box>

        {suggestions.length > 0 && !full && (
          <>
            <Typography variant="overline" color="text.secondary">
              Popular
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1 }}>
              {suggestions.map((s) => (
                <Chip key={s} label={s} variant="outlined" icon={<AddRoundedIcon />} onClick={() => add(s)} />
              ))}
            </Box>
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 2 }}>
        <Button onClick={close} variant="contained" startIcon={<CheckRoundedIcon />} fullWidth={fullScreen}>
          Done
        </Button>
      </DialogActions>
    </Dialog>
  );
}

const REPORT_REASONS = [
  { value: "nudity", label: "Nudity or sexual content" },
  { value: "harassment", label: "Harassment, hate or threats" },
  { value: "underage", label: "Appears to be under 18" },
  { value: "spam", label: "Spam, scams or advertising" },
  { value: "other", label: "Something else" },
];

export function ReportDialog({ open, onClose, onSubmit }) {
  const [reason, setReason] = useState("");
  const close = () => {
    setReason("");
    onClose();
  };

  return (
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs">
      <Title icon={OutlinedFlagRoundedIcon} tone="red" subtitle="The chat ends right away and you won't be matched with them again.">
        Report this person
      </Title>
      <DialogContent>
        <RadioGroup value={reason} onChange={(e) => setReason(e.target.value)} sx={{ gap: 0.5 }}>
          {REPORT_REASONS.map((r) => (
            <FormControlLabel
              key={r.value}
              value={r.value}
              control={<Radio color="error" />}
              label={r.label}
              sx={{
                mx: 0,
                pr: 1.5,
                borderRadius: 3,
                border: `1px solid ${reason === r.value ? "rgba(255,90,95,0.5)" : tokens.border}`,
                bgcolor: reason === r.value ? "rgba(255,90,95,0.08)" : "transparent",
              }}
            />
          ))}
        </RadioGroup>
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="contained"
          color="error"
          disabled={!reason}
          onClick={() => {
            onSubmit(reason);
            close();
          }}
          sx={{ background: tokens.red, boxShadow: "none", "&:hover": { background: "#e54a4f" } }}
        >
          Report and leave
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function AgeGateDialog({ open, onAccept, onDecline }) {
  return (
    <Dialog open={open} maxWidth="xs" fullWidth>
      <Title icon={ShieldOutlinedIcon} subtitle="MeshTalk connects you with random strangers.">
        You must be 18 or older
      </Title>
      <DialogContent>
        <Box component="ul" sx={{ m: 0, pl: 2.5, color: "text.secondary", "& li": { mb: 1 } }}>
          <li>Never share your address, school, or phone number.</li>
          <li>Use the flag button if anyone makes you uncomfortable.</li>
          <li>We never record chats, but the other person could record their screen.</li>
        </Box>
        <Typography variant="body2" sx={{ mt: 2 }}>
          By continuing you agree to the{" "}
          <MuiLink component={Link} to="/terms-of-service">
            Terms
          </MuiLink>{" "}
          and{" "}
          <MuiLink component={Link} to="/community-guidelines">
            Community Guidelines
          </MuiLink>
          .
        </Typography>
      </DialogContent>
      <DialogActions sx={{ p: 3, pt: 1 }}>
        <Button onClick={onDecline}>Leave</Button>
        <Button variant="contained" onClick={onAccept}>
          I am 18+ and agree
        </Button>
      </DialogActions>
    </Dialog>
  );
}
