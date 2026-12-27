import { lazy, Suspense, useEffect, useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import { Bot, Compass, Heart, LogOut, MessageCircle, Send, ShieldCheck, UserRound, Volume2, Sparkles } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import SEOHead from "@/components/SEOHead";
import AuthFlowPanel from "@/components/AuthFlowPanel";
import ProfilePhotoGallery from "@/components/ProfilePhotoGallery";
import LiveSelfieAction from "@/components/LiveSelfieAction";
import HubDiscoveryCard, { type HubProfile } from "@/components/HubDiscoveryCard";
import SampleProfileChat from "@/components/SampleProfileChat";
import { getStoreSnapshot, store, subscribeStore, type Member } from "@/lib/rishtaStore";
import { supabase } from "@/integrations/supabase/client";
import { loadCurrentMember, signedMediaUrl } from "@/lib/supabaseSync";
import { errorMessage } from "@/lib/errorMessage";
import { speakHumraaz } from "@/lib/humraazVoice";
import { pakistaniProfiles } from "@/data/pakistaniProfiles";
import "./member-hub.css";
import "@/components/hub-discovery-upgrades.css";
import "@/components/hub-activity-pill.css";
import "@/components/sample-profile-card.css";
const PeerInbox = lazy(() => import("@/components/PeerInbox"));

type RemotePerson = { member_id: string; display_name: string; age: number; city: string; area: string; gender: string; profession: string; education: string; sect: string; marital_status: string; about: string; looking_for: string; photo_blurred: boolean; height: string; religion: string; caste: string; family_type: string; father_occupation: string; mother_occupation: string; siblings: number; voice_intro_path?: string; voice_sample_url?: string; mother_tongue?: string; marriage_timeline?: string; interests?: string[]; is_verified?: boolean };
type DiscoveryPerson = HubProfile & { localId?: number };
type DiscoveryFilter = "All" | "Same City" | "Verified" | "Voice Intro";
const nav = [{ id: "Discover", icon: Compass }, { id: "Likes & matches", icon: Heart }, { id: "Messages", icon: MessageCircle }, { id: "Matchmaker AI", icon: Bot }, { id: "My profile", icon: UserRound }] as const;
type Section = typeof nav[number]["id"];
const activityLabels = ["Active now", "Active 5m ago", "Active 10m ago", "Active 1h ago", "Active 6h ago"];
const seedPeople: DiscoveryPerson[] = pakistaniProfiles.map((p) => ({ id: `local-${p.id}`, localId: p.id, name: p.name, age: p.age, city: p.city, area: "", gender: p.gender, profession: p.profession, education: p.education, sect: p.sect, maritalStatus: p.maritalStatus, about: p.about, lookingFor: p.lookingFor, photoBlurred: Boolean(p.photoBlurred), height: p.height, religion: "Islam", caste: p.caste, familyType: p.familyType, fatherOccupation: p.fatherOccupation, motherOccupation: p.motherOccupation, siblings: p.siblings, image: p.photo, photos: p.photos, activityLabel: activityLabels[p.id % activityLabels.length] }));
const advisorAnswer = (question: string) => {
  const q = question.toLowerCase();
  if (/price|plan|subscription|payment|cost/.test(q)) return "Humraaz ka Free plan profile discovery aur limited daily likes/messages se shuru karne deta hai. Gold, Platinum aur VIP plans mein zyada likes, messages aur priority features hain. App ke Membership section mein current PKR pricing aur JazzCash, EasyPaisa, ya Raast instructions milengi.";
  if (/photo|picture|selfie|privacy|visible/.test(q)) return "Aapki live selfie private identity review ke liye hai—yeh public profile photo nahi hoti. Gallery photos alag upload hoti hain. Photo blur aur profile visibility controls Profile/Privacy settings mein aapke haath mein hain. Verification pending ho to bhi aap app use kar sakte hain.";
  if (/safety|safe|red.?flag|scam|money|paise|report/.test(q)) return "Red flags mein paise ya documents maangna, jaldi platform se bahar le jana, pressure, inconsistent identity, ya family ko chhupane ka kehna shamil hain. Early chat app par rakhein, private details share na karein, aur concern ho to profile report/block karein. Verification helpful signal hai, guarantee nahi.";
  if (/complete|100|profile/.test(q)) return "Profile ko 100% ke qareeb lane ke liye accurate biodata, age/date of birth, city, education, profession, family background, values, partner preferences, live selfie aur kam az kam 3 clear gallery photos add karein. Aap Discover aur Inbox in steps ke dauran bhi use kar sakte hain.";
  if (/message|inbox|chat|voice/.test(q)) return "Verified member ko Discover se Like ya Message karein; Inbox mein private thread khulta hai. Respectful introduction bhejein, voice note ya photo attachment use karein, aur agar media send na ho to error ke baad dobara try karein. Mutual match aur har plan ki messaging limits alag ho sakti hain.";
  if (/match|compatible|partner|rishta|shaadi|family|parents|wali/.test(q)) return "Matching mein values, deen, city, education, family expectations, career, relocation, aur marital goals par khul kar baat karein. Families ko tab involve karein jab dono comfortable hon. Compatibility score sirf conversation starter hai—faisla aapka hai.";
  if (/how.*work|start|begin/.test(q)) return "Humraaz par account banayein, apni pace se biodata aur photos add karein, Discover mein eligible introductions dekhein, phir Like ya respectful message bhejein. Aapki private selfie review ke liye rehti hai aur pending verification app use ko block nahi karti.";
  return "Main Humraaz ke profile completion, privacy, safety/red flags, plans, inbox aur rishta compatibility ke baare mein madad kar sakta/sakti hoon. Aap kis topic par detail chahenge?";
};
const MemberHub = () => {
  const data = useSyncExternalStore(subscribeStore, getStoreSnapshot, getStoreSnapshot);
  const member = data.members.find((candidate) => candidate.id === data.currentMemberId) || null;
  useEffect(() => {
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (robots) robots.content = member ? "noindex, nofollow" : "index, follow";
  }, [member?.id]);
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("signup") !== "1") return;
    setAuthMode("onboard");
    window.history.replaceState({}, "", window.location.pathname);
  }, []);
  const [section, setSection] = useState<Section>("Discover");
  const [authMode, setAuthMode] = useState<"onboard" | "login" | "">("");
  const [remotePeople, setRemotePeople] = useState<DiscoveryPerson[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [receivedLikeIds, setReceivedLikeIds] = useState<string[]>([]);
  const [passedIds, setPassedIds] = useState<string[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [discoveryFilter, setDiscoveryFilter] = useState<DiscoveryFilter>("All");
  const [peerTargetId, setPeerTargetId] = useState<string>();
  const [activeLocalChat, setActiveLocalChat] = useState<number | "concierge" | null>(null);
  const [notice, setNotice] = useState("");
  const [discoveryError, setDiscoveryError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [complimentCount, setComplimentCount] = useState(0);
  const [botQuestion, setBotQuestion] = useState("");
  const [botMessages, setBotMessages] = useState([{ from: "bot", text: "Assalam-o-Alaikum! Main aapka Humraaz guide hoon. Family introductions, biodata, safety, plans, privacy ya compatibility ke baare mein pooch sakte hain." }]);
  const people = useMemo(() => [...seedPeople, ...remotePeople.filter((remote) => !seedPeople.some((seed) => seed.id === remote.id))], [remotePeople]);
  const strictlyEligible = useMemo(() => {
    if (!member) return [];
    const ownGender = String(member.gender || "").trim().toLowerCase();
    const desiredGender = ownGender === "male" ? "female" : ownGender === "female" ? "male" : "";
    return people.filter((p) => {
      const profileGender = String(p.gender || "").trim().toLowerCase();
      return (!desiredGender || profileGender === desiredGender) && !passedIds.includes(p.id) && !dismissedIds.includes(p.id);
    });
  }, [member, passedIds, dismissedIds, people]);
  const filteredPeople = useMemo(() => strictlyEligible.filter((p) => {
    if (discoveryFilter === "Same City" && p.city.toLowerCase() !== member?.city.toLowerCase()) return false;
    if (discoveryFilter === "Verified" && !p.verified) return false;
    if (discoveryFilter === "Voice Intro" && !p.voiceIntro && !p.voiceSampleUrl) return false;
    return `${p.name} ${p.city} ${p.profession} ${p.education} ${p.sect} ${p.caste} ${p.about}`.toLowerCase().includes(searchQuery.toLowerCase());
  }), [strictlyEligible, discoveryFilter, member?.city, searchQuery]);
  const toast = (text: string) => { setNotice(text); window.setTimeout(() => setNotice((current) => current === text ? "" : current), 6000); };
  useEffect(() => {
    let live = true;
    const load = async () => {
      setRemotePeople([]);
      setLikedIds([]);
      setReceivedLikeIds([]);
      if (!member) return;
      try {
        setDiscoveryError("");
        setDiscoveryError("");
        const [{ data: rows, error }, { data: galleries, error: galleryError }] = await Promise.all([supabase.rpc("list_verified_members"), supabase.rpc("list_visible_member_galleries")]);
        if (error) throw error;
        if (galleryError) setNotice(`Gallery refresh failed: ${errorMessage(galleryError)}`);
        const galleryByMember = new Map<string, string[]>(((galleries || []) as Array<{ member_id: string; gallery_paths: string[] }>).map((row) => [row.member_id, row.gallery_paths || []]));
        const mapped: DiscoveryPerson[] = await Promise.all(((rows || []) as RemotePerson[]).filter((row) => row.member_id !== member.id).map(async (row) => {
          const paths = galleryByMember.get(row.member_id) || [];
          const photos = (await Promise.all(paths.map((path) => signedMediaUrl(path).catch(() => "")))).filter(Boolean);
          const voiceIntro = row.voice_intro_path ? await signedMediaUrl(row.voice_intro_path).catch(() => undefined) : undefined;
          return { id: row.member_id, name: row.display_name || "Humraaz member", age: Number(row.age) || 0, city: row.city || "Pakistan", area: row.area || "", gender: row.gender || "Not shared", profession: row.profession || "Not shared", education: row.education || "Not shared", sect: row.sect || "Not shared", maritalStatus: row.marital_status || "Not shared", about: row.about || "", lookingFor: row.looking_for || "", photoBlurred: Boolean(row.photo_blurred), height: row.height || "Not shared", religion: row.religion || "Not shared", caste: row.caste || "Not shared", familyType: row.family_type || "Not shared", fatherOccupation: row.father_occupation || "Not shared", motherOccupation: row.mother_occupation || "Not shared", siblings: Number(row.siblings) || 0, image: photos[0], photos, voiceIntro, voiceSampleUrl: row.voice_sample_url || undefined, motherTongue: row.mother_tongue || "", marriageTimeline: row.marriage_timeline || "", interests: row.interests || [], verified: Boolean(row.is_verified) };
        }));
        const { data: likes, error: likesError } = await supabase.from("likes").select("user_id,liked_user_id").or(`user_id.eq.${member.id},liked_user_id.eq.${member.id}`);
        if (live) setRemotePeople(mapped);
        if (likesError) { if (live) setNotice(`Likes refresh failed: ${errorMessage(likesError)}`); return; }
        if (live) {
          const entries = (likes || []) as Array<{ user_id: string; liked_user_id: string }>;
          setLikedIds(entries.filter((item) => item.user_id === member.id).map((item) => item.liked_user_id));
          setReceivedLikeIds(entries.filter((item) => item.liked_user_id === member.id).map((item) => item.user_id));
        }
      } catch (cause) { if (live) { const message = `Discover refresh failed: ${errorMessage(cause)}`; setDiscoveryError(message); setNotice(message); } }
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
    }).catch((cause) => { if (active) setNotice(`Session restore failed: ${errorMessage(cause)}`); });
    return () => { active = false; };
  }, [member?.id]);
  useEffect(() => { if (!member) return; void loadCurrentMember().then((updated) => { if (updated) store.setAuthenticatedMember(updated); }).catch((cause) => setNotice(`Profile refresh failed: ${errorMessage(cause)}`)); }, [member?.id]);
  useEffect(() => {
    if (!member) return;
    let active = true;
    void supabase.rpc("get_compliment_usage").then(({ data: count, error }) => {
      if (error) { toast(`Compliment count unavailable: ${errorMessage(error)}`); return; }
      if (active) setComplimentCount(Number(count) || 0);
    });
    return () => { active = false; };
  }, [member?.id]);
  const like = async (person: DiscoveryPerson) => {
    if (!member) { setAuthMode("login"); return false; }
    if (person.localId) { store.like(person.localId); toast("Saved to your likes."); setDismissedIds((previous) => [...previous, person.id]); return true; }
    setBusyId(person.id);
    try {
      const { error } = await supabase.from("likes").upsert({ user_id: member.id, liked_user_id: person.id }, { onConflict: "user_id,liked_user_id" });
      if (error) throw error;
      setLikedIds((previous) => previous.includes(person.id) ? previous : [...previous, person.id]);
      toast("Your interest has been sent.");
      setDismissedIds((previous) => previous.includes(person.id) ? previous : [...previous, person.id]);
      return true;
    } catch (cause) { toast(`Like failed: ${errorMessage(cause)}`); return false; }
    finally { setBusyId(""); }
  };
  const sendCompliment = async (person: DiscoveryPerson, text: string) => {
    if (!member) { setAuthMode("login"); return false; }
    if (person.localId) {
      store.addMessage(person.localId, `Demo compliment (not delivered to a real member): ${text.trim().slice(0, 280)}`);
      setDismissedIds((previous) => previous.includes(person.id) ? previous : [...previous, person.id]);
      setPeerTargetId(undefined);
      setActiveLocalChat(person.localId);
      setSection("Messages");
      toast("Compliment added to the local sample chat only; no real member received it.");
      return true;
    }
    if (member.plan === "free" && complimentCount >= 10) { toast("You’ve used your 10 monthly compliments. Upgrade your plan to continue."); setSection("My profile"); return false; }
    setBusyId(person.id);
    try {
      const { error } = await supabase.rpc("send_profile_compliment", { target_member_id: person.id, compliment_body: text.trim().slice(0, 280) });
      if (error) throw error;
      setComplimentCount((value) => value + 1);
      toast("Your compliment has been sent. Your conversation is ready in Inbox.");
      setDismissedIds((previous) => previous.includes(person.id) ? previous : [...previous, person.id]);
      setPeerTargetId(person.id);
      setSection("Messages");
      return true;
    } catch (cause) { toast(`Compliment failed: ${errorMessage(cause)}`); return false; }
    finally { setBusyId(""); }
  };
  const pass = (person: DiscoveryPerson) => { if (person.localId) store.pass(person.localId); setPassedIds((previous) => previous.includes(person.id) ? previous : [...previous, person.id]); };
  const unlike = async (person: DiscoveryPerson) => {
    if (person.localId) { store.unlike(person.localId); return; }
    if (!member) return;
    setBusyId(person.id);
    try {
      const { error } = await supabase.from("likes").delete().eq("user_id", member.id).eq("liked_user_id", person.id);
      if (error) throw error;
      setLikedIds((previous) => previous.filter((id) => id !== person.id));
    } catch (cause) { toast(`Unlike failed: ${errorMessage(cause)}`); }
    finally { setBusyId(""); }
  };
  const openConversation = (person: DiscoveryPerson) => {
    if (!member) { setAuthMode("login"); return; }
    if (person.localId) { setPeerTargetId(undefined); setActiveLocalChat(person.localId); setSection("Messages"); return; }
    setPeerTargetId(person.id);
    setSection("Messages");
  };
  const localPeople: { id: number; name: string; photo: string; city: string; profession: string }[] = [];
  const localMessages = activeLocalChat === null || activeLocalChat === "concierge" ? [] : data.chats[String(activeLocalChat)] || [];
  const sendAdvisor = (event: FormEvent) => { event.preventDefault(); const question = botQuestion.trim(); if (!question) return; const answer = advisorAnswer(question); setBotMessages((previous) => [...previous, { from: "you", text: question }, { from: "bot", text: answer }]); setBotQuestion(""); void speakHumraaz(answer, member?.gender === "Female" ? "female" : "male", undefined, member?.id || "humraaz-advisor"); };
  const activeSampleProfile = typeof activeLocalChat === "number" ? pakistaniProfiles.find((profile) => profile.id === activeLocalChat) : undefined;
  const selectedChats = activeSampleProfile ? <SampleProfileChat profile={activeSampleProfile} messages={localMessages} onBack={() => setActiveLocalChat(null)}/> : <Suspense fallback={<p>Opening your inbox…</p>}><PeerInbox targetMemberId={peerTargetId} localPeople={localPeople} onOpenLocalChat={(id) => { setPeerTargetId(undefined); setActiveLocalChat(id); }}/></Suspense>;
  const selectedDiscovery = filteredPeople[0];
  const discoverCard = (person: DiscoveryPerson) => <div className={person.localId ? "hub-sample-profile-wrap" : undefined} key={person.id}>{person.localId && <p>Sample profile · messages stay local; AI replies are labeled.</p>}<HubDiscoveryCard profile={person} liked={likedIds.includes(person.id)} busy={busyId === person.id} onLike={() => void like(person)} onPass={() => pass(person)} onMessage={() => openConversation(person)} onCompliment={(text) => void sendCompliment(person, text)} compatibility={compatibilityScore(member, person)}/></div>;
  return <div className="member-hub"><SEOHead/><header className="hub-header"><a className="brand" href="/">Humraaz<span className="brand-period">.</span></a><nav aria-label="Main navigation">{nav.map(({ id, icon: Icon }) => <button type="button" className={section === id ? "active" : ""} key={id} onClick={() => setSection(id)}><Icon size={17}/><span>{id}</span></button>)}</nav><div className="hub-account">{member ? <><span>{member.name}</span><button aria-label="Sign out" onClick={async () => { const { error } = await supabase.auth.signOut(); if (error) { toast(`Sign out failed: ${error.message}`); return; } store.logout(); setSection("Discover"); }}><LogOut size={16}/></button></> : <><Button variant="ghost" onClick={() => setAuthMode("login")}>Sign in</Button><Button onClick={() => setAuthMode("onboard")}>Create account</Button></>}</div></header>
    {member && ((member.galleryPhotos?.length || 0) < 3 || member.selfieStatus !== "Verified") && <aside className="hub-status" role="status"><ShieldCheck size={18}/><span>{(member.galleryPhotos?.length || 0) < 3 && `Add ${3 - (member.galleryPhotos?.length || 0)} profile photo${3 - (member.galleryPhotos?.length || 0) === 1 ? "" : "s"} when ready. `}{member.selfieStatus !== "Verified" && "Selfie review is pending or incomplete. "}You can continue using Discover, Likes, Inbox, and Profile.</span><button onClick={() => setSection("My profile")}>Complete profile</button></aside>}
    {notice && <div className="hub-notice" role="alert"><span>{notice}</span><button aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}
    {!member && <section className="hub-welcome"><span className="eyebrow">THOUGHTFUL INTRODUCTIONS</span><h1>A meaningful connection<br/><em>starts with hello.</em></h1><p>Create an account with email and password. Add profile details, photos, and selfie verification later.</p><div><Button onClick={() => setAuthMode("onboard")}>Create your account</Button><Button variant="outline" onClick={() => setAuthMode("login")}>Sign in</Button></div></section>}
    {member && <main className="hub-content">
      {section === "Discover" && <section className="hub-discover-single"><div className="hub-title"><div><span className="eyebrow">MADE FOR YOU</span><h1>Discover <em>profiles.</em></h1><p>Thoughtful introductions, one profile at a time.</p></div><small>{complimentCount} / 10 free compliments used this month</small></div><div className="hub-filter-pills">{(["All", "Same City", "Verified", "Voice Intro"] as const).map((filter) => <button type="button" key={filter} className={discoveryFilter === filter ? "active" : ""} onClick={() => setDiscoveryFilter(filter)}>{filter}</button>)}</div><input className="hub-search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search name, city, profession, education or values"/>{selectedDiscovery ? <div className="hub-single-card">{discoverCard(selectedDiscovery)}</div> : <div className="hub-empty"><p>No profiles match these filters. Try another filter or clear passed profiles.</p><button onClick={() => { setSearchQuery(""); setPassedIds([]); setDismissedIds([]); setDiscoveryFilter("All"); }}>Reset discovery</button></div>}</section>}
      {section === "Likes & matches" && <section><div className="hub-title"><div><span className="eyebrow">YOUR CONNECTIONS</span><h1>Your <em>likes.</em></h1></div><p>Sent interests and members who liked you.</p></div><input className="hub-search" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search your likes"/><div className="hub-single-card">{people.filter((person) => person.gender.toLowerCase() === (member.gender === "Male" ? "female" : "male") && !passedIds.includes(person.id) && (likedIds.includes(person.id) || receivedLikeIds.includes(person.id)) && `${person.name} ${person.city} ${person.profession}`.toLowerCase().includes(searchQuery.toLowerCase())).map((person) => discoverCard(person))}</div>{!likedIds.length && !receivedLikeIds.length && <div className="hub-empty"><p>Your likes and requests will appear here.</p><button onClick={() => { setPassedIds([]); setSection("Discover"); }}>Discover profiles</button></div>}</section>}
      {section === "Messages" && <section><div className="hub-title"><div><span className="eyebrow">YOUR CONVERSATIONS</span><h1>Inbox</h1></div></div>{activeLocalChat === "concierge" ? <div className="hub-local-chat"><b>Humraaz Concierge</b><p>Ask about safety, privacy, plans or respectful introductions in Matchmaker AI.</p><button onClick={() => setSection("Matchmaker AI")}>Open Matchmaker AI</button><button onClick={() => setActiveLocalChat(null)}>Back to inbox</button></div> : selectedChats}</section>}
      {section === "Matchmaker AI" && <section className="hub-advisor"><div className="hub-title"><div><span className="eyebrow">PAKISTANI-AWARE GUIDANCE</span><h1>Your Humraaz <em>guide.</em></h1><p>Warm, practical guidance in English and Roman Urdu.</p></div></div><div className="hub-advisor-thread">{botMessages.map((message,index) => <article key={index} className={message.from === "you" ? "mine" : "theirs"}><span>{message.from === "you" ? "You" : "Humraaz"}</span><p>{message.text}</p>{message.from === "bot" && <button onClick={() => void speakHumraaz(message.text, member?.gender === "Female" ? "female" : "male", undefined, member?.id || "humraaz-advisor")} aria-label="Play answer aloud"><Volume2 size={15}/> Listen</button>}</article>)}</div><form className="hub-advisor-compose" onSubmit={sendAdvisor}><input value={botQuestion} onChange={(event) => setBotQuestion(event.target.value)} placeholder="Ask about photos, pricing, safety, matching…"/><button type="submit" disabled={!botQuestion.trim()}><Send size={16}/> Ask</button></form><div className="hub-advisor-quick">{["How does Humraaz work?","How do I reach 100% profile completion?","How are selfie and photos protected?","What are red flags?","What plans and prices are available?"].map((question) => <button key={question} onClick={() => { setBotQuestion(question); setBotMessages((previous) => [...previous, { from: "you", text: question }, { from: "bot", text: advisorAnswer(question) }]); }}>{question}</button>)}</div></section>}
      {section === "My profile" && <section><div className="hub-title"><div><span className="eyebrow">YOUR STORY, YOUR WAY</span><h1>My <em>profile.</em></h1><p>{member.name} · {member.email}</p></div></div>{(member.selfieStatus !== "Verified" || !member.selfiePath) && <LiveSelfieAction member={member} onSaved={() => { toast("Selfie submitted for review."); void loadCurrentMember().then((updated) => updated && store.setAuthenticatedMember(updated)); }}/>}<ProfilePhotoGallery member={member}/></section>}
    </main>}
    <Dialog open={Boolean(authMode)} onOpenChange={(open) => { if (!open) setAuthMode(""); }}><DialogContent className="rishta-dialog wide-dialog"><DialogHeader><DialogTitle>{authMode === "onboard" ? "Create your Humraaz account" : "Welcome back"}</DialogTitle></DialogHeader>{authMode && <AuthFlowPanel mode={authMode} onModeChange={(mode) => setAuthMode(mode)} onClose={() => setAuthMode("")} onAuthenticated={(user: Member) => { store.setAuthenticatedMember(user); setAuthMode(""); setSection("Discover"); }}/>}</DialogContent></Dialog>
  </div>;
};
export default MemberHub;

function compatibilityScore(member: Member | null, profile: HubProfile) {
  if (!member) return 0;
  const comparisons = [
    [member.city.toLowerCase() === profile.city.toLowerCase(), 30],
    [member.sect.toLowerCase() === profile.sect.toLowerCase(), 20],
    [member.education.toLowerCase() === profile.education.toLowerCase(), 20],
    [`${member.about} ${member.lookingFor || ""}`.toLowerCase().split(/\W+/).filter(Boolean).some((word) => `${profile.about} ${profile.lookingFor}`.toLowerCase().includes(word)), 30],
  ] as const;
  return comparisons.reduce((score, [matches, points]) => score + (matches ? points : 0), 0);
}
