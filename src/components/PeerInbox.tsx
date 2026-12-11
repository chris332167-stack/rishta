import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Bot, ChevronDown, MessageCircle, Search, Send, UsersRound, Volume2 } from "lucide-react";
import { playProfileVoice, speakHumraaz, stopHumraazVoice, voiceGenderForProfile, generateHumraazAudio } from "@/lib/humraazVoice";
import PeerMediaComposer from "@/components/PeerMediaComposer";
import { signedMediaUrl, signedPeerMediaUrl, uploadPeerAttachment } from "@/lib/supabaseSync";
import { showError } from "@/utils/toast";
import { errorMessage } from "@/lib/errorMessage";
import { supabase } from "@/integrations/supabase/client";

type Person = { member_id: string; display_name: string; age: number; city: string; area: string; gender: string; profession: string; education: string; sect: string; marital_status: string; about: string; looking_for: string; photo_blurred: boolean; photo_url?: string; voice_sample_url?: string };
type Thread = { id: string; member_a: string; member_b: string; created_at: string };
type Message = { id: string; thread_id: string; sender_id: string | null; body: string; created_at: string; read_at?: string | null; is_bot?: boolean; media_kind?: "image" | "audio"; media_url?: string | null; media_type?: "image" | "audio" | null };
type Conversation = { thread: Thread; person: Person; messages: Message[] };
type LocalPerson = { id: number; name: string; photo: string; city: string; profession: string };
type Props = { targetMemberId?: string; localPeople: LocalPerson[]; onOpenLocalChat: (id: number | "concierge") => void };
const attachment = (body: string) => { try { const value = JSON.parse(body) as { kind?: string; path?: string }; return (value.kind === "image" || value.kind === "audio") && value.path ? value as { kind: "image" | "audio"; path: string } : null; } catch { return null; } };
const PeerInbox = ({ targetMemberId, localPeople, onOpenLocalChat }: Props) => {
  const [userId, setUserId] = useState("");
  const [directory, setDirectory] = useState<Person[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [pendingPerson, setPendingPerson] = useState<Person | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const [speakingMessage, setSpeakingMessage] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
    const [peerOnline, setPeerOnline] = useState(false);
    const realtimeChannel = useRef<ReturnType<typeof supabase.channel> | null>(null);
    const typingTimer = useRef<number | null>(null);
    const typingDebounce = useRef<number | null>(null);
  const autoOpenedTarget = useRef("");
  const messagesEnd = useRef<HTMLDivElement>(null);
  const refresh = useCallback(async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw authError || new Error("Sign in to access your private inbox.");
      setUserId(user.id);
      const [{ data: people, error: peopleError }, { data: threads, error: threadError }, { data: galleries, error: galleryError }] = await Promise.all([
        supabase.rpc("list_verified_members"),
        supabase.from("peer_threads").select("id,member_a,member_b,created_at").or(`member_a.eq.${user.id},member_b.eq.${user.id}`),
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
        ? await supabase.from("peer_messages").select("id,thread_id,sender_id,body,created_at,read_at,is_bot,media_url,media_type").in("thread_id", safeThreads.map((thread) => thread.id)).order("created_at")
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
      result.sort((a, b) => Date.parse(b.messages.at(-1)?.created_at || b.thread.created_at) - Date.parse(a.messages.at(-1)?.created_at || a.thread.created_at));
      setDirectory(safePeople);
      setConversations(result);
      if (details.length) { const message = `Inbox data warning: ${details.join(" · ")}`; setError(message); showError(message); }
      else setError("");
    } catch (cause) { const message = `Inbox refresh failed: ${errorMessage(cause)}`; setError(message); showError(message); }
  }, []);
  useEffect(() => { void refresh(); const channel = supabase.channel("humraaz-peer-messages").on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, () => void refresh()).subscribe(); return () => { void supabase.removeChannel(channel); stopHumraazVoice(); }; }, [refresh]);
  useEffect(() => {
    if (!targetMemberId || autoOpenedTarget.current === targetMemberId) return;
    autoOpenedTarget.current = targetMemberId;
    void (async () => {
      setError("");
      const existing = conversations.find((item) => item.person.member_id === targetMemberId);
      if (existing) { setPendingPerson(null); setSelected(existing.thread.id); return; }
      const { data, error: directoryError } = await supabase.rpc("list_verified_members");
      if (directoryError) { setError(`Member lookup failed: ${errorMessage(directoryError)}`); return; }
      const person = ((data || []) as Person[]).find((item) => item.member_id === targetMemberId);
      if (!person) { setError("That member is unavailable for a new conversation."); return; }
      setPendingPerson(person); setSelected(null);
    })();
  }, [targetMemberId, conversations]);
  const filtered = useMemo(() => directory.filter((person) => `${person.display_name} ${person.city} ${person.profession} ${person.education} ${person.sect} ${person.marital_status}`.toLowerCase().includes(search.toLowerCase())), [directory, search]);
  const openChat = (person: Person) => {
    const existing = conversations.find((item) => item.person.member_id === person.member_id);
    if (existing) { setPendingPerson(null); setSelected(existing.thread.id); }
    else { setSelected(null); setPendingPerson(person); }
  };
  const existingCurrent = conversations.find((item) => item.thread.id === selected);
  const current: Conversation | undefined = existingCurrent || (pendingPerson ? { thread: { id: "", member_a: userId, member_b: pendingPerson.member_id }, person: pendingPerson, messages: [] } : undefined);
  const blockMember = async () => {
    if (!current || !selected || busy || !window.confirm(`Block ${current.person.display_name}? They will no longer appear in your directory or chat.`)) return;
    setBusy(true); setError("");
    try { const { error: blockError } = await supabase.from("peer_blocks").insert({ user_id: userId, blocked_user_id: current.person.member_id }); if (blockError) throw blockError; setSelected(null); await refresh(); }
    catch (cause) { const message = `Blocking this member failed: ${errorMessage(cause)}`; setError(message); showError(message); }
    finally { setBusy(false); }
  };
  const send = async (event: React.FormEvent) => {
    event.preventDefault();
    const clean = draft.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 5000);
    if (!clean || busy) return;
    setBusy(true); setError("");
    try {
      let threadId = selected;
      if (!threadId && pendingPerson) {
        const { data, error: startError } = await supabase.rpc("start_peer_chat", { target_user_id: pendingPerson.member_id });
        if (startError) throw startError;
        threadId = data as string;
      }
      if (!threadId) return;
      const { error: sendError } = await supabase.from("peer_messages").insert({ thread_id: threadId, sender_id: userId, body: clean });
      if (sendError) throw sendError;
      setDraft(""); setPendingPerson(null); setSelected(threadId); await refresh();
    } catch (cause) { const message = `Message send failed: ${errorMessage(cause)}`; setError(message); showError(message); }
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
    if ((!selected && !pendingPerson) || uploadingMedia) return;
    setUploadingMedia(true); setError("");
    try {
      let threadId = selected;
      if (!threadId && pendingPerson) {
        const { data, error: startError } = await supabase.rpc("start_peer_chat", { target_user_id: pendingPerson.member_id });
        if (startError) throw startError;
        threadId = data as string;
      }
      if (!threadId) return;
      if (!selected) { const { error: firstMessageError } = await supabase.from("peer_messages").insert({ thread_id: threadId, sender_id: userId, body: kind === "audio" ? "Voice note" : "Image attachment" }); if (firstMessageError) throw firstMessageError; }
      const path = await uploadPeerAttachment(threadId, file);
      const body = JSON.stringify({ kind, path });
      const { error: sendError } = await supabase.from("peer_messages").insert({ thread_id: threadId, sender_id: userId, body, media_url: path, media_type: kind });
      if (sendError) throw sendError;
      setSelected(threadId); setPendingPerson(null); await refresh();
      if (kind === "audio" && current) await replyWithVoice(threadId, current.person);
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
  useEffect(() => {
    if (!selected || !draft || !realtimeChannel.current) return;
    const channel = realtimeChannel.current;
    void channel.send({ type: "broadcast", event: "typing", payload: { userId, typing: true } });
    if (typingDebounce.current !== null) window.clearTimeout(typingDebounce.current);
    typingDebounce.current = window.setTimeout(() => { void channel.send({ type: "broadcast", event: "typing", payload: { userId, typing: false } }); }, 900);
    return () => { if (typingDebounce.current !== null) window.clearTimeout(typingDebounce.current); };
  }, [draft, selected, userId]);
  useEffect(() => {
    if (!selected || !userId || !current) { setPeerOnline(false); setTyping(false); return; }
    const channel = supabase.channel(`peer-chat:${selected}`, { config: { private: true, presence: { key: userId } } });
    realtimeChannel.current = channel;
    channel.on("presence", { event: "sync" }, () => {
      setPeerOnline(Object.keys(channel.presenceState()).some((key) => key !== userId));
    }).on("broadcast", { event: "typing" }, ({ payload }) => {
      if (payload?.userId === userId) return;
      setTyping(Boolean(payload?.typing));
      if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
      if (payload?.typing) typingTimer.current = window.setTimeout(() => setTyping(false), 1800);
    }).subscribe(async (status) => {
      if (status === "SUBSCRIBED") await channel.track({ userId, onlineAt: new Date().toISOString() });
    });
    return () => {
      if (typingTimer.current !== null) window.clearTimeout(typingTimer.current);
      if (typingDebounce.current !== null) window.clearTimeout(typingDebounce.current);
      void supabase.removeChannel(channel);
      realtimeChannel.current = null;
    };
  }, [selected, userId, current?.person.member_id]);
  useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: "smooth" }); }, [current?.messages.length, selected]);
  useEffect(() => { if (!selected || !userId) return; void supabase.from("chat_messages").update({ read_at: new Date().toISOString() }).eq("thread_id", selected).neq("sender_id", userId).is("read_at", null); }, [selected, userId, current?.messages.length]);
  const avatar = (person: Person) => <span className="peer-avatar">{person.photo_url ? <img src={person.photo_url} alt="" loading="lazy"/> : person.display_name?.[0]?.toUpperCase() || "H"}<i/></span>;
  return <section className={`peer-inbox ${selected || pendingPerson ? "chat-open" : ""}`}>
    <header className="peer-inbox-heading"><div><span className="eyebrow"><UsersRound size={13}/> VERIFIED MEMBERS</span><h2>Inbox</h2></div><button className="peer-expand-toggle" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>Verified members <ChevronDown size={15}/></button></header>
    {error && <p className="admin-error" role="alert">{error}</p>}
    {current ? <main className="peer-conversation show"><div className="peer-chat-header"><button className="peer-mobile-back" onClick={() => { setSelected(null); setPendingPerson(null); }} aria-label="Back to inbox"><ArrowLeft/></button>{avatar(current.person)}<div><b>{current.person.display_name}</b><small>{current.person.city} · {peerOnline ? "Active now" : "Humraaz member"}</small></div><button className="peer-voice" onClick={() => speak(`${current.person.display_name}. ${current.person.city}. ${current.person.about}`, "profile")} aria-label="Play profile voice"><Volume2 size={17}/><span>{voicePlaying ? "Stop voice" : "Play voice"}</span></button>{selected && <button className="peer-block-button" disabled={busy} onClick={() => void blockMember()}>Block</button>}</div><div className="peer-member-summary"><b>{current.person.profession || "Humraaz member"}</b><span>{current.person.education} · {current.person.sect} · {current.person.marital_status}</span>{current.person.about && <p>{current.person.about}</p>}</div><div className="peer-messages">{current.messages.length ? current.messages.map((item) => <div key={item.id} className={`peer-message ${item.sender_id === userId ? "mine" : "theirs"}`}>{item.media_kind === "image" && item.media_url ? <img className="peer-attachment-image" src={item.media_url} alt="Image attachment" loading="lazy"/> : item.media_kind === "audio" && item.media_url ? <audio className="peer-attachment-audio" controls preload="none" src={item.media_url}/> : <p>{item.body}</p>}<div className="peer-message-meta"><small>{item.is_bot && <Bot size={12}/>} {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>{item.sender_id !== userId && !item.media_kind && <button aria-label="Play message aloud" onClick={() => speak(item.body, item.id)}><Volume2 size={13}/></button>}{item.sender_id === userId && <small className={item.read_at ? "peer-seen" : ""}>{item.read_at ? "✓✓ Seen" : "✓ Sent"}</small>}</div></div>) : <div className="peer-empty"><MessageCircle size={22}/><b>Say Assalam-o-Alaikum</b><span>Your first message opens this conversation.</span></div>}{typing && <div className="typing-indicator" aria-live="polite"><i/><i/><i/><span>Typing…</span></div>}<div ref={messagesEnd}/></div><form className="peer-compose" onSubmit={send}><PeerMediaComposer disabled={busy || uploadingMedia} uploading={uploadingMedia} onAttachment={(file, kind) => void sendAttachment(file, kind)}/><input value={draft} onChange={(event) => setDraft(event.target.value)} onChangeCapture={() => {}} placeholder="Write a respectful message…" maxLength={5000}/><button disabled={busy || (!draft.trim() && !pendingPerson)} aria-label="Send message"><Send size={17}/></button></form></main> : <><div className="peer-active-row"><div className="peer-active-scroll"><button className="peer-story" onClick={() => onOpenLocalChat("concierge")}><span className="peer-avatar concierge-peer-avatar">h</span><span>Humraaz</span></button>{localPeople.map((person) => <button key={`local-story-${person.id}`} className="peer-story" onClick={() => onOpenLocalChat(person.id)}><span className="peer-avatar"><img src={person.photo} alt=""/></span><span>{person.name.split(" ")[0]}</span></button>)}{conversations.map((conversation) => <button key={conversation.thread.id} className="peer-story" onClick={() => setSelected(conversation.thread.id)}>{avatar(conversation.person)}<span>{conversation.person.display_name.split(" ")[0]}</span></button>)}</div></div><div className={`peer-member-strip ${expanded ? "expanded" : ""}`}><button onClick={() => setExpanded((value) => !value)}><UsersRound size={14}/><span>{expanded ? "Hide verified members" : "Browse verified members"}</span><small>{filtered.length}</small><ChevronDown size={14}/></button>{expanded && <><label className="peer-search"><Search size={15}/><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search members"/></label><div className="peer-directory-grid">{filtered.map((person) => <button className="peer-person" key={person.member_id} disabled={busy} onClick={() => openChat(person)}>{avatar(person)}<span><b>{person.display_name}{person.age ? `, ${person.age}` : ""}</b><small>{person.city}{person.profession ? ` · ${person.profession}` : ""}</small></span><MessageCircle size={15}/></button>)}</div></>}</div><div className="peer-conversation-list"><div className="peer-conversation-list-title">Messages <span>{conversations.length}</span></div><button className="peer-conversation-item peer-concierge-item" onClick={() => onOpenLocalChat("concierge")}><span className="peer-avatar concierge-peer-avatar">h</span><span><b>Humraaz Concierge</b><small>Safety, matching and profile help</small></span></button>{conversations.map((conversation) => <button key={conversation.thread.id} className="peer-conversation-item" onClick={() => setSelected(conversation.thread.id)}>{avatar(conversation.person)}<span><b>{conversation.person.display_name}</b><small>{conversation.messages.at(-1)?.media_kind === "image" ? "Photo" : conversation.messages.at(-1)?.media_kind === "audio" ? "Voice message" : conversation.messages.at(-1)?.body || "Start a thoughtful conversation"}</small></span></button>)}{!conversations.length && <div className="peer-empty"><MessageCircle size={22}/><b>Your inbox is ready</b><span>Choose a verified member; a thread begins when you send your first message.</span></div>}</div></>}
  </section>;
};
export default PeerInbox;
