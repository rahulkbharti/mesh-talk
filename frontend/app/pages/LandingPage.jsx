import { useEffect, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Container,
  Grid,
  Stack,
  Typography,
} from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import PersonOffOutlinedIcon from "@mui/icons-material/PersonOffOutlined";
import VideocamOutlinedIcon from "@mui/icons-material/VideocamOutlined";
import InterestsOutlinedIcon from "@mui/icons-material/InterestsOutlined";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";

import Brand from "../components/Brand";
import OnlinePill from "../components/OnlinePill";
import FloatingHearts from "../components/FloatingHearts";
import PwaInstallPrompt from "../components/PwaInstallPrompt";
import HeroMockup from "../components/landing/HeroMockup";
import useOnlineCount from "../hooks/useOnlineCount";
import { setChatType } from "../modules/intrest/intrestSlice";
import { tokens } from "../utils/theme";

const gradientText = {
  background: tokens.gradient,
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
};

const STEPS = [
  { title: "Pick a few interests", body: "Music, anime, coding, travel… or skip it and meet anyone." },
  { title: "Tap Start", body: "We find someone who shares an interest. Nobody? You meet whoever's around." },
  { title: "Say hi, or tap Next", body: "Video and chat right away. Not a vibe? Next person in one tap." },
];

const FEATURES = [
  {
    icon: InterestsOutlinedIcon,
    title: "Matched by what you love",
    body: "Shared interests come first, so conversations start easier. You'll see what you have in common the moment you connect.",
    visual: ["music", "anime", "gaming", "travel", "coding"],
  },
  {
    icon: VideocamOutlinedIcon,
    title: "Video or text, your call",
    body: "Camera shy? Switch to text-only chat. No camera or mic needed.",
  },
  {
    icon: LockOutlinedIcon,
    title: "Private by design",
    body: "No sign-up and no profile. Video and messages go directly between you and the other person. We never record them.",
  },
  {
    icon: FlagOutlinedIcon,
    title: "Safety built in",
    body: "18+ only. Report anyone in one tap: the chat ends, you never see them again, and repeat offenders are banned.",
  },
];

const FAQ = [
  {
    q: "Is MeshTalk free?",
    a: "Yes. There's nothing to pay and no account to create. Open the site and start chatting.",
  },
  {
    q: "Are my chats recorded?",
    a: "No. Video, audio and messages travel directly between your browser and the other person's (peer-to-peer). MeshTalk's servers only introduce you to each other. Remember that the other person could still record their own screen.",
  },
  {
    q: "How does matching work?",
    a: "We look for someone online who shares the most interests with you. If nobody does within a few seconds, we match you with anyone who's available, so you never wait forever. Video and text users are matched separately.",
  },
  {
    q: "What if someone is rude or inappropriate?",
    a: "Tap the flag to report them. The chat ends immediately, you'll never be matched with them again, and people who are reported by several users get banned automatically.",
  },
  {
    q: "Why does it say it couldn't connect?",
    a: "Some networks (often mobile data or office Wi-Fi) block direct connections. Tap “Find someone new” to try again. Using Wi-Fi usually helps.",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. It works in your phone's browser, and you can install it to your home screen like an app.",
  },
];

