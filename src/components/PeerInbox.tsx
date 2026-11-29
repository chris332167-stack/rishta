import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, MessageCircle, Search, Send, UsersRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Person = { member_id: string; display_name: string; age: number; city: string; area: string; gender: string; profession: string; education: string; sect: string; marital_status: string; about: string; looking_for: string; photo_blurred: boolean; photo_url?: string };
type Thread = { id: string; member_a: string; member_b: string };
type Message = { id: string; thread_id: string; sender_id: string; body: string; created_at: string };
type Conversation = { thread: Thread; person: Person; messages: Message[] };
type Props = { targetMemberId?: string; initialMessage?: string };
const PeerInbox = ({ targetMemberId, initialMessage = "" }: Props) => {
  const [userId, setUserId] = useState("");
  const [directory, setDirectory] = useState<Person[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const autoOpenedTarget = useRef("");
  const refresh = useCallback(async () => {
    const { data: auth, error: authError } = await supabase.auth.getUser();
    if (authError || !auth.user) { setError("Sign in to start private member conversations."); return; }
    setUserId(auth.user.id);
    const [{ data: people, error: directoryError }, { data: threads, error: threadError }, { data: galleries }] = await Promise.all([
      supabase.rpc("list_verified_members"),
      supabase.from("peer_threads").select("id,member_a,member_b").or(`member_a.eq.${auth.user.id},member_b.eq.${auth.user.id}`),
      supabase.rpc("list_visible_member_galleries"),
    ]);
    if (directoryError || threadError) { setError(directoryError?.message || threadError?.message || "Could not load verified members."); return; }
    const visiblePaths = new Map<string, string[]>(((galleries || []) as Array<{member_id:string;gallery_paths:string[]}>).map((row)=>[row.member_id,row.gallery_paths]));
    const safePeople = await Promise.all(((people || []) as Person[]).map(async (person) => { const path=visiblePaths.get(person.member_id)?.[0]; if(!path)return person; const {data}=await supabase.storage.from("rishta-private-media").createSignedUrl(path,3600); return {...person,photo_url:data?.signedUrl}; }));
    const safeThreads = (threads || []) as Thread[];
    const { data: messages, error: messageError } = safeThreads.length ? await supabase.from("peer_messages").select("id,thread_id,sender_id,body,created_at").in("thread_id", safeThreads.map((item) => item.id)).order("created_at") : { data: [], error: null };
    if (messageError) { setError(messageError.message); return; }
    const byId = new Map(safePeople.map((person) => [person.member_id, person]));
    const rows = safeThreads.flatMap((thread) => { const otherId = thread.member_a === auth.user.id ? thread.member_b : thread.member_a; const person = byId.get(otherId); if (!person) return []; return [{ thread, person, messages: ((messages || []) as Message[]).filter((message) => message.thread_id === thread.id) }]; });
    setDirectory(safePeople); setConversations(rows); setError("");
  }, []);
  useEffect(() => { void refresh(); const channel = supabase.channel("humraaz-peer-messages").on("postgres_changes", { event: "*", schema: "public", table: "peer_messages" }, () => void refresh()).subscribe(); return () => { void supabase.removeChannel(channel); }; }, [refresh]);
  useEffect(() => { if (!targetMemberId || !directory.length || autoOpenedTarget.current === targetMemberId) return; const person = directory.find((item) => item.member_id === targetMemberId); if (!person) return; autoOpenedTarget.current = targetMemberId; void (async () => { setBusy(true); try { const { data: threadId, error: threadError } = await supabase.rpc("start_peer_chat", { target_user_id: targetMemberId }); if (threadError) throw threadError; const clean = initialMessage.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 5000); if (clean) { const { error: messageError } = await supabase.from("peer_messages").insert({ thread_id: threadId, sender_id: userId, body: clean }); if (messageError) throw messageError; } setSelected(threadId as string); await refresh(); } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not open that conversation."); } finally { setBusy(false); } })(); }, [targetMemberId, initialMessage, directory, userId, refresh]);
  const filtered = useMemo(() => directory.filter((person) => `${person.display_name} ${person.city} ${person.profession} ${person.education} ${person.sect} ${person.marital_status}`.toLowerCase().includes(search.toLowerCase())), [directory, search]);
  const openChat = async (person: Person) => {
    setBusy(true); setError("");
    try { const { data, error: rpcError } = await supabase.rpc("start_peer_chat", { target_user_id: person.member_id }); if (rpcError) throw rpcError; setSelected(data as string); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not open that conversation."); }
    finally { setBusy(false); }
  };
  const blockMember = async () => { if (!current || !window.confirm(`Block ${current.person.display_name}? They will no longer appear in your member directory or chat.`)) return; const { error: blockError } = await supabase.from("peer_blocks").insert({ user_id: userId, blocked_user_id: current.person.member_id }); if (blockError) { setError(blockError.message); return; } setSelected(null); await refresh(); };
  const send = async (event: React.FormEvent) => {
    event.preventDefault(); const clean = draft.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, 5000); if (!clean || !selected || busy) return; setBusy(true); setError("");
    try { const { error: sendError } = await supabase.from("peer_messages").insert({ thread_id: selected, sender_id: userId, body: clean }); if (sendError) throw sendError; setDraft(""); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Message could not be sent."); }
    finally { setBusy(false); }
  };
  const current = conversations.find((item) => item.thread.id === selected);
  return <section className="peer-inbox"><header><div><span className="eyebrow"><UsersRound size={14}/> VERIFIED MEMBER CHAT</span><h2>Talk with real members</h2><p>Private one-to-one conversations with verified Humraaz members.</p></div>{selected&&<button className="peer-back" onClick={()=>setSelected(null)}><ArrowLeft size={15}/> Members</button>}</header>{error&&<p className="admin-error" role="alert">{error}</p>}<div className="peer-layout"><aside className={`peer-directory ${selected?"mobile-hidden":""}`}><label className="peer-search"><Search size={15}/><input value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search verified members"/></label><div className="peer-list-title">Verified introductions <span>{filtered.length}</span></div>{filtered.map((person)=><button className={`peer-person ${selected===conversations.find((item)=>item.person.member_id===person.member_id)?.thread.id?"active":""}`} key={person.member_id} disabled={busy} onClick={()=>void openChat(person)}><span className="peer-avatar">{person.photo_url?<img src={person.photo_url} alt=""/>:person.display_name?.[0]?.toUpperCase()||"H"}</span><span><b>{person.display_name}{person.age?`, ${person.age}`:""}</b><small>{person.city}{person.profession?` · ${person.profession}`:""}</small></span><MessageCircle size={15}/></button>)}{!filtered.length&&<div className="peer-empty"><UsersRound size={20}/><b>No verified members yet</b><span>Verified, visible Humraaz profiles appear here.</span></div>}</aside><main className={`peer-conversation ${selected?"show":""}`}>{current?<><div className="peer-chat-header"><span className="peer-avatar">{current.person.photo_url?<img src={current.person.photo_url} alt=""/>:current.person.display_name?.[0]?.toUpperCase()||"H"}</span><div><b>{current.person.display_name}</b><small>{current.person.city} · verified member</small></div><button className="peer-block-button" onClick={()=>void blockMember()}>Block</button></div><div className="peer-member-summary"><b>{current.person.profession || "Verified Humraaz member"}</b><span>{current.person.education} · {current.person.sect} · {current.person.marital_status}</span>{current.person.about&&<p>{current.person.about}</p>}{current.person.looking_for&&<small>Looking for: {current.person.looking_for}</small>}</div><div className="peer-messages">{current.messages.length?current.messages.map((item)=><div key={item.id} className={`peer-message ${item.sender_id===userId?"mine":"theirs"}`}><p>{item.body}</p><small>{new Date(item.created_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</small></div>):<div className="peer-empty"><MessageCircle size={22}/><b>Say Assalam-o-Alaikum</b><span>Start with a kind, respectful introduction.</span></div>}</div><form className="peer-compose" onSubmit={send}><input value={draft} onChange={(event)=>setDraft(event.target.value)} placeholder="Write a respectful message…" maxLength={5000}/><button disabled={busy||!draft.trim()} aria-label="Send message"><Send size={17}/></button></form></>:<div className="peer-empty"><MessageCircle size={25}/><b>Start a real conversation</b><span>Choose a verified member to message privately.</span></div>}</main></div></section>;
};
export default PeerInbox;
