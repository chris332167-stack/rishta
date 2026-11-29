CREATE OR REPLACE FUNCTION public.list_visible_member_galleries()
RETURNS TABLE(member_id uuid, gallery_paths text[])
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT owner.id, COALESCE(NULLIF(owner.gallery_urls, ARRAY[]::text[]), owner.gallery_paths)
  FROM public.member_profiles owner
  WHERE auth.uid() IS NOT NULL
    AND owner.id <> auth.uid()
    AND owner.selfie_status = 'Verified'
    AND owner.is_active = TRUE
    AND COALESCE(owner.profile_data -> 'profileVisible', 'true'::jsonb) <> 'false'::jsonb
    AND cardinality(COALESCE(NULLIF(owner.gallery_urls, ARRAY[]::text[]), owner.gallery_paths)) > 0
    AND EXISTS (
      SELECT 1 FROM public.member_profiles viewer
      WHERE viewer.id = auth.uid() AND viewer.selfie_status = 'Verified' AND viewer.is_active = TRUE
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.peer_blocks block
      WHERE (block.user_id = auth.uid() AND block.blocked_user_id = owner.id)
         OR (block.user_id = owner.id AND block.blocked_user_id = auth.uid())
    )
$function$;