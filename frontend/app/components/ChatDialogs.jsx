import { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Link as MuiLink,
  Radio,
  RadioGroup,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import FavoriteIcon from "@mui/icons-material/Favorite";
import FlagIcon from "@mui/icons-material/Flag";
import InterestsIcon from "@mui/icons-material/Interests";
import ShieldIcon from "@mui/icons-material/Shield";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  addInterest,
  MAX_INTEREST_LENGTH,
  MAX_INTERESTS,
  normalizeInterest,
  removeInterest,
} from "../modules/intrest/intrestSlice";

const titleSx = {
  display: "flex",
  alignItems: "center",
  gap: 1,
  bgcolor: "rgba(233, 30, 99, 0.1)",
  borderBottom: "2px solid",
  borderColor: "primary.main",
  fontWeight: 600,
};

// Popular, broad interests concentrate people into the same buckets, which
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
  const interests = useSelector((state) => state.userData.interests);
  const [draft, setDraft] = useState("");
  const full = interests.length >= MAX_INTERESTS;

  const add = (value) => {
    const interest = normalizeInterest(value);
    if (!interest || full) return;
    dispatch(addInterest(interest));
    setDraft("");
  };

  const suggestions = SUGGESTED_INTERESTS.filter((s) => !interests.includes(s));

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={titleSx}>
        <FavoriteIcon sx={{ color: "primary.main" }} />
        My Interests
      </DialogTitle>
      <DialogContent sx={{ mt: 2 }}>
        <Typography variant="body2" sx={{ mb: 2, color: "text.secondary" }}>
          We match you with someone who shares an interest first. If nobody does within a few
          seconds, you are matched with anyone, so you never wait forever.
        </Typography>

        <Box
          component="form"
          onSubmit={(e) => {
            e.preventDefault();
            add(draft);
          }}
          sx={{ display: "flex", gap: 1, mb: 2 }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder={full ? `You can add up to ${MAX_INTERESTS}` : "E.g. music, movies, gaming..."}
            value={draft}
            disabled={full}
            onChange={(e) => setDraft(e.target.value)}
            inputProps={{ maxLength: MAX_INTEREST_LENGTH, "aria-label": "New interest" }}
          />
          <Button type="submit" variant="contained" disabled={!draft.trim() || full} startIcon={<AddIcon />}>
            Add
          </Button>
        </Box>

        {suggestions.length > 0 && !full && (
          <>
            <Typography variant="caption" color="text.secondary">
              Popular
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 1, mb: 2 }}>
              {suggestions.map((s) => (
                <Chip key={s} label={s} variant="outlined" color="secondary" size="small" onClick={() => add(s)} />
              ))}
            </Box>
          </>
        )}

        <Divider sx={{ my: 2 }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          Your interests ({interests.length}/{MAX_INTERESTS})
        </Typography>

        {interests.length > 0 ? (
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 2 }}>
            {interests.map((interest) => (
              <Chip
                key={interest}
                label={interest}
                color="primary"
                onDelete={() => dispatch(removeInterest(interest))}
              />
            ))}
          </Box>
        ) : (
          <Box
            sx={{ p: 3, mt: 2, textAlign: "center", border: "2px dashed", borderColor: "divider", borderRadius: 2 }}
          >
            <InterestsIcon sx={{ fontSize: 40, color: "text.disabled", mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              No interests yet. You will be matched with anyone.
            </Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onClose} variant="contained">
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
    <Dialog open={open} onClose={close} fullWidth maxWidth="xs" PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={titleSx}>
        <FlagIcon color="error" />
        Report this person
      </DialogTitle>
      <DialogContent sx={{ mt: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          The chat ends immediately and you will never be matched with them again. People who are
          reported repeatedly are banned.
        </Typography>
        <RadioGroup value={reason} onChange={(e) => setReason(e.target.value)}>
          {REPORT_REASONS.map((r) => (
            <FormControlLabel key={r.value} value={r.value} control={<Radio />} label={r.label} />
          ))}
        </RadioGroup>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={close}>Cancel</Button>
        <Button
          variant="contained"
          color="error"
          disabled={!reason}
          onClick={() => {
            onSubmit(reason);
            close();
          }}
        >
          Report and leave
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function AgeGateDialog({ open, onAccept, onDecline }) {
  return (
    <Dialog open={open} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 3 } }}>
      <DialogTitle sx={titleSx}>
        <ShieldIcon color="primary" />
        Before you start
      </DialogTitle>
      <DialogContent sx={{ mt: 2 }}>
        <Typography variant="body1" gutterBottom>
          MeshTalk connects you with random strangers. You must be <strong>18 or older</strong> to use it.
        </Typography>
        <Typography variant="body2" color="text.secondary" component="ul" sx={{ pl: 2 }}>
          <li>Never share personal details such as your address, school or phone number.</li>
          <li>Use the report button if anyone makes you uncomfortable.</li>
          <li>Chats are peer-to-peer and are not recorded by MeshTalk, but the other person could record you.</li>
        </Typography>
        <Typography variant="body2" sx={{ mt: 1 }}>
          By continuing you agree to the{" "}
          <MuiLink component={Link} to="/terms-of-service">
            Terms of Service
          </MuiLink>{" "}
          and{" "}
          <MuiLink component={Link} to="/community-guidelines">
            Community Guidelines
          </MuiLink>
          .
        </Typography>
      </DialogContent>
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onDecline}>Leave</Button>
        <Button variant="contained" onClick={onAccept}>
          I am 18+ and agree
        </Button>
      </DialogActions>
    </Dialog>
  );
}
