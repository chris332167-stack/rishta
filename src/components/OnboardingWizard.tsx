import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Camera, Check, Eye, EyeOff, GraduationCap, Heart, MapPin, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { cityOptions } from "@/data/pakistaniProfiles";
import type { Member } from "@/lib/rishtaStore";
import { sanitizeSingleLine } from "@/lib/uploadValidation";

const steps = ["Account", "Profile managed by", "Basics", "Location", "Faith & culture", "Education & career", "Family", "Live selfie verification", "Privacy & preferences"];
const universities = ["LUMS", "NUST", "FAST-NUCES", "UET Lahore", "COMSATS", "King Edward Medical University", "Aga Khan University", "Punjab University", "GIKI", "IBA Karachi", "Quaid-i-Azam University", "NED University", "University of Peshawar", "Bahria University", "University of Toronto", "University of Oxford", "Harvard University", "Other / Type Manually", "Prefer not to say"];
export type OnboardingInput = Omit<Member, "id" | "plan" | "onboardingComplete" | "createdAt">;
type Props = { onClose: () => void; onExistingAccount: () => void; onComplete: (input: OnboardingInput) => void | Promise<void> };
const normalizedDate = (value: string) => {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const local = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!iso && !local) return "";
  const [, year, month, day] = iso || ["", local![3], local![2], local![1]];
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  return date.getFullYear() === Number(year) && date.getMonth() === Number(month) - 1 && date.getDate() === Number(day) ? `${year}-${month}-${day}` : "";
};
const ageFrom = (dob: string) => { const iso = normalizedDate(dob); if (!iso) return 0; const birth = new Date(`${iso}T00:00:00`); let age = new Date().getFullYear() - birth.getFullYear(); const month = new Date().getMonth() - birth.getMonth(); if (month < 0 || (month === 0 && new Date().getDate() < birth.getDate())) age--; return age; };
const OnboardingWizard = ({ onClose, onExistingAccount, onComplete }: Props) => {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: "", email: "", phone: "+92", password: "", gender: "Female" as "Male" | "Female", createdBy: "Self", dob: "", height: "5'5\"", city: "Lahore", area: "", country: "Pakistan", religion: "Islam", sect: "Sunni", caste: "Prefer not to say", education: "LUMS", manualEducation: "", profession: "", maritalStatus: "Never married", familyType: "Nuclear family", about: "", lookingFor: "", selfieData: "", blurred: false, guardian: false });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [cameraMessage, setCameraMessage] = useState("Camera is off. Allow camera access when prompted to capture your live verification selfie.");
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const set = (key: keyof typeof form, value: string | boolean) => { setError(""); setForm((previous) => ({ ...previous, [key]: value })); };
  const age = ageFrom(form.dob);
  const phoneDigits = form.phone.replace(/\D/g, "");
  const validPhone = /^92\d{10}$/.test(phoneDigits) || /^0\d{10}$/.test(phoneDigits);
  const heights = Array.from({ length: 31 }, (_, index) => { const inches = 54 + index; return Math.floor(inches / 12) + "'" + inches % 12 + "\""; });
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim());
  const accountReady = Boolean(form.name.trim() && emailValid && validPhone && form.password.length >= 6);
  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  }, []);
  useEffect(() => () => stopCamera(), [stopCamera]);
  useEffect(() => { if (step !== 7) stopCamera(); }, [step, stopCamera]);
  const startCamera = async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) { setCameraMessage("Camera access is unavailable here. Open this page on HTTPS and allow camera access."); return; }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      if (!videoRef.current) { stream.getTracks().forEach((track) => track.stop()); return; }
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraMessage("Position your face inside the circle and look at the camera.");
    } catch (cause) {
      stopCamera();
      const message = cause instanceof DOMException && cause.name === "NotAllowedError"
        ? "Camera permission was denied. Allow camera access in your browser settings, then try again."
        : cause instanceof DOMException && cause.name === "NotFoundError"
          ? "No camera was found on this device. Connect a camera and try again."
          : cause instanceof Error ? `Camera could not start: ${cause.message}` : "Camera could not start. Check camera permissions and try again.";
      setCameraMessage(message);
    }
  };
  const capture = () => {
    const video = videoRef.current;
    if (!video || !streamRef.current) { setError("Start the camera before capturing your live selfie."); return; }
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) { setError("The camera preview is still loading. Wait a moment, then capture again."); return; }
    const canvas = document.createElement("canvas"); const scale = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight)); canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext("2d"); if (!context) { setError("Could not capture the camera frame. Please retry."); return; }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const captured = canvas.toDataURL("image/jpeg", 0.82);
    stopCamera();
    set("selfieData", captured);
    setCameraMessage("Live selfie captured and ready for admin review.");
  };
  const retake = () => {
    set("selfieData", "");
    window.requestAnimationFrame(() => void startCamera());
  };
  const submit = async () => {
    if (!form.selfieData) { setError("A live camera selfie is required to create your profile."); setStep(7); return; }
    if (form.profession.trim().length < 2) { setError("Add your profession before creating your profile."); setStep(5); return; }
    if (form.about.trim().length < 45) { setError("Your About section needs at least 45 characters."); setStep(5); return; }
    if (submitting) return;
    setSubmitting(true);
    try { await onComplete({ name: form.name.trim(), email: form.email.trim(), password: form.password, phone: "+92" + phoneDigits.slice(-10), age, dateOfBirth: normalizedDate(form.dob), height: form.height, city: form.city, area: sanitizeSingleLine(form.area, 100), gender: form.gender, createdBy: form.createdBy, education: form.education === "Other / Type Manually" ? sanitizeSingleLine(form.manualEducation, 160) : form.education, profession: sanitizeSingleLine(form.profession, 120), religion: form.religion, sect: form.religion === "Islam" ? form.sect : "", caste: form.caste, familyType: form.familyType, maritalStatus: form.maritalStatus, about: sanitizeSingleLine(form.about, 1200), lookingFor: sanitizeSingleLine(form.lookingFor, 600), photo: "", galleryPhotos: [], selfieData: form.selfieData, selfieStatus: "Selfie Pending Verification", photoBlurred: form.blurred, guardianManaged: form.guardian || form.createdBy !== "Self" }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Profile setup failed: an unknown error occurred."); }
    finally { setSubmitting(false); }
  };
  const next = async () => {
    setError("");
    if (step === 0 && !accountReady) { setError(!form.name.trim() ? "Enter your full name." : !emailValid ? "Enter a valid email address." : !validPhone ? "Enter a valid Pakistani mobile number, such as +92 300 1234567." : "Password must be at least 6 characters."); return; }
    if (step === 2 && (!normalizedDate(form.dob) || age < 18 || age > 100)) { setError("Enter a valid date of birth. Members must be at least 18."); return; }
    if (step === 5 && (!form.profession.trim() || form.about.trim().length < 45 || (form.education === "Other / Type Manually" && !form.manualEducation.trim()))) { setError(!form.profession.trim() ? "Profession is required." : form.about.trim().length < 45 ? "About needs at least 45 characters." : "Enter your university, college, or madrasa name."); return; }
    if (step === 7 && !form.selfieData) { setError("Capture a live camera selfie before continuing."); return; }
    if (step < 8) setStep((value) => value + 1); else await submit();
  };
  const dateIso = normalizedDate(form.dob);
  return <div className="onboarding"><div className="onboarding-top"><span className="onboarding-brand"><span>h</span> Humraaz</span><button type="button" onClick={onClose} aria-label="Close registration">×</button></div><div className="onboarding-progress"><div><span>YOUR HUMRAAZ PROFILE</span><b>{step + 1} / 9</b></div><div className="onboarding-track"><i style={{ width: `${((step + 1) / 9) * 100}%` }}/></div><small>{steps[step]}</small></div><div className="onboarding-body"><span className="onboarding-icon">{step === 0 ? <UserRound/> : step === 3 ? <MapPin/> : step === 5 ? <GraduationCap/> : step === 7 ? <Camera/> : step === 8 ? <ShieldCheck/> : <Heart/>}</span><h2>{["Let's start with you.", "Who is creating this profile?", "The little details.", "Where are you based?", "Faith & culture, your way.", "Your education and work.", "Family matters.", "Live selfie verification.", "Privacy is always yours."][step]}</h2><p>{["Create your secure account to get started.", "Family-managed profiles are welcome.", "Adults 18+ only.", "Meet people in your city or across the diaspora.", "Choose the details you want to share.", "Tell us about your work, education and what you hope to find.", "Share only what you are comfortable sharing.", "Capture a live camera selfie for private identity review. After signup, upload at least 3 separate profile photos for other verified members to see; this selfie remains private.", "Your profile is ready. Here is a quick preferences summary."][step]}</p>
    {step === 0 && <div className="onboarding-fields"><label>Full name<input required autoComplete="name" value={form.name} onChange={(e)=>set("name",e.target.value)} placeholder="e.g. Ayesha Khan"/></label><label>Email<input required type="email" autoComplete="email" value={form.email} onChange={(e)=>set("email",e.target.value)} onBlur={()=>setError(form.email && !emailValid ? "Enter a valid email address." : "")} placeholder="name@example.com" aria-invalid={Boolean(error && !emailValid)}/>{error && !emailValid && <small className="auth-field-error">{error}</small>}</label><label>Pakistani mobile number<input required type="tel" inputMode="tel" autoComplete="tel" value={form.phone} onChange={(e)=>set("phone",e.target.value)} placeholder="e.g. +92 300 1234567"/></label><label>Password<span className="auth-password-field"><input required type={showPassword ? "text" : "password"} minLength={6} autoComplete="new-password" value={form.password} onChange={(e)=>set("password",e.target.value)} placeholder="At least 6 characters"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={()=>setShowPassword((value)=>!value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>{form.password.length > 0 && form.password.length < 6 && <small className="auth-field-error">Password must be at least 6 characters.</small>}</label>{form.email.includes("@")&&<small className="signup-existing-hint">Already registered? <button type="button" onClick={onExistingAccount}>Go to sign in</button>.</small>}</div>}
    {step === 1 && <div className="onboarding-pills"><div className="pill-question">Profile gender</div>{["Female", "Male"].map((value)=><button type="button" className={form.gender===value?"selected":""} key={value} onClick={()=>set("gender",value)}>{value}</button>)}<div className="pill-question">Who is creating the profile?</div>{["Self", "Parents", "Sibling / Guardian"].map((value)=><button type="button" className={form.createdBy===value?"selected":""} key={value} onClick={()=>set("createdBy",value)}>{value}</button>)}</div>}
    {step === 2 && <div className="onboarding-fields"><label>Date of birth<input type="text" inputMode="numeric" value={form.dob} onChange={(e)=>set("dob",e.target.value)} placeholder="DD/MM/YYYY or YYYY-MM-DD"/><span className="date-picker-row"><span>Or choose a date</span><input aria-label="Choose date of birth" type="date" value={dateIso} onChange={(e)=>set("dob",e.target.value)}/></span></label><label>Height<select value={form.height} onChange={(e)=>set("height",e.target.value)}>{heights.map((value)=><option key={value}>{value}</option>)}</select></label>{age>0&&<small>Age: {age}</small>}</div>}
    {step === 3 && <div className="onboarding-fields"><label>Country<select value={form.country} onChange={(e)=>set("country",e.target.value)}><option>Pakistan</option><option>Overseas Diaspora</option></select></label>{form.country === "Pakistan"&&<label>City<select value={form.city} onChange={(e)=>set("city",e.target.value)}>{cityOptions.map((value)=><option key={value}>{value}</option>)}</select></label>}<label>City / neighbourhood<input value={form.area} onChange={(e)=>set("area",e.target.value)} placeholder="e.g. Gulberg, DHA, Clifton"/></label>{form.country !== "Pakistan"&&<label>Current city<input value={form.city} onChange={(e)=>set("city",e.target.value)} placeholder="e.g. London"/></label>}</div>}
    {step === 4 && <div className="onboarding-fields"><label>Religion<select value={form.religion} onChange={(e)=>set("religion",e.target.value)}>{["Islam","Christianity","Hinduism","Sikhism / Other"].map((value)=><option key={value}>{value}</option>)}</select></label>{form.religion === "Islam"&&<label>Sect / maslak<select value={form.sect} onChange={(e)=>set("sect",e.target.value)}>{["Sunni","Shia","Ahl-e-Hadith","Deobandi","Barelvi","Prefer not to say"].map((value)=><option key={value}>{value}</option>)}</select></label>}<label>Caste / biradari<select value={form.caste} onChange={(e)=>set("caste",e.target.value)}>{["Prefer not to say","Rajput","Jutt","Arain","Sheikh","Syed","Pathan","Baloch","Mughal","Butt","Other"].map((value)=><option key={value}>{value}</option>)}</select></label></div>}
    {step === 5 && <div className="onboarding-fields"><label>University / institution<select value={form.education} onChange={(e)=>set("education",e.target.value)}>{universities.map((value)=><option key={value}>{value}</option>)}</select></label>{form.education === "Other / Type Manually"&&<label>Institution name<input value={form.manualEducation} onChange={(e)=>set("manualEducation",e.target.value)} placeholder="e.g. University, college or madrasa"/></label>}<label>Profession <span className="field-required">Required</span><input value={form.profession} onChange={(e)=>set("profession",e.target.value)} placeholder="e.g. Physician, teacher, entrepreneur"/></label><label>About you <span className="field-required">45 characters minimum</span><textarea className="about-example-box" value={form.about} onChange={(e)=>set("about",e.target.value)} placeholder="Share what brings you joy, your values, family life and hopes for the future…" rows={5}/><small className={form.about.trim().length>=45?"about-count ready":"about-count"}>{form.about.trim().length} / 45 minimum characters</small></label><label>What are you looking for? <span className="field-optional">Optional</span><textarea value={form.lookingFor} onChange={(e)=>set("lookingFor",e.target.value)} placeholder="e.g. Kind, thoughtful partner who values family" rows={3}/></label></div>}
    {step === 6 && <div className="onboarding-fields"><label>Marital status<select value={form.maritalStatus} onChange={(e)=>set("maritalStatus",e.target.value)}>{["Never married","Divorced","Widowed","Prefer not to say"].map((value)=><option key={value}>{value}</option>)}</select></label><div className="pill-question">Family structure</div><div className="onboarding-pills">{["Nuclear family","Joint family"].map((value)=><button type="button" className={form.familyType===value?"selected":""} key={value} onClick={()=>set("familyType",value)}><UsersRound size={16}/>{value}</button>)}</div></div>}
    {step === 7 && <><div className="selfie-layout"><div className="camera-frame">{form.selfieData?<img src={form.selfieData} alt="Live captured selfie"/>:<><video ref={videoRef} muted playsInline/><span className="face-guide"/></>}</div><div><b>Live selfie verification only</b><p role="status">{cameraMessage}</p><div className="camera-actions">{form.selfieData?<button type="button" onClick={retake}>Retake</button>:<><button type="button" onClick={()=>void startCamera()}>Start camera</button><button type="button" className="capture-selfie" onClick={capture}><Camera size={15}/> Capture</button></>}</div></div></div><small className="selfie-policy">Uploaded or gallery images cannot be used for identity verification. Your selfie is private and sent only for admin review.</small></>}
    {step === 8 && <><div className="onboarding-pills"><button type="button" className={form.blurred?"selected":""} onClick={()=>set("blurred",!form.blurred)}><ShieldCheck size={16}/> {form.blurred?"Blur photos until mutual match":"Show photos to members"}</button><button type="button" className={form.guardian?"selected":""} onClick={()=>set("guardian",!form.guardian)}><UsersRound size={16}/> {form.guardian?"Family-managed account":"I prefer to manage my profile"}</button></div><div className="preference-summary"><b>Your profile summary</b><span>{form.gender} · {age} · {form.city}{form.area?` · ${form.area}`:""}</span><span>{form.religion}{form.sect?` · ${form.sect}`:""} · {form.caste} · {form.education === "Other / Type Manually" ? form.manualEducation : form.education}</span><span>{form.maritalStatus} · {form.familyType} · {form.profession}</span><span>Live selfie: {form.selfieData?"Captured — pending admin review":"Required"}</span></div></>}
    {error&&<div className="onboarding-error" role="alert">{error}</div>}<div className="onboarding-navigation"><button type="button" className="onboard-back" onClick={()=>step>0?(setError(""),setStep((value)=>value-1)):onClose()}>{step>0?<><ArrowLeft size={16}/> Back</>:"Cancel"}</button><button type="button" className="onboard-next" disabled={submitting} onClick={next}>{submitting?"Creating…":step===8?"Create profile":"Next"}{step===8?<Check size={16}/>:<ArrowRight size={16}/>}</button></div></div></div>;
};
export default OnboardingWizard;
