import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import { Heart, X, SlidersHorizontal, Sparkles, MapPin, BriefcaseBusiness, GraduationCap, ShieldCheck, MessageCircle, Compass, UsersRound, UserRound, ChevronLeft, ChevronRight, Check, Send, Search, Bell, ArrowRight, LockKeyhole, Plus, Trash2, Crown, Bot, Menu, CircleHelp, Camera, UserPlus, LogOut, Star, Eye, WandSparkles, CreditCard } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getStoreSnapshot, planCatalog, store, subscribeStore, type ChatAttachment, type PlanId, type PaymentRequest } from "@/lib/rishtaStore";
import { cityOptions, profileAvatarOptions, type PakistaniProfile } from "@/data/pakistaniProfiles";
import SEOHead from "@/components/SEOHead";
import MobileAppShell from "@/components/MobileAppShell";
import MobileBottomTabs from "@/components/MobileBottomTabs";
import NativePageHeader from "@/components/NativePageHeader";
import "@/components/account-actions.css";
import { setSecureScreen } from "@/lib/secureScreen";
import AuthFlowPanel from "@/components/AuthFlowPanel";
import DiscoveryCard from "@/components/DiscoveryCard";
import ProfilePhotoGallery from "@/components/ProfilePhotoGallery";
import LocalChatMediaComposer from "@/components/LocalChatMediaComposer";
import LocalChatAttachment from "@/components/LocalChatAttachment";
import ProfileEditorSheet from "@/components/ProfileEditorSheet";
import { generateHumraazAudio, speakHumraaz } from "@/lib/humraazVoice";
import { newDemoAttachmentId, saveDemoAttachment } from "@/lib/demoMedia";
const PeerInbox = lazy(() => import("@/components/PeerInbox"));
import PeerBlockSettings from "@/components/PeerBlockSettings";
import { validateImageFile, sanitizeSingleLine } from "@/lib/uploadValidation";
import LiveSelfieAction from "@/components/LiveSelfieAction";
import PublicLanding from "@/components/PublicLanding";
import "@/components/public-landing.css";
import { supabase } from "@/integrations/supabase/client";
import { loadCurrentChats, loadCurrentMember, signedMediaUrl, syncActivity, syncChatMessage, syncMemberProfile, syncPaymentSubmission, watchCurrentChats } from "@/lib/supabaseSync";
import { fallbackHumraazReply, requestHumraazReply } from "@/lib/humraazChat";

const photo = (profile: PakistaniProfile) => profile.photo;
const icebreakers = ["Assalam-o-Alaikum, I liked your profile", "Are your parents involved in the process?", "What are your relocation plans?", "Can we share family details?"];
const advisorReply = (question: string, profile: PakistaniProfile | undefined, data: ReturnType<typeof getStoreSnapshot>) => {
  const q = question.toLowerCase();
  if (/recommend|match|compatible|suggest/.test(q)) { const recs = data.profiles.filter((p) => !data.suspended.includes(p.id) && (!profile || p.gender !== profile.gender)).slice(0, 3); return `Based on shared values and your preferences, here are a few profiles to explore: ${recs.map((p) => `${p.name} (${p.city}, ${p.profession})`).join("; ")}. Take a look at their family values and relocation preferences too.`; }
  if (/first message|icebreaker|start|message/.test(q)) return "A respectful opener works beautifully: “Assalam-o-Alaikum, I enjoyed reading your profile. Your interest in family and travel stood out to me. Would you be comfortable sharing what you hope to find in a partner?” Keep it warm and pressure-free.";
  if (/family|parents|introduction|guardian/.test(q)) return "Many Pakistani families appreciate a clear, respectful introduction. Start by asking whether family involvement is welcome, share basic biodata only with consent, and let both people set the pace. Never share phone numbers or documents without explicit permission.";
  if (/biodata|profile|format/.test(q)) return "A helpful rishta biodata includes age, city, education, profession, family background, values, marital status and partner preferences. Keep it accurate and concise; avoid sensitive identity documents and private contact details in a public profile.";
  if (/safe|safety|verify|scam/.test(q)) return "Keep early conversations on-platform, use verified profiles as one signal (not a guarantee), and involve family or a trusted person when you feel ready. Never send money or identity documents. Report pressure, harassment or suspicious payment requests.";
  if (/compatib|values/.test(q)) return "Compatibility is more than a checklist. Talk about values, communication, family involvement, career plans, location, finances and expectations for married life. Curiosity and mutual respect are good signs; you don't need to agree on everything.";
  return "I can help with respectful first messages, Pakistani family introductions, biodata, safety, and finding profiles that suit your preferences. What matters most to you in a partner?";
};

