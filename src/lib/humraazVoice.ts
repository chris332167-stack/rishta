import { supabase } from "@/integrations/supabase/client";

export type HumraazGender = "male" | "female";
let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let playbackId = 0;
let activeOnPlaying: ((playing: boolean) => void) | undefined;

const preferredLanguages = (text: string) => /[\u0600-\u06ff]/.test(text)
  ? [/^ur(-|$)/i, /^en-(PK|IN)/i, /^en-/i]
  : [/^en-(PK|IN)/i, /^ur(-|$)/i, /^en-GB/i, /^en-US/i, /^en-/i];

const genderVoice = (gender: HumraazGender, text: string) => {
  const voices = window.speechSynthesis.getVoices();
  const genderPattern = gender === "female"
    ? /female|woman|zira|susan|neerja|uzma/i
    : /male|man|david|mark|prabhat|asad/i;
  const genderMatched = voices.filter((voice) => genderPattern.test(voice.name));
  for (const language of preferredLanguages(text)) {
    const match = genderMatched.find((voice) => language.test(voice.lang));
    if (match) return match;
  }
  if (genderMatched[0]) return genderMatched[0];
  for (const language of preferredLanguages(text)) {
    const regional = voices.find((voice) => language.test(voice.lang));
    if (regional) return regional;
  }
  return voices[0];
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

export const speakHumraaz = async (text: string, gender: HumraazGender, onPlaying?: (playing: boolean) => void) => {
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
    } catch {
      finishPlayback(id);
    }
  };

  if ("speechSynthesis" in window) {
    try {
      const utterance = new SpeechSynthesisUtterance(clean);
      const voice = genderVoice(gender, clean);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } else {
        utterance.lang = /[\u0600-\u06ff]/.test(clean) ? "ur-PK" : "en-PK";
      }
      utterance.rate = gender === "female" ? 0.97 : 0.92;
      utterance.pitch = gender === "female" ? 1.08 : 0.96;
      let serviceFallbackStarted = false;
      utterance.onend = () => finishPlayback(id);
      utterance.onerror = () => {
        if (id !== playbackId || serviceFallbackStarted) return;
        serviceFallbackStarted = true;
        void speakWithService();
      };
      activeUtterance = utterance;
      window.speechSynthesis.speak(utterance);
      return;
    } catch {
      await speakWithService();
      return;
    }
  }

  await speakWithService();
};
