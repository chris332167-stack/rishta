import { useState } from "react";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import OnboardingWizard, { type OnboardingInput } from "@/components/OnboardingWizard";
import { supabase } from "@/integrations/supabase/client";
import { store, type Member } from "@/lib/rishtaStore";
import { syncActivity, syncMemberProfile } from "@/lib/supabaseSync";

type Props = {
  mode: "onboard" | "login";
  onModeChange: (mode: "onboard" | "login") => void;
  onClose: () => void;
  onAuthenticated: (member: Member) => void;
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AuthFlowPanel = ({ mode, onModeChange, onClose, onAuthenticated }: Props) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [authError, setAuthError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const authenticate = async (input: OnboardingInput) => {
    setAuthError("");
    const { data, error } = await supabase.auth.signUp({
      email: input.email,
      password: input.password,
      options: {
        emailRedirectTo: new URL("/auth/callback", window.location.origin).href,
        data: {
          display_name: input.name,
          profile_data: {
            age: input.age,
            dateOfBirth: input.dateOfBirth,
            height: input.height,
            city: input.city,
            area: input.area,
            gender: input.gender,
            lookingFor: input.lookingFor,
            lookingForGender: input.gender === "Male" ? "Women" : "Men",
            profileVisible: true,
            coverTheme: "garden",
            createdBy: input.createdBy,
            education: input.education,
            profession: input.profession,
            religion: input.religion,
            sect: input.sect,
            caste: input.caste,
            familyType: input.familyType,
            maritalStatus: input.maritalStatus,
            about: input.about,
            guardianManaged: input.guardianManaged,
            onboardingComplete: true,
          },
        },
      },
    });

    if (error) throw new Error(`Supabase sign-up failed: ${error.message}`);
    if (!data.user) throw new Error("Supabase sign-up failed: no user was returned.");

    localStorage.setItem("rishta-pending-signup", JSON.stringify({ ...input, password: undefined }));
    let session = data.session;
    if (!session) {
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({ email: input.email, password: input.password });
      if (signInError) throw new Error(`Supabase sign-in after sign-up failed: ${signInError.message}`);
      session = signInData.session;
    }
    if (!session) throw new Error("Session setup failed after sign-up: Supabase did not return an active session.");

    const safeInput = { ...input, password: undefined };
    const created = {
      ...safeInput,
      id: data.user.id,
      email: data.user.email || input.email,
      plan: "free" as const,
      lookingForGender: input.gender === "Male" ? "Women" as const : "Men" as const,
      profileVisible: true,
      coverTheme: "garden",
      onboardingComplete: true,
      createdAt: new Date().toISOString(),
    };
    const synced = await syncMemberProfile(created);
    const member = { ...created, selfieData: undefined, selfiePath: synced.selfiePath } as Member;
    store.setAuthenticatedMember(member);
    await syncActivity("Sign up", { city: member.city });
    localStorage.removeItem("rishta-pending-signup");
    onAuthenticated(member);
  };

  const signIn = async (event: React.FormEvent) => {
    event.preventDefault();
    setAuthError("");
    setEmailError(emailPattern.test(email.trim()) ? "" : "Enter a valid email address.");
    setPasswordError(password.length >= 6 ? "" : "Password must be at least 6 characters.");
    if (!emailPattern.test(email.trim()) || password.length < 6) return;
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw error;
      const { loadCurrentMember } = await import("@/lib/supabaseSync");
      const member = await loadCurrentMember();
      store.setAuthenticatedMember(member);
      void syncActivity("Sign in");
      onAuthenticated(member);
    } catch (cause) {
      setAuthError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  };

  const sendReset = async () => {
    setResetMessage("");
    if (!emailPattern.test(email.trim())) {
      setEmailError("Enter a valid email address first.");
      return;
    }
    setEmailError("");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: new URL("/reset-password", window.location.origin).href });
    setResetMessage(error?.message || "If an account exists for that email, a password reset link has been sent.");
  };

  if (mode === "onboard") {
    return <div className="auth-panel">
      <div className="auth-panel-brand"><span>h</span><div><b>Humraaz</b><small>Thoughtful introductions, on your terms</small></div><ShieldCheck size={18}/></div>
      <OnboardingWizard onClose={onClose} onExistingAccount={() => onModeChange("login")} onComplete={authenticate}/>
    </div>;
  }

  return <section className="auth-panel">
    <div className="auth-panel-brand"><span>h</span><div><b>Welcome back</b><small>Sign in to your Humraaz account</small></div><ShieldCheck size={18}/></div>
    <form className="auth-form-card" onSubmit={signIn} noValidate>
      {authError && <div className="auth-error-banner" role="alert">{authError}</div>}
      <label>Email address<input type="email" autoComplete="email" value={email} onChange={(event) => { setEmail(event.target.value); setEmailError(""); setAuthError(""); }} onBlur={() => setEmailError(email && !emailPattern.test(email.trim()) ? "Enter a valid email address." : "")} placeholder="you@example.com" aria-invalid={Boolean(emailError)}/>{emailError && <small className="auth-field-error">{emailError}</small>}</label>
      <label>Password<span className="auth-password-field"><input type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => { setPassword(event.target.value); setPasswordError(""); setAuthError(""); }} onBlur={() => setPasswordError(password && password.length < 6 ? "Password must be at least 6 characters." : "")} placeholder="At least 6 characters" aria-invalid={Boolean(passwordError)}/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span>{passwordError && <small className="auth-field-error">{passwordError}</small>}</label>
      {resetMessage && <p className="auth-reset-message" role="status">{resetMessage}</p>}
      <button className="auth-primary-button" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in"}<ArrowRight size={16}/></button>
      <button className="auth-text-button" type="button" onClick={() => void sendReset()}>Forgot password?</button>
      <p className="auth-switch-copy">New to Humraaz? <button type="button" onClick={() => onModeChange("onboard")}>Create an account</button></p>
    </form>
  </section>;
};

export default AuthFlowPanel;
