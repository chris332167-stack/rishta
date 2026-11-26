CREATE TABLE public.payment_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.member_profiles(id) ON DELETE CASCADE,
  plan TEXT NOT NULL CHECK (plan IN ('gold', 'platinum', 'vip')),
  method TEXT NOT NULL CHECK (method IN ('JazzCash', 'EasyPaisa', 'Raast / Direct Bank Transfer')),
  status TEXT NOT NULL DEFAULT 'Pending Admin Verification' CHECK (status IN ('Pending Admin Verification', 'Approved', 'Rejected')),
  amount_pkr INTEGER NOT NULL CHECK (amount_pkr BETWEEN 1 AND 1000000),
  sender_phone TEXT NOT NULL CHECK (sender_phone ~ '^[0-9+() -]{8,24}$'),
  transaction_id TEXT NOT NULL CHECK (length(transaction_id) BETWEEN 1 AND 200),
  receipt_path TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);
CREATE INDEX payment_submissions_user_created_idx ON public.payment_submissions(user_id, created_at DESC);
GRANT SELECT, INSERT ON TABLE public.payment_submissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.payment_submissions TO service_role;
ALTER TABLE public.payment_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY payments_select_owner_or_admin ON public.payment_submissions FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR public.is_current_user_admin());
CREATE POLICY payments_insert_owner_pending ON public.payment_submissions FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()) AND status = 'Pending Admin Verification');
CREATE POLICY payments_admin_update ON public.payment_submissions FOR UPDATE TO authenticated USING (public.is_current_user_admin()) WITH CHECK (public.is_current_user_admin());