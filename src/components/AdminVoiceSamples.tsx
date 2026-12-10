import { useRef, useState } from "react";
import { Music2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import "@/components/admin-voice-samples.css";

type Member = { id: string; display_name: string | null; voice_sample_url?: string | null };
type Props = { members: Member[]; onSaved: () => void };
const AdminVoiceSamples = ({ members, onSaved }: Props) => {
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const inputs = useRef<Record<string, HTMLInputElement | null>>({});
  const upload = async (member: Member, file?: File) => {
    if (!file) return;
    setError("");
    const type = file.type.toLowerCase();
    const extension = file.name.toLowerCase().split(".").pop();
    if (!((type === "audio/mpeg" && extension === "mp3") || ((type === "audio/mp4" || type === "audio/x-m4a") && extension === "m4a"))) {
      setError("Choose an MP3 or M4A audio clip.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("Voice clips must be 15 MB or smaller.");
      return;
    }
    setBusyId(member.id);
    try {
      const path = `profiles/${member.id}/${crypto.randomUUID()}.${extension}`;
      const { error: uploadError } = await supabase.storage.from("voice-samples").upload(path, file, { contentType: type, upsert: false });
      if (uploadError) throw uploadError;
      const { data } = supabase.storage.from("voice-samples").getPublicUrl(path);
      const { error: assignError } = await supabase.rpc("admin_set_voice_sample", { target_member_id: member.id, sample_url: data.publicUrl });
      if (assignError) throw assignError;
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not assign this voice clip.");
    } finally {
      setBusyId("");
      const input = inputs.current[member.id];
      if (input) input.value = "";
    }
  };
  const clear = async (member: Member) => {
    setError("");
    setBusyId(member.id);
    try {
      const { error: assignError } = await supabase.rpc("admin_set_voice_sample", { target_member_id: member.id, sample_url: null });
      if (assignError) throw assignError;
      onSaved();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not remove the assigned voice clip.");
    } finally { setBusyId(""); }
  };
  return <section className="admin-voice-samples" aria-labelledby="voice-sample-heading">
    <div className="admin-voice-samples-heading"><Music2 size={19}/><div><h3 id="voice-sample-heading">Profile voice samples</h3><p>Assign a short MP3 or M4A introduction. Clips are served from the public voice-samples bucket.</p></div></div>
    {error && <p className="admin-error" role="alert">{error}</p>}
    <div className="admin-voice-sample-list">{members.map((member) => <article className="admin-voice-sample-row" key={member.id}>
      <div><b>{member.display_name || "Member"}</b><small>{member.voice_sample_url ? "Voice sample assigned" : "No voice sample assigned"}</small></div>
      {member.voice_sample_url && <audio controls preload="none" src={member.voice_sample_url} aria-label={`${member.display_name || "Member"} assigned voice sample`}/>}
      <input ref={(element) => { inputs.current[member.id] = element; }} type="file" accept=".mp3,.m4a,audio/mpeg,audio/mp4,audio/x-m4a" className="sr-only" onChange={(event) => void upload(member, event.currentTarget.files?.[0])}/>
      <button type="button" disabled={busyId === member.id} onClick={() => inputs.current[member.id]?.click()}><Upload size={14}/>{busyId === member.id ? "Saving…" : member.voice_sample_url ? "Replace" : "Upload clip"}</button>
      {member.voice_sample_url && <button type="button" disabled={busyId === member.id} className="admin-voice-remove" onClick={() => void clear(member)}>Remove</button>}
    </article>)}</div>
  </section>;
};
export default AdminVoiceSamples;
