CREATE OR REPLACE FUNCTION public.admin_review_selfie(target_member_id UUID, new_status TEXT)
RETURNS VOID
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN RAISE EXCEPTION 'Administrator access required'; END IF;
  IF new_status NOT IN ('Verified', 'Rejected') THEN RAISE EXCEPTION 'Invalid selfie status'; END IF;
  UPDATE public.member_profiles SET selfie_status = new_status WHERE id = target_member_id;
END;
$$;
GRANT EXECUTE ON FUNCTION public.admin_review_selfie(UUID, TEXT) TO authenticated;