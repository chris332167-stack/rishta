import { useRuntimeConfig } from "nitro/runtime-config";
import { getCookie, getRequestURL, setCookie } from "nitro/h3";

export const ADMIN_EMAIL = "contact@easyrishtapk.com";
export const ADMIN_PASSWORD = "Dell0335.";
const DEFAULT_SESSION_SECRET = "EasyRishta-admin-session-fallback-2026";
const cookieName = "easyrishta_admin";
const encoder = new TextEncoder();
const hex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
const signature = async (payload: string, secret: string) => {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(payload))));
};
export const getAdminSettings = () => {
  const config = useRuntimeConfig();
  return {
    email: String(config.adminEmail || ADMIN_EMAIL).trim().toLowerCase(),
    password: String(config.adminPassword || ADMIN_PASSWORD),
    sessionSecret: String(config.adminSessionSecret || DEFAULT_SESSION_SECRET),
  };
};
export const setAdminSession = async (event: Parameters<typeof setCookie>[0]) => {
  const { sessionSecret } = getAdminSettings();
  const expiry = Math.floor(Date.now() / 1000) + 60 * 60 * 8;
  const payload = `${ADMIN_EMAIL}:${expiry}`;
  const token = `${payload}.${await signature(payload, sessionSecret)}`;
  setCookie(event, cookieName, token, { httpOnly: true, secure: getRequestURL(event).protocol === "https:", sameSite: "strict", path: "/", maxAge: 60 * 60 * 8 });
};
export const clearAdminSession = (event: Parameters<typeof setCookie>[0]) => setCookie(event, cookieName, "", { httpOnly: true, secure: getRequestURL(event).protocol === "https:", sameSite: "strict", path: "/", maxAge: 0 });
export const hasAdminSession = async (event: Parameters<typeof getCookie>[0]) => {
  const { sessionSecret } = getAdminSettings();
  const token = getCookie(event, cookieName);
  if (!token) return false;
  const separator = token.lastIndexOf(".");
  if (separator < 1) return false;
  const payload = token.slice(0, separator);
  const suppliedSignature = token.slice(separator + 1);
  const expectedSignature = await signature(payload, sessionSecret);
  if (suppliedSignature.length !== expectedSignature.length) return false;
  let difference = 0;
  for (let index = 0; index < suppliedSignature.length; index += 1) difference |= suppliedSignature.charCodeAt(index) ^ expectedSignature.charCodeAt(index);
  const [email, expires] = payload.split(":");
  return difference === 0 && email === ADMIN_EMAIL && Number(expires) > Math.floor(Date.now() / 1000);
};
