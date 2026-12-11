import { defineHandler } from "nitro";
import { createError, getRequestIP, readBody } from "nitro/h3";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_EMAIL, setAdminSession } from "../../utils/adminSession";

const attempts = new Map<string, { count: number; resetAt: number }>();
const supabase = createClient("https://hnfrnxxyvyfzanydqpsa.supabase.co", "sb_publishable_kJyAdl4tZsFIu9RuhpLvgQ_S75aMPRK", {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

export default defineHandler(async (event) => {
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = String(body?.email || "").trim().toLowerCase();
  if (email !== ADMIN_EMAIL || !body?.password) throw createError({ statusCode: 401, statusMessage: "Invalid administrator credentials." });
  const ip = getRequestIP(event, { xForwardedFor: false }) || "unknown";
  const now = Date.now();
  const attempt = attempts.get(ip);
  if (attempt && attempt.resetAt > now && attempt.count >= 5) throw createError({ statusCode: 429, statusMessage: "Too many sign-in attempts. Wait 15 minutes and try again." });
  if (!attempt || attempt.resetAt <= now) attempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
  else attempts.set(ip, { count: attempt.count + 1, resetAt: attempt.resetAt });
  const { data, error } = await supabase.auth.signInWithPassword({ email: ADMIN_EMAIL, password: body.password });
  const user = data.user;
  if (error || !user || !user.email_confirmed_at || user.email?.toLowerCase() !== ADMIN_EMAIL || user.app_metadata?.role !== "admin" || user.app_metadata?.is_admin !== true) {
    throw createError({ statusCode: 401, statusMessage: "Invalid administrator credentials." });
  }
  attempts.delete(ip);
  await setAdminSession(event);
  return { ok: true, email: ADMIN_EMAIL };
});
