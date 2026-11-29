import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Square } from "lucide-react";

type Props = { disabled: boolean; onAttachment: (file: File, kind: "image" | "audio") => void };
const PeerMediaComposer = ({ disabled, onAttachment }: Props) => {
  const picker = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const stopTracks = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; };
  useEffect(() => () => { if (recorder.current?.state === "recording") recorder.current.stop(); stopTracks(); }, []);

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
        const blob = new Blob(chunks.current, { type: active.mimeType || "audio/webm" });
        stopTracks();
        setRecording(false);
        if (blob.size > 5 * 1024 * 1024) { setError("Voice notes must be under 5 MB. Please record a shorter message."); return; }
        const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        onAttachment(new File([blob], `voice-message.${extension}`, { type: blob.type }), "audio");
      };
      active.start();
      setRecording(true);
      window.setTimeout(() => { if (active.state === "recording") active.stop(); }, 30000);
    } catch (cause) {
      stopTracks();
      setError(cause instanceof Error ? cause.message : "Allow microphone access to record a voice message.");
    }
  };

  return <div className="peer-media-tools">
    <button type="button" disabled={disabled || recording} aria-label="Attach an image" title="Attach image" onClick={() => picker.current?.click()}><ImagePlus size={18}/></button>
    <input ref={picker} className="peer-media-picker" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (!file) return; if (file.size > 10 * 1024 * 1024) { setError("Images must be 10 MB or smaller."); event.currentTarget.value = ""; return; } setError(""); onAttachment(file, "image"); event.currentTarget.value = ""; }}/>
    <button type="button" disabled={disabled} aria-label={recording ? "Stop recording" : "Record voice message"} title={recording ? "Stop recording" : "Record voice message"} className={recording ? "recording" : ""} onClick={() => recording ? recorder.current?.stop() : void startRecording()}>{recording ? <Square size={16}/> : <Mic size={18}/>}</button>
    {error && <small className="peer-media-error" role="alert">{error}</small>}
  </div>;
};
export default PeerMediaComposer;
