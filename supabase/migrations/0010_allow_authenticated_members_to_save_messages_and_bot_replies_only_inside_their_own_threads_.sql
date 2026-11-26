DROP POLICY chat_messages_insert_owner ON public.chat_messages;
CREATE POLICY chat_messages_insert_owner ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.chat_threads t WHERE t.id = thread_id AND t.member_id = (SELECT auth.uid()))
  AND ((sender_id = (SELECT auth.uid()) AND is_bot = FALSE) OR (sender_id IS NULL AND is_bot = TRUE))
);