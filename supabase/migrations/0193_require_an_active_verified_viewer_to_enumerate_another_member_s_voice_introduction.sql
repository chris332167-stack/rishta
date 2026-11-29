CREATE OR REPLACE FUNCTION public.list_verified_member_voice_intros()
RETURNS TABLE(member_id uuid, voice_intro_path text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT owner.id, owner.profile_data ->> 'voiceIntroPath'
  FROM public.member_profiles owner
  WHERE auth.uid() IS NOT NULL
    AND owner.id <> auth.uid()
    AND owner.selfie_status = 'Verified'
    AND owner.is_active = TRUE
    AND COALESCE(owner.profile_data -> 'profileVisible', 'true'::jsonb) <> 'false'::jsonb
    AND NULLIF(owner.profile_data ->> 'voiceIntroPath', '') IS NOT NULL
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