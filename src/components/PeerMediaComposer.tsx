import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Square } from "lucide-react";
import { showError } from "@/utils/toast";

type Props = { disabled: boolean; uploading?: boolean; onAttachment: (file: File, kind: "image" | "audio") => void };
const PeerMediaComposer = ({ disabled, uploading = false, onAttachment }: Props) => {
  const picker = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stopTimer = useRef<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const stopTracks = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; };
  const clearStopTimer = () => { if (stopTimer.current !== null) window.clearTimeout(stopTimer.current); stopTimer.current = null; };
  useEffect(() => () => { clearStopTimer(); if (recorder.current?.state === "recording") recorder.current.stop(); stopTracks(); }, []);

  const startRecording = async () => {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Voice recording is not supported in this browser.");
      const liveStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.current = liveStream;
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((type) => MediaRecorder.isTypeSupported(type));
      const active = new MediaRecorder(liveStream, mimeType ? { mimeType } : undefined);
      recorder.current = active;
      chunks.current = [];
      active.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
      active.onstop = () => {
        clearStopTimer();
        const blob = new Blob(chunks.current, { type: active.mimeType || "audio/webm" });
        stopTracks();
        setRecording(false);
        recorder.current = null;
        if (blob.size > 5 * 1024 * 1024) { const message = "Voice notes must be under 5 MB. Please record a shorter message."; setError(message); showError(message); return; }
        if (!blob.size) { const message = "No audio was captured. Please try recording again."; setError(message); showError(message); return; }
        const contentType = blob.type.split(";")[0] || "audio/webm";
        const extension = contentType === "audio/mp4" ? "m4a" : contentType === "audio/ogg" ? "ogg" : "webm";
        onAttachment(new File([blob], `voice-message.${extension}`, { type: contentType }), "audio");
      };
      active.onerror = () => {
        clearStopTimer();
        stopTracks();
        setRecording(false);
        const message = "The microphone recording failed. Check microphone permission and try again.";
        setError(message);
        showError(message);
      };
      active.start();
      setRecording(true);
      stopTimer.current = window.setTimeout(() => { if (active.state === "recording") active.stop(); }, 30000);
    } catch (cause) {
      stopTracks();
      const message = cause instanceof DOMException && cause.name === "NotAllowedError"
        ? "Microphone permission was denied. Allow microphone access in your browser settings to record a voice note."
        : cause instanceof Error ? cause.message : "Allow microphone access to record a voice message.";
      setError(message);
      showError(message);
    }
  };

  return <div className="peer-media-tools" aria-busy={uploading}>
    <button type="button" disabled={disabled || recording} aria-label="Attach an image" title="Attach image" onClick={() => picker.current?.click()}><ImagePlus size={18}/></button>
    <input ref={picker} className="peer-media-picker" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { const message = "Images must be 10 MB or smaller."; setError(message); showError(message); event.currentTarget.value = ""; return; } setError(""); onAttachment(file, "image"); event.currentTarget.value = ""; }}/>
    <button type="button" disabled={disabled} aria-label={recording ? "Stop recording" : "Record voice message"} title={recording ? "Stop recording" : "Record voice message"} className={recording ? "recording" : ""} onClick={() => recording ? recorder.current?.stop() : void startRecording()}>{recording ? <Square size={16}/> : <Mic size={18}/>}</button>
    {recording && <small className="peer-media-status" aria-live="polite">Recording…</small>}
    {uploading && <small className="peer-media-status" aria-live="polite">Sending media…</small>}
    {error && <small className="peer-media-error" role="alert">{error}</small>}
  </div>;
};
export default PeerMediaComposer;
