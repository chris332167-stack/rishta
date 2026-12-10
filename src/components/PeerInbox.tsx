import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Bot, ChevronDown, MessageCircle, Search, Send, UsersRound, Volume2 } from "lucide-react";
import { playProfileVoice, speakHumraaz, stopHumraazVoice, voiceGenderForProfile, generateHumraazAudio } from "@/lib/humraazVoice";
import PeerMediaComposer from "@/components/PeerMediaComposer";
import { signedMediaUrl, signedPeerMediaUrl, uploadPeerAttachment } from "@/lib/supabaseSync";
import { showError } from "@/utils/toast";
import { errorMessage } from "@/lib/errorMessage";
import { supabase } from "@/integrations/supabase/client";

type Person = { member_id: string; display_name: string; age: number; city: string; area: string; gender: string; profession: string; education: string; sect: string; marital_status: string; about: string; looking_for: string; photo_blurred: boolean; photo_url?: string; voice_sample_url?: string };
type Thread = { id: string; member_a: string; member_b: string };
type Message = { id: string; thread_id: string; sender_id: string | null; body: string; created_at: string; is_bot?: boolean; media_kind?: "image" | "audio"; media_url?: string | null; media_type?: "image" | "audio" | null };
type Conversation = { thread: Thread; person: Person; messages: Message[] };
type LocalPerson = { id: number; name: string; photo: string; city: string; profession: string };
type Props = { targetMemberId?: string; initialMessage?: string; localPeople: LocalPerson[]; onOpenLocalChat: (id: number | "concierge") => void };
const attachment = (body: string) => { try { const value = JSON.parse(body) as { kind?: string; path?: string }; return (value.kind === "image" || value.kind === "audio") && value.path ? value as { kind: "image" | "audio"; path: string } : null; } catch { return null; } };
const PeerInbox = ({ targetMemberId, initialMessage = "", localPeople, onOpenLocalChat }: Props) => {
  const [userId, setUserId] = useState("");
  const [directory, setDirectory] = useState<Person[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [speakingMessage, setSpeakingMessage] = useState<string | null>(null);
  const autoOpenedTarget = useRef("");
  const messagesEnd = useRef<HTMLDivElement>(null);
  const refresh = useCallback(async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError || new Error("Sign in to access your private inbox.");
      setUserId(user.id);
      const [{ data: people, error: peopleError }, { data: threads, error: threadError }, { data: galleries, error: galleryError }] = await Promise.all([
        supabase.rpc("list_verified_members"),
        supabase.from("peer_threads").select("id,member_a,member_b").or(`member_a.eq.${user.id},member_b.eq.${user.id}`),
        supabase.rpc("list_visible_member_galleries"),
      ]);
      const details = [peopleError && `Member directory: ${errorMessage(peopleError)}`, threadError && `Threads: ${errorMessage(threadError)}`, galleryError && `Gallery listing: ${errorMessage(galleryError)}`].filter(Boolean);
      const photos = new Map<string, string[]>(((galleries || []) as Array<{ member_id: string; gallery_paths: string[] }>).map((row) => [row.member_id, row.gallery_paths || []]));
      const safePeople = await Promise.all(((people || []) as Person[]).filter((person) => person.member_id !== user.id).map(async (person) => {
        const path = photos.get(person.member_id)?.[0];
        return path ? { ...person, photo_url: await signedMediaUrl(path).catch(() => undefined) } : person;
      }));
      const safeThreads = (threads || []) as Thread[];
      const { data: rows, error: messageError } = !threadError && safeThreads.length
        ? await supabase.from("peer_messages").select("id,thread_id,sender_id,body,created_at,is_bot,media_url,media_type").in("thread_id", safeThreads.map((thread) => thread.id)).order("created_at")
        : { data: [], error: null };
      if (messageError) details.push(`Messages: ${errorMessage(messageError)}`);
      const hydrated = await Promise.all(((rows || []) as Message[]).map(async (message) => {
        const legacy = attachment(message.body);
        const path = message.media_url || legacy?.path;
        const kind = message.media_type || legacy?.kind;
        if (!path || (kind !== "image" && kind !== "audio")) return message;
        try { return { ...message, media_kind: kind, media_url: await signedPeerMediaUrl(path) }; }
        catch (cause) { details.push(`Attachment ${message.id}: ${errorMessage(cause)}`); return { ...message, media_kind: kind }; }
      }));
      const byId = new Map(safePeople.map((person) => [person.member_id, person]));
      const result = safeThreads.flatMap((thread) => {
        const otherId = thread.member_a === user.id ? thread.member_b : thread.member_a;
        const person = byId.get(otherId) || { member_id: otherId, display_name: "Humraaz member", age: 0, city: "Pakistan", area: "", gender: "", profession: "", education: "", sect: "", marital_status: "", about: "", looking_for: "", photo_blurred: true };
        return [{ thread, person, messages: hydrated.filter((message) => message.thread_id === thread.id) }];
      });
      setDirectory(safePeople);
      setConversations(result);
      if (details.length) {
        const message = `Inbox data warning: ${details.join(" · ")}`;
        setError(message);
        showError(message);
      } else setError("");
    } catch (cause) {
      const message = `Inbox refresh failed: ${errorMessage(cause)}`;
      setError(message);
      showError(message);
    }
  }, []);
  useEffect(() => { void refresh(); const channel = supabase.channel("humraaz-peer-messages").on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () => void refresh()).subscribe(); return () => { void supabase.removeChannel(channel); stopHumraazVoice(); }; }, [refresh]);
  useEffect(() => {
    if (!targetMemberId || autoOpenedTarget.current === targetMemberId) return;
    autoOpenedTarget.current = targetMemberId;
    void (async () => {
      setBusy(true); setError("");
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) throw authError || new Error("Sign in to start a private conversation.");
        setUserId(user.id);
        const { data: threadId, error: threadError } = await supabase.rpc("start_peer_chat", { target_user_id: targetMemberId });
        if (threadError) throw threadError;
        if (initialMessage.trim()) {
          const { error: sendError } = await supabase.from("peer_messages").insert({ thread_id: threadId, sender_id: user.id, body: initialMessage.trim().slice(0, 5000) });
          if (sendError) throw sendError;
        }
        await refresh(); setSelected(threadId as string);
      } catch (cause) { setError(`start_peer_chat failed: ${errorMessage(cause)}`); }
      finally { setBusy(false); }
    })();
  }, [targetMemberId, initialMessage, refresh]);
  const filtered = useMemo(() => directory.filter((person) => `${person.display_name} ${person.city} ${person.profession} ${person.education} ${person.sect} ${person.marital_status}`.toLowerCase().includes(search.toLowerCase())), [directory, search]);
  const openChat = async (person: Person) => {
    setBusy(true); setError("");
    try { const { data, error: rpcError } = await supabase.rpc("start_peer_chat", { target_user_id: person.member_id }); if (rpcError) throw rpcError; setSelected(data as string); await refresh(); }
    catch (cause) { setError(`start_peer_chat failed: ${errorMessage(cause)}`); }
    finally { setBusy(false); }
  };
  const current = conversations.find((item) => item.thread.id === selected);
  const blockMember = async () => {
    if (!current || busy || !window.confirm(`Block ${current.person.display_name}? They will no longer appear in your directory or chat.`)) return;
    setBusy(true); setError("");
    try { const { error: blockError } = await supabase.from("peer_blocks").insert({ user_id: userId, blocked_user_id: current.person.member_id }); if (blockError) throw blockError; setSelected(null); await refresh(); }
    catch (cause) { const message = `Blocking this member failed: ${errorMessage(cause)}`; setError(message); showError(message); }
    finally { setBusy(false); }
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = draft.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 5000);
    if (!clean || !selected || busy) return;
    setBusy(true); setError("");
    try { const { error: sendError } = await supabase.from("peer_messages").insert({ thread_id: selected, sender_id: userId, body: clean }); if (sendError) throw sendError; setDraft(""); await refresh(); }
    catch (cause) { const message = `Message send failed: ${errorMessage(cause)}`; setError(message); showError(message); }
    finally { setBusy(false); }
  };
  const replyWithVoice = async (threadId: string, person: Person) => {
    const reply = "Shukriya for sharing your voice note. Aap araam se apni baat share karein. What would you like to know about my profile?";
    const audio = await generateHumraazAudio(reply, voiceGenderForProfile(person.gender), person.member_id);
    const file = new File([audio], "humraaz-voice-reply.mp3", { type: "audio/mpeg" });
    const path = await uploadPeerAttachment(threadId, file);
    const body = JSON.stringify({ kind: "audio", path });
    const { error: replyError } = await supabase.rpc("send_humraaz_voice_reply", { target_thread_id: threadId, audio_body: body });
    if (replyError) throw replyError;
    void speakHumraaz(reply, voiceGenderForProfile(person.gender), undefined, person.member_id);
    await refresh();
  };
  const sendAttachment = async (file: File, kind: "image" | "audio") => {
    if (!selected || uploadingMedia) return;
    setUploadingMedia(true); setError("");
    try {
      const path = await uploadPeerAttachment(selected, file);
      const body = JSON.stringify({ kind, path });
      const { error: sendError } = await supabase.from("peer_messages").insert({ thread_id: selected, sender_id: userId, body, media_url: path, media_type: kind });
      if (sendError) throw sendError;
      await refresh();
      if (kind === "audio" && current) await replyWithVoice(selected, current.person);
    } catch (cause) { const message = `Attachment/voice reply failed: ${errorMessage(cause)}`; setError(message); showError(message); }
    finally { setUploadingMedia(false); }
  };
  const speak = (text: string, messageId: string) => {
    if (voicePlaying && speakingMessage === messageId) { stopHumraazVoice(); setVoicePlaying(false); setSpeakingMessage(null); return; }
    setSpeakingMessage(messageId);
    const person = current?.person;
    if (person) void playProfileVoice({ id: person.member_id, gender: person.gender, voice_sample_url: person.voice_sample_url }, text, (playing) => { setVoicePlaying(playing); if (!playing) setSpeakingMessage(null); });
    else void speakHumraaz(text, "female", (playing) => { setVoicePlaying(playing); if (!playing) setSpeakingMessage(null); }, messageId);
  };
  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [current?.messages.length, selected]);
  useEffect(() => {
    if (!selected || !userId) return;
    void supabase.from("chat_messages").update({ read_at: new Date().toISOString() }).eq("thread_id", selected).neq("sender_id", userId).is("read_at", null);
  }, [selected, userId, current?.messages.length]);
  const avatar = (person: Person) => <span className="peer-avatar">{person.photo_url ? <img src={person.photo_url} alt="" loading="lazy"/> : person.display_name?.[0]?.toUpperCase() || "H"}<i/></span>;
  return <section className={`peer-inbox ${selected ? "chat-open" : ""}`}>
    <header className="peer-inbox-heading"><div><span className="eyebrow"><UsersRound size={13}/> VERIFIED MEMBERS</span><h2>Inbox</h2></div><button className="peer-expand-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>Verified members <ChevronDown size={15}/></button></header>
    {error && <p className="admin-error" role="alert">{error}</p>}
    {selected && current ? <main className="peer-conversation show"><div className="peer-chat-header"><button className="peer-mobile-back" onClick={() => setSelected(null)} aria-label="Back to inbox"><ArrowLeft/></button>{avatar(current.person)}<div><b>{current.person.display_name}</b><small>{current.person.city} · Humraaz member</small></div><button className="peer-voice" onClick={() => speak(`${current.person.display_name}. ${current.person.city}. ${current.person.about}`, "profile")} aria-label="Play profile voice"><Volume2 size={17}/><span>{voicePlaying ? "Stop voice" : "Play voice"}</span></button><button className="peer-block-button" disabled={busy} onClick={() => void blockMember()}>Block</button></div><div className="peer-member-summary"><b>{current.person.profession || "Humraaz member"}</b><span>{current.person.education} · {current.person.sect} · {current.person.marital_status}</span>{current.person.about && <p>{current.person.about}</p>}</div><div className="peer-messages">{current.messages.length ? current.messages.map((item) => <div key={item.id} className={`peer-message ${item.sender_id === userId ? "mine" : "theirs"}`}>{item.media_kind === "image" && item.media_url ? <img className="peer-attachment-image" src={item.media_url} alt="Image attachment" loading="lazy"/> : item.media_kind === "audio" && item.media_url ? <audio className="peer-attachment-audio" controls preload="none" src={item.media_url}/> : <p>{item.body}</p>}<div className="peer-message-meta"><small>{item.is_bot && <Bot size={12}/>} {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>{item.sender_id !== userId && !item.media_kind && <button aria-label="Play message aloud" onClick={() => speak(item.body, item.id)}><Volume2 size={13}/></button>}</div></div>) : <div className="peer-empty"><MessageCircle size={22}/><b>Say Assalam-o-Alaikum</b><span>Start with a kind, respectful introduction.</span></div>}<div ref={messagesEnd}/></div><form className="peer-compose" onSubmit={send}><PeerMediaComposer disabled={busy || uploadingMedia} uploading={uploadingMedia} onAttachment={(file, kind) => void sendAttachment(file, kind)}/><input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a respectful message…" maxLength={5000}/><button disabled={busy || !draft.trim()} aria-label="Send message"><Send size={17}/></button></form></main> : <><div className="peer-active-row"><div className="peer-active-scroll"><button className="peer-story" onClick={() => onOpenLocalChat("concierge")}><span className="peer-avatar concierge-peer-avatar">h</span><span>Humraaz</span></button>{localPeople.map((person) => <button key={`local-story-${person.id}`} className="peer-story" onClick={() => onOpenLocalChat(person.id)}><span className="peer-avatar"><img src={person.photo} alt=""/></span><span>{person.name.split(" ")[0]}</span></button>)}{conversations.map((conversation) => <button key={conversation.thread.id} className="peer-story" onClick={() => setSelected(conversation.thread.id)}>{avatar(conversation.person)}<span>{conversation.person.display_name.split(" ")[0]}</span></button>)}</div></div><div className={`peer-member-strip ${expanded ? "expanded" : ""}`}><button onClick={() => setExpanded((value) => !value)}><UsersRound size={14}/><span>{expanded ? "Hide verified members" : "Browse verified members"}</span><small>{filtered.length}</small><ChevronDown size={14}/></button>{expanded && <><label className="peer-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search members"/></label><div className="peer-directory-grid">{filtered.map((person) => <button className="peer-person" key={person.member_id} disabled={busy} onClick={() => void openChat(person)}>{avatar(person)}<span><b>{person.display_name}{person.age ? `, ${person.age}` : ""}</b><small>{person.city}{person.profession ? ` · ${person.profession}` : ""}</small></span><MessageCircle size={15}/></button>)}</div></>}</div><div className="peer-conversation-list"><div className="peer-conversation-list-title">Messages <span>{conversations.length + localPeople.length + 1}</span></div><button className="peer-conversation-item peer-concierge-item" onClick={() => onOpenLocalChat("concierge")}><span className="peer-avatar concierge-peer-avatar">h</span><span><b>Humraaz Concierge</b><small>Safety, matching and profile help</small></span></button>{localPeople.map((person) => <button key={`local-thread-${person.id}`} className="peer-conversation-item" onClick={() => onOpenLocalChat(person.id)}><span className="peer-avatar"><img src={person.photo} alt=""/></span><span><b>{person.name}</b><small>{person.city} · {person.profession}</small></span></button>)}{conversations.map((conversation) => <button key={conversation.thread.id} className="peer-conversation-item" onClick={() => setSelected(conversation.thread.id)}>{avatar(conversation.person)}<span><b>{conversation.person.display_name}</b><small>{conversation.messages.at(-1)?.media_kind === "image" ? "Photo" : conversation.messages.at(-1)?.media_kind === "audio" ? "Voice message" : conversation.messages.at(-1)?.body || "Start a thoughtful conversation"}</small></span></button>)}{!conversations.length && !localPeople.length && <div className="peer-empty"><MessageCircle size={22}/><b>Your inbox is ready</b><span>Choose a verified member to begin.</span></div>}</div></>}
  </section>;
};
export default PeerInbox;
