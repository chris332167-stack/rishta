import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Download, Smartphone, X } from "lucide-react";
import "./android-download-prompt.css";

const dismissedKey = "humraaz-android-download-dismissed";

const AndroidDownloadPrompt = () => {
  const [visible, setVisible] = useState(false);
  const downloadUrl = (() => {
    const configured = import.meta.env.VITE_APK_DOWNLOAD_URL?.trim();
    return configured && (/^https?:\/\//i.test(configured) || configured.startsWith("/"))
      ? configured
      : "/humraaz.apk";
  })();

  useEffect(() => {
    const isAndroidBrowser = /Android/i.test(navigator.userAgent) && !Capacitor.isNativePlatform() && !/Capacitor/i.test(navigator.userAgent);
    const isMobile = window.matchMedia("(max-width: 800px)").matches;
    if (isAndroidBrowser && isMobile && localStorage.getItem(dismissedKey) !== "true") setVisible(true);
  }, []);

  if (!visible) return null;

  const dismiss = () => {
    localStorage.setItem(dismissedKey, "true");
    setVisible(false);
  };

  return <aside className="android-download-prompt" role="dialog" aria-label="Download the Humraaz Android app">
    <div className="android-download-icon"><Smartphone size={20}/></div>
    <div className="android-download-copy"><b>Download Humraaz Android App</b><span>Get the private, mobile-first app.</span></div>
    <a className="android-download-button" href={downloadUrl} download onClick={dismiss}><Download size={16}/> Download app</a>
    <button className="android-download-dismiss" type="button" onClick={dismiss} aria-label="Continue on the website"><X size={17}/></button>
    <button className="android-download-continue" type="button" onClick={dismiss}>Continue on web</button>
  </aside>;
};

export default AndroidDownloadPrompt;
