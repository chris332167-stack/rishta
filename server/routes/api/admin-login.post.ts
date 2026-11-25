import { defineHandler } from "nitro";
import { useRuntimeConfig } from "nitro/runtime-config";
import { createError, readBody } from "nitro/h3";
import { setAdminSession } from "../../utils/adminSession";

export default defineHandler(async (event) => {
  const config = useRuntimeConfig();
  if (!config.adminEmail || !config.adminPassword || !config.adminSessionSecret) {
    throw createError({ statusCode: 503, statusMessage: "Admin authentication is not configured on the server." });
  }
  const body = await readBody<{ email?: string; password?: string }>(event);
  if (body?.email !== config.adminEmail || body?.email !== "contact@easyrishtapk.com" || body?.password !== config.adminPassword) {
    throw createError({ statusCode: 401, statusMessage: "Invalid administrator credentials." });
  }
  await setAdminSession(event);
  return { ok: true, email: "contact@easyrishtapk.com" };
});
