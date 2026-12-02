import { lazy, Suspense } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { Box, CircularProgress } from "@mui/material";
import LandingPage from "./pages/LandingPage";

// Only the landing page ships in the main bundle; everything else loads on demand.
const ConnectionPage = lazy(() => import("./pages/ConnectionPage"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const CommunityGuidelines = lazy(() => import("./pages/CommunityGuidelines"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const NotFound = lazy(() => import("./pages/NotFound"));

// BASE_URL comes from `base` in vite.config.js ("/mesh-talk/" on GitHub Pages).
const basename = import.meta.env.BASE_URL.replace(/\/$/, "") || "/";

const Loading = () => (
  <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", bgcolor: "background.default" }}>
    <CircularProgress color="primary" size={28} />
  </Box>
);

const AppRouter = () => (
  <Router basename={basename}>
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/connection" element={<ConnectionPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/community-guidelines" element={<CommunityGuidelines />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  </Router>
);

export default AppRouter;
