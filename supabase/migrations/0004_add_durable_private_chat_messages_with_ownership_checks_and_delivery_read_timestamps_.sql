CREATE TABLE public.chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  thread_id UUID NOT NULL REFERENCES public.chat_threads(id) ON DELETE CASCADE,
  sender_id UUID REFERENCES public.member_profiles(id) ON DELETE SET NULL,
  is_bot BOOLEAN NOT NULL DEFAULT FALSE,
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 10000),
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX chat_messages_thread_created_idx ON public.chat_messages(thread_id, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chat_messages TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY chat_messages_select_owner_or_admin ON public.chat_messages FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.chat_threads t WHERE t.id = thread_id AND (t.member_id = (SELECT auth.uid()) OR public.is_current_user_admin())));
CREATE POLICY chat_messages_insert_owner ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (sender_id = (SELECT auth.uid()) AND is_bot = FALSE AND EXISTS (SELECT 1 FROM public.chat_threads t WHERE t.id = thread_id AND t.member_id = (SELECT auth.uid())));
CREATE POLICY chat_messages_update_owner_or_admin ON public.chat_messages FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.chat_threads t WHERE t.id = thread_id AND (t.member_id = (SELECT auth.uid()) OR public.is_current_user_admin()))) WITH CHECK (EXISTS (SELECT 1 FROM public.chat_threads t WHERE t.id = thread_id AND (t.member_id = (SELECT auth.uid()) OR public.is_current_user_admin())));
CREATE POLICY chat_messages_delete_admin ON public.chat_messages FOR DELETE TO authenticated USING (public.is_current_user_admin());