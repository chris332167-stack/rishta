import { supabase } from "@/integrations/supabase/client";

export type HumraazGender = "male" | "female";
let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let playbackId = 0;
let activeOnPlaying: ((playing: boolean) => void) | undefined;
const preferredLanguages = (text: string) => /[\u0600-\u06ff]/.test(text)
  ? [/^ur(-|$)/i, /^en-(PK|IN)/i, /^en-/i]
  : [/^en-(PK|IN)/i, /^ur(-|$)/i, /^en-GB/i, /^en-US/i, /^en-/i];
const hash = (value: string) => Array.from(value).reduce((result, char) => (result * 31 + char.charCodeAt(0)) >>> 0, 7);
const genderVoice = (gender: HumraazGender, text: string, profileId: string) => {
  const voices = window.speechSynthesis.getVoices();
  const genderPattern = gender === "female"
    ? /female|woman|zira|susan|neerja|uzma|heera|sana/i
    : /\b(?:male|man|david|mark|prabhat|asad|ravi|veer)\b/i;
  const oppositePattern = gender === "female" ? /\b(?:male|man|david|mark|prabhat|asad|ravi|veer)\b/i : /female|woman|zira|susan|neerja|uzma|heera|sana/i;
  const matched = voices.filter((voice) => genderPattern.test(voice.name));
  for (const language of preferredLanguages(text)) {
    const localized = matched.filter((voice) => language.test(voice.lang));
    if (localized.length) return localized[hash(profileId) % localized.length];
  }
  if (matched.length) return matched[hash(profileId) % matched.length];
  for (const language of preferredLanguages(text)) {
    const localized = voices.filter((voice) => language.test(voice.lang) && !oppositePattern.test(voice.name));
    if (localized.length) return localized[hash(`${profileId}:${gender}`) % localized.length];
  }
  const compatible = voices.filter((voice) => !oppositePattern.test(voice.name));
  const fallbackPool = compatible.length ? compatible : voices;
  return fallbackPool.length ? fallbackPool[hash(profileId) % fallbackPool.length] : undefined;
};

export const generateHumraazAudio = async (text: string): Promise<Blob> => {
  const { data, error } = await supabase.functions.invoke("humraaz-tts", { body: { text: text.slice(0, 1200) } });
  if (error) throw error;
  if (typeof data?.audioBase64 !== "string" || !data.audioBase64) throw new Error("Speech service returned no audio.");
  const binary = atob(data.audioBase64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: data.contentType || "audio/mpeg" });
};

const finishPlayback = (id: number) => {
  if (id !== playbackId) return;
  activeAudio = null;
  activeUtterance = null;
  const callback = activeOnPlaying;
  activeOnPlaying = undefined;
  callback?.(false);
};

export const stopHumraazVoice = () => {
  playbackId += 1;
  const audio = activeAudio;
  activeAudio = null;
  if (audio) {
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  activeUtterance = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  const callback = activeOnPlaying;
  activeOnPlaying = undefined;
  callback?.(false);
};

export const speakHumraaz = async (text: string, gender: HumraazGender, onPlaying?: (playing: boolean) => void, profileId = `humraaz-${gender}`) => {
  stopHumraazVoice();
  const clean = text.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 1200);
  if (!clean) return;
  const id = playbackId;
  activeOnPlaying = onPlaying;
  onPlaying?.(true);
  const speakWithService = async () => {
    if (id !== playbackId) return;
    try {
      const blob = await generateHumraazAudio(clean);
      if (id !== playbackId) return;
      const audio = new Audio(URL.createObjectURL(blob));
      activeAudio = audio;
      audio.onended = () => { URL.revokeObjectURL(audio.src); finishPlayback(id); };
      audio.onerror = () => { URL.revokeObjectURL(audio.src); finishPlayback(id); };
      await audio.play();
    } catch { finishPlayback(id); }
  };
  if ("speechSynthesis" in window) {
    try {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voice = genderVoice(gender, clean, profileId);
      if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
      else utterance.lang = /[\u0600-\u06ff]/.test(clean) ? "ur-PK" : "en-PK";
      const variation = (hash(profileId) % 7) * 0.015;
      utterance.rate = (gender === "female" ? 0.96 : 0.91) + variation;
      utterance.pitch = (gender === "female" ? 1.09 : 0.92) + (hash(`${profileId}:pitch`) % 9) * 0.025;
      let serviceFallbackStarted = false;
      utterance.onend = () => finishPlayback(id);
      utterance.onerror = () => { if (id !== playbackId || serviceFallbackStarted) return; serviceFallbackStarted = true; void speakWithService(); };
      activeUtterance = utterance;
      window.speechSynthesis.speak(utterance);
      return;
    } catch { await speakWithService(); return; }
  }
  await speakWithService();
};
export const voiceGenderForProfile = (gender: string): HumraazGender => gender.toLowerCase() === "female" ? "female" : "male";
