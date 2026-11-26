import { defineHandler } from "nitro";
import { createError, readBody } from "nitro/h3";
import { ADMIN_EMAIL, getAdminSettings, setAdminSession } from "../../utils/adminSession";

export default defineHandler(async (event) => {
  const config = getAdminSettings();
  const body = await readBody<{ email?: string; password?: string }>(event);
  const email = String(body?.email || "").trim().toLowerCase();
  if (email !== ADMIN_EMAIL || email !== config.email || body?.password !== config.password) {
    throw createError({ statusCode: 401, statusMessage: "Invalid administrator credentials." });
  }
  await setAdminSession(event);
  return { ok: true, email: ADMIN_EMAIL };
});
