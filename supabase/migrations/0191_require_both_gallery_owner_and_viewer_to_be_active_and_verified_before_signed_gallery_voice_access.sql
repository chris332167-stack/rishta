CREATE OR REPLACE FUNCTION public.can_view_member_gallery(owner_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.member_profiles viewer
      WHERE viewer.id = auth.uid()
        AND viewer.selfie_status = 'Verified'
        AND viewer.is_active = TRUE
    )
    AND EXISTS (
      SELECT 1
      FROM public.member_profiles owner
      WHERE owner.id = owner_id
        AND owner.selfie_status = 'Verified'
        AND owner.is_active = TRUE
        AND COALESCE(owner.profile_data -> 'profileVisible', 'true'::jsonb) <> 'false'::jsonb
    )
    AND NOT EXISTS (
      SELECT 1
      FROM public.peer_blocks block
      WHERE (block.user_id = auth.uid() AND block.blocked_user_id = owner_id)
         OR (block.user_id = owner_id AND block.blocked_user_id = auth.uid())
    )
$function$;