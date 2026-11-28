import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type BlockedPerson = { member_id: string; display_name: string };
const PeerBlockSettings = () => {
  const [blocked, setBlocked] = useState<BlockedPerson[]>([]);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => { const { data, error: queryError } = await supabase.rpc("list_blocked_members"); if (queryError) { setError(queryError.message); return; } setBlocked((data || []) as BlockedPerson[]); setError(""); }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  const unblock = async (id: string) => { const { error: deleteError } = await supabase.from("peer_blocks").delete().eq("blocked_user_id", id); if (deleteError) { setError(deleteError.message); return; } await refresh(); };
  return <div className="peer-block-settings"><h2>Blocked Humraaz members</h2><p>These members can’t appear in your directory or contact you through member chat.</p>{error&&<small className="admin-error">{error}</small>}{blocked.length?blocked.map((person)=><div key={person.member_id}><span><UserRound size={15}/>{person.display_name}</span><button onClick={()=>void unblock(person.member_id)}>Unblock</button></div>):<small><ShieldCheck size={14}/> No blocked members</small>}</div>;
};
export default PeerBlockSettings;
