import { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";

type Props = { value?: string; onChange: (value: string) => void };
const VoiceIntroRecorder = ({ value, onChange }: Props) => {
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timeout = useRef<number | null>(null);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState("");
  const release = () => { if (timeout.current !== null) window.clearTimeout(timeout.current); stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; recorder.current = null; setRecording(false); };
  useEffect(() => () => { if (recorder.current?.state === "recording") recorder.current.stop(); stream.current?.getTracks().forEach((track) => track.stop()); if (timeout.current !== null) window.clearTimeout(timeout.current); }, []);
  const start = async () => {
    setError("");
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("Voice recording is not supported in this browser.");
      const liveStream = await navigator.mediaDevices.getUserMedia({ audio: true }); stream.current = liveStream;
      const mimeType = ["audio/webm;codecs=opus", "audio/mp4"].find((type) => MediaRecorder.isTypeSupported(type));
      const instance = new MediaRecorder(liveStream, mimeType ? { mimeType } : undefined); recorder.current = instance; chunks.current = [];
      instance.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data); };
      instance.onstop = () => { const blob = new Blob(chunks.current, { type: instance.mimeType || "audio/webm" }); if (blob.size > 5 * 1024 * 1024) { setError("That recording is too large. Please try a shorter intro."); release(); return; } const reader = new FileReader(); reader.onload = () => { onChange(String(reader.result)); release(); }; reader.onerror = () => { setError("Could not save that recording. Please try again."); release(); }; reader.readAsDataURL(blob); };
      instance.start(); setRecording(true); timeout.current = window.setTimeout(() => { if (instance.state === "recording") instance.stop(); }, 15000);
    } catch (cause) { release(); setError(cause instanceof Error ? cause.message : "Please allow microphone access to record a voice intro."); }
  };
  const stop = () => { if (recorder.current?.state === "recording") recorder.current.stop(); };
  return <div className="voice-intro-recorder"><label>Voice intro <small>Record a short welcome, up to 15 seconds.</small></label><div>{recording ? <button type="button" onClick={stop}><Square size={15}/> Stop recording</button> : <button type="button" onClick={() => void start()}><Mic size={15}/>{value ? "Record again" : "Record intro"}</button>}{value && <button type="button" aria-label="Remove voice intro" onClick={() => onChange("")}><Trash2 size={15}/> Remove</button>}</div>{value && <audio controls preload="none" src={value}/>} {error && <small role="alert">{error}</small>}</div>;
};
export default VoiceIntroRecorder;
