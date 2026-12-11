CREATE OR REPLACE FUNCTION public.send_profile_compliment(target_member_id uuid, compliment_body text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller uuid := auth.uid();
  caller_plan text;
  compliment_id uuid;
BEGIN
  IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000'; END IF;
  IF target_member_id IS NULL OR target_member_id = caller THEN RAISE EXCEPTION 'Choose another member' USING ERRCODE = '22023'; END IF;
  IF compliment_body IS NULL OR length(btrim(compliment_body)) NOT BETWEEN 1 AND 280 THEN RAISE EXCEPTION 'Compliment must be between 1 and 280 characters' USING ERRCODE = '22023'; END IF;
  SELECT mp.plan INTO caller_plan FROM public.member_profiles mp WHERE mp.id = caller FOR UPDATE;
  IF caller_plan IS NULL THEN RAISE EXCEPTION 'Member profile not found' USING ERRCODE = 'P0002'; END IF;
  IF COALESCE(caller_plan, 'free') = 'free' AND (SELECT count(*) FROM public.profile_compliments pc WHERE pc.sender_id = caller AND pc.created_at >= date_trunc('month', now())) >= 10 THEN
    RAISE EXCEPTION 'Monthly free compliment limit reached' USING ERRCODE = 'P0001';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.member_profiles target
    WHERE target.id = target_member_id
      AND COALESCE(target.profile_data->>'profileVisible', 'true') <> 'false'
      AND target.is_active IS DISTINCT FROM false
      AND NOT EXISTS (SELECT 1 FROM public.blocked_users b WHERE (b.user_id = caller AND b.blocked_user_id = target_member_id) OR (b.user_id = target_member_id AND b.blocked_user_id = caller))
  ) THEN RAISE EXCEPTION 'Member is unavailable for introductions' USING ERRCODE = '42501'; END IF;
  INSERT INTO public.profile_compliments(sender_id, target_key, body) VALUES (caller, target_member_id::text, btrim(compliment_body)) RETURNING id INTO compliment_id;
  RETURN compliment_id;
END;
$$;
REVOKE ALL ON FUNCTION public.send_profile_compliment(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_profile_compliment(uuid, text) TO authenticated;
