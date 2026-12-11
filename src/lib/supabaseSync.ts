import type { Member, PaymentRequest, PlanId, ChatMessage } from "@/lib/rishtaStore";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/errorMessage";

const bucket = "rishta-private-media";
const stepFailure = (step: string, cause: unknown) => {
  const error = cause as { message?: string; code?: string; status?: number | string; statusCode?: number | string; details?: string; hint?: string };
  const message = error?.message || errorMessage(cause);
  const metadata = [error?.code && `code ${error.code}`, (error?.statusCode || error?.status) && `status ${error.statusCode || error.status}`, error?.details && error.details, error?.hint && `Hint: ${error.hint}`].filter(Boolean).join(" · ");
  const action = step.startsWith("storage upload") ? "Check that you are signed in and that the private-media owner-folder policy and file type allow this upload." : step === "member_profiles upsert" ? "Check the member_profiles columns and owner-scoped INSERT/UPDATE policies, then retry." : "Check your sign-in session and retry.";
  return new Error(`${step} failed: ${message}${metadata ? ` (${metadata})` : ""} ${action}`);
};
const dataBlob = async (dataUrl: string) => await (await fetch(dataUrl)).blob();
const normalizeStoragePath = (value: string) => {
  const marker = `/storage/v1/object/sign/${bucket}/`;
  const start = value.indexOf(marker);
  return start < 0 ? value : decodeURIComponent(value.slice(start + marker.length).split("?")[0]);
};
const uploadImage = async (userId: string, category: string, dataUrl: string) => {
  if (!/^data:(image|audio)\//.test(dataUrl)) return normalizeStoragePath(dataUrl);
  const blob = await dataBlob(dataUrl);
  const contentType = blob.type.split(";")[0];
  const extension = contentType.split("/")[1]?.replace("jpeg", "jpg") || "jpg";
  const filename = category === "receipts" ? `${crypto.randomUUID()}.${extension}` : `current.${extension}`;
  const path = `${userId}/${category}/${filename}`;
  const { error } = await supabase.storage.from(bucket).upload(path, blob, { contentType, upsert: true });
  if (error) throw stepFailure(`storage upload (${category})`, error);
  return path;
};

export const submitLiveSelfie = async (dataUrl: string): Promise<{ path: string; status: Member["selfieStatus"] }> => {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();
  if (sessionError || !session) throw sessionError ? stepFailure("auth.getSession before selfie upload", sessionError) : new Error("auth.getSession failed before selfie upload: no active session. Sign in and retry.");
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError ? stepFailure("auth.getUser before selfie upload", userError) : new Error("auth.getUser failed before selfie upload: no user is signed in.");
  if (user.id !== session.user.id) throw new Error("auth session mismatch before selfie upload: the active user changed. Sign in again and retry.");
  const path = await uploadImage(user.id, "selfie", dataUrl);
  const { data, error } = await supabase.rpc("submit_live_selfie", { new_selfie_path: path });
  if (error) throw stepFailure("submit_live_selfie RPC", error);
  const result = data as { selfie_path?: string; selfie_status?: string } | null;
  return { path: result?.selfie_path || path, status: (result?.selfie_status || "pending") as Member["selfieStatus"] };
};

export const syncMemberProfile = async (member: Member) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError ? stepFailure("auth.getUser before profile save", userError) : new Error("auth.getUser failed before profile save: no active session. Sign in and retry.");
  const { data: currentProfile, error: currentProfileError } = await supabase.from("member_profiles").select("selfie_status,selfie_path").eq("id", user.id).maybeSingle();
  if (currentProfileError) throw stepFailure("member_profiles selfie status read", currentProfileError);
  let selfiePath: string | null;
  let voiceIntroPath: string | null;
  let galleryPaths: string[];
  try { selfiePath = member.selfieData ? await uploadImage(user.id, "selfie", member.selfieData) : currentProfile?.selfie_path || member.selfiePath || null; }
  catch (cause) { throw new Error(`Selfie upload failed: ${cause instanceof Error ? cause.message : "unknown storage error"}`); }
  try { voiceIntroPath = member.voiceIntro ? await uploadImage(user.id, "voice", member.voiceIntro) : null; }
  catch (cause) { throw new Error(`Voice intro upload failed: ${cause instanceof Error ? cause.message : "unknown storage error"}`); }
  try { galleryPaths = await Promise.all((member.galleryPhotos || []).map((photo, index) => uploadImage(user.id, `gallery/${index}`, photo))); }
  catch (cause) { throw new Error(`Profile photo upload failed: ${cause instanceof Error ? cause.message : "unknown storage error"}`); }
  let profileError: { message: string; code?: string; details?: string; hint?: string } | null = null;
  try {
    const result = await supabase.from("member_profiles").upsert({
      id: user.id, email: user.email || member.email, display_name: member.name, phone: member.phone || "",
      profile_data: { age: member.age, dateOfBirth: member.dateOfBirth, height: member.height, city: member.city, area: member.area, gender: member.gender, lookingFor: member.lookingFor, lookingForGender: member.lookingForGender, profileVisible: member.profileVisible, coverTheme: member.coverTheme, createdBy: member.createdBy, education: member.education, profession: member.profession, religion: member.religion, sect: member.sect, caste: member.caste, familyType: member.familyType, maritalStatus: member.maritalStatus, about: member.about, voiceIntroPath, guardianManaged: member.guardianManaged, onboardingComplete: member.onboardingComplete },
      selfie_path: selfiePath, gallery_paths: galleryPaths, avatar_url: galleryPaths[0] || null, gallery_urls: galleryPaths, photo_blurred: member.photoBlurred,
    }, { onConflict: "id" });
    profileError = result.error;
  } catch (cause) { throw stepFailure("member_profiles upsert", cause); }
  if (profileError) throw stepFailure("member_profiles upsert", profileError);
  return { userId: user.id, selfiePath: selfiePath || undefined, selfieStatus: (currentProfile?.selfie_status as Member["selfieStatus"]) || member.selfieStatus };
};

