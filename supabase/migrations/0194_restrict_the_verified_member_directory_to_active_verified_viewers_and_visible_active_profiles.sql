CREATE OR REPLACE FUNCTION public.list_verified_members()
RETURNS TABLE(member_id uuid, display_name text, age integer, city text, area text, gender text, profession text, education text, sect text, marital_status text, about text, looking_for text, photo_blurred boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT owner.id, owner.display_name,
    CASE WHEN owner.profile_data ->> 'age' ~ '^[0-9]{1,3}$' THEN (owner.profile_data ->> 'age')::integer ELSE 0 END,
    COALESCE(owner.profile_data ->> 'city', ''),
    COALESCE(owner.profile_data ->> 'area', ''),
    COALESCE(owner.profile_data ->> 'gender', ''),
    COALESCE(owner.profile_data ->> 'profession', ''),
    COALESCE(owner.profile_data ->> 'education', ''),
    COALESCE(owner.profile_data ->> 'sect', ''),
    COALESCE(owner.profile_data ->> 'maritalStatus', ''),
    COALESCE(owner.profile_data ->> 'about', ''),
    COALESCE(owner.profile_data ->> 'lookingFor', ''),
    owner.photo_blurred
  FROM public.member_profiles owner
  WHERE auth.uid() IS NOT NULL
    AND owner.id <> auth.uid()
    AND owner.selfie_status = 'Verified'
    AND owner.is_active = TRUE
    AND COALESCE(owner.profile_data -> 'profileVisible', 'true'::jsonb) <> 'false'::jsonb
    AND EXISTS (
      SELECT 1 FROM public.member_profiles viewer
      WHERE viewer.id = auth.uid() AND viewer.selfie_status = 'Verified' AND viewer.is_active = TRUE
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.peer_blocks block
      WHERE (block.user_id = auth.uid() AND block.blocked_user_id = owner.id)
         OR (block.user_id = owner.id AND block.blocked_user_id = auth.uid())
    )
  ORDER BY owner.created_at DESC
$function$;