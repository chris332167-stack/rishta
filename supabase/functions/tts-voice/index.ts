import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { MsEdgeTTS, OUTPUT_FORMAT } from "npm:msedge-tts@2.0.3";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const functionName = "tts-voice";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const hash = (value: string) => Array.from(value).reduce((result, char) => (result * 31 + char.charCodeAt(0)) >>> 0, 7);
const normalizedGender = (value: unknown) => {
  const gender = String(value || "").trim().toLowerCase();
  return ["female", "woman", "girl", "f"].includes(gender) ? "female" : "male";
};
const hasUrduOrRomanUrdu = (text: string) => /[\u0600-\u06ff]|\b(?:hai|hain|nahi|nahin|kya|main|mein|aap|rishta|ghar|baat|acha|achha|kaise|kaisi|hoon|ho|kar|karti|karta|shaadi|family)\b/i.test(text);
const voiceFor = (gender: "female" | "male", text: string, profileId: string) => {
  if (hasUrduOrRomanUrdu(text)) return gender === "female" ? "ur-PK-UzmaNeural" : "ur-PK-AsadNeural";
  const voices = gender === "female"
    ? ["en-IN-NeerjaNeural", "en-US-JennyNeural", "en-GB-SoniaNeural", "en-AU-NatashaNeural"]
    : ["en-IN-PrabhatNeural", "en-US-GuyNeural", "en-GB-RyanNeural"];
  return voices[hash(profileId) % voices.length];
};
const collect = async (stream: ReadableStream<Uint8Array>) => {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) { chunks.push(value); total += value.length; }
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; }
  return result;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  const client = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user }, error: authError } = await client.auth.getUser(token);
  if (authError || !user) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 1200) : "";
    const profileId = typeof body?.profileId === "string" ? body.profileId.slice(0, 120) : user.id;
    if (!text) return new Response("Text is required.", { status: 400, headers: corsHeaders });
    const gender = normalizedGender(body?.gender);
    const voice = voiceFor(gender, text, profileId);
    const signature = hash(profileId);
    const pitch = -2 + signature % 10;
    const rate = 0.94 + (signature % 12) / 100;
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const output = tts.toStream(`<speak version="1.0" xml:lang="${voice.slice(0, 5)}"><voice name="${voice}"><prosody pitch="${pitch >= 0 ? "+" : ""}${pitch}%" rate="${Math.round(rate * 100)}%">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")}</prosody></voice></speak>`);
    const audio = await collect(output.audioStream as ReadableStream<Uint8Array>);
    if (!audio.length) throw new Error("Neural speech provider returned no audio.");
    console.info(`[${functionName}] Audio generated`, { userId: user.id, profileId, gender, voice, bytes: audio.length });
    return new Response(audio, { status: 200, headers: { ...corsHeaders, "Content-Type": "application/octet-stream", "Cache-Control": "no-store" } });
  } catch (error) {
    console.error(`[${functionName}] Speech generation failed`, error instanceof Error ? error.message : error);
    return new Response("Speech generation unavailable.", { status: 502, headers: corsHeaders });
  }
});
