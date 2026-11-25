import { useRuntimeConfig } from "nitro/runtime-config";
import { getCookie, getRequestURL, setCookie } from "nitro/h3";

const cookieName = "easyrishta_admin";
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
const signature = async (payload: string, secret: string) => {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload))));
};
export const setAdminSession = async (event: Parameters<typeof setCookie>[0]) => {
  const config = useRuntimeConfig();
  if (!config.adminSessionSecret) throw new Error("NITRO_ADMIN_SESSION_SECRET is not configured.");
  const expiry = Math.floor(Date.now() / 1000) + 60 * 60 * 8;
  const payload = `contact@easyrishtapk.com:${expiry}`;
  const token = `${payload}.${await signature(payload, config.adminSessionSecret)}`;
  setCookie(event, cookieName, token, { httpOnly: true, secure: getRequestURL(event).protocol === "https:", sameSite: "strict", path: "/", maxAge: 60 * 60 * 8 });
};
export const clearAdminSession = (event: Parameters<typeof setCookie>[0]) => setCookie(event, cookieName, "", { httpOnly: true, secure: getRequestURL(event).protocol === "https:", sameSite: "strict", path: "/", maxAge: 0 });
export const hasAdminSession = async (event: Parameters<typeof getCookie>[0]) => {
  const config = useRuntimeConfig();
  const token = getCookie(event, cookieName);
  if (!token || !config.adminSessionSecret) return false;
  const separator = token.lastIndexOf(".");
  if (separator < 1) return false;
  const payload = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  const expectedSignature = await signature(payload, config.adminSessionSecret);
  if (suppliedSignature.length !== expectedSignature.length) return false;
  let difference = 0;
  for (let index = 0; index < suppliedSignature.length; index += 1) difference |= suppliedSignature.charCodeAt(index) ^ expectedSignature.charCodeAt(index);
  const [email, expires] = payload.split(":");
  return difference === 0 && email === "contact@easyrishtapk.com" && Number(expires) > Math.floor(Date.now() / 1000);
};