const Index = () => {
  const data = useSyncExternalStore(subscribeStore, getStoreSnapshot, getStoreSnapshot);
  const navigate = useNavigate();
  const member = data.members.find((item) => item.id === data.currentMemberId);
  const [section, setSection] = useState("Discover");
  const [adminSession, setAdminSession] = useState(false);
  const [remoteProfiles, setRemoteProfiles] = useState<PakistaniProfile[]>([]);
  const [remoteLikes, setRemoteLikes] = useState<string[]>([]);
  const [peerTargetId, setPeerTargetId] = useState<string | undefined>();
  const [peerInitialMessage, setPeerInitialMessage] = useState("");
  const [connectionTab, setConnectionTab] = useState<"shortlist" | "matches" | "viewers">("shortlist");
  const [profileViewerIds, setProfileViewerIds] = useState<string[]>([]);
  const [viewerLoadError, setViewerLoadError] = useState("");
  const [localInboxOpen, setLocalInboxOpen] = useState(false);
  const chatWindowRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [activeChat, setActiveChat] = useState<number | "concierge">("concierge");
  const [profileEditorOpen, setProfileEditorOpen] = useState(false);
  const [minAge, setMinAge] = useState(18);
  const [educationFilter, setEducationFilter] = useState("All education");
  const [professionFilter, setProfessionFilter] = useState("");
  const [sectFilter, setSectFilter] = useState("All sects");
  const [maritalFilter, setMaritalFilter] = useState("All statuses");
  const [preferencePrompt, setPreferencePrompt] = useState(false);
  const [conciergeMessages, setConciergeMessages] = useState([{ from: "concierge", text: "Assalam-o-Alaikum! Welcome to Humraaz 🌿 Main aapki madad ke liye yahan hoon. Browse verified introductions, set your preferences, or ask me about family-first conversations." }]);
  const [swipeHistory, setSwipeHistory] = useState<Array<{ id: number; direction: "left" | "right" }>>([]);
  const [message, setMessage] = useState("");
  const [typingChat, setTypingChat] = useState<number | string | null>(null);
  const [search, setSearch] = useState("");
  const [maxAge, setMaxAge] = useState(35);
  const [city, setCity] = useState("All cities");
  const [showFilters, setShowFilters] = useState(false);
  const [dialog, setDialog] = useState<"onboard" | "login" | "pricing" | "upgrade" | "">("");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [verifyEmail, setVerifyEmail] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [verifySent, setVerifySent] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>("gold");
  const [payMethod, setPayMethod] = useState<PaymentRequest["method"]>("JazzCash");
  const [senderPhone, setSenderPhone] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [receiptData, setReceiptData] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const paymentLock = useRef(false);
  const [advisorInput, setAdvisorInput] = useState("");
  const [advisorMessages, setAdvisorMessages] = useState([{ from: "advisor", text: "Assalam-o-Alaikum! Main aapka Humraaz guide hoon. Family introductions, biodata, ya safe conversations ke baare mein pooch sakte hain." }]);
  const [toast, setToast] = useState("");
  const [deleteProfileOpen, setDeleteProfileOpen] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [deletingProfile, setDeletingProfile] = useState(false);
  const [showFaq, setShowFaq] = useState(-1);
  const [viewsLeft, setViewsLeft] = useState(10);
  const [likesToday, setLikesToday] = useState(0);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationAnchorRef = useRef<HTMLDivElement>(null);
  const [readNotifications, setReadNotifications] = useState<string[]>(() => { try { const saved: unknown = JSON.parse(localStorage.getItem("humraaz-read-notifications") || "[]"); return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : []; } catch { return []; } });

  const notify = (text: string) => { setToast(text); window.setTimeout(() => setToast(""), 2400); };
  useEffect(() => {
    if (!notificationsOpen) return;
    const onPointerDown = (event: PointerEvent) => { if (!notificationAnchorRef.current?.contains(event.target as Node)) setNotificationsOpen(false); };
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setNotificationsOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [notificationsOpen]);
  const finishAccountExit = (message: string, deletedMemberId?: string) => {
    if (member?.id) store.removeMember(member.id); else store.logout();
    const currentMemberId = deletedMemberId || member?.id;
    if (currentMemberId) localStorage.removeItem(`humraaz-pref-prompt-${currentMemberId}`);
    localStorage.removeItem("rishta-pending-signup");
    setSection("Discover"); setDialog(""); setShowFilters(false); setPreferencePrompt(false); setProfileEditorOpen(false);
    setDeleteProfileOpen(false); setDeleteConfirmation(""); setDeletingProfile(false);
    setRemoteProfiles([]); setRemoteLikes([]); setPeerTargetId(undefined); setPeerInitialMessage("");
    setLoginEmail(""); setLoginPassword(""); setLoginError(""); setResetMessage(""); setVerifyEmail(""); setVerifyError(""); setVerifySent(false); setMessage(""); setTypingChat(null); setActiveChat("concierge"); setAdvisorInput(""); setConciergeMessages([{ from: "concierge", text: "Assalam-o-Alaikum! Welcome to Humraaz 🌿 Main aapki madad ke liye yahan hoon. Browse verified introductions, set your preferences, or ask me about family-first conversations." }]); setAdvisorMessages([{ from: "advisor", text: "Assalam-o-Alaikum! Main aapka Humraaz guide hoon. Family introductions, biodata, ya safe conversations ke baare mein pooch sakte hain." }]); setSenderPhone(""); setTransactionId(""); setReceiptData(""); setCheckoutError(""); setAdminSession(false);
    void fetch("/api/admin-logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
    notify(message);
  };
  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) { const { error: localError } = await supabase.auth.signOut({ scope: "local" }); if (localError) throw error; }
    } catch (cause) {
      try { const { error } = await supabase.auth.signOut({ scope: "local" }); if (error) throw error; }
      catch (localCause) { notify(localCause instanceof Error ? localCause.message : cause instanceof Error ? cause.message : "Could not log out. Please try again."); return; }
    }
    finishAccountExit("You’re logged out. See you again soon.");
  };
  const handleDeleteProfile = async () => {
    if (!member || deleteConfirmation !== "DELETE") return;
    setDeletingProfile(true);
    try {
      const { error } = await supabase.functions.invoke("delete-own-account", { method: "POST" });
      if (error) throw error;
      await supabase.auth.signOut({ scope: "local" }).catch(() => {});
      finishAccountExit("Your Humraaz profile and account have been permanently deleted.", member.id);
    } catch (cause) { setDeletingProfile(false); notify(cause instanceof Error ? cause.message : "Profile deletion failed. Please try again."); }
  };
  useEffect(() => { let active = true; void fetch("/api/admin-session", { credentials: "same-origin" }).then((response) => { if (active) setAdminSession(response.ok); }).catch(() => { if (active) setAdminSession(false); }); return () => { active = false; }; }, []);
  useEffect(() => { let active = true; let channel: ReturnType<typeof watchCurrentChats> | null = null; const refreshChats = async () => { try { store.setSyncedChats(await loadCurrentChats()); } catch { /* Keep local messages visible if the network is unavailable. */ } }; const refreshMember = async () => { try { store.setAuthenticatedMember(await loadCurrentMember()); } catch { /* Keep the local profile visible during transient network failures. */ } }; void supabase.auth.getSession().then(async ({ data }) => { if (!active || !data.session) return; try { await refreshMember(); await refreshChats(); if (active) channel = watchCurrentChats(() => { void refreshChats(); void refreshMember(); }); } catch { /* Auth may precede profile confirmation. */ } }); return () => { active = false; if (channel) void supabase.removeChannel(channel); }; }, []);
  const seeking = member?.lookingForGender || (member?.gender === "Male" ? "Women" : "Men");
  useEffect(() => {
    if (!member?.id) { setRemoteProfiles([]); return; }
    let active = true;
    const load = async () => {
      const { data: authData } = await supabase.auth.getSession();
      if (!active || !authData.session) { setRemoteProfiles([]); return; }
      const [{ data: people, error: peopleError }, { data: galleries }, { data: likes }, { data: voiceIntros }] = await Promise.all([
        supabase.rpc("list_verified_members"),
        supabase.rpc("list_visible_member_galleries"),
        supabase.from("member_likes").select("to_user_id").eq("from_user_id", member.id),
        supabase.rpc("list_verified_member_voice_intros"),
      ]);
      if (!active || peopleError) return;
      const paths = new Map<string, string[]>(((galleries || []) as Array<{ member_id: string; gallery_paths: string[] }>).map((item) => [item.member_id, item.gallery_paths]));
      const voicePaths = new Map<string, string>(((voiceIntros || []) as Array<{ member_id: string; voice_intro_path: string }>).map((item) => [item.member_id, item.voice_intro_path]));
      const rows = await Promise.all(((people || []) as Array<{ member_id: string; display_name: string; age: number; city: string; area: string; gender: string; profession: string; education: string; sect: string; marital_status: string; about: string; looking_for: string; photo_blurred: boolean }>).map(async (item) => {
        const memberHash = Array.from(item.member_id).reduce((value, char) => (value * 31 + char.charCodeAt(0)) % 2147483000, 7);
        const id = -501 - memberHash;
        const gender = item.gender === "Male" ? "Male" as const : "Female" as const;
        const fallbackStart = Math.max(0, profileAvatarOptions.length - 8);
        const fallback = gender === "Female" ? profileAvatarOptions[memberHash % Math.max(1, fallbackStart)] : profileAvatarOptions[fallbackStart + memberHash % 8];
        const memberPaths = paths.get(item.member_id) || [];
        const photos = await Promise.all(memberPaths.map((path) => signedMediaUrl(path).catch(() => "")));
        const visiblePhotos = photos.filter(Boolean);
        const voicePath = voicePaths.get(item.member_id);
        const voiceIntro = voicePath ? await signedMediaUrl(voicePath).catch(() => undefined) : undefined;
        const photo = visiblePhotos[0] || fallback;
        return { id, supabaseMemberId: item.member_id, name: item.display_name, gender, age: Number(item.age) || 0, city: item.city || "Pakistan", country: "Pakistan", education: item.education || "Not shared", profession: item.profession || "Not shared", sect: item.sect || "Not shared", caste: "Not shared", familyType: "Family details on profile", fatherOccupation: "Not shared", motherOccupation: "Not shared", siblings: 0, height: "Not shared", maritalStatus: item.marital_status || "Not shared", about: item.about || "", tags: [], photo, photos: visiblePhotos.length ? visiblePhotos : [fallback], verified: true, relocation: "Discuss together", lookingFor: item.looking_for || "", photoBlurred: item.photo_blurred, voiceIntro } satisfies PakistaniProfile;
      }));
      if (active) { setRemoteProfiles(rows); setRemoteLikes(((likes || []) as Array<{ to_user_id: string }>).map((item) => item.to_user_id)); }
    };
    void load();
    const channel = supabase.channel("discovery-members-" + member.id).on("postgres_changes", { event: "*", schema: "public", table: "member_profiles" }, () => void load()).subscribe();
    return () => { active = false; void supabase.removeChannel(channel); };
  }, [member?.id]);

  useEffect(() => { if (member?.selfieStatus !== "reupload_requested") return; notify(`Humraaz needs a new live selfie${member.adminReason ? `: ${member.adminReason}` : ". Open the compact card to retake it."}`); }, [member?.id, member?.selfieStatus, member?.adminReason]);
  useEffect(() => { if (!member) return; const photoCount = member.galleryPhotos?.length || 0; if (photoCount < 3 && section !== "My profile") setSection("My profile"); }, [member?.id, member?.galleryPhotos?.length, section]);
  useEffect(() => { if (!member) return; const key = `humraaz-pref-prompt-${member.id}`; if (localStorage.getItem(key)) return; const delay = Math.max(0, new Date(member.createdAt).getTime() + 24 * 60 * 60 * 1000 - Date.now()); const timer = window.setTimeout(() => setPreferencePrompt(true), Math.min(delay, 2147480000)); return () => window.clearTimeout(timer); }, [member?.id, member?.createdAt]);
  const discoveryProfiles = useMemo(() => [...data.profiles, ...remoteProfiles], [data.profiles, remoteProfiles]);
  const available = useMemo(() => discoveryProfiles.filter((p) => !data.passes.includes(p.id) && !data.likes.includes(p.id) && (!p.supabaseMemberId || !remoteLikes.includes(p.supabaseMemberId)) && !data.suspended.includes(p.id) && !data.blockedProfiles.includes(p.id) && p.age >= minAge && p.age <= maxAge && (!member || seeking === "Both" || (seeking === "Women" ? p.gender === "Female" : p.gender === "Male")) && (city === "All cities" || p.city === city) && (educationFilter === "All education" || p.education.toLowerCase().includes(educationFilter.toLowerCase())) && (!professionFilter || p.profession.toLowerCase().includes(professionFilter.toLowerCase())) && (sectFilter === "All sects" || p.sect.toLowerCase().includes(sectFilter.toLowerCase())) && (maritalFilter === "All statuses" || p.maritalStatus === maritalFilter) && (!search || `${p.name} ${p.city} ${p.profession} ${p.caste} ${p.education} ${p.sect} ${p.maritalStatus}`.toLowerCase().includes(search.toLowerCase()))), [discoveryProfiles, data.passes, data.likes, data.suspended, data.blockedProfiles, remoteLikes, member, seeking, minAge, maxAge, city, educationFilter, professionFilter, sectFilter, maritalFilter, search]);
  const current = available[index % Math.max(1, available.length)];
  useEffect(() => {
    const viewedUserId = current?.supabaseMemberId;
    if (section !== "Discover" || !viewedUserId) return;
    let active = true;
    void (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!active || !auth.user || auth.user.id === viewedUserId) return;
      await supabase.from("profile_views").upsert({ viewer_id: auth.user.id, viewed_user_id: viewedUserId, last_viewed_at: new Date().toISOString() }, { onConflict: "viewer_id,viewed_user_id" });
    })();
    return () => { active = false; };
  }, [section, current?.supabaseMemberId]);
  useEffect(() => {
    if (section !== "Likes & matches" || connectionTab !== "viewers" || !member?.id) return;
    let active = true;
    setProfileViewerIds([]);
    setViewerLoadError("");
    void supabase.from("profile_views").select("viewer_id").eq("viewed_user_id", member.id).order("last_viewed_at", { ascending: false }).then(({ data, error }) => {
      if (!active) return;
      setViewerLoadError(error?.message || "");
      setProfileViewerIds((data || []).map((view) => view.viewer_id));
    });
    return () => { active = false; };
  }, [section, connectionTab, member?.id]);
  const likedProfiles = discoveryProfiles.filter((profile) => data.likes.includes(profile.id) || Boolean(profile.supabaseMemberId && remoteLikes.includes(profile.supabaseMemberId)));
  const chatProfiles = data.profiles.filter((profile) => data.chats[String(profile.id)]);
  const localInboxProfiles = [...new Map([...chatProfiles, ...likedProfiles, ...data.matches.map((id) => data.profiles.find((profile) => profile.id === id)).filter((profile): profile is PakistaniProfile => Boolean(profile))].map((profile) => [profile.id, profile])).values()].filter((profile) => !profile.supabaseMemberId);
  const viewerProfiles = remoteProfiles.filter((profile) => profile.supabaseMemberId && profileViewerIds.includes(profile.supabaseMemberId));
  const connectionProfiles = connectionTab === "shortlist" ? likedProfiles : connectionTab === "matches" ? data.matches.map((id) => discoveryProfiles.find((profile) => profile.id === id)).filter((profile): profile is PakistaniProfile => Boolean(profile)) : viewerProfiles;
  const dailyLimits = data.limits[member?.plan || "free"];
  const appNotifications = [
    ...data.matches.slice(0, 3).map((profileId) => ({ id: `match-${profileId}`, title: "A new match is waiting", detail: discoveryProfiles.find((profile) => profile.id === profileId)?.name || "Your match", icon: "match" })),
    ...(member?.selfieStatus === "Verified" ? [{ id: `selfie-approved-${member.id}`, title: "Identity verified", detail: "Your live selfie has been approved.", icon: "verified" }] : []),
    ...(member?.selfieStatus === "reupload_requested" ? [{ id: `selfie-reupload-${member.id}`, title: "Please retake your selfie", detail: member.adminReason || "A clear live selfie is needed for review.", icon: "verified" }] : []),
    ...(member?.plan && member.plan !== "free" ? [{ id: `plan-${member.id}-${member.plan}`, title: `${member.plan.toUpperCase()} membership`, detail: "Your current plan is active.", icon: "plan" }] : [{ id: "plan-free-trial", title: "Your Humraaz journey is underway", detail: "Explore your free daily likes and profile views.", icon: "plan" }]),
    ...data.audit.slice(0, 5).filter((event) => /match|selfie|payment|plan/i.test(event.action)).map((event) => ({ id: event.id, title: event.action, detail: event.detail, icon: "activity" })),
  ];
  const unreadNotifications = appNotifications.filter((item) => !readNotifications.includes(item.id));
  const persistReadNotifications = (ids: string[]) => { const next = Array.from(new Set([...readNotifications, ...ids])); setReadNotifications(next); localStorage.setItem("humraaz-read-notifications", JSON.stringify(next)); };
  const markNotificationsRead = () => persistReadNotifications(appNotifications.map((item) => item.id));
  const openNotification = (item: (typeof appNotifications)[number]) => {
    persistReadNotifications([item.id]);
    setNotificationsOpen(false);
    const matchedProfileId = item.id.startsWith("match-") ? Number(item.id.slice("match-".length)) : null;
    const matchedProfile = matchedProfileId === null ? undefined : discoveryProfiles.find((profile) => profile.id === matchedProfileId);
    if (matchedProfile) {
      if (matchedProfile.supabaseMemberId) {
        setLocalInboxOpen(false);
        setPeerTargetId(matchedProfile.supabaseMemberId);
        setPeerInitialMessage("");
      } else {
        setPeerTargetId(undefined);
        if (!data.chats[String(matchedProfile.id)]?.length) store.addMessage(matchedProfile.id, "Assalam-o-Alaikum, I enjoyed reading your profile. I’d be happy to learn more about you.");
        setActiveChat(matchedProfile.id);
        setLocalInboxOpen(true);
      }
      setSection("Messages");
      return;
    }
    if (item.id === "plan-free-trial" || /journey|discovery/i.test(item.title + " " + item.detail)) { setSection("Discover"); return; }
    setSection(item.icon === "plan" || /payment|membership|plan/i.test(item.title + " " + item.detail) ? "Membership" : "My profile");
  };
  const unlikeProfile = (profile: PakistaniProfile) => {
    store.unlike(profile.id);
    if (profile.supabaseMemberId) {
      setRemoteLikes((values) => values.filter((id) => id !== profile.supabaseMemberId));
      void supabase.from("member_likes").delete().eq("from_user_id", member?.id || "").eq("to_user_id", profile.supabaseMemberId).then(({ error }) => { if (error) notify(error.message); });
    }
    notify(`${profile.name} was removed from your likes.`);
  };
  const image = (profile: PakistaniProfile) => <img src={photo(profile)} alt={`${profile.name}, ${profile.age}`} loading="lazy" style={{ objectPosition: "center 20%" }}/>;
  const sendLike = (profileId: number) => { if (likesToday >= dailyLimits.dailyLikes && (!member || member.plan === "free")) { setDialog("upgrade"); return false; } store.like(profileId); if (member) { const liked = discoveryProfiles.find((item) => item.id === profileId); if (liked?.supabaseMemberId) { setRemoteLikes((values) => values.includes(liked.supabaseMemberId!) ? values : [...values, liked.supabaseMemberId!]); void supabase.from("member_likes").upsert({ from_user_id: member.id, to_user_id: liked.supabaseMemberId }, { onConflict: "from_user_id,to_user_id" }).then(({ error }) => { if (error) notify(error.message); }); } else { void syncChatMessage(profileId, `Assalam-o-Alaikum! Thank you for the salaam. ${liked?.city || "Pakistan"} is home for me. What are you hoping to find in this rishta journey?`, true).catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "Conversation sync failed.")); } void syncActivity("Like", { targetProfileId: profileId }); } setLikesToday((count) => count + 1); notify("Your interest has been sent — we’ll let you know if it’s mutual."); return true; };
  const pass = () => { if (current) { store.pass(current.id); setIndex(0); } };
  const swipe = (direction: "left" | "right") => { if (!current) return; const profileId = current.id; if (direction === "right" && !sendLike(profileId)) return; setSwipeHistory((history) => [...history.slice(-9), { id: profileId, direction }]); if (direction === "left") store.pass(profileId); setIndex(0); };
  const prioritySalaam = (note: string) => { if (!current) return; const profileId = current.id; if (!sendLike(profileId)) return; setSwipeHistory((history) => [...history.slice(-9), { id: profileId, direction: "right" }]); store.addMessage(profileId, `Priority Salaam — ${note}`); if (member) void syncChatMessage(profileId, `Priority Salaam — ${note}`).catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "Message sync failed.")); setActiveChat(profileId); setSection("Messages"); notify("Your Priority Salaam has been sent."); };
  const replyPrompt = (profileId: number, text: string) => { store.addMessage(profileId, text); if (member) { void syncChatMessage(profileId, text).catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "Message sync failed.")); void syncActivity("Message sent", { targetProfileId: profileId }); } setActiveChat(profileId); setLocalInboxOpen(true); setSection("Messages"); };
  const openProfileConversation = (profile: PakistaniProfile) => {
    if (profile.supabaseMemberId) {
      setLocalInboxOpen(false);
      setPeerTargetId(profile.supabaseMemberId);
      setPeerInitialMessage("");
    } else {
      setPeerTargetId(undefined);
      if (!data.chats[String(profile.id)]?.length) store.addMessage(profile.id, "Assalam-o-Alaikum, I enjoyed reading your profile. I’d be happy to learn more about you.");
      setActiveChat(profile.id);
      setLocalInboxOpen(true);
    }
    setSection("Messages");
  };
  const rewind = () => { const last = swipeHistory.at(-1); if (!last) return; store.undoSwipe(last.id, last.direction); setSwipeHistory((history) => history.slice(0, -1)); setIndex(0); };
  const sendDemoAttachment = async (attachment: ChatAttachment) => {
    if (typeof activeChat !== "number") return;
    const profileId = activeChat;
    const profile = data.profiles.find((item) => item.id === profileId);
    store.addMessage(profileId, "", "me", false, attachment);
    setLocalInboxOpen(true);
    if (attachment.kind !== "audio" || !profile) return;
    setTypingChat(profileId);
    const reply = `Shukriya for sharing your voice note. Aap araam se apni baat share karein—main ${profile.gender === "Female" ? "sun rahi hoon" : "sun raha hoon"}. What would you like to know about my profile?`;
    try {
      const audio = await generateHumraazAudio(reply);
      const audioId = newDemoAttachmentId();
      await saveDemoAttachment(audioId, audio);
      store.addMessage(profileId, reply, String(profileId), true, { id: audioId, kind: "audio", mimeType: audio.type || "audio/mpeg", name: "Humraaz voice reply.mp3" });
      void speakHumraaz(reply, profile.gender === "Female" ? "female" : "male");
    } catch (cause) {
      store.addMessage(profileId, reply, String(profileId), true);
      notify(cause instanceof Error ? `Voice reply audio unavailable: ${cause.message}` : "Voice reply audio could not be generated.");
    } finally {
      setTypingChat((current) => current === profileId ? null : current);
    }
  };
  const chatSend = (text: string) => {
    const clean = sanitizeSingleLine(text, 5000);
    if (!clean) return;
    if (activeChat === "concierge") {
      setConciergeMessages((messages) => [...messages, { from: "me", text: clean }]);
      setMessage("");
      setTypingChat("concierge");
      const delay = 1500 + Math.random() * 1500;
      window.setTimeout(() => {
        const q = clean.toLowerCase();
        const answer = /salaam|assalam|hello|hi/.test(q) ? "Wa Alaikum Assalam! Khush aamdeed. Aap apni preferences set kar ke verified profiles explore kar sakte hain. Kya main aapki profile banane mein madad karoon?" : /family|parents|guardian|wali/.test(q) ? "Bilkul, family ki involvement aapki marzi se honi chahiye. Pehle respectful baat-cheet karein, phir dono taraf ki raza-mandi se parents ko involve karein. Aap kis stage par family ko include karna pasand karenge?" : /profile|photo|selfie/.test(q) ? "Aap My Profile mein details edit kar sakte hain. Profile complete karne ke liye kam az kam 3 gallery photos aur ek primary photo zaroori hain. Live selfie sirf camera se capture hoti hai." : /city|lahore|karachi|islamabad|location/.test(q) ? "Humraaz par Pakistan ke shehron aur overseas diaspora se introductions milte hain. Search & Filter mein city aur age range select karein. Aap kis shehar mein rehte hain?" : /safe|safety|scam|money|paise/.test(q) ? "Apni safety ko pehle rakhein: shuru mein app ke andar baat karein, paise ya ID documents share na karein, aur kisi trusted family member ko batayein. Agar koi pressure kare to report karein." : /rishta|match|partner|shaadi|marriage/.test(q) ? "Achi compatibility ki bunyaad shared values aur khuli guftagu hai. Aap partner mein sab se zyada kya dhoond rahe hain—family values, deen, education, ya city preference?" : "Samajh gaya. Humraaz par aap apni pace se guftagu shuru kar sakte hain. Kya aap family expectations, location, ya pehle message ke baare mein poochna chahenge?";
        setConciergeMessages((messages) => [...messages, { from: "concierge", text: answer }]);
        setTypingChat((current) => current === "concierge" ? null : current);
      }, delay);
      return;
    }
    const profileId = activeChat as number;
    const profile = data.profiles.find((item) => item.id === profileId);
    if (!profile) return;
    const previous = data.chats[String(profileId)] || [];
    const history = [...previous.slice(-9).map((item) => ({ role: item.from === "me" ? "user" as const : "assistant" as const, content: item.text })), { role: "user" as const, content: clean }];
    store.addMessage(profileId, clean);
    void syncChatMessage(profileId, clean).catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "Message sync failed."));
    void syncActivity("Message sent", { targetProfileId: profileId });
    setMessage("");
    setTypingChat(profileId);
    const delay = 1500 + Math.random() * 1500;
    const replyPromise = requestHumraazReply(profile, history).catch(() => fallbackHumraazReply(profile, clean));
    window.setTimeout(async () => {
      const answer = await replyPromise;
      store.addMessage(profileId, answer, String(profileId), true);
      void syncChatMessage(profileId, answer, true).catch((cause: unknown) => notify(cause instanceof Error ? cause.message : "Reply sync failed."));
      setTypingChat((current) => current === profileId ? null : current);
    }, delay);
  };

  useEffect(() => { if (!member || member.plan !== "free" || section !== "Messages") return; const timer = window.setTimeout(() => setDialog("upgrade"), 150000); return () => window.clearTimeout(timer); }, [member?.id, member?.plan, section, activeChat]);

  const sendAdvisor = (text = advisorInput) => { const clean = sanitizeSingleLine(text, 1000); if (!clean) return; setAdvisorMessages((messages) => [...messages, { from: "me", text: clean }]); setAdvisorInput(""); window.setTimeout(() => setAdvisorMessages((messages) => [...messages, { from: "advisor", text: advisorReply(clean, member ? data.profiles.find((p) => p.gender !== member.gender) : undefined, data) }]), 350); };
  const openPlan = (plan: PlanId) => { setSelectedPlan(plan); setDialog("upgrade"); };
  const updateSeeking = async (value: "Men" | "Women" | "Both") => { if (!member) return; const next = { ...member, lookingForGender: value }; store.setAuthenticatedMember(next); localStorage.setItem(`humraaz-pref-prompt-${member.id}`, "done"); setPreferencePrompt(false); try { await syncMemberProfile(next); notify("Your discovery preferences are saved."); } catch (cause) { notify(cause instanceof Error ? cause.message : "Could not save preferences."); } };
  const nav = [{ name: "Discover", icon: Compass }, { name: "Likes & matches", icon: Heart }, { name: "Messages", icon: MessageCircle }, { name: "Matchmaker AI", icon: Bot }, { name: "Membership", icon: Crown }, { name: "My profile", icon: UserRound }, { name: "Privacy Settings", icon: ShieldCheck }, { name: "Help & Support", icon: CircleHelp }];
  const title = section;
  useEffect(() => { if (section === "Messages" && localInboxOpen && !peerTargetId) requestAnimationFrame(() => chatWindowRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })); }, [section, localInboxOpen, peerTargetId, activeChat]);
  useEffect(() => {
    const isPrivatePhotoView = Boolean(member) && (section === "My profile" || ((member.galleryPhotos?.length || 0) < 3 && section !== "Privacy Settings"));
    void setSecureScreen(isPrivatePhotoView);
    return () => { void setSecureScreen(false); };
  }, [member?.id, member?.galleryPhotos?.length, section]);

  return <MobileAppShell className={`rishta-shell ${member ? "" : "public-home"}`}><SEOHead/><aside className="sidebar"><a className="brand" href="#home" onClick={(e) => { e.preventDefault(); setSection("Discover"); }}><span className="brand-mark">h</span><span>Humraaz<span className="brand-period">.</span></span></a><div className="sidebar-note">MEANINGFUL CONNECTIONS, MADE PERSONAL</div><nav className="side-nav">{nav.map(({ name, icon: Icon }) => <button key={name} className={`nav-item ${section === name ? "active" : ""}`} onClick={() => setSection(name)}><Icon size={19}/><span>{name}</span>{name === "Likes & matches" && likedProfiles.length > 0 && <span className="nav-count">{likedProfiles.length}</span>}{name === "Messages" && <span className="nav-dot"/>}</button>)}</nav><div className="sidebar-bottom"><div className="trust-card"><ShieldCheck size={20}/><div><strong>Your privacy matters</strong><p>Profiles and photos are shared on your terms.</p><button onClick={() => setSection("Privacy Settings")}>Your privacy settings <ArrowRight size={13}/></button></div></div><button className="user-row" onClick={() => member ? setSection("My profile") : setDialog("login")}><span className="user-avatar">{member?.name?.[0] || "S"}</span><span className="user-info"><b>{member?.name || "Welcome"}</b><small>{member ? `${member.city} · ${member.plan.toUpperCase()} member${member.selfieStatus === "Verified" ? " · Verified" : ""}` : "Create your profile"}</small></span>{member ? <span className="online-dot"/> : <span className="online-dot"/>}</button>{member && <button className="sidebar-logout" onClick={() => void handleLogout()}><LogOut size={15}/> Log out</button>}</div></aside>
    <main className="main-area"><header className="topbar"><div className="topbar-mobile"><NativePageHeader title={section} city={member?.city} userInitial={member?.name?.[0]} onProfile={() => member ? setSection("My profile") : setDialog("login")} actions={<span className="native-alerts">{unreadNotifications.length > 0 && <Bell size={17}/>}</span>}/></div><div className="breadcrumb">Home <span>/</span> <b>{title}</b></div><div className="top-actions"><span className="location-label"><MapPin size={15}/> {member?.city || "Lahore"}, Pakistan</span><div className="notification-anchor" ref={notificationAnchorRef}><button className="icon-button notification-trigger" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((open) => !open)}><Bell size={19}/>{unreadNotifications.length > 0 && <i/>}</button>{notificationsOpen && <div className="notification-popover" role="dialog" aria-label="Notifications"><header><b>Notifications</b><button onClick={markNotificationsRead} disabled={!unreadNotifications.length}>Mark all read</button></header><div>{appNotifications.length ? appNotifications.map((item) => <button type="button" key={item.id} className={`notification-item ${readNotifications.includes(item.id) ? "read" : "unread"}`} onClick={() => openNotification(item)}><span className={`notification-icon ${item.icon}`}>{item.icon === "match" ? <Heart size={15}/> : item.icon === "verified" ? <ShieldCheck size={15}/> : <Bell size={15}/>}</span><span><b>{item.title}</b><small>{item.detail}</small></span></button>) : <p className="notification-empty">You’re all caught up.</p>}</div></div>}</div><button className="small-user" onClick={() => member ? setSection("My profile") : setDialog("login")}>{member?.name?.[0] || "S"}</button>{adminSession && <button className="admin-header-button" onClick={() => navigate("/admin")}><ShieldCheck size={15}/> Admin</button>}</div></header>{member ? <div className="content-area">
    {member.isActive === false && section !== "My profile" && section !== "Privacy Settings" ? <div className="suspended-dashboard"><ShieldCheck size={28}/><h1>Profile temporarily suspended</h1><p>Your profile is not currently visible while our team reviews it. Please contact support for assistance.</p></div> : (member.galleryPhotos?.length || 0) < 3 && section !== "My profile" && section !== "Privacy Settings" ? <section className="gallery-required-screen"><span className="eyebrow"><Sparkles size={14}/> ONE LAST STEP</span><h1>Add at least <em>3 photos.</em></h1><p>Choose a clear primary photo, then add two more so your Humraaz profile is ready for introductions. You can add up to six and reorder them any time.</p><ProfilePhotoGallery member={member}/></section> : <>
    {section === "Discover" && <><div className="discover-layout"><section className="discover-main"><div className="heading-row"><div><div className="eyebrow"><Sparkles size={14}/> MADE FOR YOU</div><h1>Someone worth <em>knowing.</em></h1><p className="subtitle">Thoughtful introductions, shaped around what matters to you.</p></div><button className="filter-button" onClick={() => setShowFilters(true)}><SlidersHorizontal size={16}/><span>Filters</span><span className="filter-badge">{city === "All cities" ? "1" : "2"}</span></button></div><div className="card-count"><span><b>{available.length ? String(index + 1).padStart(2, "0") : "00"}</b> <i>/</i> {String(available.length).padStart(3, "0")} profiles <small> · {member ? `${viewsLeft} daily views left` : "500 profiles"}</small></span><div className="count-arrows"><button aria-label="Previous profile" onClick={() => setIndex(Math.max(0, index - 1))}><ChevronLeft size={17}/></button><button aria-label="Next profile" onClick={() => { setIndex((index + 1) % Math.max(available.length, 1)); setViewsLeft((left) => Math.max(0, left - 1)); }}><ChevronRight size={17}/></button></div></div>{current ? <DiscoveryCard profile={current} member={member} onSwipe={swipe} onPriority={prioritySalaam} onPrompt={(reply)=>current.supabaseMemberId?(setPeerTargetId(current.supabaseMemberId),setPeerInitialMessage(reply),setSection("Messages")):replyPrompt(current.id,reply)} onChat={()=>{if(current.supabaseMemberId){setLocalInboxOpen(false);setPeerTargetId(current.supabaseMemberId);setPeerInitialMessage("");setSection("Messages");}else{store.like(current.id);setPeerTargetId(undefined);if(!data.chats[String(current.id)]?.length)store.addMessage(current.id, "Assalam-o-Alaikum, I enjoyed reading your profile. I’d be happy to learn more about you.");setActiveChat(current.id);setLocalInboxOpen(true);setSection("Messages");}}} onUndo={rewind} canUndo={swipeHistory.length>0} onBlock={(id)=>{store.blockProfile(id);notify("This profile will no longer appear in Discovery.");}} onUnlike={()=>unlikeProfile(current)} isLiked={data.likes.includes(current.id) || Boolean(current.supabaseMemberId && remoteLikes.includes(current.supabaseMemberId))}/>  : <div className="empty-state"><div className="empty-art"><span>♡</span><span>♡</span></div><h2>No more profiles right now</h2><p>Reset Deck or Change Filters to see more introductions.</p><div className="deck-empty-actions"><button className="like-button" onClick={() => { if ((data.likes.length || remoteLikes.length) && !window.confirm("Reset the discovery deck and remove your saved likes?")) return; store.resetDeck(); setRemoteLikes([]); if (member) void supabase.from("member_likes").delete().eq("from_user_id", member.id); setIndex(0); }}>Reset Deck</button><button onClick={() => setShowFilters(true)}>Change Filters</button></div></div>}<div className="discreet-note"><LockKeyhole size={14}/> Your interest stays private until it's mutual.</div></section><aside className="discover-side"><div className="welcome-panel"><div className="welcome-top"><span className="welcome-spark"><Sparkles size={17}/></span><span>YOUR JOURNEY</span></div><h3>Good things<br/>start with <em>hello.</em></h3><p>A little curiosity can open up a whole new chapter.</p><div className="journey-progress"><div><span>Profile strength</span><b>{member ? "80%" : "40%"}</b></div><div className="progress-track"><i/></div></div><button onClick={() => member ? setSection("My profile") : setDialog("onboard")}>Complete your profile <ArrowRight size={14}/></button></div><div className="side-stat"><div className="stat-icon"><UsersRound size={19}/></div><div><b>{data.profiles.length} profiles</b><span>across Pakistan & diaspora</span></div></div><div className="quote-card"><span className="quote-mark">“</span><p>Be yourself. The right person is looking for exactly that.</p><span className="quote-by">A LITTLE RISHTA REMINDER</span><div className="quote-flower">✳</div></div><button className="safety-link" onClick={() => setSection("Matchmaker AI")}><ShieldCheck size={17}/><div><b>Meet with confidence</b><span>Get personal safety advice</span></div><ArrowRight size={15}/></button></aside></div></>}

    {section === "Likes & matches" && <section className="page-section"><div className="eyebrow"><Heart size={14}/> YOUR CONNECTIONS</div><h1>People you <em>like.</em></h1><p className="subtitle">Your interest stays private until you choose to connect.</p><div className="connection-tabs"><button className={connectionTab === "shortlist" ? "selected" : ""} onClick={() => setConnectionTab("shortlist")}>Shortlist <span>{likedProfiles.length}</span></button><button className={connectionTab === "matches" ? "selected" : ""} onClick={() => setConnectionTab("matches")}>Mutual matches <span>{data.matches.length}</span></button><button className={connectionTab === "viewers" ? "selected" : ""} onClick={() => setConnectionTab("viewers")}>Profile viewers <span>{viewerProfiles.length}</span></button></div>{viewerLoadError && connectionTab === "viewers" && <p className="admin-error" role="alert">Could not load profile viewers: {viewerLoadError}</p>}{connectionProfiles.length ? <div className="people-grid">{connectionProfiles.slice(0, 30).map((p) => <div className="liked-person-wrap" key={p.id}><button className="person-tile" onClick={() => openProfileConversation(p)}><div className="tile-photo">{image(p)}<span><Heart size={14} fill="currentColor"/> {connectionTab === "shortlist" ? "You liked" : connectionTab === "matches" ? "Mutual match" : "Viewed your profile"}</span></div><b>{p.name}, {p.age}</b><small>{p.city} · {p.profession}</small><span className="tile-link">Say hello <ArrowRight size={14}/></span></button>{connectionTab === "shortlist" && <button className="unlike-profile-button" onClick={(event) => { event.stopPropagation(); unlikeProfile(p); }}>Unlike</button>}</div>)}</div> : <div className="empty-state"><div className="empty-art"><span>♡</span><span>♡</span></div><h2>{connectionTab === "shortlist" ? "Your next connection starts here" : connectionTab === "matches" ? "Your mutual matches will appear here" : "No profile viewers yet"}</h2><p>{connectionTab === "shortlist" ? "Explore profiles and let someone know they caught your eye." : connectionTab === "matches" ? "When someone you like likes you back, their profile will appear here." : "When another member visits your profile, you’ll find them here."}</p>{connectionTab === "shortlist" && <button className="like-button" onClick={() => setSection("Discover")}>Explore profiles</button>}</div>}</section>}{section === "Messages" && <section className={`messages-section ${localInboxOpen && !peerTargetId ? "local-chat-open" : ""}`}><div className="eyebrow"><MessageCircle size={14}/> YOUR CONVERSATIONS</div><h1>A lovely place to <em>begin.</em></h1><p className="subtitle">Good conversations are the start of something meaningful.</p><Suspense fallback={<div className="peer-empty"><MessageCircle size={22}/><b>Opening your inbox…</b></div>}><PeerInbox targetMemberId={peerTargetId} initialMessage={peerInitialMessage} localPeople={localInboxProfiles.map((profile) => ({ id: profile.id, name: profile.name, photo: profile.photo, city: profile.city, profession: profile.profession }))} onOpenLocalChat={(id) => { setActiveChat(id); setLocalInboxOpen(true); }}/></Suspense><h2 className="demo-chat-heading">Humraaz Concierge &amp; community profile conversations</h2>{localInboxOpen && !peerTargetId && <button className="local-inbox-back" onClick={() => setLocalInboxOpen(false)}><ChevronLeft size={16}/> Back to conversations</button>}<div className="chat-window" ref={chatWindowRef}><div className="chat-list"><div className="chat-list-heading">Messages <span>{chatProfiles.length + 1}</span></div><label className="search-box"><Search size={15}/><input placeholder="Search conversations"/></label><button className={`chat-person concierge-person ${activeChat === "concierge" ? "chosen" : ""}`} onClick={() => setActiveChat("concierge")}><span className="concierge-avatar">h</span><span><b>Humraaz Concierge</b><small>{conciergeMessages.at(-1)?.text}</small></span></button>{chatProfiles.map((p) => <button key={p.id} className={`chat-person ${activeChat === p.id ? "chosen" : ""}`} onClick={() => setActiveChat(p.id)}>{image(p)}<span><b>{p.name}</b><small>{data.chats[String(p.id)]?.at(-1)?.text}</small></span>{data.chats[String(p.id)]?.at(-1)?.from !== "me" && <b className="chat-unread-count">NEW</b>}</button>)}</div><div className="chat-body">{activeChat === "concierge" ? <><div className="chat-header concierge-header"><span className="concierge-avatar">h</span><div><b>Humraaz Concierge</b><span><i/> Your private welcome guide</span></div></div><div className="chat-messages concierge-thread">{conciergeMessages.map((item,index)=><div key={`concierge-${index}`} className={`message ${item.from === "me" ? "mine" : "theirs"}`}>{item.from !== "me" && <span className="concierge-avatar">h</span>}<div><p>{item.text}</p></div></div>)}{typingChat === "concierge" && <div className="typing-indicator"><i/><i/><i/><span>Humraaz is typing…</span></div>}</div><div className="concierge-prompts"><button type="button" onClick={() => setSection("Discover")}>Explore verified profiles</button><button type="button" onClick={() => { setSection("Discover"); setShowFilters(true); }}>Set search preferences</button><button type="button" onClick={() => setSection("My profile")}>Complete my profile</button></div><form className="chat-compose" onSubmit={(e)=>{e.preventDefault();chatSend(message);}}><input value={message} onChange={(e)=>setMessage(e.target.value)} placeholder="Write in English or Roman Urdu…"/><button type="submit" aria-label="Send message"><Send size={17}/></button></form><div className="chat-privacy"><LockKeyhole size={12}/> Your conversations are private to you</div></> : data.chats[String(activeChat)] ? <><div className="chat-header">{image(data.profiles.find((p) => p.id === activeChat)!)}<div><b>{data.profiles.find((p) => p.id === activeChat)?.name}</b><span><i/> Matched with you</span></div><button onClick={() => { const reason = window.prompt("Tell us what concerns you about this profile:"); if (reason) { store.addReport(activeChat as number, reason); notify("Thanks. Your report is saved for review."); } }}>⋯</button></div><div className="icebreaker-row">{icebreakers.map((starter) => <button key={starter} onClick={() => chatSend(starter)}>{starter}</button>)}</div><div className="chat-messages"><div className="chat-date">YOUR CONVERSATION</div>{data.chats[String(activeChat)].map((m) => <div key={m.id} className={`message ${m.from === "me" ? "mine" : "theirs"}`}>{m.from !== "me" && image(data.profiles.find((p) => p.id === activeChat)!)}<div>{m.attachment ? <LocalChatAttachment attachment={m.attachment}/> : <p>{m.text}</p>}<small>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small></div></div>)}{typingChat === activeChat && <div className="typing-indicator"><i/><i/><i/><span>{data.profiles.find((p)=>p.id===activeChat)?.name || "Member"} is typing…</span></div>}</div><LocalChatMediaComposer disabled={false} onAttachment={sendDemoAttachment}/><p className="demo-media-notice">Demo photos and voice notes are saved only on this device; verified member chats send securely to the other person.</p><form className="chat-compose" onSubmit={(e) => { e.preventDefault(); chatSend(message); }}><input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write a thoughtful message..."/><button type="submit" aria-label="Send message"><Send size={17}/></button></form><div className="chat-privacy"><LockKeyhole size={12}/> Demo conversation saved on this device</div></> : <div className="chat-empty"><MessageCircle size={28}/><b>Start a thoughtful conversation</b><span>Like a profile to open a conversation.</span><button onClick={() => setSection("Discover")}>Explore profiles</button></div>}</div></div></section>}

    {section === "Matchmaker AI" && <section className="advisor-page"><div className="eyebrow"><Sparkles size={14}/> YOUR THOUGHTFUL GUIDE</div><h1>Meet your <em>Humraaz advisor.</em></h1><p className="subtitle">Respectful, Pakistan-aware guidance for every step of your search.</p><div className="advisor-layout"><div className="advisor-chat"><div className="advisor-header"><span><Bot size={20}/></span><div><b>Humraaz AI Matchmaker</b><small><i/> Here to help · Works offline</small></div></div><div className="advisor-thread">{advisorMessages.map((item,i)=><div key={i} className={`advisor-bubble ${item.from}`}>{item.from === "advisor" && <span className="advisor-mini"><Sparkles size={13}/></span>}<p>{item.text}</p></div>)}</div><div className="advisor-suggestions">{["Recommend compatible profiles", "Help me write a first message", "How can my family be involved?", "Share safety advice"].map((prompt) => <button key={prompt} onClick={() => sendAdvisor(prompt)}>{prompt}<ArrowRight size={12}/></button>)}</div><form className="advisor-compose" onSubmit={(e) => { e.preventDefault(); sendAdvisor(); }}><input value={advisorInput} onChange={(e) => setAdvisorInput(e.target.value)} placeholder="Ask about compatibility, biodata or safety..."/><button aria-label="Send question"><Send size={16}/></button></form></div><aside className="advisor-aside"><div><WandSparkles/><h3>A little more clarity</h3><p>Explore values, city and career preferences to help us recommend thoughtful introductions.</p><button onClick={() => { setSection("Discover"); setShowFilters(true); }}>Set your preferences <ArrowRight size={13}/></button></div><div><ShieldCheck/><h3>Kindness is a good start</h3><p>Be curious, ask permission before involving family, and share personal contact details only when you're comfortable.</p></div></aside></div></section>}

    {section === "Help & Support" && <section className="page-section help-page"><div className="eyebrow"><CircleHelp size={14}/> HUMRAAZ HELP & SUPPORT</div><h1>Here when you <em>need us.</em></h1><p className="subtitle">Guidance for safer, family-first introductions.</p>{[["How do I find a compatible rishta?","Start with values, location and partner preferences. Explore profiles, then begin with a respectful message."],["Can my family help manage my profile?","Yes. Choose a parent, sibling, or trusted guardian during onboarding."],["How are my verification photos protected?","Live selfies and payment receipts are stored in private storage and are only available to you and the authorized admin."],["How do I stay safe?","Keep early conversations on-platform, never send money or identity documents, and involve someone you trust."],["Can I use Humraaz outside Pakistan?","Humraaz welcomes Pakistani diaspora members across the UK, UAE, USA, Canada and beyond."]].map(([q,a])=><details className="help-faq" key={q}><summary>{q}</summary><p>{a}</p></details>)}<a className="help-contact" href="mailto:contact@humraazapp.com">Contact Humraaz support · contact@humraazapp.com</a></section>}
    {section === "Privacy Settings" && member && <section className="page-section privacy-page"><div className="eyebrow"><ShieldCheck size={14}/> YOUR PRIVACY CONTROLS</div><h1>Your profile, <em>your choice.</em></h1><p className="subtitle">Control visibility, photos, blocked profiles and account status.</p><article className="privacy-setting"><div><b>Blur gallery photos</b><span>{member.photoBlurred?"Photos stay blurred until a mutual connection":"Your gallery photos are visible to members"}</span></div><button role="switch" aria-checked={member.photoBlurred} onClick={()=>{const next={...member,photoBlurred:!member.photoBlurred};store.setAuthenticatedMember(next);void syncMemberProfile(next).catch((cause:unknown)=>notify(cause instanceof Error?cause.message:"Could not sync privacy settings."));}}> {member.photoBlurred?"On":"Off"}</button></article><article className="privacy-setting"><div><b>Profile discovery</b><span>{member.profileVisible===false?"Your profile is hidden from new introductions":"Your profile is available for eligible introductions"}</span></div><button role="switch" aria-checked={member.profileVisible!==false} onClick={()=>{const next={...member,profileVisible:member.profileVisible===false};store.setAuthenticatedMember(next);void syncMemberProfile(next).catch((cause:unknown)=>notify(cause instanceof Error?cause.message:"Could not sync privacy settings."));}}>{member.profileVisible===false?"Hidden":"Visible"}</button></article><article className="privacy-setting"><div><b>Who you’d like to meet</b><span>{seeking==="Both"?"Boys and girls / all genders":seeking==="Men"?"Boys / males":"Girls / females"}</span></div><button onClick={()=>setPreferencePrompt(true)}>Change</button></article><div className="privacy-blocks"><h2>Blocked profiles</h2><p>Blocked seed profiles will no longer appear in your discovery deck.</p>{data.blockedProfiles.length?data.blockedProfiles.map((id)=>{const profile=data.profiles.find((item)=>item.id===id);return <div key={id}><span>{profile?.name||`Profile ${id}`}</span><button onClick={()=>store.unblockProfile(id)}>Unblock</button></div>}):<small>You haven’t blocked anyone.</small>}</div><PeerBlockSettings/><button className="deactivate-button" onClick={async()=>{if(!window.confirm("Deactivate your Humraaz account? Your profile will be hidden until you contact support to reactivate it."))return;const {error}=await supabase.rpc("deactivate_my_member_profile");if(error){notify(error.message);return;}store.setAuthenticatedMember({...member,isActive:false});notify("Your profile has been deactivated and hidden.");}}>Deactivate account</button><div className="account-actions"><button onClick={() => void handleLogout()}><LogOut size={15}/> Log out</button><button className="account-delete-action" onClick={() => { setDeleteConfirmation(""); setDeleteProfileOpen(true); }}><Trash2 size={15}/> Delete profile</button></div><p className="privacy-contact">Need help? <a href="mailto:contact@humraazapp.com">contact@humraazapp.com</a></p></section>}
    {section === "Membership" && <section className="membership-page"><div className="eyebrow"><Crown size={14}/> MEMBERSHIP, YOUR WAY</div><h1>Room for a little <em>more.</em></h1><p className="subtitle">Find the plan that fits your search. Submit a local transfer receipt for admin verification.</p><div className="plan-grid">{planCatalog.map((plan) => <article className={`plan-card ${plan.id === "platinum" ? "featured-plan" : ""}`} key={plan.id}>{plan.id === "platinum" && <div className="plan-ribbon">MOST POPULAR</div>}<div className="plan-icon">{plan.id === "free" ? <Heart/> : plan.id === "gold" ? <Star/> : <Crown/>}</div><h2>{plan.name}</h2><p>{plan.sub}</p><div className="plan-price">PKR {data.prices[plan.id].toLocaleString()}<small>{plan.id === "free" ? "/ forever" : plan.id === "gold" ? "/ week" : plan.id === "platinum" ? "/ month" : "/ 3 months"}</small></div><ul>{plan.perks.map((perk) => <li key={perk}><Check size={15}/>{perk}</li>)}</ul><button className={plan.id === (member?.plan || "free") ? "current-plan-button" : "like-button"} onClick={() => plan.id === "free" ? notify("You’re already on the free plan") : openPlan(plan.id)}>{plan.id === (member?.plan || "free") ? "Current plan" : plan.id === "free" ? "Get started" : "Choose plan"}</button></article>)}</div><div className="payment-trust"><LockKeyhole size={15}/> Pakistani payment methods: <b>JazzCash · EasyPaisa · Raast / bank transfer</b></div></section>}

    {section === "My profile" && <section className="page-section"><div className="eyebrow"><UserRound size={14}/> YOUR STORY, YOUR WAY</div><h1>A little more <em>about you.</em></h1><p className="subtitle">The details that help someone see the real you.</p><div className="my-profile-card"><div className={`my-profile-cover cover-${member?.coverTheme || "garden"}`}><div className="my-profile-avatar">{member?.galleryPhotos?.[0] ? <img src={member.galleryPhotos[0]} alt="Your primary profile photo"/> : member?.name?.[0] || "H"}</div><div className="profile-cover-actions"><div className="cover-presets">{[["garden","Garden"],["dusk","Dusk"],["coast","Coast"]].map(([theme,label])=><button key={theme} aria-label={`${label} cover`} className={member?.coverTheme===theme?"active":""} onClick={()=>{const next={...member!,coverTheme:theme};store.setAuthenticatedMember(next);void syncMemberProfile(next);}}/>)}</div><button onClick={() => setProfileEditorOpen(true)}>Edit profile <ArrowRight size={14}/></button></div></div><div className="my-profile-content"><div className="complete-banner"><Sparkles size={18}/><div><b>{member ? `Welcome, ${member.name}` : "Your demo profile is ready to personalize"}</b><span>{member ? `${member.profession} · ${member.education} · ${member.city}` : "Create an account in this browser to save a personal profile."}</span></div><b>{member ? "80%" : "40%"}</b></div><div className="profile-info"><div><h2>{member ? `${member.name}, ${member.age}` : "Sarah Khan, 27"} <ShieldCheck size={17}/></h2><p><MapPin size={14}/>{member?.area ? `${member.area}, ` : ""}{member?.city || "Lahore"}, Pakistan <span>·</span> {member?.profession || "Profession"}</p><p>{member?.about || "Thoughtful conversations, family dinners, and discovering new corners of the city are my kind of happiness. Looking for someone kind, grounded, and ready to grow together."}</p><div className="member-details"><span>{member?.sect || "Sunni"}</span><span>{member?.caste || "Khan"}</span><span>{member?.guardianManaged ? "Family-managed" : "Member-managed"}</span></div></div><div className="profile-completion"><span>PROFILE COMPLETION</span><div className="progress-track"><i/></div><small>Local demo data persists in this browser.</small><button onClick={() => member ? setProfileEditorOpen(true) : setDialog("login")}>{member ? "Edit profile" : "Sign in / register"} <ArrowRight size={15}/></button></div></div><div className="profile-privacy"><ShieldCheck size={19}/><div><b>You're always in control</b><span>Photo visibility: {member?.photoBlurred ? "Blur until mutual match" : "Visible to members"} · {member?.guardianManaged ? "Family managed" : "Self managed"}</span></div><button onClick={() => setSection("Privacy Settings")}>Privacy settings <ArrowRight size={14}/></button></div></div></div><ProfilePhotoGallery member={member}/><div className="account-actions"><button onClick={() => void handleLogout()}><LogOut size={15}/> Log out</button><button className="account-delete-action" onClick={() => { setDeleteConfirmation(""); setDeleteProfileOpen(true); }}><Trash2 size={15}/> Delete profile</button></div></section>}
    </>}
    </div> : <PublicLanding onSignUp={() => setDialog("onboard")} onLogin={() => setDialog("login")}/>}{member?.isActive === false && <div className="profile-suspended-banner">Your profile is temporarily suspended. Contact support if you believe this is a mistake.</div>}{member && (member.selfieStatus === "reupload_requested" || (!member.selfiePath && member.selfieStatus !== "Verified")) && <LiveSelfieAction key={member.id} member={member} onSaved={()=>notify("Your new live selfie has been sent for admin review.")}/>}<footer className="footer"><span>© 2025 Humraaz. Meaningful beginnings, made with care.</span><div><button onClick={() => setSection("Help & Support")}>Help & Support</button><button onClick={() => setSection("Membership")}>Plans</button><button onClick={() => setSection("Privacy Settings")}>Privacy</button></div></footer></main><MobileBottomTabs section={section} onSectionChange={setSection} onUnauthenticatedProfile={() => member ? setSection("My profile") : setDialog("login")}/>

    <Dialog open={showFilters} onOpenChange={setShowFilters}><DialogContent className="rishta-dialog filter-dialog"><DialogHeader><DialogTitle>Find your kind of person</DialogTitle></DialogHeader><p className="dialog-copy">A few thoughtful preferences help us make better introductions.</p><label className="filter-label">SEARCH BY NAME, CITY, CASTE OR PROFESSION<input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="e.g. Lahore, doctor, Rajput"/></label><label className="filter-label">CITY<select value={city} onChange={(e)=>setCity(e.target.value)}><option>All cities</option>{cityOptions.map((item)=><option key={item}>{item}</option>)}</select></label><div className="age-range-fields"><label className="filter-label">MIN AGE <span>{minAge}</span><input type="range" min="18" max={maxAge} value={minAge} onChange={(e)=>setMinAge(Math.min(Number(e.target.value),maxAge))}/></label><label className="filter-label">MAX AGE <span>{maxAge}</span><input type="range" min={minAge} max="70" value={maxAge} onChange={(e)=>setMaxAge(Number(e.target.value))}/></label></div><label className="filter-label">EDUCATION<select value={educationFilter} onChange={(e)=>setEducationFilter(e.target.value)}>{["All education","University","Medical","Masters","Engineering","Business"].map((item)=><option key={item}>{item}</option>)}</select></label><label className="filter-label">PROFESSION<input value={professionFilter} onChange={(e)=>setProfessionFilter(e.target.value)} placeholder="e.g. doctor, teacher, engineer"/></label><label className="filter-label">SECT / MASLAK<select value={sectFilter} onChange={(e)=>setSectFilter(e.target.value)}>{["All sects","Sunni","Shia","Ahl-e-Hadith","Deobandi","Barelvi"].map((item)=><option key={item}>{item}</option>)}</select></label><label className="filter-label">MARITAL STATUS<select value={maritalFilter} onChange={(e)=>setMaritalFilter(e.target.value)}>{["All statuses","Never married","Divorced","Widowed"].map((item)=><option key={item}>{item}</option>)}</select></label><div className="filter-chips"><span>Verified profiles</span><span>Family values</span></div><footer className="filter-dialog-footer"><button type="button" onClick={()=>{setSearch("");setCity("All cities");setMinAge(18);setMaxAge(35);setEducationFilter("All education");setProfessionFilter("");setSectFilter("All sects");setMaritalFilter("All statuses");}}>Reset Filters</button><button type="button" className="like-button" onClick={()=>{setShowFilters(false);setIndex(0);}}>Apply Filters</button></footer></DialogContent></Dialog>
    <Dialog open={preferencePrompt} onOpenChange={(open)=>{if(!open&&member){localStorage.setItem(`humraaz-pref-prompt-${member.id}`,"done");setPreferencePrompt(false);}}}><DialogContent className="rishta-dialog preference-dialog"><DialogHeader><DialogTitle>Who would you like to meet?</DialogTitle></DialogHeader><p className="dialog-copy">Your preferences can change as your journey does. You can update this any time in Privacy Settings.</p><div className="preference-options">{(["Men","Women","Both"] as const).map((value)=><button key={value} className={seeking===value?"selected":""} onClick={()=>void updateSeeking(value)}>{value==="Men"?"Boys / Males":value==="Women"?"Girls / Females":"Everyone / Both"}</button>)}</div></DialogContent></Dialog>
    <Dialog open={!!dialog} onOpenChange={(open)=>!open&&setDialog("")}><DialogContent className="rishta-dialog wide-dialog"><DialogHeader><DialogTitle>{dialog==="onboard"?"Create your Humraaz profile":dialog==="login"?"Welcome back":dialog==="pricing"?"Choose your membership":"Unlock a little more"}</DialogTitle></DialogHeader>{(dialog==="onboard"||dialog==="login")&&<AuthFlowPanel mode={dialog} onModeChange={setDialog} onClose={()=>setDialog("")} onAuthenticated={(user)=>{setDialog("");setSection("My profile");notify(`Welcome, ${user.name}. Your selfie is pending admin verification.`);}}/>}{(dialog==="upgrade"||dialog==="pricing")&&<><p className="dialog-copy">Submit a local Pakistani payment for admin verification. Your membership remains pending until the authorized administrator approves it.</p><div className="modal-plans">{planCatalog.filter((plan)=>plan.id!=="free").map((plan)=><button key={plan.id} onClick={()=>setSelectedPlan(plan.id)} className={selectedPlan===plan.id?"chosen":""}><b>{plan.name}</b><span>PKR {data.prices[plan.id].toLocaleString()} {plan.id==="gold"?"/ week":plan.id==="platinum"?"/ month":"/ 3 months"}</span></button>)}</div><label className="filter-label">PAYMENT METHOD<select value={payMethod} onChange={(e)=>setPayMethod(e.target.value as PaymentRequest["method"])}><option>JazzCash</option><option>EasyPaisa</option><option>Raast / Direct Bank Transfer</option></select></label><div className="payment-instructions"><b>{payMethod==="JazzCash"?"JazzCash mobile account / Till ID":payMethod==="EasyPaisa"?"EasyPaisa mobile account":"Raast / direct bank transfer"}</b><span>{payMethod==="JazzCash"?"Send payment to JazzCash 0300-XXXXXXX":payMethod==="EasyPaisa"?"Send payment to EasyPaisa 0345-XXXXXXX":"Meezan Bank / HBL IBAN or Raast ID details are provided by the admin before transfer"}</span></div><label className="filter-label">YOUR 11-DIGIT MOBILE NUMBER<input type="tel" value={senderPhone} onChange={(e)=>setSenderPhone(e.target.value)} placeholder="03XX-XXXXXXX"/></label><label className="filter-label">TRANSACTION ID / TID<input value={transactionId} onChange={(e)=>setTransactionId(e.target.value)} placeholder="Enter transaction reference"/></label><label className="filter-label">PAYMENT RECEIPT SCREENSHOT<input type="file" accept="image/*" onChange={(e)=>{const file=e.target.files?.[0];if(file){const validation=validateImageFile(file);if(validation){setCheckoutError(validation);setReceiptData("");return;}setCheckoutError("");const reader=new FileReader();reader.onload=()=>setReceiptData(String(reader.result));reader.readAsDataURL(file);}}}/></label>{receiptData&&<img className="receipt-upload-preview" src={receiptData} alt="Payment receipt preview"/>}{checkoutError&&<p className="admin-error">{checkoutError}</p>}<button className="like-button dialog-apply" onClick={()=>{if(paymentLock.current)return;setCheckoutError("");if(!member){setCheckoutError("Create or sign in to your member account before submitting payment.");return;}if(senderPhone.replace(/\D/g,"").length!==11||!sanitizeSingleLine(transactionId,120)||!receiptData){setCheckoutError("Enter your 11-digit mobile number, transaction ID and receipt screenshot.");return;}paymentLock.current=true;const payment=store.addPayment(selectedPlan,payMethod,senderPhone,sanitizeSingleLine(transactionId,120),receiptData);void syncPaymentSubmission(payment).then(()=>{paymentLock.current=false;setDialog("");setTransactionId("");setReceiptData("");notify("Payment submitted — Pending Admin Verification");}).catch((cause:unknown)=>setCheckoutError(cause instanceof Error?cause.message:"Payment could not be synced.")).finally(()=>{paymentLock.current=false;});}}>Submit for admin verification <Check size={16}/></button></>}</DialogContent></Dialog>
    <Dialog open={deleteProfileOpen} onOpenChange={(open) => { if (!deletingProfile) { setDeleteProfileOpen(open); if (!open) setDeleteConfirmation(""); } }}><DialogContent className="delete-profile-dialog"><DialogHeader><DialogTitle>Delete your Humraaz profile?</DialogTitle></DialogHeader><p>This permanently deletes your account and profile, including photos, likes, and chat threads. This cannot be undone.</p><label className="filter-label">TYPE <b>DELETE</b> TO CONFIRM<input autoComplete="off" value={deleteConfirmation} onChange={(event) => setDeleteConfirmation(event.target.value)} placeholder="DELETE"/></label><div className="delete-profile-actions"><button onClick={() => setDeleteProfileOpen(false)} disabled={deletingProfile}>Cancel</button><button className="account-delete-action" onClick={() => void handleDeleteProfile()} disabled={deleteConfirmation !== "DELETE" || deletingProfile}>{deletingProfile ? "Deleting…" : "Confirm permanent delete"}</button></div></DialogContent></Dialog>
    {member && <ProfileEditorSheet member={member} open={profileEditorOpen} onClose={()=>setProfileEditorOpen(false)} onSave={async(changes)=>{const next={...member,...changes};store.setAuthenticatedMember(next);await syncMemberProfile(next);notify("Your profile has been updated.");}}/>}

    {toast&&<div className="toast-message"><Check size={16}/>{toast}</div>}
  </MobileAppShell>;
};
export default Index;
