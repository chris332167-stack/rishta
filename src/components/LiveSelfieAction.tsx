import { memo, useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw } from "lucide-react";
import { store, type Member } from "@/lib/rishtaStore";
import { submitLiveSelfie } from "@/lib/supabaseSync";
import { errorMessage } from "@/lib/errorMessage";
import "@/components/live-selfie-action.css";

type Props = { member: Member; onSaved: () => void };
const LiveSelfieAction = memo(({ member, onSaved }: Props) => {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [frame, setFrame] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const needsInitialSelfie = !member.selfiePath && member.selfieStatus !== "Verified";
  const stop = () => {
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    if (video.current) {
      video.current.pause();
      video.current.srcObject = null;
    }
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    setError("");
    setSaved(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is unavailable. Open Humraaz on HTTPS and allow camera access.");
      return;
    }
    stop();
    try {
      const active = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (!video.current) {
        active.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = active;
      video.current.srcObject = active;
      await video.current.play();
    } catch (cause) {
      stop();
      const detail = cause instanceof Error ? cause.message : "unknown camera error";
      setError(`camera.getUserMedia failed: ${detail}. Allow camera access to capture a live selfie. Gallery uploads cannot be used for verification.`);
    }
  };

  const capture = () => {
    const el = video.current;
    if (!el || el.readyState < 2) {
      setError("Wait for the camera preview before capturing.");
      return;
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 720 / Math.max(el.videoWidth, el.videoHeight));
    canvas.width = Math.round(el.videoWidth * scale);
    canvas.height = Math.round(el.videoHeight * scale);
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Could not capture the camera frame. Please try again.");
      return;
    }
    context.drawImage(el, 0, 0, canvas.width, canvas.height);
    const capturedFrame = canvas.toDataURL("image/jpeg", 0.78);
    stop();
    setFrame(capturedFrame);
  };

  const submit = async () => {
    if (!frame || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const selfiePath = await submitLiveSelfie(frame);
      const next = { ...member, selfieData: undefined, selfiePath, selfieStatus: "pending" as const, adminReason: undefined };
      store.setAuthenticatedMember(next);
      setFrame("");
      stop();
      setSaved(true);
      onSaved();
    } catch (cause) {
      setError(`submitLiveSelfie failed: ${errorMessage(cause)}. Check the active session and private-media owner-folder policy, then retry.`);
    } finally {
      setSubmitting(false);
    }
  };

  if (saved || (member.selfieStatus === "pending" && member.selfiePath)) {
    return <section className="selfie-action-card selfie-action-compact" role="status"><p className="selfie-action-saved"><Check size={15}/> Selfie submitted — pending admin review</p></section>;
  }

  return <section className="selfie-action-card" role="region" aria-labelledby="selfie-action-title">
    <div><b id="selfie-action-title">{needsInitialSelfie ? "Complete live selfie verification" : "Humraaz needs a new live selfie"}</b><p>{needsInitialSelfie ? "Capture a live selfie with your camera so our team can verify your profile. Your selfie remains private during review." : member.adminReason || "Our team couldn’t verify the earlier selfie. Please retake it in clear lighting; your profile stays private while it’s reviewed."}</p></div>
    {frame ? <img className="selfie-action-preview" src={frame} alt="Captured live selfie preview"/> : <div className="selfie-action-camera"><video ref={video} muted playsInline/><span><Camera size={20}/></span></div>}
    {error && <p className="admin-error" role="alert">{error}</p>}
    {saved && <p className="selfie-action-saved"><Check size={15}/> Your new selfie is submitted. We’ll notify you after review.</p>}
    <div className="selfie-action-buttons">{frame ? <><button type="button" disabled={submitting} onClick={() => { setFrame(""); void start(); }}><RefreshCw size={14}/> Retake</button><button type="button" disabled={submitting} onClick={() => void submit()}>{submitting ? "Submitting…" : "Submit for review"}</button></> : <><button type="button" onClick={() => void start()}><Camera size={14}/> Start camera</button><button type="button" onClick={capture}>Capture live selfie</button></>}</div>
  </section>;
});

export default LiveSelfieAction;
