import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from "lucide-react";
import type { Member } from "@/lib/rishtaStore";
import { store } from "@/lib/rishtaStore";
import { syncMemberProfile } from "@/lib/supabaseSync";
import { validateImageFile } from "@/lib/uploadValidation";

type Props = { member: Member };
const ProfilePhotoGallery = ({ member }: Props) => {
  const [photos, setPhotos] = useState<string[]>(member.galleryPhotos || []);
  const [uploadError, setUploadError] = useState("");
  useEffect(() => setPhotos(member.galleryPhotos || []), [member.id, member.galleryPhotos]);
  const save = (next: string[]) => {
    setPhotos(next);
    store.updateMember(member.id, { galleryPhotos: next, photo: next[0] || member.photo });
    void syncMemberProfile({ ...member, galleryPhotos: next, photo: next[0] || member.photo });
  };
  const addFiles = (files: FileList | null) => {
    if (!files) return;
    setUploadError("");
    const selected = Array.from(files).slice(0, 6 - photos.length);
    const invalid = selected.map(validateImageFile).find(Boolean);
    if (invalid) { setUploadError(invalid); return; }
    selected.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => setPhotos((previous) => {
        const next = [...previous, String(reader.result)].slice(0, 6);
        store.updateMember(member.id, { galleryPhotos: next, photo: next[0] || member.photo });
        void syncMemberProfile({ ...member, galleryPhotos: next, photo: next[0] || member.photo });
        return next;
      });
      reader.readAsDataURL(file);
    });
  };
  const swap = (index: number, nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= photos.length) return;
    const next = [...photos];
    [next[index], next[nextIndex]] = [next[nextIndex], next[index]];
    save(next);
  };
  return <section className="profile-gallery-manager"><header><div><h2>Profile Photos Gallery</h2><p>{photos.length} of 6 photos added · Minimum 3 required (4 recommended)</p></div><label className="gallery-add"><ImagePlus size={16}/> Add photos<input type="file" accept="image/*" multiple disabled={photos.length >= 6} onChange={(event) => { addFiles(event.target.files); event.currentTarget.value = ""; }}/></label></header><div className="gallery-progress"><i style={{ width: `${Math.min(100, photos.length / 3 * 100)}%` }}/></div>{uploadError && <p className="admin-error">{uploadError}</p>}{photos.length < 3 && <p className="gallery-requirement">Add {3 - photos.length} more photo{photos.length === 2 ? "" : "s"} to complete your profile gallery.</p>}<div className="profile-gallery-grid">{photos.map((src, index) => <article key={`${index}-${src.slice(-24)}`}><img src={src} alt={`Profile gallery photo ${index + 1}`} style={{ objectPosition: "center 20%" }}/><span>{index === 0 ? <><Star size={12} fill="currentColor"/> Primary photo</> : `Photo ${index + 1}`}</span><div><button aria-label="Move photo earlier" disabled={!index} onClick={() => swap(index, index - 1)}><ArrowUp size={14}/></button><button aria-label="Move photo later" disabled={index === photos.length - 1} onClick={() => swap(index, index + 1)}><ArrowDown size={14}/></button><button aria-label="Set as primary" disabled={!index} onClick={() => swap(index, 0)}><Star size={14}/></button><button aria-label="Delete photo" onClick={() => save(photos.filter((_, item) => item !== index))}><Trash2 size={14}/></button></div></article>)}</div><button className="gallery-privacy" onClick={() => { const photoBlurred = !member.photoBlurred; store.updateMember(member.id, { photoBlurred }); void syncMemberProfile({ ...member, photoBlurred }); }}>{member.photoBlurred ? "Photos are blurred until match · Turn off blur" : "Photos visible to members · Blur photos until match"}</button></section>;
};
export default ProfilePhotoGallery;
