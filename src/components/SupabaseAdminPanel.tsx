import { useCallback, useEffect, useState } from "react";
import { Camera, Check, CreditCard, UsersRound, Activity, XCircle, RotateCcw, Ban } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { loadAdminRecords, signedMediaUrl, watchAdminChanges } from "@/lib/supabaseSync";

type Props = { tab: string };
type Records = Awaited<ReturnType<typeof loadAdminRecords>>;
const SupabaseAdminPanel = ({ tab }: Props) => {
  const [records, setRecords] = useState<Records>({ members: [], payments: [], events: [], threads: [], messages: [] });
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const next = await loadAdminRecords();
      const [members, payments] = await Promise.all([
        Promise.all(next.members.map(async (member) => ({ ...member, selfie_url: member.selfie_path ? await signedMediaUrl(member.selfie_path) : "", gallery_urls: await Promise.all(((member.gallery_paths || []) as string[]).map(signedMediaUrl)) }))),
        Promise.all(next.payments.map(async (payment) => ({ ...payment, receipt_url: payment.receipt_path ? await signedMediaUrl(payment.receipt_path) : "" }))),
      ]);
      setRecords({ ...next, members, payments }); setError("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not load synchronized Supabase records."); }
  }, []);
  useEffect(() => { void refresh(); const channel = watchAdminChanges(() => void refresh()); return () => { void supabase.removeChannel(channel); }; }, [refresh]);
  const reviewSelfie = async (memberId: string, status: "Verified" | "Rejected" | "reupload_requested", reason?: string) => {
    const { error: updateError } = await supabase.rpc("admin_review_selfie", { target_member_id: memberId, new_status: status, reason: reason || null });
    if (updateError) { setError(updateError.message); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (user) { const { error: logError } = await supabase.from("user_activity_events").insert({ user_id: user.id, action: status === "reupload_requested" ? "Selfie re-upload requested" : `Selfie ${status.toLowerCase()}`, detail: { memberId, reason } }); if (logError) setError(logError.message); }
    await refresh();
  };
  const suspend = async (memberId: string) => { const { error: updateError } = await supabase.rpc("admin_review_selfie", { target_member_id: memberId, new_status: "Suspended", reason: null }); if (updateError) { setError(updateError.message); return; } await refresh(); };
  const reviewPayment = async (payment: Records["payments"][number], status: "Approved" | "Rejected") => {
    const { error: paymentError } = await supabase.rpc("admin_review_payment", { target_payment_id: payment.id, new_status: status });
    if (paymentError) { setError(paymentError.message); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (user) await supabase.from("user_activity_events").insert({ user_id: user.id, action: `Payment ${status.toLowerCase()}`, detail: { paymentId: payment.id, transactionId: payment.transaction_id } });
    await refresh();
  };
  const memberCards = records.members.map((member) => <article className="identity-review moderation-card" key={member.id}><div className="moderation-photos">{member.selfie_url && <div><img src={member.selfie_url} alt="Private live verification selfie"/><span>Live selfie · {member.selfie_status}</span></div>}{((member.gallery_urls || []) as string[]).map((url, index) => <div key={`${member.id}-photo-${index}`}><img src={url} alt={`Profile photo ${index + 1}`}/><span>Profile photo {index + 1}</span></div>)}</div><section><b>{member.display_name || "Member"}</b><small>{member.email} · {member.phone} · {member.profile_data?.city as string}</small><small>Status: {member.is_active === false ? "Suspended" : member.selfie_status}{member.admin_reason ? ` · ${member.admin_reason}` : ""}</small><div className="moderation-actions">{member.selfie_path && <button onClick={() => void reviewSelfie(member.id, "Verified")}><Check size={14}/> Verify selfie & approve</button>}<button onClick={() => { const reason = window.prompt("Optional reason for selfie re-upload:", "Face unclear / dark lighting — please retake live selfie"); if (reason !== null) void reviewSelfie(member.id, "reupload_requested", reason); }}><RotateCcw size={14}/> Approve & request re-upload</button><button onClick={() => void suspend(member.id)}><Ban size={14}/> Suspend / reject</button></div></section></article>);
  return <section className="admin-panel supabase-admin-panel"><div className="admin-panel-head"><h2>{tab === "Identity Review" ? "Users & selfie verification" : tab === "Subscriptions & Payments" ? "Synced payment submissions" : tab === "Activity" ? "Synced activity log" : tab === "Profiles" ? "Registered members" : tab === "Messages" ? "Synced chat messages" : "Live Supabase overview"}</h2><span>REAL-TIME DATABASE</span></div>{error && <p className="admin-error">{error}</p>}{tab === "Overview" && <div className="admin-kpis"><div><UsersRound/><span>REGISTERED MEMBERS</span><b>{records.members.length}</b></div><div><Camera/><span>SELFIES TO REVIEW</span><b>{records.members.filter((member) => member.selfie_status === "Selfie Pending Verification" || member.selfie_status === "reupload_requested").length}</b></div><div><CreditCard/><span>PENDING PAYMENTS</span><b>{records.payments.filter((payment) => payment.status === "Pending Admin Verification").length}</b></div><div><Activity/><span>ACTIVITY EVENTS</span><b>{records.events.length}</b></div><div><CreditCard/><span>CHAT THREADS</span><b>{records.threads.length}</b></div></div>}{(tab === "Identity Review" || tab === "Profiles") && memberCards}{tab === "Subscriptions & Payments" && records.payments.map((payment) => <article className="payment-review" key={payment.id}><div className="receipt-preview">{payment.receipt_url ? <img src={payment.receipt_url} alt="Payment receipt"/> : <CreditCard/>}</div><div className="payment-information"><b>{payment.method} · PKR {payment.amount_pkr.toLocaleString()}</b><span>{payment.sender_phone} · TID {payment.transaction_id}</span><span>{payment.plan.toUpperCase()} · {new Date(payment.created_at).toLocaleString()}</span><small>Status: {payment.status}</small></div>{payment.status === "Pending Admin Verification" && <div className="payment-actions"><button onClick={() => void reviewPayment(payment, "Approved")}><Check size={14}/> Approve</button><button onClick={() => void reviewPayment(payment, "Rejected")}><XCircle size={14}/> Reject</button></div>}</article>)}{tab === "Messages" && records.messages.map((message) => { const thread = records.threads.find((item) => item.id === message.thread_id); const sender = records.members.find((item) => item.id === thread?.member_id); return <div className="activity-row" key={message.id}><span className="activity-mark"><Activity size={14}/></span><div><b>{sender?.display_name || "Member"} · profile #{thread?.target_profile_id}</b><span>{message.body}</span></div><small>{new Date(message.created_at).toLocaleString()}</small></div>; })}{tab === "Activity" && records.events.map((event) => { const actor = records.members.find((member) => member.id === event.user_id); return <div className="activity-row" key={event.id}><span className="activity-mark"><Activity size={14}/></span><div><b>{event.action} · {actor?.display_name || "Member"}</b><span>{actor?.email || event.user_id} · {JSON.stringify(event.detail)}</span></div><small>{new Date(event.created_at).toLocaleString()}</small></div>; })}{!error && records.members.length === 0 && records.payments.length === 0 && records.events.length === 0 && <div className="admin-empty">No synced records yet. New signups and activity will appear here.</div>}</section>;
};
export default SupabaseAdminPanel;
