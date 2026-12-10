import { makeDemoProfile, pakistaniProfiles, type PakistaniProfile } from "@/data/pakistaniProfiles";

export type PlanId = "free" | "gold" | "platinum" | "vip";
export type Member = { id: string; name: string; email: string; password?: string; phone?: string; age: number; dateOfBirth?: string; height?: string; city: string; gender: "Male" | "Female"; createdBy?: string; education: string; profession: string; area?: string; lookingFor?: string; lookingForGender?: "Men" | "Women" | "Both"; profileVisible?: boolean; coverTheme?: string; religion?: string; sect: string; caste: string; familyType?: string; maritalStatus?: string; about: string; photo: string; galleryPhotos?: string[]; voiceIntro?: string; selfieData?: string; selfiePath?: string; selfieStatus?: "pending" | "Selfie Pending Verification" | "Verified" | "Rejected" | "reupload_requested" | "Suspended"; adminReason?: string; isActive?: boolean; photoBlurred: boolean; guardianManaged: boolean; plan: PlanId; onboardingComplete: boolean; createdAt: string };
export type ChatAttachment = { id: string; kind: "image" | "audio"; mimeType: string; name: string };
export type ChatMessage = { id: string; from: string; text: string; createdAt: string; automated?: boolean; attachment?: ChatAttachment };
export type PaymentRequest = { id: string; memberId: string; plan: PlanId; method: "JazzCash" | "EasyPaisa" | "Raast / Direct Bank Transfer"; status: "Pending Admin Verification" | "Approved" | "Rejected"; amount: number; senderPhone: string; transactionId: string; receiptData: string; createdAt: string };
export type AuditEvent = { id: string; action: string; detail: string; createdAt: string };
export type Report = { id: string; profileId: number; reason: string; status: "open" | "resolved"; createdAt: string };
export type RishtaState = { profiles: PakistaniProfile[]; likes: number[]; passes: number[]; matches: number[]; chats: Record<string, ChatMessage[]>; members: Member[]; currentMemberId: string | null; payments: PaymentRequest[]; audit: AuditEvent[]; reports: Report[]; featured: number[]; suspended: number[]; blockedProfiles: number[]; views: number[]; prices: Record<PlanId, number>; limits: Record<PlanId, { dailyViews: number; dailyLikes: number; weeklyMessages: number }> };
export const STATE_KEY = "rishta-data-v2";
export const ADMIN_EMAIL = "contact@humraazapp.com";
export const defaultPrices: Record<PlanId, number> = { free: 0, gold: 1000, platinum: 1500, vip: 3500 };
const defaultLimits = { free: { dailyViews: 10, dailyLikes: 5, weeklyMessages: 5 }, gold: { dailyViews: 500, dailyLikes: 500, weeklyMessages: 50 }, platinum: { dailyViews: 500, dailyLikes: 500, weeklyMessages: 500 }, vip: { dailyViews: 500, dailyLikes: 500, weeklyMessages: 500 } };
const seedLikes = [2, 4];
const starterChats: Record<string, ChatMessage[]> = {
  "2": [{ id: "seed-m1", from: "2", text: "Assalam-o-Alaikum! I noticed you enjoy hiking too. Have you explored the Margalla trails?", createdAt: new Date().toISOString() }],
  "4": [{ id: "seed-m2", from: "4", text: "Your profile feels lovely and thoughtful. What do you enjoy most about Lahore?", createdAt: new Date().toISOString() }],
};
let state: RishtaState | null = null;
let channel: BroadcastChannel | null = null;
const listeners = new Set<(value: RishtaState) => void>();
const makeState = (): RishtaState => ({ profiles: pakistaniProfiles, likes: seedLikes, passes: [], matches: [2, 4], chats: starterChats, members: [], currentMemberId: null, payments: [], audit: [], reports: [], featured: [], suspended: [], blockedProfiles: [], views: [], prices: defaultPrices, limits: defaultLimits });
const id = () => `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const persist = () => {
  if (!state) return;
  try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); } catch { /* Browser storage can be unavailable in private contexts. */ }
  listeners.forEach((listener) => listener(state!));
  if (channel) channel.postMessage("changed");
};
export const subscribeStore = (listener: (value: RishtaState) => void) => { listeners.add(listener); return () => listeners.delete(listener); };
export const getStoreSnapshot = (): RishtaState => { if (!state) state = readState(); return state; };
const readState = (): RishtaState => {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) { const loaded = JSON.parse(raw) as Partial<RishtaState>; const base = makeState(); const profiles = Array.isArray(loaded.profiles) && loaded.profiles.length ? loaded.profiles.map((profile) => { const seed = base.profiles.find((item) => item.id === profile.id); return seed ? { ...seed, ...profile, gender: seed.gender, photo: seed.photo, photos: seed.photos } : profile; }) : base.profiles; return { ...base, ...loaded, profiles, prices: { ...base.prices, ...loaded.prices }, limits: { ...base.limits, ...loaded.limits } }; }
  } catch { /* Recreate the demo store if persisted data is invalid. */ }
  const fresh = makeState();
  try { localStorage.setItem(STATE_KEY, JSON.stringify(fresh)); } catch { /* Storage is optional. */ }
  return fresh;
};
export const initRishtaStore = async (): Promise<RishtaState> => {
  state = readState();
  try {
    const request = indexedDB.open("rishta-seed-v1", 1);
    request.onupgradeneeded = () => { const db = request.result; if (!db.objectStoreNames.contains("profiles")) db.createObjectStore("profiles", { keyPath: "id" }); };
    const db = await new Promise<IDBDatabase>((resolve, reject) => { request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
    const tx = db.transaction("profiles", "readwrite"); const store = tx.objectStore("profiles");
    await new Promise<number>((resolve, reject) => { const req = store.count(); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
    store.clear(); state.profiles.forEach((profile) => store.put(profile));
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); db.close();
  } catch { /* LocalStorage remains the active store if IndexedDB is unsupported. */ }
  if (typeof BroadcastChannel !== "undefined") { channel?.close(); channel = new BroadcastChannel("rishta-store"); channel.onmessage = () => { state = readState(); listeners.forEach((listener) => listener(state!)); }; }
  persist(); return state;
};
export const store = {
  snapshot: getStoreSnapshot,
  subscribe: subscribeStore,
  audit(action: string, detail: string) { state = this.snapshot(); state.audit.unshift({ id: id(), action, detail, createdAt: new Date().toISOString() }); state.audit = state.audit.slice(0, 250); persist(); },
  register(input: Omit<Member, "id" | "plan" | "onboardingComplete" | "createdAt">) { state = this.snapshot(); if (input.email.trim().toLowerCase() === ADMIN_EMAIL) throw new Error("This email is reserved for the site administrator."); if (state.members.some((member) => member.email.toLowerCase() === input.email.trim().toLowerCase())) throw new Error("An account with this email already exists."); const member: Member = { ...input, email: input.email.trim().toLowerCase(), id: id(), plan: "free", onboardingComplete: true, createdAt: new Date().toISOString() }; state.members.push(member); state.currentMemberId = member.id; state.audit.unshift({ id: id(), action: "Sign up", detail: `${member.name} joined from ${member.city}`, createdAt: new Date().toISOString() }); persist(); return member; },
  login(email: string, password = "") { state = this.snapshot(); const normalizedEmail = email.trim().toLowerCase(); if (normalizedEmail === ADMIN_EMAIL) throw new Error("Use the verified administrator sign-in at /admin."); const found = state.members.find((member) => member.email.trim().toLowerCase() === normalizedEmail && member.password === password); if (!found) throw new Error("Email or password is incorrect."); state.currentMemberId = found.id; persist(); return found; },
  logout() { state = this.snapshot(); state.currentMemberId = null; persist(); },
  removeMember(memberId: string) { state = this.snapshot(); state.members = state.members.filter((member) => member.id !== memberId); state.payments = state.payments.filter((payment) => payment.memberId !== memberId); state.currentMemberId = null; state.likes = []; state.passes = []; state.matches = []; state.chats = starterChats; state.blockedProfiles = []; state.views = []; persist(); },
  setAuthenticatedMember(member: Member) { state = this.snapshot(); const existing = state.members.findIndex((entry) => entry.id === member.id); if (existing >= 0) state.members[existing] = member; else state.members.push(member); state.currentMemberId = member.id; persist(); },
  setSyncedChats(chats: Record<string, ChatMessage[]>) { state = this.snapshot(); state.chats = { ...state.chats, ...chats }; persist(); },
  updateMember(idValue: string, changes: Partial<Member>) { state = this.snapshot(); const member = state.members.find((entry) => entry.id === idValue); if (!member) return; Object.assign(member, changes); this.audit("Profile edit", member.name); },
  like(profileId: number) { state = this.snapshot(); if (!state.likes.includes(profileId)) state.likes.unshift(profileId); if (!state.matches.includes(profileId)) state.matches.unshift(profileId); if (!state.chats[String(profileId)]) { const profile = state.profiles.find((item) => item.id === profileId); state.chats[String(profileId)] = [{ id: id(), from: String(profileId), text: `Assalam-o-Alaikum! Thank you for the salaam. ${profile?.city || "Pakistan"} is home for me. What are you hoping to find in this rishta journey?`, createdAt: new Date().toISOString(), automated: true }]; } this.audit("Like", `Liked ${state.profiles.find((p) => p.id === profileId)?.name || `profile #${profileId}`}`); persist(); },
  unlike(profileId: number) { state = this.snapshot(); state.likes = state.likes.filter((value) => value !== profileId); state.matches = state.matches.filter((value) => value !== profileId); this.audit("Unlike", `Removed profile #${profileId} from likes`); persist(); },
  resetDeck() { state = this.snapshot(); state.passes = []; state.likes = []; state.matches = []; this.audit("Discovery deck reset", "Cleared discovery passes and likes"); persist(); },
  pass(profileId: number) { state = this.snapshot(); if (!state.passes.includes(profileId)) state.passes.unshift(profileId); this.audit("Pass", `Passed profile #${profileId}`); persist(); },
  undoSwipe(profileId: number, direction: "left" | "right") { state = this.snapshot(); state.passes = state.passes.filter((item) => item !== profileId); if (direction === "right") { state.likes = state.likes.filter((item) => item !== profileId); state.matches = state.matches.filter((item) => item !== profileId); state.chats[String(profileId)] = (state.chats[String(profileId)] || []).filter((message) => !message.text.startsWith("Priority Salaam — ")); } this.audit("Swipe rewind", `Undid ${direction} swipe on profile #${profileId}`); persist(); },
  addMessage(profileId: number, text: string, from = "me", automated = false, attachment?: ChatAttachment) { state = this.snapshot(); const key = String(profileId); const message: ChatMessage = { id: id(), from, text, createdAt: new Date().toISOString(), automated, attachment }; (state.chats[key] ||= []).push(message); if (!automated) this.audit(attachment ? "Demo attachment saved" : "Message sent", `Conversation with ${state.profiles.find((p) => p.id === profileId)?.name || profileId}`); persist(); return message; },
  addPayment(plan: PlanId, method: PaymentRequest["method"], senderPhone: string, transactionId: string, receiptData: string) { state = this.snapshot(); const member = state.members.find((item) => item.id === state.currentMemberId); if (!member) throw new Error("Please create or sign in to an account before submitting payment."); const payment: PaymentRequest = { id: id(), memberId: member.id, plan, method, status: "Pending Admin Verification", amount: state.prices[plan], senderPhone, transactionId, receiptData, createdAt: new Date().toISOString() }; state.payments.unshift(payment); this.audit("Plan upgrade request", `${plan.toUpperCase()} via ${method}`); persist(); return payment; },
  reset() { state = makeState(); persist(); void initRishtaStore(); },
  adminProfile(profileId: number, action: "verify" | "unverify" | "feature" | "suspend" | "restore" | "delete") { state = this.snapshot(); const profile = state.profiles.find((p) => p.id === profileId); if (action === "delete") state.profiles = state.profiles.filter((p) => p.id !== profileId); if (profile && (action === "verify" || action === "unverify")) profile.verified = action === "verify"; if (action === "feature" && !state.featured.includes(profileId)) state.featured.push(profileId); if (action === "suspend" && !state.suspended.includes(profileId)) state.suspended.push(profileId); if (action === "restore") state.suspended = state.suspended.filter((idValue) => idValue !== profileId); this.audit(`Profile ${action}`, profile?.name || String(profileId)); persist(); },
  blockProfile(profileId: number) { state = this.snapshot(); if (!state.blockedProfiles.includes(profileId)) state.blockedProfiles.push(profileId); persist(); },
  unblockProfile(profileId: number) { state = this.snapshot(); state.blockedProfiles = state.blockedProfiles.filter((item) => item !== profileId); persist(); },
  addReport(profileId: number, reason: string) { state = this.snapshot(); state.reports.unshift({ id: id(), profileId, reason, status: "open", createdAt: new Date().toISOString() }); this.audit("Safety report", `Profile ${profileId}: ${reason}`); persist(); },
  resolveReport(reportId: string) { state = this.snapshot(); const report = state.reports.find((item) => item.id === reportId); if (report) report.status = "resolved"; persist(); },
  setPrice(plan: PlanId, price: number) { state = this.snapshot(); state.prices[plan] = price; persist(); },
  setPaymentStatus(paymentId: string, status: "Approved" | "Rejected") { state = this.snapshot(); const payment = state.payments.find((item) => item.id === paymentId); if (!payment) return; payment.status = status; if (status === "Approved") { const member = state.members.find((item) => item.id === payment.memberId); if (member) member.plan = payment.plan; } this.audit(`Payment ${status.toLowerCase()}`, `${payment.method} · ${payment.transactionId}`); persist(); },
  verifySelfie(memberId: string, status: "Verified" | "Rejected") { state = this.snapshot(); const member = state.members.find((item) => item.id === memberId); if (!member) return; member.selfieStatus = status; const profile = state.profiles.find((item) => item.name === member.name); if (profile) profile.verified = status === "Verified"; this.audit(`Selfie ${status.toLowerCase()}`, member.name); persist(); },
  setPlan(memberId: string, plan: PlanId) { state = this.snapshot(); const member = state.members.find((item) => item.id === memberId); if (member) member.plan = plan; persist(); },
  addProfile() { state = this.snapshot(); const profile = makeDemoProfile(Math.max(0, ...state.profiles.map((p) => p.id)) + 1); state.profiles.unshift(profile); this.audit("Profile added", profile.name); persist(); return profile; },
};
export const resetDemoData = () => store.reset();
export const planCatalog = [
  { id: "free" as const, name: "Free", sub: "A thoughtful start", priceKey: "free", perks: ["10 profile views daily", "5 likes each day", "Basic filters", "5 messages per week"] },
  { id: "gold" as const, name: "Starter / Weekly Pass", sub: "A week to get to know someone", priceKey: "gold", perks: ["Unlimited likes", "50 direct messages weekly", "See who liked you", "Advanced filters"] },
  { id: "platinum" as const, name: "Monthly Rishta Plan", sub: "Make your next move", priceKey: "platinum", perks: ["Unlimited messaging", "Verified priority badge", "Family contact requests", "Profile boost & priority advisor"] },
  { id: "vip" as const, name: "Quarterly Plan", sub: "A family-first search", priceKey: "vip", perks: ["Everything in Monthly", "Dedicated matchmaker badge", "Top search placement", "Priority family introductions"] },
];
export const profileStore = { list: (limit?: number) => limit ? getStoreSnapshot().profiles.slice(0, limit) : getStoreSnapshot().profiles, get: (profileId: number) => getStoreSnapshot().profiles.find((profile) => profile.id === profileId) };
