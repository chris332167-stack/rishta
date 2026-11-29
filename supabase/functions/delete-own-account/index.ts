import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const functionName = "delete-own-account";
const bucketName = "rishta-private-media";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });

  const authorization = req.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return new Response("Unauthorized", { status: 401, headers: corsHeaders });

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const callerClient = createClient(url, anonKey, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user }, error: authError } = await callerClient.auth.getUser(token);
  if (authError || !user) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  if (user.email?.toLowerCase() === "contact@humraazapp.com") {
    return new Response("The Humraaz administrator account cannot be deleted here.", { status: 403, headers: corsHeaders });
  }

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const [{ data: profile, error: profileError }, { data: payments, error: paymentError }] = await Promise.all([
    admin.from("member_profiles").select("selfie_path,gallery_paths,gallery_urls,avatar_url,profile_data").eq("id", user.id).maybeSingle(),
    admin.from("payment_submissions").select("receipt_path").eq("user_id", user.id),
  ]);
  if (profileError || paymentError) {
    console.error(`[${functionName}] Could not load account files`, { profileError, paymentError });
    return new Response("Could not prepare account deletion.", { status: 500, headers: corsHeaders });
  }

  const paths = new Set<string>();
  const addPath = (value: unknown) => {
    if (typeof value !== "string" || !value) return;
    let path = value;
    const signedMarker = `/storage/v1/object/sign/${bucketName}/`;
    const signedIndex = path.indexOf(signedMarker);
    if (signedIndex >= 0) path = decodeURIComponent(path.slice(signedIndex + signedMarker.length).split("?")[0]);
    if (path.startsWith(`${user.id}/`)) paths.add(path);
  };
  if (profile) {
    addPath(profile.selfie_path);
    addPath(profile.avatar_url);
    for (const path of profile.gallery_paths || []) addPath(path);
    for (const path of profile.gallery_urls || []) addPath(path);
    const profileData = profile.profile_data as Record<string, unknown> | null;
    addPath(profileData?.voiceIntroPath);
  }
  for (const payment of payments || []) addPath(payment.receipt_path);

  const storage = admin.storage.from(bucketName);
  const listFolder = async (prefix: string, depth = 0): Promise<void> => {
    if (depth > 5) return;
    let offset = 0;
    while (true) {
      const { data: entries, error } = await storage.list(prefix, { limit: 1000, offset });
      if (error) throw error;
      for (const entry of entries || []) {
        const entryPath = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.id === null) await listFolder(entryPath, depth + 1);
        else paths.add(entryPath);
      }
      if (!entries || entries.length < 1000) break;
      offset += entries.length;
    }
  };

  try {
    await listFolder(user.id);
    const filePaths = Array.from(paths);
    for (let index = 0; index < filePaths.length; index += 100) {
      const { error } = await storage.remove(filePaths.slice(index, index + 100));
      if (error) throw error;
    }
  } catch (error) {
    console.error(`[${functionName}] Storage cleanup failed`, { userId: user.id, error });
    return new Response("Could not remove account photos and files. Nothing else was deleted; please try again.", { status: 500, headers: corsHeaders });
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteError) {
    console.error(`[${functionName}] Auth account deletion failed`, { userId: user.id, error: deleteError.message });
    return new Response("Account deletion could not be completed. Please contact support.", { status: 500, headers: corsHeaders });
  }
  console.info(`[${functionName}] Account and owned media deleted`, { userId: user.id, filesRemoved: paths.size });
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
});
