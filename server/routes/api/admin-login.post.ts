import { defineHandler } from "nitro";
import { createError, getRequestIP, readBody } from "nitro/h3";
import { ADMIN_EMAIL, getAdminSettings, setAdminSession } from "../../utils/adminSession";

const attempts = new Map<string, { count: number; resetAt: number }>();

export default defineHandler(async (event) => {
  const config = getAdminSettings();
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = String(body?.email || "").trim().toLowerCase();
  if (email !== ADMIN_EMAIL) throw createError({ statusCode: 401, statusMessage: "Administrator email not recognized." });
  const ip = getRequestIP(event, { xForwardedFor: false }) || "unknown";
  const now = Date.now();
  const attempt = attempts.get(ip);
  if (attempt && attempt.resetAt > now && attempt.count >= 5) throw createError({ statusCode: 429, statusMessage: "Too many sign-in attempts. Wait 15 minutes and try again." });
  if (!attempt || attempt.resetAt <= now) attempts.set(ip, { count: 1, resetAt: now + 15 * 60_000 });
  else attempts.set(ip, { count: attempt.count + 1, resetAt: attempt.resetAt });
  if (body?.password !== config.password) throw createError({ statusCode: 401, statusMessage: "Administrator password is incorrect." });
  attempts.delete(ip);
  await setAdminSession(event);
  return { ok: true, email: ADMIN_EMAIL };
});
