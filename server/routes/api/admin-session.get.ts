import { defineHandler } from "nitro";
import { createError } from "nitro/h3";
import { hasAdminSession } from "../../utils/adminSession";

export default defineHandler(async (event) => {
  if (!(await hasAdminSession(event))) throw createError({ statusCode: 401, statusMessage: "Administrator sign-in required." });
  return { ok: true, email: "contact@easyrishtapk.com" };
});
