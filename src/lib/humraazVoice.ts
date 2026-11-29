import { supabase } from "@/integrations/supabase/client";

export type HumraazGender = "male" | "female";
let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;

const genderVoice = (gender: HumraazGender) => {
  const voices = window.speechSynthesis.getVoices();
  const genderPattern = gender === "female"
    ? /female|woman|zira|susan|neerja|uzma/i
    : /male|man|david|mark|prabhat|asad/i;
  const matches = voices.filter((voice) => genderPattern.test(voice.name));
  return matches.find((voice) => /^ur(-|$)/i.test(voice.lang))
    || matches.find((voice) => /^en-(PK|IN)/i.test(voice.lang))
    || matches[0];
};

const speakInBrowser = (text: string, gender: HumraazGender, voice?: SpeechSynthesisVoice) => {
  const utterance = new SpeechSynthesisUtterance(text);
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = "ur-PK";
  }
  utterance.rate = gender === "female" ? 0.97 : 0.88;
  utterance.pitch = gender === "female" ? 1.12 : 0.82;
  activeUtterance = utterance;
  window.speechSynthesis.speak(utterance);
};

export const stopHumraazVoice = () => {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  activeUtterance = null;
};

export const speakHumraaz = async (text: string, gender: HumraazGender, onPlaying?: (playing: boolean) => void) => {
  stopHumraazVoice();
  const clean = text.trim().slice(0, 1200);
  if (!clean) return;
  onPlaying?.(true);

  if ("speechSynthesis" in window) {
    const selectedVoice = genderVoice(gender);
    if (selectedVoice) {
      speakInBrowser(clean, gender, selectedVoice);
      if (activeUtterance) {
        activeUtterance.onend = activeUtterance.onerror = () => {
          activeUtterance = null;
          onPlaying?.(false);
        };
      }
      return;
    }
  }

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
    // Fall through to browser speech synthesis if the audio service is unavailable.
  }

  if (!("speechSynthesis" in window)) {
    onPlaying?.(false);
    return;
  }
  speakInBrowser(clean, gender, genderVoice(gender));
  if (activeUtterance) {
    activeUtterance.onend = activeUtterance.onerror = () => {
      activeUtterance = null;
      onPlaying?.(false);
    };
  }
};
