import { lazy, Suspense, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Bot, Compass, Heart, LogOut, MessageCircle, Send, ShieldCheck, UserRound, Volume2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import SEOHead from "@/components/SEOHead";
import AuthFlowPanel from "@/components/AuthFlowPanel";
import ProfilePhotoGallery from "@/components/ProfilePhotoGallery";
import LiveSelfieAction from "@/components/LiveSelfieAction";
import { getStoreSnapshot, store, subscribeStore, type Member } from "@/lib/rishtaStore";
import { supabase } from "@/integrations/supabase/client";
import { loadCurrentMember, signedMediaUrl } from "@/lib/supabaseSync";
import { pakistaniProfiles } from "@/data/pakistaniProfiles";
import "./member-hub.css";
const PeerInbox = lazy(() => import("@/components/PeerInbox"));

type RemotePerson = { member_id: string; display_name: string; age: number; city: string; profession: string; education: string; sect: string; marital_status: string; about: string; looking_for: string; photo_blurred: boolean };
type DiscoveryPerson = { id: string; name: string; age: number; city: string; profession: string; education: string; about: string; image?: string; localId?: number };
const nav = [{ id: "Discover", icon: Compass }, { id: "Likes & matches", icon: Heart }, { id: "Messages", icon: MessageCircle }, { id: "Matchmaker AI", icon: Bot }, { id: "My profile", icon: UserRound }] as const;
type Section = typeof nav[number]["id"];
const MemberHub = () => {
  const data = useSyncExternalStore(subscribeStore, getStoreSnapshot, getStoreSnapshot);
  const member = data.members.find((candidate) => candidate.id === data.currentMemberId) || null;
  const [section, setSection] = useState<Section>("Discover");
  const [authMode, setAuthMode] = useState<"onboard" | "login" | "">("");
  const [remotePeople, setRemotePeople] = useState<DiscoveryPerson[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [peerTargetId, setPeerTargetId] = useState<string>();
  const [activeLocalChat, setActiveLocalChat] = useState<number | "concierge" | null>(null);
  const [localDraft, setLocalDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [botQuestion, setBotQuestion] = useState("");
  const [botMessages, setBotMessages] = useState([{ from: "bot", text: "Assalam-o-Alaikum! Main aapka Humraaz guide hoon. Family introductions, biodata, compatibility, ya safe conversations ke baare mein pooch sakte hain." }]);
  const people = useMemo(() => remotePeople.length ? remotePeople : pakistaniProfiles.map((p) => ({ id: `local-${p.id}`, localId: p.id, name: p.name, age: p.age, city: p.city, profession: p.profession, education: p.education, about: p.about, image: p.photo })), [remotePeople]);
  useEffect(() => {
    let live = true;
    const load = async () => {
      if (!member) { setRemotePeople([]); return; }
      try {
        const [{ data: rows, error }, { data: galleries }] = await Promise.all([supabase.rpc("list_verified_members"), supabase.rpc("list_visible_member_galleries")]);
        if (error) throw error;
        const galleryByMember = new Map<string, string[]>(((galleries || []) as Array<{ member_id: string; gallery_paths: string[] }>).map((row) => [row.member_id, row.gallery_paths || []]));
        const mapped = await Promise.all(((rows || []) as RemotePerson[]).map(async (row) => {
          const path = galleryByMember.get(row.member_id)?.[0];
          const image = path ? await signedMediaUrl(path).catch(() => undefined) : undefined;
          return { id: row.member_id, name: row.display_name, age: Number(row.age) || 0, city: row.city || "Pakistan", profession: row.profession || "Not shared", education: row.education || "Not shared", about: row.about || "", image };
        }));
        const { data: likes, error: likesError } = await supabase.from("member_likes").select("to_user_id").eq("from_user_id", member.id);
        if (likesError) throw likesError;
        if (live) { setRemotePeople(mapped); setLikedIds(((likes || []) as Array<{ to_user_id: string }>).map((item) => item.to_user_id)); }
      } catch (cause) { if (live) setNotice(`Discover refresh failed: ${cause instanceof Error ? cause.message : String(cause)}`); }
    };
    void load();
    return () => { live = false; };
  }, [member?.id]);
  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(async ({ data, error }) => {
      if (error) throw error;
      if (!data.session || member) return;
      const current = await loadCurrentMember();
      if (active && current) store.setAuthenticatedMember(current);
    }).catch((cause) => { if (active) setNotice(`Session restore failed: ${cause instanceof Error ? cause.message : String(cause)}`); });
    return () => { active = false; };
  }, [member?.id]);
  useEffect(() => { if (!member) return; void loadCurrentMember().then((updated) => { if (updated) store.setAuthenticatedMember(updated); }).catch((cause) => setNotice(`Profile refresh failed: ${cause instanceof Error ? cause.message : String(cause)}`)); }, [member?.id]);
  const toast = (text: string) => { setNotice(text); window.setTimeout(() => setNotice((current) => current === text ? "" : current), 6000); };
  const like = async (person: DiscoveryPerson) => {
    if (!member) { setAuthMode("login"); return; }
    if (!person.localId) {
      setBusyId(person.id);
      try {
        const { error } = await supabase.from("member_likes").upsert({ from_user_id: member.id, to_user_id: person.id }, { onConflict: "from_user_id,to_user_id" });
        if (error) throw error;
        setLikedIds((previous) => previous.includes(person.id) ? previous : [...previous, person.id]);
        toast("Your interest has been sent.");
      } catch (cause) { toast(`Like failed: ${cause instanceof Error ? cause.message : String(cause)}`); }
      finally { setBusyId(""); }
    } else { store.like(person.localId); toast("Saved to your likes."); }
  };
  const unlike = async (id: string) => {
    if (id.startsWith("local-")) { store.unlike(Number(id.slice(6))); return; }
    if (!member) return;
    setBusyId(id);
    try {
      const { error } = await supabase.from("member_likes").delete().eq("from_user_id", member.id).eq("to_user_id", id);
      if (error) throw error;
      setLikedIds((previous) => previous.filter((value) => value !== id));
    } catch (cause) { toast(`Unlike failed: ${cause instanceof Error ? cause.message : String(cause)}`); }
    finally { setBusyId(""); }
  };
  const openConversation = (person: DiscoveryPerson) => {
    if (person.localId) { store.like(person.localId); setActiveLocalChat(person.localId); setSection("Messages"); return; }
    setPeerTargetId(person.id);
    setSection("Messages");
  };
  const localPeople = pakistaniProfiles.slice(0, 8).map((p) => ({ id: p.id, name: p.name, photo: p.photo, city: p.city, profession: p.profession }));
  const localMessages = activeLocalChat === null ? [] : data.chats[String(activeLocalChat)] || [];
  const askAdvisor = (event: FormEvent) => {
    event.preventDefault();
    const question = botQuestion.trim();
    if (!question) return;
    const q = question.toLowerCase();
    const answer = /safe|safety|scam|money|paise/.test(q) ? "Apni safety ko pehle rakhein: shuru mein app ke andar baat karein, paise ya ID documents share na karein, aur kisi trusted family member ko batayein." : /family|parents|guardian|wali/.test(q) ? "Bilkul, family ki involvement aapki marzi se honi chahiye. Pehle respectful baat-cheet karein, phir dono taraf ki raza-mandi se parents ko involve karein." : /biodata|profile/.test(q) ? "Achi rishta biodata mein age, city, education, profession, family values aur partner preferences shamil karein. Sensitive ID documents kabhi share na karein." : /match|compatible|partner|rishta|shaadi/.test(q) ? "Compatibility ki bunyaad shared values aur khuli guftagu hai. Aap family values, deen, education, ya city preference mein sab se zyada kya dhoond rahe hain?" : "Samajh gaya. Aap apni pace se guftagu shuru karein. Kya aap family expectations, pehle message, ya safety ke baare mein poochna chahenge?";
    setBotMessages((messages) => [...messages, { from: "you", text: question }, { from: "bot", text: answer }]);
    setBotQuestion("");
    window.dispatchEvent(new CustomEvent("humraaz:advisor-reply", { detail: { text: answer, gender: member?.gender === "Female" ? "female" : "male" } }));
  };
  const sendLocalMessage = (event: FormEvent) => {
    event.preventDefault();
    const clean = localDraft.trim().slice(0, 2000);
    if (!clean || activeLocalChat === null || activeLocalChat === "concierge") return;
    store.addMessage(activeLocalChat, clean);
    setLocalDraft("");
  };
  return <div className="member-hub"><SEOHead/><header className="hub-header"><a className="brand" href="/">Humraaz<span className="brand-period">.</span></a><nav aria-label="Main navigation">{nav.map(({ id, icon: Icon }) => <button type="button" className={section === id ? "active" : ""} key={id} onClick={() => setSection(id)}><Icon size={17}/><span>{id}</span></button>)}</nav><div className="hub-account">{member ? <><span>{member.name}</span><button aria-label="Sign out" onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) { toast(`Sign out failed: ${error.message}`); return; } store.logout(); setSection("Discover"); }}><LogOut size={16}/></button></> : <><Button variant="ghost" onClick={() => setAuthMode("login")}>Sign in</Button><Button onClick={() => setAuthMode("onboard")}>Create account</Button></>}</div></header>
    {member && ((member.galleryPhotos?.length || 0) < 3 || member.selfieStatus !== "Verified") && <aside className="hub-status" role="status"><ShieldCheck size={18}/><span>{(member.galleryPhotos?.length || 0) < 3 && `Add ${3 - (member.galleryPhotos?.length || 0)} profile photo${3 - (member.galleryPhotos?.length || 0) === 1 ? "" : "s"} when ready. `}{member.selfieStatus !== "Verified" && "Selfie review is pending or incomplete. "}You can continue using Discover, Likes, Inbox, and Profile.</span><button onClick={() => setSection("My profile")}>Complete profile</button></aside>}
    {notice && <div className="hub-notice" role="alert"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}
    {!member && <section className="hub-welcome"><span className="eyebrow">THOUGHTFUL INTRODUCTIONS</span><h1>A meaningful connection<br/><em>starts with hello.</em></h1><p>Create an account with email and password. Add profile details, photos, and selfie verification later.</p><div><Button onClick={() => setAuthMode("onboard")}>Create your account</Button><Button variant="outline" onClick={() => setAuthMode("login")}>Sign in</Button></div></section>}
    {member && <main className="hub-content">
      {section === "Discover" && <section><div className="hub-title"><div><span className="eyebrow">MADE FOR YOU</span><h1>Discover <em>profiles.</em></h1><p>Explore introductions at your own pace.</p></div><button onClick={() => window.location.reload()}>Refresh</button></div><div className="hub-cards">{people.map((person) => <article className="hub-person" key={person.id}>{person.image ? <img src={person.image} alt={`${person.name}'s profile`} loading="lazy"/> : <div className="hub-avatar">{person.name[0]}</div>}<div><h2>{person.name}{person.age ? `, ${person.age}` : ""}</h2><p>{person.city} · {person.profession}</p><small>{person.education}</small><p>{person.about}</p><div className="hub-actions"><button disabled={busyId === person.id || likedIds.includes(person.id) || Boolean(person.localId && data.likes.includes(person.localId))} onClick={() => void like(person)}><Heart size={15}/>{likedIds.includes(person.id) || Boolean(person.localId && data.likes.includes(person.localId)) ? "Liked" : busyId === person.id ? "Saving…" : "Like"}</button><button onClick={() => openConversation(person)}>Message</button></div></div></article>)}</div>{!people.length && <p>No verified profiles are available yet. Try again later.</p>}</section>}
      {section === "Likes & matches" && <section><div className="hub-title"><div><span className="eyebrow">YOUR CONNECTIONS</span><h1>Your <em>likes.</em></h1></div></div><div className="hub-cards">{people.filter((person) => likedIds.includes(person.id) || (person.localId && data.likes.includes(person.localId))).map((person) => <article className="hub-person" key={person.id}>{person.image && <img src={person.image} alt=""/>}<div><h2>{person.name}</h2><p>{person.city} · {person.profession}</p><div className="hub-actions"><button onClick={() => void unlike(person.id)} disabled={busyId === person.id}>Unlike</button><button onClick={() => openConversation(person)}>Open chat</button></div></div></article>)}</div></section>}
      {section === "Messages" && <section><div className="hub-title"><div><span className="eyebrow">YOUR CONVERSATIONS</span><h1>Inbox</h1></div></div>{activeLocalChat !== null && activeLocalChat !== "concierge" ? <div className="hub-local-chat"><button className="hub-back" onClick={() => setActiveLocalChat(null)}>← Back to inbox</button><b>{pakistaniProfiles.find((p) => p.id === activeLocalChat)?.name}</b><div className="hub-local-messages">{localMessages.map((message) => <p key={message.id} className={message.from === "me" ? "mine" : "theirs"}>{message.attachment ? message.attachment.name : message.text}</p>)}</div><form onSubmit={sendLocalMessage}><input value={localDraft} onChange={(event) => setLocalDraft(event.target.value)} placeholder="Write a thoughtful message…" maxLength={2000}/><button type="submit" disabled={!localDraft.trim()}>Send</button></form></div> : <Suspense fallback={<p>Opening your inbox…</p>}><PeerInbox targetMemberId={peerTargetId} localPeople={localPeople} onOpenLocalChat={(id) => { setPeerTargetId(undefined); setActiveLocalChat(id); }}/></Suspense>}</section>}
      {section === "My profile" && <section><div className="hub-title"><div><span className="eyebrow">YOUR STORY, YOUR WAY</span><h1>My <em>profile.</em></h1><p>{member.name} · {member.email}</p></div></div>{(member.selfieStatus !== "Verified" || !member.selfiePath) && <LiveSelfieAction member={member} onSaved={() => { toast("Selfie submitted for review."); void loadCurrentMember().then((updated) => updated && store.setAuthenticatedMember(updated)); }}/>}<ProfilePhotoGallery member={member}/></section>}
    </main>}
    <Dialog open={Boolean(authMode)} onOpenChange={(open) => { if (!open) setAuthMode(""); }}><DialogContent className="rishta-dialog wide-dialog"><DialogHeader><DialogTitle>{authMode === "onboard" ? "Create your Humraaz account" : "Welcome back"}</DialogTitle></DialogHeader>{authMode && <AuthFlowPanel mode={authMode} onModeChange={(mode) => setAuthMode(mode)} onClose={() => setAuthMode("")} onAuthenticated={(user: Member) => { store.setAuthenticatedMember(user); setAuthMode(""); setSection("Discover"); }}/>}</DialogContent></Dialog>
  </div>;
};
export default MemberHub;
