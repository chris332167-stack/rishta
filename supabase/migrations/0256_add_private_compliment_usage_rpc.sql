CREATE OR REPLACE FUNCTION public.get_compliment_usage()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT count(*)::integer
  FROM public.profile_compliments pc
  WHERE pc.sender_id = auth.uid()
    AND pc.created_at >= date_trunc('month', now());
$$;
REVOKE ALL ON FUNCTION public.get_compliment_usage() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_compliment_usage() TO authenticated;
