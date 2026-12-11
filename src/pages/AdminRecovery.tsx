import { useState } from "react";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

const ADMIN_EMAIL = "contact@humraazapp.com";

const AdminRecovery = () => {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const requestRecovery = async (event: React.FormEvent) => {
    event.preventDefault();
    setSending(true);
    setError("");
    const redirectTo = new URL("/reset-password", window.location.origin).href;
    const { error: requestError } = await supabase.auth.resetPasswordForEmail(ADMIN_EMAIL, { redirectTo });
    setSending(false);
    if (requestError) {
      setError("We couldn’t send the recovery email. Please try again in a moment.");
      return;
    }
    setSent(true);
  };

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <div className="admin-lock"><ShieldCheck size={22} /></div>
        <h1>Admin password recovery</h1>
        {sent ? (
          <p>If recovery is available for the authorized administrator account, a secure link is on its way to <strong>{ADMIN_EMAIL}</strong>. Check the inbox and spam folder.</p>
        ) : (
          <>
            <p>We’ll send a one-time password recovery link to the authorized administrator email.</p>
            <form onSubmit={requestRecovery}>
              <label>Administrator email<input type="email" value={ADMIN_EMAIL} readOnly /></label>
              {error && <p className="admin-error" role="alert">{error}</p>}
              <button className="like-button" type="submit" disabled={sending}>{sending ? "Sending recovery link…" : <><Mail size={16} /> Send recovery link</>}</button>
            </form>
          </>
        )}
        <a className="register-link" href="/admin"><ArrowLeft size={14} /> Return to admin sign in</a>
      </div>
    </main>
  );
};

export default AdminRecovery;