function Header({ online }) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <Box
      component="header"
      sx={{
        position: "sticky",
        top: 0,
        zIndex: 10,
        transition: "background-color .2s, border-color .2s",
        bgcolor: scrolled ? "rgba(12, 10, 16, 0.8)" : "transparent",
        backdropFilter: scrolled ? "blur(14px)" : "none",
        borderBottom: "1px solid",
        borderColor: scrolled ? tokens.border : "transparent",
      }}
    >
      <Container maxWidth="lg" sx={{ display: "flex", alignItems: "center", gap: 2, height: { xs: 64, md: 72 } }}>
        <Brand size={34} />
        <Box component="nav" sx={{ display: { xs: "none", md: "flex" }, gap: 0.5, ml: 4 }}>
          {[
            ["How it works", "#how-it-works"],
            ["Safety", "#features"],
            ["FAQ", "#faq"],
          ].map(([label, href]) => (
            <Button key={href} href={href} variant="text" sx={{ color: "text.secondary", "&:hover": { color: "text.primary" } }}>
              {label}
            </Button>
          ))}
        </Box>
        <Box sx={{ flex: 1 }} />
        <Box sx={{ display: { xs: "none", sm: "block" } }}>
          <OnlinePill count={online} />
        </Box>
        <Box sx={{ display: { xs: "none", md: "block" } }}>
          <PwaInstallPrompt variant="button" />
        </Box>
        <Button component={Link} to="/connection" variant="contained" size="small" sx={{ minHeight: 38 }}>
          Start chatting
        </Button>
      </Container>
    </Box>
  );
}

function SectionTitle({ eyebrow, title, subtitle }) {
  return (
    <Box sx={{ textAlign: "center", maxWidth: 640, mx: "auto", mb: { xs: 5, md: 7 } }}>
      <Typography variant="overline" sx={{ color: tokens.pinkText }}>
        {eyebrow}
      </Typography>
      <Typography variant="h3" component="h2" sx={{ fontSize: { xs: "1.9rem", md: "2.6rem" }, mt: 1 }}>
        {title}
      </Typography>
      {subtitle && (
        <Typography color="text.secondary" sx={{ mt: 2, fontSize: { md: "1.1rem" } }}>
          {subtitle}
        </Typography>
      )}
    </Box>
  );
}

