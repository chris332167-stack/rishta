import { defineHandler } from "nitro";
import { clearAdminSession } from "../../utils/adminSession";

export default defineHandler((event) => {
  clearAdminSession(event);
  return { ok: true };
});
