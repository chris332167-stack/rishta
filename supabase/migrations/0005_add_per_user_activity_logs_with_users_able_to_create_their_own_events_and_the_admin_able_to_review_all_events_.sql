CREATE TABLE public.user_activity_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.member_profiles(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (length(action) BETWEEN 1 AND 120),
  detail JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX user_activity_user_created_idx ON public.user_activity_events(user_id, created_at DESC);
GRANT SELECT, INSERT ON TABLE public.user_activity_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_activity_events TO service_role;
ALTER TABLE public.user_activity_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY activity_select_owner_or_admin ON public.user_activity_events FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR public.is_current_user_admin());
CREATE POLICY activity_insert_owner ON public.user_activity_events FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));