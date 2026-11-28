import { useEffect, useRef, useState } from "react";
import { Camera, Check, RefreshCw } from "lucide-react";
import { store, type Member } from "@/lib/rishtaStore";
import { submitLiveSelfie } from "@/lib/supabaseSync";

type Props = { member: Member };
const LiveSelfieAction = ({ member }: Props) => {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [frame, setFrame] = useState("");
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const stop = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; };
  useEffect(() => () => stop(), []);
  const start = async () => { setError(""); setSaved(false); try { const active = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } }); stream.current = active; if (video.current) { video.current.srcObject = active; await video.current.play(); } } catch { setError("Allow camera access to capture a live selfie. Gallery uploads cannot be used for verification."); } };
  const capture = () => { const el = video.current; if (!el || el.readyState < 2) { setError("Wait for the camera preview before capturing."); return; } const canvas = document.createElement("canvas"); canvas.width = el.videoWidth; canvas.height = el.videoHeight; const context = canvas.getContext("2d"); if (!context) return; context.drawImage(el, 0, 0); setFrame(canvas.toDataURL("image/jpeg", 0.86)); stop(); };
  const submit = async () => { try { await submitLiveSelfie(frame); const next = { ...member, selfieData: frame, selfieStatus: "Selfie Pending Verification" as const, adminReason: undefined }; store.setAuthenticatedMember(next); setSaved(true); setError(""); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not submit selfie."); } };
  return <section className="selfie-action-card"><div><b>Action Required: Re-upload Live Selfie</b><p>{member.adminReason || "Please capture a new live camera selfie so our team can finish reviewing your profile."}</p></div>{frame ? <img className="selfie-action-preview" src={frame} alt="Captured live selfie preview"/> : <div className="selfie-action-camera"><video ref={video} muted playsInline/><span><Camera size={20}/></span></div>}{error && <p className="admin-error">{error}</p>}{saved && <p className="selfie-action-saved"><Check size={15}/> Your new selfie is submitted for review.</p>}<div className="selfie-action-buttons">{frame ? <><button onClick={() => { setFrame(""); void start(); }}><RefreshCw size={14}/> Retake</button><button onClick={() => void submit()}>Submit for review</button></> : <><button onClick={() => void start()}><Camera size={14}/> Start camera</button><button onClick={capture}>Capture live selfie</button></>}</div></section>;
};
export default LiveSelfieAction;
