import { supabase } from "@/integrations/supabase/client";

export type HumraazGender = "male" | "female";
type VoiceProfile = { id: string; gender: string; voice_sample_url?: string };
let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeObjectUrl = "";
let playbackId = 0;
let activeOnPlaying: ((playing: boolean) => void) | undefined;
const hash = (value: string) => Array.from(value).reduce((result, char) => (result * 31 + char.charCodeAt(0)) >>> 0, 7);
const waitForVoices = () => new Promise<SpeechSynthesisVoice[]>((resolve) => {
  const synth = window.speechSynthesis;
  const current = synth.getVoices();
  if (current.length) { resolve(current); return; }
  const finish = () => { window.clearTimeout(timer); synth.removeEventListener("voiceschanged", finish); resolve(synth.getVoices()); };
  const timer = window.setTimeout(finish, 1200);
  synth.addEventListener("voiceschanged", finish, { once: true });
});
const browserVoice = (gender: HumraazGender, voices: SpeechSynthesisVoice[]) => {
  const female = /uzma|neerja|zira|jenny|aria|swara|google uk english female|samantha/i;
  const male = /asad|prabhat|guy|ryan|david|mark|google uk english male/i;
  const allowed = voices.filter((voice) => (gender === "female" ? female : male).test(voice.name));
  return allowed.length ? allowed : undefined;
};

export const generateHumraazAudio = async (text: string, gender: HumraazGender = "male", profileId = "humraaz"): Promise<Blob> => {
  const { data, error } = await supabase.functions.invoke("tts-voice", { body: { text: text.slice(0, 1200), gender, profileId }, responseType: "blob" });
  if (error) throw error;
  if (!(data instanceof Blob) || !data.size) throw new Error("Speech service returned no audio.");
  return data;
};

const finishPlayback = (id: number) => {
  if (id !== playbackId) return;
  activeAudio = null;
  activeUtterance = null;
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = "";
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
  if (activeObjectUrl) URL.revokeObjectURL(activeObjectUrl);
  activeObjectUrl = "";
  activeUtterance = null;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  const callback = activeOnPlaying;
  activeOnPlaying = undefined;
  callback?.(false);
};

const playAudioUrl = async (url: string, id: number, onPlaying?: (playing: boolean) => void) => {
  const audio = new Audio(url);
  activeAudio = audio;
  activeOnPlaying = onPlaying;
  audio.onended = () => finishPlayback(id);
  audio.onerror = () => finishPlayback(id);
  await audio.play();
};

export const playProfileVoice = async (profile: VoiceProfile, text: string, onPlaying?: (playing: boolean) => void) => {
  stopHumraazVoice();
  const id = playbackId;
  if (profile.voice_sample_url) {
    try { onPlaying?.(true); await playAudioUrl(profile.voice_sample_url, id, onPlaying); return; }
    catch { if (id !== playbackId) return; }
  }
  await speakHumraaz(text, profile.gender.trim().toLowerCase() === "female" ? "female" : "male", onPlaying, profile.id);
};

export const playBoundaryClip = async (profile: VoiceProfile, userText: string) => {
  if (profile.gender.trim().toLowerCase() !== "female") return false;
  const query = userText.toLowerCase();
  const clip = /selfie|selfies|photo|photos|picture|pictures|video call|camera/.test(query) ? "boundary_selfie.mp3"
    : /whatsapp|phone|number|instagram|snapchat|social handle|contact/.test(query) ? "boundary_whatsapp.mp3"
    : /meetup|meet up|date|meet in person|coffee/.test(query) ? "boundary_meetup.mp3" : "";
  if (!clip) return false;
  const { data } = supabase.storage.from("voice-samples").getPublicUrl(clip);
  try {
    stopHumraazVoice();
    await playAudioUrl(data.publicUrl, playbackId);
    return true;
  } catch { return false; }
};

export const speakHumraaz = async (text: string, gender: HumraazGender, onPlaying?: (playing: boolean) => void, profileId = `humraaz-${gender}`) => {
  stopHumraazVoice();
  const clean = text.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 1200);
  if (!clean) return;
  const id = playbackId;
  activeOnPlaying = onPlaying;
  onPlaying?.(true);
  try {
    const blob = await generateHumraazAudio(clean, gender, profileId);
    if (id !== playbackId) return;
    activeObjectUrl = URL.createObjectURL(blob);
    await playAudioUrl(activeObjectUrl, id, onPlaying);
    return;
  } catch {
    if (id !== playbackId || !("speechSynthesis" in window)) { finishPlayback(id); return; }
  }
  const voices = await waitForVoices();
  if (id !== playbackId) return;
  const available = browserVoice(gender, voices);
  if (!available?.length) { finishPlayback(id); return; }
  const utterance = new SpeechSynthesisUtterance(clean);
  const voice = available[hash(profileId) % available.length];
  utterance.voice = voice;
  utterance.lang = voice.lang;
  const signature = hash(profileId);
  utterance.rate = 0.94 + (signature % 12) / 100;
  utterance.pitch = 0.98 + (signature % 10) / 100;
  utterance.onend = () => finishPlayback(id);
  utterance.onerror = () => finishPlayback(id);
  activeUtterance = utterance;
  window.speechSynthesis.speak(utterance);
};
export const voiceGenderForProfile = (gender: string): HumraazGender => gender.trim().toLowerCase() === "female" ? "female" : "male";
export type { VoiceProfile };
