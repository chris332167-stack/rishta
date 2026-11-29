import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const functionName = "humraaz-tts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const voices = {
  female: { ur: "ur-PK-UzmaNeural", en: "en-IN-NeerjaNeural" },
  male: { ur: "ur-PK-AsadNeural", en: "en-IN-PrabhatNeural" },
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  const authClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: { user }, error: authError } = await authClient.auth.getUser(token);
  if (authError || !user) return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 1200) : "";
    const gender = body?.gender === "female" ? "female" : "male";
    if (!text) return new Response("Text is required.", { status: 400, headers: corsHeaders });
    const voice = voices[gender];
    const selectedVoice = voice.ur;
    const response = await fetch(`https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ur&q=${encodeURIComponent(text)}`, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!response.ok) throw new Error(`Neural speech endpoint returned ${response.status}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    let binary = "";
    for (let index = 0; index < bytes.length; index += 0x8000) binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
    console.info(`[${functionName}] Speech generated`, { userId: user.id, voice: selectedVoice, bytes: bytes.length });
    return new Response(JSON.stringify({ audioBase64: btoa(binary), contentType: "audio/mpeg", voice: selectedVoice }), { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (error) {
    console.error(`[${functionName}] Neural speech generation failed`, error instanceof Error ? error.message : error);
    return new Response("Speech generation unavailable.", { status: 502, headers: corsHeaders });
  }
});
