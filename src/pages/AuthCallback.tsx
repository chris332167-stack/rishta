import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { store, type Member } from "@/lib/rishtaStore";
import { syncActivity, syncMemberProfile } from "@/lib/supabaseSync";

const AuthCallback = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState("Confirming your secure sign-in…");
  useEffect(() => {
    let active = true;
    const finish = async () => {
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
      }
      const { data: { user }, error } = await supabase.auth.getUser();
      if (error || !user) throw error || new Error("The confirmation link is no longer valid. Please sign in and try again.");
      const draft = localStorage.getItem("rishta-pending-signup");
      if (draft) {
        const input = JSON.parse(draft) as Omit<Member, "id" | "plan" | "onboardingComplete" | "createdAt">;
        const member: Member = { ...input, id: user.id, email: user.email || input.email, password: undefined, plan: "free", onboardingComplete: true, createdAt: new Date().toISOString() };
        const synced = await syncMemberProfile(member);
        await syncActivity("Sign up", { city: member.city });
        store.setAuthenticatedMember({ ...member, selfieData: undefined, selfiePath: synced.selfiePath });
        localStorage.removeItem("rishta-pending-signup");
      }
      if (active) navigate("/", { replace: true });
    };
    void finish().catch((cause: unknown) => { if (active) setMessage(cause instanceof Error ? cause.message : "Unable to finish sign-in. Please try again."); });
    return () => { active = false; };
  }, [navigate]);
  return <main className="admin-login"><div className="admin-login-card"><h1>Humraaz</h1><p>{message}</p><button className="like-button" onClick={() => navigate("/", { replace: true })}>Return to Humraaz</button></div></main>;
};
export default AuthCallback;