export const loadCurrentMember = async (): Promise<Member> => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError || new Error("Please sign in first.");
  const { data, error } = await supabase.from("member_profiles").select("*").eq("id", user.id).single();
  if (error) throw error;
  const fields = (data.profile_data || {}) as Record<string, unknown>;
  const storedGalleryPaths = data.gallery_paths as string[] | null;
  const galleryPaths = (storedGalleryPaths?.length ? storedGalleryPaths : data.gallery_urls || []) as string[];
  const galleryPhotos = await Promise.all(galleryPaths.map((path) => signedMediaUrl(path)));
  const voiceIntro = fields.voiceIntroPath ? await signedMediaUrl(String(fields.voiceIntroPath)) : undefined;
  return { id: user.id, name: data.display_name, email: data.email, phone: data.phone, age: Number(fields.age || 0), dateOfBirth: String(fields.dateOfBirth || ""), height: String(fields.height || ""), city: String(fields.city || "Pakistan"), area: String(fields.area || ""), gender: fields.gender === "Male" ? "Male" : "Female", lookingFor: String(fields.lookingFor || ""), lookingForGender: fields.lookingForGender === "Men" || fields.lookingForGender === "Women" || fields.lookingForGender === "Both" ? fields.lookingForGender : fields.gender === "Male" ? "Women" : "Men", profileVisible: fields.profileVisible !== false, coverTheme: String(fields.coverTheme || "garden"), createdBy: String(fields.createdBy || "Self"), education: String(fields.education || ""), profession: String(fields.profession || ""), religion: String(fields.religion || "Islam"), sect: String(fields.sect || ""), caste: String(fields.caste || ""), familyType: String(fields.familyType || ""), maritalStatus: String(fields.maritalStatus || ""), about: String(fields.about || ""), photo: galleryPhotos[0] || "", galleryPhotos, voiceIntro, selfiePath: data.selfie_path || undefined, selfieStatus: data.selfie_status as Member["selfieStatus"], adminReason: data.admin_reason || undefined, isActive: data.is_active, photoBlurred: data.photo_blurred, guardianManaged: Boolean(fields.guardianManaged), plan: data.plan as PlanId, onboardingComplete: Boolean(fields.onboardingComplete), createdAt: data.created_at };
};

export const loadCurrentChats = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return {} as Record<string, ChatMessage[]>;
  const { data: threads, error: threadError } = await supabase.from("chat_threads").select("id,target_profile_id").eq("member_id", user.id);
  if (threadError) throw threadError;
  if (!threads?.length) return {} as Record<string, ChatMessage[]>;
  const { data: messages, error } = await supabase.from("chat_messages").select("id,thread_id,sender_id,is_bot,body,created_at").in("thread_id", threads.map((thread) => thread.id)).order("created_at");
  if (error) throw error;
  const chats: Record<string, ChatMessage[]> = {};
  for (const thread of threads) chats[String(thread.target_profile_id)] = (messages || []).filter((item) => item.thread_id === thread.id).map((item) => ({ id: item.id, from: item.sender_id === user.id ? "me" : String(thread.target_profile_id), text: item.body, createdAt: item.created_at, automated: item.is_bot }));
  return chats;
};

