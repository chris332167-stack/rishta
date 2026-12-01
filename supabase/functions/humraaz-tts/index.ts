import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const functionName = "humraaz-tts";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const splitForSpeech = (text: string) => {
  const chunks: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/)) {
    if (!word) continue;
    if (word.length > 180) {
      if (current) chunks.push(current);
      current = "";
      for (let offset = 0; offset < word.length; offset += 180) chunks.push(word.slice(offset, offset + 180));
      continue;
    }
    const next = current ? `${current} ${word}` : word;
    if (next.length > 180) {
      chunks.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) chunks.push(current);
  return chunks;
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return new Response("Unauthorized", { status: 401, headers: corsHeaders });

  const authClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser(token);
  if (authError || !user) return new Response("Unauthorized", { status: 401, headers: corsHeaders });

  try {
    const body = await req.json();
    const text = typeof body?.text === "string"
      ? body.text.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 1200)
      : "";
    if (!text) return new Response("Text is required.", { status: 400, headers: corsHeaders });

    const language = /[\u0600-\u06ff]/.test(text) ? "ur" : "en";
    const audioParts: Uint8Array[] = [];
    for (const chunk of splitForSpeech(text)) {
      const response = await fetch(
        `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${language}&q=${encodeURIComponent(chunk)}`,
        { headers: { "User-Agent": "Mozilla/5.0" } },
      );
      if (!response.ok) throw new Error(`Speech provider returned ${response.status}`);
      audioParts.push(new Uint8Array(await response.arrayBuffer()));
    }
    const totalLength = audioParts.reduce((sum, part) => sum + part.length, 0);
    const audio = new Uint8Array(totalLength);
    let offset = 0;
    for (const part of audioParts) {
      audio.set(part, offset);
      offset += part.length;
    }
    let binary = "";
    for (let index = 0; index < audio.length; index += 0x8000) {
      binary += String.fromCharCode(...audio.subarray(index, index + 0x8000));
    }
    console.info(`[${functionName}] Speech audio generated`, { userId: user.id, language, bytes: audio.length });
    return new Response(JSON.stringify({ audioBase64: btoa(binary), contentType: "audio/mpeg" }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error(`[${functionName}] Speech generation failed`, error instanceof Error ? error.message : error);
    return new Response("Speech generation unavailable.", { status: 502, headers: corsHeaders });
  }
});
