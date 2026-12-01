import { supabase } from "@/integrations/supabase/client";

export type HumraazGender = "male" | "female";
let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let playbackId = 0;
let activeOnPlaying: ((playing: boolean) => void) | undefined;

const genderVoice = (gender: HumraazGender, text: string) => {
  const voices = window.speechSynthesis.getVoices();
  const preferredLanguages = /[\u0600-\u06ff]/.test(text)
    ? [/^ur(-|$)/i, /^en-(PK|IN)/i, /^en-/i]
    : [/^en-(IN|PK)/i, /^en-GB/i, /^en-US/i, /^en-/i, /^ur(-|$)/i];
  const genderPattern = gender === "female"
    ? /female|woman|zira|susan|neerja|uzma/i
    : /male|man|david|mark|prabhat|asad/i;
  for (const language of preferredLanguages) {
    const languageVoices = voices.filter((voice) => language.test(voice.lang));
    const match = languageVoices.find((voice) => genderPattern.test(voice.name));
    if (match || languageVoices[0]) return match || languageVoices[0];
  }
  return voices.find((voice) => genderPattern.test(voice.name)) || voices[0];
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
      const { data, error } = await supabase.functions.invoke("humraaz-tts", { body: { text: clean, gender } });
      if (error) throw error;
      if (typeof data?.audioBase64 !== "string" || !data.audioBase64) throw new Error("Speech service returned no audio.");
      if (id !== playbackId) return;
      const audio = new Audio(`data:${data.contentType || "audio/mpeg"};base64,${data.audioBase64}`);
      activeAudio = audio;
      audio.onended = () => finishPlayback(id);
      audio.onerror = () => finishPlayback(id);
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
        utterance.lang = /[\u0600-\u06ff]/.test(clean) ? "ur-PK" : "en-IN";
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