export const watchCurrentChats = (onChange: () => void) => supabase.channel("member-chat-live")
  .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, onChange)
  .on("postgres_changes", { event: "*", schema: "public", table: "member_profiles" }, onChange)
  .subscribe();

export const syncChatMessage = async (targetProfileId: number, body: string, isBot = false) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError || new Error("Please sign in to sync messages.");
  const { data: thread, error: threadError } = await supabase.from("chat_threads").upsert({ member_id: user.id, target_profile_id: targetProfileId }, { onConflict: "member_id,target_profile_id" }).select("id").single();
  if (threadError) throw threadError;
  const { error } = await supabase.from("chat_messages").insert({ thread_id: thread.id, sender_id: isBot ? null : user.id, is_bot: isBot, body });
  if (error) throw error;
  return thread.id as string;
};

export const syncPaymentSubmission = async (payment: PaymentRequest) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError || new Error("Please sign in to submit a payment.");
  const receiptPath = await uploadImage(user.id, "receipts", payment.receiptData);
  const { error } = await supabase.from("payment_submissions").insert({ user_id: user.id, plan: payment.plan as Exclude<PlanId, "free">, method: payment.method, amount_pkr: payment.amount, sender_phone: payment.senderPhone.replace(/\D/g, ""), transaction_id: payment.transactionId, receipt_path: receiptPath });
  if (error) throw error;
};

export const syncActivity = async (action: string, detail: Record<string, unknown> = {}) => {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  const { error } = await supabase.from("user_activity_events").insert({ user_id: user.id, action, detail });
  if (error) throw error;
};

export const signedMediaUrl = async (path: string) => {
  if (!path || path.startsWith("data:") || path.startsWith("http")) return path;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
};

export const signedPeerMediaUrl = async (path: string) => {
  const { data, error } = await supabase.storage.from("chat-media").createSignedUrl(path, 60 * 60);
  if (error) throw error;
  return data.signedUrl;
};

export const uploadPeerAttachment = async (threadId: string, file: File) => {
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user) throw userError || new Error("Please sign in to attach media.");
  const contentType = file.type.split(";")[0];
  const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "audio/webm", "audio/mp4", "audio/ogg", "audio/mpeg"]);
  if (!allowedTypes.has(contentType)) throw new Error("Choose a JPEG, PNG, WebP image, or supported voice recording.");
  const maxBytes = contentType.startsWith("audio/") ? 5 * 1024 * 1024 : 10 * 1024 * 1024;
  if (file.size > maxBytes) throw new Error(contentType.startsWith("audio/") ? "Voice notes must be 5 MB or smaller." : "Images must be 10 MB or smaller.");
  const extension = contentType.split("/")[1]?.replace("jpeg", "jpg") || "bin";
  const path = `${user.id}/chat/${threadId}/${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("chat-media").upload(path, file, { contentType, upsert: false });
  if (error) throw error;
  return path;
};

export const loadAdminRecords = async () => {
  const [{ data: members, error: membersError }, { data: payments, error: paymentsError }, { data: events, error: eventsError }, { data: threads, error: threadsError }, { data: messages, error: messagesError }] = await Promise.all([
    supabase.from("member_profiles").select("*").order("created_at", { ascending: false }),
    supabase.from("payment_submissions").select("*").order("created_at", { ascending: false }),
    supabase.from("user_activity_events").select("*").order("created_at", { ascending: false }).limit(250),
    supabase.from("chat_threads").select("*").order("created_at", { ascending: false }),
    supabase.from("chat_messages").select("*").order("created_at", { ascending: false }).limit(500),
  ]);
  if (membersError) throw membersError;
  if (paymentsError) throw paymentsError;
  if (eventsError) throw eventsError;
  if (threadsError) throw threadsError;
  if (messagesError) throw messagesError;
  return { members: members || [], payments: payments || [], events: events || [], threads: threads || [], messages: messages || [] };
};

export const watchAdminChanges = (onChange: () => void) => supabase.channel("admin-records-live")
  .on("postgres_changes", { event: "*", schema: "public", table: "member_profiles" }, onChange)
  .on("postgres_changes", { event: "*", schema: "public", table: "payment_submissions" }, onChange)
  .on("postgres_changes", { event: "*", schema: "public", table: "user_activity_events" }, onChange)
  .on("postgres_changes", { event: "*", schema: "public", table: "chat_messages" }, onChange)
  .subscribe();
