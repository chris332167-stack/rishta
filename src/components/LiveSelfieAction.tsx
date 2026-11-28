import { useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw } from "lucide-react";
import { store, type Member } from "@/lib/rishtaStore";
import { submitLiveSelfie } from "@/lib/supabaseSync";

type Props = { member: Member; onSaved: () => void };
const LiveSelfieAction = ({ member, onSaved }: Props) => {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [frame, setFrame] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const stop = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; };
  useEffect(() => () => stop(), []);
  const start = async () => {
    setError(""); setSaved(false);
    if (!navigator.mediaDevices?.getUserMedia) { setError("Camera access is unavailable. Open Humraaz on HTTPS and allow camera access."); return; }
    stop();
    try { const active = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }); stream.current = active; if (video.current) { video.current.srcObject = active; await video.current.play(); } }
    catch { stop(); setError("Allow camera access to capture a live selfie. Gallery uploads cannot be used for verification."); }
  };
  const capture = () => { const el = video.current; if (!el || el.readyState < 2) { setError("Wait for the camera preview before capturing."); return; } const canvas = document.createElement("canvas"); canvas.width = el.videoWidth; canvas.height = el.videoHeight; const context = canvas.getContext("2d"); if (!context) { setError("Could not capture the camera frame. Please try again."); return; } context.drawImage(el, 0, 0); setFrame(canvas.toDataURL("image/jpeg", 0.86)); stop(); };
  const submit = async () => { if (!frame || submitting) return; setSubmitting(true); setError(""); try { await submitLiveSelfie(frame); const next = { ...member, selfieData: frame, selfieStatus: "Selfie Pending Verification" as const, adminReason: undefined }; store.setAuthenticatedMember(next); onSaved(); setSaved(true); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not submit selfie."); } finally { setSubmitting(false); } };
  return <section className="selfie-action-card" role="dialog" aria-labelledby="selfie-action-title"><div><b id="selfie-action-title">Humraaz needs a new live selfie</b><p>{member.adminReason || "Our team couldn’t verify the earlier selfie. Please retake it in clear lighting; your profile stays private while it’s reviewed."}</p></div>{frame ? <img className="selfie-action-preview" src={frame} alt="Captured live selfie preview"/> : <div className="selfie-action-camera"><video ref={video} muted playsInline/><span><Camera size={20}/></span></div>}{error && <p className="admin-error" role="alert">{error}</p>}{saved && <p className="selfie-action-saved"><Check size={15}/> Your new selfie is submitted. We’ll notify you after review.</p>}<div className="selfie-action-buttons">{frame ? <><button type="button" disabled={submitting} onClick={() => { setFrame(""); void start(); }}><RefreshCw size={14}/> Retake</button><button type="button" disabled={submitting} onClick={() => void submit()}>{submitting?"Submitting…":"Submit for review"}</button></> : <><button type="button" onClick={() => void start()}><Camera size={14}/> Start camera</button><button type="button" onClick={capture}>Capture live selfie</button></>}</div></section>;
};
export default LiveSelfieAction;
