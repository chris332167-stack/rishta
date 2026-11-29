import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Square } from "lucide-react";
import { newDemoAttachmentId, saveDemoAttachment } from "@/lib/demoMedia";
import type { ChatMessage } from "@/lib/rishtaStore";

type Attachment = NonNullable<ChatMessage["attachment"]>;
type Props = { disabled: boolean; onAttachment: (attachment: Attachment) => Promise<void> };
const maxImageBytes = 10 * 1024 * 1024;
const maxAudioBytes = 5 * 1024 * 1024;

const LocalChatMediaComposer = ({ disabled, onAttachment }: Props) => {
  const picker = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const chunks = useRef<Blob[]>([]);
  const stopTimer = useRef<number | undefined>(undefined);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const stopTracks = () => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; };

  useEffect(() => () => {
    if (stopTimer.current) window.clearTimeout(stopTimer.current);
    if (recorder.current?.state === "recording") {
      recorder.current.onstop = null;
      recorder.current.stop();
    }
    stopTracks();
  }, []);

  const saveAttachment = async (file: File, kind: Attachment["kind"]) => {
    const id = newDemoAttachmentId();
    setBusy(true);
    setError("");
    try {
      await saveDemoAttachment(id, file);
      await onAttachment({ id, kind, mimeType: file.type, name: file.name });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this attachment on this device.");
    } finally {
      setBusy(false);
    }
  };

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
        if (stopTimer.current) window.clearTimeout(stopTimer.current);
        if (!blob.size) { setError("No audio was recorded. Please try again."); return; }
        if (blob.size > maxAudioBytes) { setError("Voice notes must be 5 MB or smaller. Please record a shorter message."); return; }
        const extension = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        void saveAttachment(new File([blob], `voice-message.${extension}`, { type: blob.type }), "audio");
      };
      active.start();
      setRecording(true);
      stopTimer.current = window.setTimeout(() => { if (active.state === "recording") active.stop(); }, 30000);
    } catch (cause) {
      stopTracks();
      setError(cause instanceof Error ? cause.message : "Allow microphone access to record a voice message.");
    }
  };

  return <div className="local-media-tools">
    <button type="button" disabled={disabled || busy || recording} aria-label="Attach an image" title="Attach an image" onClick={() => picker.current?.click()}><ImagePlus size={17}/></button>
    <input ref={picker} className="peer-media-picker" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => {
      const file = event.currentTarget.files?.[0];
      event.currentTarget.value = "";
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Choose a JPEG, PNG, or WebP image."); return; }
      if (file.size > maxImageBytes) { setError("Images must be 10 MB or smaller."); return; }
      void saveAttachment(file, "image");
    }}/>
    <button type="button" disabled={disabled || busy} aria-label={recording ? "Stop voice recording" : "Record a voice message"} title={recording ? "Stop recording" : "Record a voice message"} className={recording ? "recording" : ""} onClick={() => recording ? recorder.current?.stop() : void startRecording()}>{recording ? <Square size={15}/> : <Mic size={17}/>}</button>
    {error && <small className="local-media-error" role="alert">{error}</small>}
  </div>;
};

export default LocalChatMediaComposer;
