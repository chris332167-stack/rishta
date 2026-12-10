import { useRef, useState } from "react";
import { ArrowRight, BriefcaseBusiness, ChevronLeft, ChevronRight, GraduationCap, Heart, MapPin, MessageCircle, ShieldCheck, UsersRound, Volume2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { speakHumraaz, voiceGenderForProfile } from "@/lib/humraazVoice";

export type HubProfile = { id: string; name: string; age: number; city: string; area: string; gender: string; profession: string; education: string; sect: string; maritalStatus: string; about: string; lookingFor: string; photoBlurred: boolean; height: string; religion: string; caste: string; familyType: string; fatherOccupation: string; motherOccupation: string; siblings: number; image?: string; photos?: string[]; voiceIntro?: string; voiceSampleUrl?: string; motherTongue?: string; marriageTimeline?: string; interests?: string[]; verified?: boolean };
type Props = { profile: HubProfile; liked: boolean; busy: boolean; onLike: () => void; onPass: () => void; onMessage: () => void };
const HubDiscoveryCard = ({ profile, liked, busy, onLike, onPass, onMessage }: Props) => {
  const start = useRef({ x: 0, y: 0 });
  const tracking = useRef(false);
  const [delta, setDelta] = useState({ x: 0, y: 0 });
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [voicePlaying, setVoicePlaying] = useState(false);
  const photos = profile.photos?.length ? profile.photos : profile.image ? [profile.image] : [];
  const speak = () => {
    const sample = profile.voiceSampleUrl || profile.voiceIntro;
    if (sample) {
      const audio = new Audio(sample);
      setVoicePlaying(true);
      audio.onended = () => setVoicePlaying(false);
      audio.onerror = () => setVoicePlaying(false);
      void audio.play().catch(() => setVoicePlaying(false));
      return;
    }
    const first = profile.name.split(" ")[0];
    const speech = `Assalam-o-Alaikum, main ${first} ${profile.gender.toLowerCase() === "female" ? "rehti" : "rehta"} hoon ${profile.city} mein. ${profile.about || "I value family, kindness and honest conversation."} Aap se baat karke khushi hogi.`;
    void speakHumraaz(speech, voiceGenderForProfile(profile.gender), setVoicePlaying, profile.id);
  };
  const down = (event: React.PointerEvent<HTMLElement>) => { if ((event.target as HTMLElement).closest("button")) return; tracking.current = true; start.current = { x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); };
  const move = (event: React.PointerEvent<HTMLElement>) => { if (!tracking.current) return; setDelta({ x: event.clientX - start.current.x, y: event.clientY - start.current.y }); };
  const up = (event: React.PointerEvent<HTMLElement>) => { if (!tracking.current) return; tracking.current = false; const x = event.clientX - start.current.x; if (Math.abs(x) > 95) { x < 0 ? onPass() : onLike(); } setDelta({ x: 0, y: 0 }); };
  const previousPhoto = () => setPhotoIndex((index) => (index - 1 + photos.length) % photos.length);
  const nextPhoto = () => setPhotoIndex((index) => (index + 1) % photos.length);
  return <article className="hub-person" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { tracking.current = false; setDelta({ x: 0, y: 0 }); }} style={{ transform: `translateX(${delta.x}px) rotate(${delta.x / 30}deg)`, transition: tracking.current ? "none" : "transform .22s ease", touchAction: "pan-y" }}>
    <div className="hub-photo-stage">{photos.length ? <img src={photos[photoIndex]} alt={`${profile.name}'s profile photo ${photoIndex + 1}`} loading="lazy" style={{ filter: profile.photoBlurred ? "blur(8px)" : undefined }}/> : <div className="hub-avatar">{profile.name[0]}</div>}{photos.length > 1 && <><button aria-label="Previous profile photo" onClick={previousPhoto}><ChevronLeft/></button><button aria-label="Next profile photo" onClick={nextPhoto}><ChevronRight/></button><small>{photoIndex + 1} / {photos.length}</small></>}{profile.photoBlurred && <span className="hub-photo-protected"><ShieldCheck size={13}/> Protected until mutual interest</span>}</div>
    <div><div className="hub-card-heading"><h2>{profile.name}{profile.age ? `, ${profile.age}` : ""}</h2><span>{profile.verified && <ShieldCheck size={14}/>} {profile.gender}</span></div><p><MapPin size={14}/> {profile.area ? `${profile.area}, ` : ""}{profile.city}</p><p><BriefcaseBusiness size={14}/> {profile.profession}</p><small><GraduationCap size={13}/> {profile.education}</small><p className="hub-profile-bio">{profile.about || "This member is still building their profile."}</p><div className="hub-profile-prompt"><b>A little about their family</b><span>{profile.familyType || "Family details not shared"} · {profile.sect} · {profile.caste}</span></div><div className="hub-actions"><button disabled={busy || liked} onClick={onLike}><Heart size={15}/>{busy ? "Saving…" : liked ? "Liked" : "Like"}</button><button onClick={onPass}><X size={15}/> Pass</button><button onClick={onMessage}><MessageCircle size={15}/> Message</button><button onClick={speak} aria-label={`Listen to ${profile.name}'s voice introduction`}><Volume2 size={15}/>{voicePlaying ? "Playing…" : "Listen to Voice Intro"}</button></div><button className="hub-details-trigger" onClick={() => setDetailsOpen(true)}>Full profile, photos & family details <ArrowRight size={14}/></button></div>
    <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}><DialogContent className="hub-profile-dialog"><DialogHeader><DialogTitle>{profile.name}’s full profile {profile.verified ? "· Verified" : ""}</DialogTitle></DialogHeader><div className="hub-dialog-gallery">{photos.map((photo, index) => <img key={`${photo}-${index}`} src={photo} alt={`${profile.name} photo ${index + 1}`} style={{ filter: profile.photoBlurred ? "blur(8px)" : undefined }}/>)}</div><div className="hub-profile-facts"><span><MapPin size={14}/>{profile.city}{profile.area ? ` · ${profile.area}` : ""}</span><span><GraduationCap size={14}/>{profile.education}</span><span><UsersRound size={14}/>{profile.familyType || "Family details not shared"}</span><span><ShieldCheck size={14}/>{profile.religion} · {profile.sect} · {profile.caste}</span><span><BriefcaseBusiness size={14}/>{profile.profession} · {profile.height || "Height not shared"}</span><span>{profile.maritalStatus || "Marital status not shared"} · {profile.siblings} siblings</span><span>Mother tongue: {profile.motherTongue || "Not shared"}</span><span>Marriage timeline: {profile.marriageTimeline || "Not shared"}</span></div><h3>About {profile.name.split(" ")[0]}</h3><p>{profile.about || "Not shared yet."}</p><h3>Interests</h3><div className="hub-interest-tags">{profile.interests?.length ? profile.interests.map((interest) => <span key={interest}>{interest}</span>) : <p>Not shared yet.</p>}</div><h3>Family background</h3><p>{profile.familyType || "Not shared"} · Father: {profile.fatherOccupation || "Not shared"} · Mother: {profile.motherOccupation || "Not shared"}</p><h3>What they hope to find</h3><p>{profile.lookingFor || "Open to a thoughtful introduction."}</p><div className="hub-actions"><button onClick={() => { setDetailsOpen(false); onLike(); }} disabled={liked || busy}><Heart size={15}/> Like</button><button onClick={() => { setDetailsOpen(false); onMessage(); }}><MessageCircle size={15}/> Start chat</button><button onClick={speak}><Volume2 size={15}/> Listen to Voice Intro</button></div></DialogContent></Dialog>
  </article>;
};
export default HubDiscoveryCard;
