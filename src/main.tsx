import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./globals.css";
import "@/components/profile-photo-framing.css";
import "@/components/signup-upgrades.css";
import "@/components/auth-flow.css";
import "@/components/feature-upgrades.css";
import "@/components/peer-inbox.css";
import "@/components/peer-inbox-redesign.css";
import "@/components/inbox-notifications.css";
import "@/components/selfie-capture.css";
import "@/components/landing-sections.css";
import { initRishtaStore } from "@/lib/rishtaStore";

void initRishtaStore();
createRoot(document.getElementById("root")!).render(<App />);
