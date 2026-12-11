import { useState, type FormEvent } from "react";
import { ArrowLeft, Send } from "lucide-react";
import LocalChatAttachment from "@/components/LocalChatAttachment";
import LocalChatMediaComposer from "@/components/LocalChatMediaComposer";
import { requestHumraazReply } from "@/lib/humraazChat";
import { store, type ChatMessage } from "@/lib/rishtaStore";
import { errorMessage } from "@/lib/errorMessage";
import { showError } from "@/utils/toast";
import type { PakistaniProfile } from "@/data/pakistaniProfiles";
import "@/components/sample-profile-chat.css";

type Props = { profile: PakistaniProfile; messages: ChatMessage[]; onBack: () => void };
type Turn = { role: "user" | "assistant"; content: string };

const SampleProfileChat = ({ profile, messages, onBack }: Props) => {
  const [draft, setDraft] = useState("");
  const [replying, setReplying] = useState(false);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim().slice(0, 2000);
    if (!text || replying) return;

    const history: Turn[] = [...messages, { id: "current", from: "me", text, createdAt: new Date().toISOString() }]
      .filter((message) => message.text.trim())
      .slice(-10)
      .map((message) => ({ role: (message.from === "me" ? "user" : "assistant") as Turn["role"], content: message.text }));

    store.addMessage(profile.id, text, "me");
    setDraft("");
    setReplying(true);
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 500));
      const reply = await requestHumraazReply(profile, history);
      store.addMessage(profile.id, reply, "humraaz-ai", true);
    } catch (cause) {
      const message = `Sample chat reply failed: ${errorMessage(cause)}`;
      showError(message);
    } finally {
      setReplying(false);
    }
  };

  const sendAttachment = async (attachment: NonNullable<ChatMessage["attachment"]>) => {
    store.addMessage(profile.id, "", "me", false, attachment);
  };

  return <div className="hub-local-chat sample-profile-chat">
    <button className="hub-back" type="button" onClick={onBack}><ArrowLeft size={15}/> Back to inbox</button>
    <header><b>{profile.name}</b><span>Sample profile · AI-assisted demo chat, not a real member conversation.</span></header>
    <div className="hub-local-messages">
      {messages.map((message) => <article key={message.id} className={message.from === "me" ? "mine" : "theirs"}>
        {message.automated && <small>Humraaz AI guide</small>}
        {message.attachment ? <LocalChatAttachment attachment={message.attachment}/> : <p>{message.text}</p>}
      </article>)}
      {replying && <p className="sample-chat-typing" role="status">Humraaz AI guide is replying…</p>}
    </div>
    <form onSubmit={(event) => void send(event)}>
      <LocalChatMediaComposer disabled={replying} onAttachment={sendAttachment}/>
      <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Message this sample profile…" maxLength={2000} disabled={replying}/>
      <button type="submit" disabled={!draft.trim() || replying} aria-label="Send message"><Send size={16}/></button>
    </form>
  </div>;
};

export default SampleProfileChat;