const LandingPage = () => {
  const online = useOnlineCount();
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const go = (mode) => {
    dispatch(setChatType(mode));
    navigate("/connection");
  };

  return (
    <Box sx={{ bgcolor: "background.default", minHeight: "100vh", overflowX: "hidden" }}>
      <Header online={online} />

      {/* ------------------------------------------------------------ Hero */}
      <Box component="main" sx={{ position: "relative" }}>
        <Box
          aria-hidden
          sx={{
            position: "absolute",
            inset: 0,
            background:
              "radial-gradient(60% 50% at 75% 30%, rgba(124,58,237,0.18) 0%, transparent 70%), radial-gradient(50% 40% at 15% 20%, rgba(225,29,116,0.16) 0%, transparent 70%)",
          }}
        />
        <FloatingHearts count={10} />
        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1, pt: { xs: 5, md: 10 }, pb: { xs: 8, md: 14 } }}>
          <Grid container spacing={{ xs: 6, md: 8 }} alignItems="center">
            <Grid item xs={12} md={6} sx={{ textAlign: { xs: "center", md: "left" } }}>
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.5,
                  py: 0.5,
                  mb: 3,
                  borderRadius: 999,
                  border: `1px solid ${tokens.borderStrong}`,
                  bgcolor: "rgba(255,255,255,0.03)",
                  fontSize: 13,
                  fontWeight: 700,
                  color: "text.secondary",
                }}
              >
                Free · No sign-up · 18+
              </Box>
              <Typography variant="h1" sx={{ fontSize: { xs: "2.6rem", sm: "3.4rem", md: "4.2rem" } }}>
                Meet someone new,{" "}
                <Box component="span" sx={gradientText}>
                  in one tap.
                </Box>
              </Typography>
              <Typography
                color="text.secondary"
                sx={{ mt: 3, fontSize: { xs: "1.05rem", md: "1.2rem" }, lineHeight: 1.65, maxWidth: 520, mx: { xs: "auto", md: 0 } }}
              >
                Random video or text chat with people who share your interests. No accounts, no swiping,
                nothing recorded.
              </Typography>

              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.5}
                sx={{ mt: 4, justifyContent: { xs: "center", md: "flex-start" } }}
              >
                <Button size="large" variant="contained" endIcon={<ArrowForwardIcon />} onClick={() => go("video")}>
                  Start video chat
                </Button>
                <Button size="large" variant="outlined" startIcon={<ChatBubbleOutlineIcon />} onClick={() => go("text")}>
                  Text chat instead
                </Button>
              </Stack>

              <Stack
                direction="row"
                spacing={{ xs: 2, sm: 3 }}
                useFlexGap
                flexWrap="wrap"
                sx={{ mt: 4, justifyContent: { xs: "center", md: "flex-start" }, color: "text.secondary" }}
              >
                {[
                  [PersonOffOutlinedIcon, "No account needed"],
                  [LockOutlinedIcon, "Never recorded"],
                  [FlagOutlinedIcon, "Report & block"],
                ].map(([Icon, label]) => (
                  <Box key={label} sx={{ display: "flex", alignItems: "center", gap: 0.75, fontSize: 14, fontWeight: 600 }}>
                    <Icon sx={{ fontSize: 18, color: tokens.pinkText }} />
                    {label}
                  </Box>
                ))}
              </Stack>
              <Box sx={{ display: { xs: "flex", sm: "none" }, justifyContent: "center", mt: 3 }}>
                <OnlinePill count={online} />
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <HeroMockup />
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* ---------------------------------------------------- How it works */}
      <Box id="how-it-works" component="section" sx={{ py: { xs: 8, md: 12 }, scrollMarginTop: 72 }}>
        <Container maxWidth="lg">
          <SectionTitle eyebrow="How it works" title="From hello to new friend in seconds" />
          <Grid container spacing={3}>
            {STEPS.map((step, i) => (
              <Grid item xs={12} md={4} key={step.title}>
                <Box sx={{ display: "flex", gap: 2, alignItems: "flex-start" }}>
                  <Box
                    sx={{
                      flexShrink: 0,
                      width: 44,
                      height: 44,
                      borderRadius: "14px",
                      display: "grid",
                      placeItems: "center",
                      fontWeight: 800,
                      background: tokens.gradient,
                      boxShadow: tokens.glow,
                    }}
                  >
                    {i + 1}
                  </Box>
                  <Box>
                    <Typography variant="h6" component="h3">
                      {step.title}
                    </Typography>
                    <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                      {step.body}
                    </Typography>
                  </Box>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* -------------------------------------------------------- Features */}
      <Box id="features" component="section" sx={{ py: { xs: 8, md: 12 }, scrollMarginTop: 72 }}>
        <Container maxWidth="lg">
          <SectionTitle
            eyebrow="Why MeshTalk"
            title="Fun with strangers, without the sketchy parts"
            subtitle="Built for good conversations: easy to start, easy to leave, and safe by default."
          />
          <Grid container spacing={2.5}>
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              const wide = i === 0 || i === 3;
              return (
                <Grid item xs={12} md={wide ? 7 : 5} key={f.title}>
                  <Box
                    sx={{
                      height: "100%",
                      p: { xs: 3, md: 4 },
                      borderRadius: 5,
                      bgcolor: tokens.surface,
                      border: `1px solid ${tokens.border}`,
                      transition: "border-color .2s, transform .2s",
                      "&:hover": { borderColor: tokens.borderStrong, transform: "translateY(-2px)" },
                    }}
                  >
                    <Box
                      sx={{
                        width: 44,
                        height: 44,
                        borderRadius: "14px",
                        display: "grid",
                        placeItems: "center",
                        bgcolor: "rgba(225,29,116,0.14)",
                        color: tokens.pinkText,
                        mb: 2.5,
                      }}
                    >
                      <Icon />
                    </Box>
                    <Typography variant="h5" component="h3" sx={{ fontSize: "1.3rem" }}>
                      {f.title}
                    </Typography>
                    <Typography color="text.secondary" sx={{ mt: 1, lineHeight: 1.65 }}>
                      {f.body}
                    </Typography>
                    {f.visual && (
                      <Stack direction="row" useFlexGap flexWrap="wrap" spacing={1} sx={{ mt: 2.5 }}>
                        {f.visual.map((v, j) => (
                          <Box
                            key={v}
                            sx={{
                              px: 1.5,
                              py: 0.5,
                              borderRadius: 999,
                              fontSize: 13,
                              fontWeight: 700,
                              border: `1px solid ${j < 2 ? "transparent" : tokens.borderStrong}`,
                              background: j < 2 ? tokens.gradient : "transparent",
                              color: j < 2 ? "#fff" : "text.secondary",
                            }}
                          >
                            {v}
                          </Box>
                        ))}
                      </Stack>
                    )}
                  </Box>
                </Grid>
              );
            })}
          </Grid>
        </Container>
      </Box>

      {/* ------------------------------------------------------------- FAQ */}
      <Box id="faq" component="section" sx={{ py: { xs: 8, md: 12 }, scrollMarginTop: 72 }}>
        <Container maxWidth="md">
          <SectionTitle eyebrow="FAQ" title="Questions, answered" />
          <Box sx={{ borderTop: `1px solid ${tokens.border}` }}>
            {FAQ.map(({ q, a }) => (
              <Accordion key={q}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ py: 1 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: { md: "1.05rem" } }}>{q}</Typography>
                </AccordionSummary>
                <AccordionDetails sx={{ pt: 0, pb: 3 }}>
                  <Typography color="text.secondary" sx={{ lineHeight: 1.7 }}>
                    {a}
                  </Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Box>
        </Container>
      </Box>

      {/* ------------------------------------------------------- Final CTA */}
      <Box component="section" sx={{ pb: { xs: 8, md: 12 } }}>
        <Container maxWidth="lg">
          <Box
            sx={{
              position: "relative",
              overflow: "hidden",
              borderRadius: 6,
              px: { xs: 3, md: 8 },
              py: { xs: 6, md: 8 },
              textAlign: "center",
              background: "linear-gradient(135deg, rgba(225,29,116,0.22) 0%, rgba(124,58,237,0.22) 100%)",
              border: `1px solid ${tokens.borderStrong}`,
            }}
          >
            <Typography variant="h3" component="h2" sx={{ fontSize: { xs: "1.9rem", md: "2.6rem" } }}>
              Your next great conversation is one tap away.
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 2, mb: 4 }}>
              No sign-up. Works in your browser on phone and desktop.
            </Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "center", alignItems: "center" }}>
              <Button size="large" variant="contained" endIcon={<ArrowForwardIcon />} onClick={() => go("video")}>
                Start chatting
              </Button>
              <OnlinePill count={online} />
            </Stack>
          </Box>
        </Container>
      </Box>

      {/* ---------------------------------------------------------- Footer */}
      <Box component="footer" sx={{ borderTop: `1px solid ${tokens.border}`, py: 5 }}>
        <Container
          maxWidth="lg"
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "flex-start", md: "center" },
            gap: 3,
          }}
        >
          <Box>
            <Brand size={30} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              © {new Date().getFullYear()} MeshTalk · For adults 18+
            </Typography>
          </Box>
          <Box sx={{ flex: 1 }} />
          <Stack direction="row" useFlexGap flexWrap="wrap" spacing={{ xs: 2, md: 3 }}>
            {[
              ["Privacy", "/privacy-policy"],
              ["Terms", "/terms-of-service"],
              ["Community Guidelines", "/community-guidelines"],
              ["Contact", "/contact"],
            ].map(([label, to]) => (
              <Typography
                key={to}
                component={Link}
                to={to}
                variant="body2"
                sx={{ color: "text.secondary", textDecoration: "none", fontWeight: 600, "&:hover": { color: "text.primary" } }}
              >
                {label}
              </Typography>
            ))}
          </Stack>
        </Container>
      </Box>
    </Box>
  );
};

export default LandingPage;
