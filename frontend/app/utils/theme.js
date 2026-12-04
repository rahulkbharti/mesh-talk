import { alpha, createTheme } from "@mui/material";

/**
 * Design tokens. Colours were picked for WCAG AA:
 *  - white text on `primary` / `gradient` buttons ≥ 4.5:1 (5.7:1 or better)
 *  - `primaryText`, `textGradient` and `textMuted` on the background ≥ 7:1
 */
export const tokens = {
  bg: "#0C0A10",
  surface: "#16131C",
  surfaceRaised: "#1E1A26",
  border: "rgba(255, 255, 255, 0.08)",
  borderStrong: "rgba(255, 255, 255, 0.16)",
  text: "#F6F3F8",
  textMuted: "#ABA4B6",
  primary: "#4F46E5",
  primaryText: "#A5B4FC",
  violet: "#7C3AED",
  violetText: "#C4B5FD",
  accent: "#F472B6",
  green: "#2FD38A",
  red: "#FF5A5F",
  gradient: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)",
  // For large headline text on the dark background (the button gradient is too dark there).
  textGradient: "linear-gradient(135deg, #A5B4FC 0%, #C084FC 55%, #F472B6 100%)",
  glow: "0 10px 30px rgba(79, 70, 229, 0.35)",
  glass: "rgba(12, 10, 16, 0.55)",
  radius: 16,
  font: '"Plus Jakarta Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
};

const theme = createTheme({
  palette: {
    mode: "dark",
    primary: { main: tokens.primary, light: tokens.primaryText, dark: "#B8155D", contrastText: "#fff" },
    secondary: { main: tokens.violet, light: tokens.violetText, contrastText: "#fff" },
    success: { main: tokens.green },
    error: { main: tokens.red },
    background: { default: tokens.bg, paper: tokens.surface },
    text: { primary: tokens.text, secondary: tokens.textMuted },
    divider: tokens.border,
  },
  // Base unit for `borderRadius: n` in sx (n × 4px). Components set their own radii below.
  shape: { borderRadius: 4 },
  typography: {
    fontFamily: tokens.font,
    h1: { fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.05 },
    h2: { fontWeight: 800, letterSpacing: "-0.03em", lineHeight: 1.1 },
    h3: { fontWeight: 800, letterSpacing: "-0.025em", lineHeight: 1.15 },
    h4: { fontWeight: 700, letterSpacing: "-0.02em" },
    h5: { fontWeight: 700, letterSpacing: "-0.01em" },
    h6: { fontWeight: 700 },
    subtitle1: { fontWeight: 600 },
    button: { fontWeight: 700, textTransform: "none", letterSpacing: 0 },
    overline: { fontWeight: 700, letterSpacing: "0.12em" },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { backgroundColor: tokens.bg, WebkitFontSmoothing: "antialiased" },
        "::selection": { background: alpha(tokens.primary, 0.45) },
        "*:focus-visible": { outline: `2px solid ${tokens.primaryText}`, outlineOffset: 2 },
        "@media (prefers-reduced-motion: reduce)": {
          "*, *::before, *::after": { animationDuration: "0.01ms !important", transitionDuration: "0.01ms !important" },
        },
      },
    },
    MuiPaper: {
      // Remove MUI's grey "elevation overlay" in dark mode; we use borders instead.
      styleOverrides: { root: { backgroundImage: "none" } },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: {
        root: { borderRadius: 999, paddingInline: 20, minHeight: 40 },
        sizeLarge: { minHeight: 52, paddingInline: 28, fontSize: "1rem" },
        containedPrimary: {
          background: tokens.gradient,
          boxShadow: tokens.glow,
          "&:hover": { background: tokens.gradient, filter: "brightness(1.08)", boxShadow: tokens.glow },
          "&.Mui-disabled": { background: tokens.surfaceRaised, color: tokens.textMuted, boxShadow: "none" },
        },
        outlined: {
          borderColor: tokens.borderStrong,
          color: tokens.text,
          "&:hover": { borderColor: tokens.primaryText, backgroundColor: alpha(tokens.primary, 0.08) },
        },
        text: { color: tokens.text, "&:hover": { backgroundColor: alpha("#fff", 0.06) } },
      },
    },
    MuiIconButton: {
      styleOverrides: { root: { "&:hover": { backgroundColor: alpha("#fff", 0.08) } } },
    },
    MuiChip: {
      styleOverrides: {
        root: { fontWeight: 600, borderRadius: 999 },
        outlined: { borderColor: tokens.borderStrong },
        colorPrimary: { background: alpha(tokens.primary, 0.18), color: tokens.primaryText },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: tokens.surface,
          border: `1px solid ${tokens.border}`,
          borderRadius: 20,
          boxShadow: "0 30px 80px rgba(0,0,0,0.6)",
        },
      },
    },
    MuiDialogTitle: { styleOverrides: { root: { fontWeight: 800, fontSize: "1.25rem", paddingBottom: 4 } } },
    MuiBackdrop: {
      styleOverrides: { root: { backgroundColor: "rgba(6, 4, 10, 0.72)", backdropFilter: "blur(6px)" } },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 999,
          backgroundColor: tokens.surfaceRaised,
          "& .MuiOutlinedInput-notchedOutline": { borderColor: tokens.border },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: tokens.borderStrong },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: tokens.primaryText, borderWidth: 1 },
          "&.MuiInputBase-multiline": { borderRadius: 16 },
        },
        input: { paddingInline: 18 },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: { backgroundColor: tokens.surfaceRaised, borderRadius: 999, padding: 4, gap: 4 },
        grouped: { border: 0, borderRadius: "999px !important" },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
          color: tokens.textMuted,
          paddingInline: 14,
          "&.Mui-selected": { background: tokens.gradient, color: "#fff" },
          "&.Mui-selected:hover": { background: tokens.gradient, filter: "brightness(1.08)" },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: { backgroundColor: tokens.surfaceRaised, border: `1px solid ${tokens.border}`, fontSize: 12, fontWeight: 600 },
      },
    },
    MuiAccordion: {
      defaultProps: { disableGutters: true, elevation: 0 },
      styleOverrides: {
        root: {
          backgroundColor: "transparent",
          borderBottom: `1px solid ${tokens.border}`,
          "&::before": { display: "none" },
        },
      },
    },
    MuiLink: { styleOverrides: { root: { color: tokens.primaryText } } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 14 } } },
  },
});

export default theme;
