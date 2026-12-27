import { lazy, Suspense } from "react";
import AndroidDownloadPrompt from "@/components/AndroidDownloadPrompt";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./App.css";
import "./components/rishta-enhancements.css";
import "./components/luxury.css";
import "./components/mobile-overhaul.css";
import "./components/mobile-fixes.css";
import "./components/mobile-native-shell.css";
import "./components/local-demo-media.css";
import "./components/audit-responsive.css";
import "./components/public-landing.css";
import "./components/public-seo-pages.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import NotFound from "./pages/NotFound";

declare global {
  interface Window {
    dataLayer: Array<Record<string, unknown>>;
  }
}

const RouteTracking = () => {
  const location = useLocation();
  useEffect(() => {
    const privatePath = /^\/(admin(?:\/|$)|auth\/callback$|reset-password$|discover(?:\/|$)|chat(?:\/|$)|inbox(?:\/|$)|profile(?:\/|$))/.test(location.pathname);
    let robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    robots.content = privatePath ? "noindex, nofollow" : "index, follow";
    window.dataLayer = window.dataLayer || [];
    const pagePath = `${location.pathname}${location.search}${location.hash}`;
    window.dataLayer.push({
      event: "spa_page_view",
      page_path: pagePath,
      page_location: window.location.origin + pagePath,
      page_title: document.title,
    });
  }, [location.pathname, location.search, location.hash]);
  return null;
};

const Index = lazy(() => import("./pages/MemberHub"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminRecovery = lazy(() => import("./pages/AdminRecovery"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const PasswordReset = lazy(() => import("./pages/PasswordReset"));
const Download = lazy(() => import("./pages/Download"));
const HowItWorks = lazy(() => import("./pages/HowItWorks"));
const Safety = lazy(() => import("./pages/Safety"));
const FAQ = lazy(() => import("./pages/FAQ"));
const CityMatchmaking = lazy(() => import("./pages/CityMatchmaking"));

const queryClient = new QueryClient();
const pageLoading = <main className="admin-login"><div className="admin-login-card"><span className="brand-mark">h</span><p>Opening Humraaz…</p></div></main>;

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteTracking />
        <Suspense fallback={pageLoading}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin/forgot-password" element={<AdminRecovery />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/reset-password" element={<PasswordReset />} />
            <Route path="/download" element={<Download />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/safety" element={<Safety />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/matchmaking/:city" element={<CityMatchmaking />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <AndroidDownloadPrompt />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
