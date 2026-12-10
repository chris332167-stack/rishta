ALTER TABLE public.member_profiles ADD COLUMN IF NOT EXISTS voice_sample_url text;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS media_url text;
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS media_type text CHECK (media_type IS NULL OR media_type IN ('image', 'audio'));

DROP POLICY IF EXISTS "Authenticated users can upload chat media" ON storage.objects;
CREATE POLICY "Members upload owner scoped chat media" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  (bucket_id = 'chat-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
  OR (bucket_id = 'selfies' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text)
);
CREATE POLICY "Admin uploads voice samples" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'voice-samples' AND public.is_current_user_admin());

CREATE OR REPLACE FUNCTION public.admin_set_voice_sample(target_member_id uuid, sample_url text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501'; END IF;
  IF sample_url IS NOT NULL AND sample_url NOT LIKE 'https://hnfrnxxyvyfzanydqpsa.supabase.co/storage/v1/object/public/voice-samples/%' THEN
    RAISE EXCEPTION 'Voice sample must be stored in the public voice-samples bucket' USING ERRCODE = '22023';
  END IF;
  UPDATE public.member_profiles SET voice_sample_url = sample_url WHERE id = target_member_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member profile not found' USING ERRCODE = 'P0002'; END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.admin_set_voice_sample(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_voice_sample(uuid, text) TO authenticated;

DROP FUNCTION public.list_verified_members();
CREATE FUNCTION public.list_verified_members()
RETURNS TABLE(
  member_id uuid, display_name text, age integer, city text, area text, gender text,
  profession text, education text, sect text, marital_status text, about text,
  looking_for text, photo_blurred boolean, height text, religion text, caste text,
  family_type text, father_occupation text, mother_occupation text, siblings integer,
  voice_intro_path text, voice_sample_url text, mother_tongue text,
  marriage_timeline text, interests text[], is_verified boolean
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT p.id, p.display_name,
    CASE WHEN COALESCE(p.profile_data->>'age','') ~ '^[0-9]{1,3}$' THEN (p.profile_data->>'age')::integer ELSE 0 END,
    COALESCE(p.profile_data->>'city','Pakistan'), COALESCE(p.profile_data->>'area',''),
    COALESCE(p.profile_data->>'gender',''), COALESCE(p.profile_data->>'profession',''),
    COALESCE(p.profile_data->>'education',''), COALESCE(p.profile_data->>'sect',''),
    COALESCE(p.profile_data->>'maritalStatus',''), COALESCE(p.profile_data->>'about',''),
    COALESCE(p.profile_data->>'lookingFor',''), p.photo_blurred,
    COALESCE(p.profile_data->>'height',''), COALESCE(p.profile_data->>'religion',''),
    COALESCE(p.profile_data->>'caste',''), COALESCE(p.profile_data->>'familyType',''),
    COALESCE(p.profile_data->>'fatherOccupation',''), COALESCE(p.profile_data->>'motherOccupation',''),
    CASE WHEN COALESCE(p.profile_data->>'siblings','') ~ '^[0-9]{1,3}$' THEN (p.profile_data->>'siblings')::integer ELSE 0 END,
    CASE WHEN p.selfie_status='Verified' THEN p.profile_data->>'voiceIntroPath' ELSE NULL END,
    p.voice_sample_url, COALESCE(p.profile_data->>'motherTongue',''),
    COALESCE(p.profile_data->>'marriageTimeline',''),
    CASE WHEN jsonb_typeof(p.profile_data->'interests')='array' THEN ARRAY(SELECT jsonb_array_elements_text(p.profile_data->'interests')) ELSE ARRAY[]::text[] END,
    p.selfie_status='Verified'
  FROM public.member_profiles p
  WHERE p.id <> auth.uid()
    AND COALESCE(p.profile_data->>'profileVisible','true') <> 'false'
    AND NOT EXISTS (
      SELECT 1 FROM public.blocked_users b
      WHERE (b.user_id=auth.uid() AND b.blocked_user_id=p.id)
         OR (b.user_id=p.id AND b.blocked_user_id=auth.uid())
    );
$$;
REVOKE ALL ON FUNCTION public.list_verified_members() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_verified_members() TO authenticated;
