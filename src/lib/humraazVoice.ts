import { supabase } from "@/integrations/supabase/client";

export type HumraazGender = "male" | "female";
let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;

const genderVoice = (gender: HumraazGender) => {
  const voices = window.speechSynthesis.getVoices();
  const genderMatches = voices.filter((voice) => gender === "female" ? /female|woman|zira|susan|neerja|uzma/i.test(voice.name) : /male|man|david|mark|prabhat|asad/i.test(voice.name));
  return genderMatches.find((voice) => /^ur(-|$)/i.test(voice.lang))
    || genderMatches.find((voice) => /^en-(PK|IN)/i.test(voice.lang))
    || genderMatches[0]
    || voices.find((voice) => /^ur(-|$)/i.test(voice.lang))
    || voices.find((voice) => /^en-(PK|IN)/i.test(voice.lang));
};

export const stopHumraazVoice = () => {
  if (activeAudio) { activeAudio.pause(); activeAudio.src = ""; activeAudio = null; }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
};

export const speakHumraaz = async (text: string, gender: HumraazGender, onPlaying?: (playing: boolean) => void) => {
  stopHumraazVoice();
  const clean = text.trim().slice(0, 1200);
  if (!clean) return;
  onPlaying?.(true);
  try {
    const { data, error } = await supabase.functions.invoke("humraaz-tts", { body: { text: clean, gender } });
    if (error) throw error;
    if (typeof data?.audioBase64 === "string" && data.audioBase64) {
      const audio = new Audio(`data:${data.contentType || "audio/mpeg"};base64,${data.audioBase64}`);
      activeAudio = audio;
      audio.onended = () => { activeAudio = null; onPlaying?.(false); };
      audio.onerror = () => { activeAudio = null; onPlaying?.(false); };
      await audio.play();
      return;
    }
  } catch {
    // Speech synthesis below remains available if neural audio is unavailable.
  }
  if (!("speechSynthesis" in window)) { onPlaying?.(false); return; }
  const utterance = new SpeechSynthesisUtterance(clean);
  const voice = genderVoice(gender);
  if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
  else utterance.lang = "ur-PK";
  utterance.rate = gender === "female" ? 0.97 : 0.88;
  utterance.pitch = gender === "female" ? 1.12 : 0.82;
  utterance.onend = utterance.onerror = () => { activeUtterance = null; onPlaying?.(false); };
  activeUtterance = utterance;
  window.speechSynthesis.speak(utterance);
};
