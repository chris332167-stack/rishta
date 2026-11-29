import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, Ban, BriefcaseBusiness, ChevronLeft, ChevronRight, GraduationCap, Heart, MapPin, MessageCircle, RotateCcw, Share2, ShieldCheck, Sparkles, Star, UsersRound, Volume2, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { PakistaniProfile } from "@/data/pakistaniProfiles";
import type { Member } from "@/lib/rishtaStore";
import { sanitizeSingleLine } from "@/lib/uploadValidation";

type Direction = "left" | "right" | "up";
type Props = { profile: PakistaniProfile; member?: Member; onSwipe: (direction: Direction) => void; onPriority: (note: string) => void; onPrompt: (text: string) => void; onUndo: () => void; canUndo: boolean; onBlock: (profileId: number) => void; onChat: () => void; onUnlike: () => void; isLiked: boolean };
const DiscoveryCard = ({ profile, member, onSwipe, onPriority, onPrompt, onUndo, canUndo, onBlock, onChat, onUnlike, isLiked }: Props) => {
  const photos = profile.photos?.length ? profile.photos : [profile.photo];
  const [photoIndex, setPhotoIndex] = useState(0);
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [direction, setDirection] = useState<Direction | null>(null);
  const [biodataOpen, setBiodataOpen] = useState(false);
  const [blurPhotos, setBlurPhotos] = useState(Boolean(profile.photoBlurred));
  const [matchOpen, setMatchOpen] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [priorityNote, setPriorityNote] = useState("");
  const [voicePlaying, setVoicePlaying] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLElement>(null);
  const voiceTimer = useRef<number | null>(null);
  const score = useMemo(() => {
    const sameCity = (member?.city || "Lahore").toLowerCase() === profile.city.toLowerCase();
    const sameSect = member?.sect ? member.sect === profile.sect : profile.sect.startsWith("Sunni");
    const educationTier = /university|lums|nust|fast|iba|giki|agha khan|king edward/i.test(profile.education);
    const familyValues = profile.familyType.toLowerCase().includes("family") && /family|respect|values/i.test(profile.about + profile.lookingFor);
    const relocation = profile.relocation === "Prefer to stay local" || !member || member.city === profile.city;
    return { sameCity, sameSect, educationTier, familyValues, relocation, total: (sameCity ? 35 : 18) + (sameSect ? 25 : 13) + (educationTier ? 15 : 10) + (familyValues ? 15 : 8) + (relocation ? 10 : 5) };
  }, [member, profile]);
  useEffect(() => { setPhotoIndex(0); setDrag({ x: 0, y: 0 }); setDirection(null); setBlurPhotos(Boolean(profile.photoBlurred)); }, [profile.id, profile.photoBlurred]);
  useEffect(() => () => { if (voiceTimer.current) window.clearTimeout(voiceTimer.current); window.speechSynthesis?.cancel(); }, []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") { event.preventDefault(); swipeAway("left"); }
      if (event.key === "ArrowRight") { event.preventDefault(); swipeAway("right"); }
      if (event.key === "ArrowUp") { event.preventDefault(); setPriorityOpen(true); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSwipe]);
  const swipeAway = (swipe: Direction) => { setDirection(swipe); setDrag(swipe === "left" ? { x: -window.innerWidth, y: 20 } : swipe === "right" ? { x: window.innerWidth, y: 20 } : { x: 0, y: -window.innerHeight }); window.setTimeout(() => onSwipe(swipe), 220); };
  const pointerDown = (event: React.PointerEvent<HTMLElement>) => { if ((event.target as HTMLElement).closest("button")) return; start.current = { x: event.clientX, y: event.clientY }; setDragging(true); event.currentTarget.setPointerCapture(event.pointerId); };
  const pointerMove = (event: React.PointerEvent<HTMLElement>) => { if (!dragging) return; const x = event.clientX - start.current.x; const y = event.clientY - start.current.y; setDrag({ x, y }); setDirection(Math.abs(y) > Math.abs(x) * 1.15 && y < 0 ? "up" : x > 0 ? "right" : "left"); };
  const pointerUp = (event: React.PointerEvent<HTMLElement>) => {
    if (!dragging) return; setDragging(false); const dx = event.clientX - start.current.x; const dy = event.clientY - start.current.y;
    if (dy < -105 && Math.abs(dy) > Math.abs(dx)) { setDirection("up"); setPriorityOpen(true); setDrag({ x: 0, y: 0 }); return; }
    if (dx > 105) { swipeAway("right"); return; } if (dx < -105) { swipeAway("left"); return; }
    setDrag({ x: 0, y: 0 }); setDirection(null);
  };
  const playVoice = () => {
    if (voicePlaying) { window.speechSynthesis?.cancel(); if (voiceTimer.current) window.clearTimeout(voiceTimer.current); setVoicePlaying(false); return; }
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const female = profile.gender === "Female";
    const first = profile.name.split(" ")[0];
    const greeting = new SpeechSynthesisUtterance(`Assalam-o-Alaikum, main ${first} ${female ? "rehti" : "rehta"} hoon, ${profile.city} se. I value family, kindness and honest conversations. Aap se baat karke khushi hogi.`);
    const voices = window.speechSynthesis.getVoices();
    const romanUrduVoice = voices.find((voice) => /^ur(-|$)/i.test(voice.lang)) || voices.find((voice) => /^en-(PK|IN)/i.test(voice.lang));
    const genderVoice = voices.find((voice) => /female/i.test(voice.name) === female && /female|male/i.test(voice.name));
    greeting.voice = genderVoice || romanUrduVoice || voices.find((voice) => /^en-(IN|GB|US)/i.test(voice.lang)) || null;
    greeting.lang = /^ur/i.test(greeting.voice?.lang || "") ? greeting.voice!.lang : "en-IN";
    greeting.rate = female ? 0.96 : 0.9; greeting.pitch = female ? 1.16 : 0.82;
    greeting.onend = () => setVoicePlaying(false); greeting.onerror = () => setVoicePlaying(false);
    setVoicePlaying(true); window.speechSynthesis.speak(greeting);
    voiceTimer.current = window.setTimeout(() => { window.speechSynthesis.cancel(); setVoicePlaying(false); }, 12000);
  };
  const shareBiodata = async () => {
    const content = `Humraaz biodata\n${profile.name}, ${profile.age}\n${profile.city}${profile.country === "Pakistan" ? ", Pakistan" : `, ${profile.country}`}\n${profile.education} · ${profile.profession}\n${profile.sect} · ${profile.caste}\n${profile.familyType}\n${profile.maritalStatus}\n${profile.lookingFor}\n\n${profile.about}`;
    const canvas = document.createElement("canvas"); canvas.width = 960; canvas.height = 1200;
    const context = canvas.getContext("2d"); if (!context) { await navigator.clipboard?.writeText(content); return; }
    context.fillStyle = "#f8f5ee"; context.fillRect(0, 0, canvas.width, canvas.height); context.fillStyle = "#0f5132"; context.fillRect(0, 0, canvas.width, 250);
    context.fillStyle = "#fffefa"; context.font = "600 26px sans-serif"; context.fillText("HUMRAAZ  ·  MEANINGFUL CONNECTIONS", 54, 62);
    const portrait = new Image(); portrait.crossOrigin = "anonymous"; portrait.src = profile.photo;
    try { await new Promise<void>((resolve) => { portrait.onload = () => resolve(); portrait.onerror = () => resolve(); }); if (portrait.naturalWidth) { context.save(); context.filter = blurPhotos ? "blur(9px)" : "none"; context.drawImage(portrait, 54, 104, 190, 190); context.restore(); } } catch { /* The text card remains usable if a portrait cannot be embedded. */ }
    context.fillStyle = "#fffefa"; context.font = "600 40px Georgia"; context.fillText(`${profile.name}, ${profile.age}`, 280, 158, 620); context.font = "22px sans-serif"; context.fillText(`${profile.city}, ${profile.country}`, 282, 205, 600); context.fillStyle = "#315d43"; context.font = "700 22px sans-serif"; context.fillText(`${profile.profession} · ${profile.education}`, 54, 350, 850);
    context.fillStyle = "#2e2b25"; context.font = "23px sans-serif"; const facts = [`Sect / Maslak: ${profile.sect}`, `Biradari: ${profile.caste}`, `Family: ${profile.familyType}`, `Marital status: ${profile.maritalStatus}`, `Height: ${profile.height}`]; facts.forEach((line, index) => context.fillText(line, 54, 410 + index * 52, 840));
    context.fillStyle = "#315d43"; context.font = "700 22px sans-serif"; context.fillText("ABOUT", 54, 720); context.fillStyle = "#37332d"; context.font = "22px sans-serif"; const words = profile.about.trim().split(" "); let line = ""; let y = 765; words.forEach((word) => { const candidate = line ? `${line} ${word}` : word; if (context.measureText(candidate).width > 820) { context.fillText(line, 54, y); line = word; y += 36; } else line = candidate; }); if (line) context.fillText(line, 54, y);
    context.fillStyle = "#77736b"; context.font = "18px sans-serif"; context.fillText("Shared with care on Humraaz · Verify details respectfully", 54, 1135);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png")); if (!blob) { await navigator.clipboard?.writeText(content); return; }
    const file = new File([blob], `humraaz-${profile.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-biodata.png`, { type: "image/png" });
    if (navigator.share && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ title: `${profile.name} — Rishta Biodata`, text: content, files: [file] }); return; } catch (cause) { if (cause instanceof DOMException && cause.name === "AbortError") return; } }
    const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = file.name; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000); try { await navigator.clipboard?.writeText(content); } catch { /* The biodata image has still been downloaded. */ }
  };
  const shareOnWhatsApp = () => { const biodata = `${profile.name}, ${profile.age}\n${profile.city}, ${profile.country}\n${profile.education} · ${profile.profession}\n${profile.sect} · ${profile.caste}\n${profile.familyType}\n${profile.lookingFor}`; window.open(`https://wa.me/?text=${encodeURIComponent(`Humraaz Biodata\n${biodata}`)}`, "_blank", "noopener,noreferrer"); };
  const confirmPriority = () => { const note = sanitizeSingleLine(priorityNote, 240); if (!note) return; onPriority(note); setPriorityNote(""); setPriorityOpen(false); };
  const rotate = drag.x ? `rotate(${drag.x / 18}deg)` : "rotate(0deg)";
  const promptOne = `My ideal ${profile.city === "Karachi" ? "weekend in Karachi" : `Sunday in ${profile.city}`} includes family, good food and a little time outdoors.`;
  const promptTwo = `What matters most to my family is kindness, respect and staying connected across generations.`;
  return <>
    <div className="discovery-wrap"><div className="discovery-toolbar"><span>CURATED FOR YOUR STORY</span><button className="rewind-button" disabled={!canUndo} onClick={onUndo}><RotateCcw size={14}/> Undo last swipe</button></div><article ref={cardRef} className={`swipe-profile-card ${dragging ? "is-dragging" : ""}`} style={{ transform: `translate(${drag.x}px, ${drag.y}px) ${rotate}`, transition: dragging ? "none" : "transform 420ms cubic-bezier(.2,.85,.25,1)" }} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp} onPointerCancel={()=>{setDragging(false);setDrag({x:0,y:0});}}>
      <div className="swipe-photo" onClick={(event)=>{const rect=event.currentTarget.getBoundingClientRect();setPhotoIndex((value)=>event.clientX<rect.left+rect.width/2?(value-1+photos.length)%photos.length:(value+1)%photos.length);}}>
        <img src={photos[photoIndex]} alt={`${profile.name}, ${profile.age}`} draggable={false} style={{ filter: blurPhotos ? "blur(9px)" : undefined }}/><div className="swipe-photo-shade"/>
        <div className="story-bars">{photos.map((_,i)=><span key={i} className={i===photoIndex?"active":i<photoIndex?"seen":""}/>)}</div>
        <button className="gallery-prev" aria-label="Previous photo" onClick={(event)=>{event.stopPropagation();setPhotoIndex((value)=>(value-1+photos.length)%photos.length);}}><ChevronLeft/></button><button className="gallery-next" aria-label="Next photo" onClick={(event)=>{event.stopPropagation();setPhotoIndex((value)=>(value+1)%photos.length);}}><ChevronRight/></button>
        <div className="swipe-photo-top"><span className="portrait-verified"><BadgeCheck size={14}/>{profile.verified?"IDENTITY VERIFIED":"PROFILE"}</span><button aria-label="Share biodata" onClick={(event)=>{event.stopPropagation();void shareBiodata();}}><Share2 size={16}/></button></div>
        <div className="compatibility-pill" onClick={(event)=>{event.stopPropagation();setMatchOpen(true);}}><span className="compat-ring"><b>{score.total}%</b></span><span><b>Compatible</b><small>Tap for your values match</small></span></div>
        <div className="swipe-photo-caption"><span><MapPin size={13}/>{profile.city}{profile.country!=="Pakistan"?`, ${profile.country}`:", Pakistan"}</span><h2>{profile.name}, {profile.age}</h2><p>{profile.profession} <i/> {profile.education}</p></div>
        {direction&&<div className={`swipe-stamp ${direction}`} style={{opacity:Math.min(.96,Math.max(Math.abs(drag.x),Math.abs(drag.y))/100)}}>{direction==="right"?"INTERESTED · RISHTA PROPOSAL":direction==="left"?"PASS":"PRIORITY SALAAM"}</div>}
      </div>
      <div className="swipe-card-body"><div className="swipe-facts"><span><UsersRound size={14}/>{profile.familyType}</span><span><ShieldCheck size={14}/>{profile.sect} · {profile.caste}</span><span><MapPin size={14}/>{profile.relocation}</span></div><p className="swipe-about">{profile.about}</p>
        <div className="prompt-cards"><article><small>GET TO KNOW ME</small><p>{promptOne}</p><button onClick={()=>onPrompt(`Replying to your prompt: “${promptOne}” — I love that. What does a perfect day with family look like for you?`)}><MessageCircle size={13}/> Reply to this prompt</button></article><article><small>WHAT I VALUE</small><p>{promptTwo}</p><button onClick={()=>onPrompt(`Replying to your prompt: “${promptTwo}” — family values matter to me too. How do you like families to be involved?`)}><MessageCircle size={13}/> Reply to this prompt</button></article></div>
        <div className="voice-bio"><button className={voicePlaying?"playing":""} onClick={playVoice}><Volume2 size={15}/>{voicePlaying?"Playing Salaam intro…":"Listen to 10s Salaam Voice Intro"}<span className="voice-wave">{Array.from({length:12},(_,i)=><i key={i} style={{"--bar":`${8+(i*13)%22}px`} as React.CSSProperties}/>)}</span></button></div>
        <button className="biodata-trigger" onClick={()=>setBiodataOpen(true)}>View Full Biodata & Photos <ArrowRight size={15}/></button>
        <div className="swipe-actions"><button className="round-swipe pass" aria-label="Pass" onClick={()=>swipeAway("left")}><X/></button><button className="round-swipe priority" aria-label="Priority Salaam" onClick={()=>setPriorityOpen(true)}><Star fill="currentColor"/></button><button className="round-swipe chat" aria-label="Chat or message" onClick={onChat}><MessageCircle/></button><button className="round-swipe proposal" aria-label="Send interest" onClick={()=>swipeAway("right")}><Heart fill="currentColor"/></button></div>
      </div>
    </article><p className="swipe-hint"><ArrowLeft size={12}/> Swipe left to pass <span>·</span> right for a proposal <span>·</span> up for priority Salaam <ArrowRight size={12}/></p></div>
    <Sheet open={biodataOpen} onOpenChange={setBiodataOpen}><SheetContent className="biodata-sheet"><SheetHeader><SheetTitle className="biodata-title">{profile.name}’s Rishta Biodata</SheetTitle></SheetHeader><div className={`biodata-gallery ${blurPhotos?"photos-protected":""}`}>{photos.map((src,i)=><img key={`${src}-${i}`} src={src} alt={`${profile.name} portrait ${i+1}`} loading="lazy" style={{ filter: blurPhotos ? "blur(9px)" : undefined }}/>)}</div><div className="biodata-head"><span><MapPin size={14}/>{profile.city}, {profile.country}</span><button className="photo-protection-toggle" onClick={()=>setBlurPhotos((value)=>!value)}><ShieldCheck size={13}/>{blurPhotos?"Reveal photos":"Blur photos for sharing"}</button><h2>{profile.name}, {profile.age}</h2><p>{profile.profession} · {profile.education}</p></div><div className="biodata-grid">{[["Height",profile.height],["Marital status",profile.maritalStatus],["Sect / Maslak",profile.sect],["Biradari",profile.caste],["Family",profile.familyType],["Siblings",String(profile.siblings)],["Father",profile.fatherOccupation],["Mother",profile.motherOccupation],["Relocation",profile.relocation],["Compatibility",`${score.total}%`]].map(([label,value])=><div key={label}><small>{label.toUpperCase()}</small><b>{value}</b></div>)}</div><p className="biodata-about">{profile.about}</p><div className="biodata-buttons"><button onClick={()=>void shareBiodata()}><Share2 size={15}/> Share biodata</button><button className="whatsapp-share" onClick={shareOnWhatsApp}>WhatsApp parents / Wali</button><button className="block-profile-button" onClick={()=>{onBlock(profile.id);setBiodataOpen(false);}}>Block this profile <Ban size={14}/></button>{isLiked && <button onClick={onUnlike}>Unlike</button>}<button onClick={()=>setBiodataOpen(false)}>Close</button></div></SheetContent></Sheet>
    <Dialog open={matchOpen} onOpenChange={setMatchOpen}><DialogContent className="match-dialog"><DialogHeader><DialogTitle>{score.total}% aligned on what matters</DialogTitle></DialogHeader><p>Compatibility is a helpful conversation starter—not a promise or substitute for getting to know one another.</p><div className="match-breakdown">{[["Same City",score.sameCity?`Both in ${profile.city}`:`Explore ${profile.city} together`,score.sameCity],["Sect / Maslak",score.sameSect?profile.sect:"Discuss your values together",score.sameSect],["Education tier",score.educationTier?profile.education:"Education & curiosity",score.educationTier],["Family values",score.familyValues?"Family-first outlook":"Talk about family expectations",score.familyValues],["Relocation",score.relocation?profile.relocation:"Discuss location preferences",score.relocation]].map(([label,value,matched])=><div key={String(label)}><span className={matched?"match-check":"match-neutral"}>{matched?"✓":"·"}</span><div><b>{label}</b><small>{value}</small></div></div>)}</div></DialogContent></Dialog>
    <Dialog open={priorityOpen} onOpenChange={setPriorityOpen}><DialogContent className="match-dialog"><DialogHeader><DialogTitle>Send a Priority Salaam</DialogTitle></DialogHeader><p>A thoughtful compliment makes this introduction feel personal. This sends a priority interest with your note.</p><textarea className="priority-note" maxLength={240} value={priorityNote} onChange={(event)=>setPriorityNote(event.target.value)} placeholder={`What stood out to you about ${profile.name.split(" ")[0]}?`}/><button className="priority-send" disabled={!priorityNote.trim()} onClick={confirmPriority}><Star size={15}/> Send Priority Salaam</button></DialogContent></Dialog>
  </>;
};
export default DiscoveryCard;
