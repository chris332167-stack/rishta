CREATE OR REPLACE FUNCTION public.can_access_peer_chat_realtime(target_thread text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND target_thread ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND EXISTS (
      SELECT 1 FROM public.chat_threads t
      WHERE t.id = CASE WHEN target_thread ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN target_thread::uuid ELSE NULL::uuid END
        AND auth.uid() IN (t.member_id, t.target_profile_id)
        AND NOT EXISTS (
          SELECT 1 FROM public.blocked_users b
          WHERE (b.user_id = t.member_id AND b.blocked_user_id = t.target_profile_id)
             OR (b.user_id = t.target_profile_id AND b.blocked_user_id = t.member_id)
        )
    );
$$;
REVOKE ALL ON FUNCTION public.can_access_peer_chat_realtime(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_access_peer_chat_realtime(text) TO authenticated;

DROP POLICY IF EXISTS "peer_chat_participant_realtime_read" ON realtime.messages;
CREATE POLICY "peer_chat_participant_realtime_read" ON realtime.messages
FOR SELECT TO authenticated
USING (
  extension IN ('broadcast', 'presence')
  AND realtime.topic() LIKE 'peer-chat:%'
  AND public.can_access_peer_chat_realtime(split_part(realtime.topic(), ':', 2))
);

DROP POLICY IF EXISTS "peer_chat_participant_realtime_write" ON realtime.messages;
CREATE POLICY "peer_chat_participant_realtime_write" ON realtime.messages
FOR INSERT TO authenticated
WITH CHECK (
  extension IN ('broadcast', 'presence')
  AND realtime.topic() LIKE 'peer-chat:%'
  AND public.can_access_peer_chat_realtime(split_part(realtime.topic(), ':', 2))
);
