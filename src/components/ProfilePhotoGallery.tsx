import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from "lucide-react";
import type { Member } from "@/lib/rishtaStore";
import { store } from "@/lib/rishtaStore";
import { syncMemberProfile } from "@/lib/supabaseSync";
import { validateImageFile } from "@/lib/uploadValidation";
import VoiceIntroRecorder from "@/components/VoiceIntroRecorder";

type Props = { member: Member };
const readImage = (file: File) => new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error("Could not read that image. Please choose another photo.")); reader.readAsDataURL(file); });
const ProfilePhotoGallery = ({ member }: Props) => {
  const fileInput = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<string[]>(member.galleryPhotos || []);
  const [selectedCount, setSelectedCount] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [retryPhotos, setRetryPhotos] = useState<string[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [voiceIntro, setVoiceIntro] = useState(member.voiceIntro || "");
  const [savingVoice, setSavingVoice] = useState(false);
  useEffect(() => { setPhotos(member.galleryPhotos || []); setVoiceIntro(member.voiceIntro || ""); }, [member.id, member.galleryPhotos, member.voiceIntro]);
  const save = async (next: string[]) => {
    try {
      const synced = await syncMemberProfile({ ...member, galleryPhotos: next, photo: next[0] || "" });
      store.updateMember(member.id, { galleryPhotos: next, photo: next[0] || "", ...(synced.selfieStatus ? { selfieStatus: synced.selfieStatus } : {}) });
      setPhotos(next); setRetryPhotos(null); setUploadError(""); return true;
    } catch (cause) { setRetryPhotos(next); setUploadError(cause instanceof Error ? cause.message : "Photos could not be synced. Please retry."); return false; }
  };
  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    setUploadError(""); const selected = Array.from(files); setSelectedCount(selected.length);
    if (!selected.length) return;
    if (photos.length + selected.length > 6) { setUploadError(`You can add ${6 - photos.length} more photo${6 - photos.length === 1 ? "" : "s"}.`); return; }
    const invalid = selected.map(validateImageFile).find(Boolean); if (invalid) { setUploadError(invalid); return; }
    setUploading(true);
    try { await save([...photos, ...await Promise.all(selected.map(readImage))]); }
    catch (cause) { setUploadError(cause instanceof Error ? cause.message : "Could not read those photos."); }
    finally { setUploading(false); setSelectedCount(0); }
  };
  const retry = async () => { if (!retryPhotos || uploading) return; setUploading(true); try { await save(retryPhotos); } finally { setUploading(false); } };
  const swap = (index: number, nextIndex: number) => { if (nextIndex < 0 || nextIndex >= photos.length) return; const next = [...photos]; [next[index], next[nextIndex]] = [next[nextIndex], next[index]]; void save(next); };
  const updateVoiceIntro = async (value: string) => { setVoiceIntro(value); setSavingVoice(true); setUploadError(""); store.updateMember(member.id, { voiceIntro: value }); try { await syncMemberProfile({ ...member, voiceIntro: value }); } catch (cause) { setUploadError(cause instanceof Error ? cause.message : "Your voice intro could not be saved."); } finally { setSavingVoice(false); } };
  return <section className="profile-gallery-manager"><header><div><h2>Profile Photos Gallery</h2><p>{photos.length} of 6 photos · Minimum 3 · First photo is primary</p></div><button type="button" className="gallery-add" disabled={uploading || photos.length >= 6} onClick={() => fileInput.current?.click()}><ImagePlus size={17}/>{uploading ? "Uploading…" : selectedCount ? `Upload ${selectedCount} Photos` : "Upload photos"}</button><input ref={fileInput} className="gallery-file-input" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={uploading || photos.length >= 6} onChange={(event) => { void addFiles(event.target.files); event.currentTarget.value = ""; }}/></header><p className="gallery-upload-note">Choose JPEG, PNG, or WebP photos from your phone. Add 3–6 gallery photos; your live selfie stays private.</p><div className="gallery-progress"><i style={{ width: `${Math.min(100, photos.length / 3 * 100)}%` }}/></div>{uploadError && <div className="gallery-error-actions"><p className="admin-error" role="alert">{uploadError}</p>{retryPhotos && <button type="button" disabled={uploading} onClick={() => void retry()}>{uploading ? "Retrying…" : "Retry photo save"}</button>}</div>}{photos.length < 3 && <p className="gallery-requirement">Add {3 - photos.length} more photo{photos.length === 2 ? "" : "s"} to complete your gallery.</p>}<div className="profile-gallery-grid">{photos.map((src, index) => <article key={`${index}-${src.slice(-24)}`}><img src={src} alt={`Profile gallery photo ${index + 1}`} loading="lazy" style={{ objectPosition: "center 20%" }}/><span>{index === 0 ? <><Star size={12} fill="currentColor"/> Primary photo</> : `Photo ${index + 1}`}</span><div><button aria-label="Move photo earlier" disabled={!index || uploading} onClick={() => swap(index, index - 1)}><ArrowUp size={14}/></button><button aria-label="Move photo later" disabled={index === photos.length - 1 || uploading} onClick={() => swap(index, index + 1)}><ArrowDown size={14}/></button><button aria-label="Set as primary" disabled={!index || uploading} onClick={() => swap(index, 0)}><Star size={14}/></button><button aria-label="Delete photo" disabled={photos.length <= 3 || uploading} onClick={() => void save(photos.filter((_, item) => item !== index))}><Trash2 size={14}/></button></div></article>)}</div><button className="gallery-privacy" onClick={() => { const photoBlurred = !member.photoBlurred; store.setAuthenticatedMember({ ...member, photoBlurred }); void syncMemberProfile({ ...member, photoBlurred }).catch((cause: unknown) => setUploadError(cause instanceof Error ? cause.message : "Privacy setting could not be saved.")); }}>{member.photoBlurred ? "Photos are blurred to others · Show unblurred" : "Photos visible to verified members · Blur until mutual match"}</button><div className="profile-voice-intro"><VoiceIntroRecorder value={voiceIntro} onChange={(value) => void updateVoiceIntro(value)}/>{savingVoice && <small>Saving your voice intro…</small>}</div></section>;
};
export default ProfilePhotoGallery;
