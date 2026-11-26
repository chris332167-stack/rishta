CREATE TABLE public.chat_threads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id UUID NOT NULL REFERENCES public.member_profiles(id) ON DELETE CASCADE,
  target_profile_id BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(member_id, target_profile_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chat_threads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chat_threads TO service_role;
ALTER TABLE public.chat_threads ENABLE ROW LEVEL SECURITY;
CREATE POLICY chat_threads_select_owner_or_admin ON public.chat_threads FOR SELECT TO authenticated USING (member_id = (SELECT auth.uid()) OR public.is_current_user_admin());
CREATE POLICY chat_threads_insert_owner ON public.chat_threads FOR INSERT TO authenticated WITH CHECK (member_id = (SELECT auth.uid()));
CREATE POLICY chat_threads_update_owner_or_admin ON public.chat_threads FOR UPDATE TO authenticated USING (member_id = (SELECT auth.uid()) OR public.is_current_user_admin()) WITH CHECK (member_id = (SELECT auth.uid()) OR public.is_current_user_admin());
CREATE POLICY chat_threads_delete_owner_or_admin ON public.chat_threads FOR DELETE TO authenticated USING (member_id = (SELECT auth.uid()) OR public.is_current_user_admin());