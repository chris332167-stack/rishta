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
import { BrowserRouter, Routes, Route } from "react-router-dom";
import NotFound from "./pages/NotFound";

const Index = lazy(() => import("./pages/MemberHub"));
const Admin = lazy(() => import("./pages/Admin"));
const AdminRecovery = lazy(() => import("./pages/AdminRecovery"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const PasswordReset = lazy(() => import("./pages/PasswordReset"));
const Download = lazy(() => import("./pages/Download"));
const HowItWorks = lazy(() => import("./pages/HowItWorks"));
const Safety = lazy(() => import("./pages/Safety"));
const FAQ = lazy(() => import("./pages/FAQ"));

const queryClient = new QueryClient();
const pageLoading = <main className="admin-login"><div className="admin-login-card"><span className="brand-mark">h</span><p>Opening Humraaz…</p></div></main>;

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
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
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
        <AndroidDownloadPrompt />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
