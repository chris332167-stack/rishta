CREATE OR REPLACE FUNCTION public.admin_review_payment(target_payment_id UUID, new_status TEXT)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE reviewed_payment public.payment_submissions%ROWTYPE;
BEGIN
  IF NOT public.is_current_user_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF new_status NOT IN ('Approved', 'Rejected') THEN RAISE EXCEPTION 'Invalid payment status'; END IF;
  UPDATE public.payment_submissions SET status = new_status, reviewed_at = NOW()
    WHERE id = target_payment_id RETURNING * INTO reviewed_payment;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment submission not found'; END IF;
  IF new_status = 'Approved' THEN
    UPDATE public.member_profiles SET plan = reviewed_payment.plan WHERE id = reviewed_payment.user_id;
  END IF;
END;
$$;
GRANT EXECUTE ON FUNCTION public.admin_review_payment(UUID, TEXT) TO authenticated;