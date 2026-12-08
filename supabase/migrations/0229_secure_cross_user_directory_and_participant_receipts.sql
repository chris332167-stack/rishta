REVOKE ALL ON FUNCTION public.list_verified_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_verified_members() TO authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE public.chat_threads TO authenticated;
GRANT SELECT, INSERT ON TABLE public.chat_messages TO authenticated;
GRANT UPDATE (read_at) ON TABLE public.chat_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.likes TO authenticated;

DROP POLICY IF EXISTS chat_messages_update_participant_read_receipt ON public.chat_messages;
CREATE POLICY chat_messages_update_participant_read_receipt ON public.chat_messages
FOR UPDATE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.chat_threads t
    WHERE t.id = chat_messages.thread_id
      AND (t.member_id = (SELECT auth.uid()) OR t.target_profile_id = (SELECT auth.uid()))
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_threads t
    WHERE t.id = chat_messages.thread_id
      AND (t.member_id = (SELECT auth.uid()) OR t.target_profile_id = (SELECT auth.uid()))
  )
);

REVOKE ALL ON FUNCTION public.submit_live_selfie(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_live_selfie(text) TO authenticated;
