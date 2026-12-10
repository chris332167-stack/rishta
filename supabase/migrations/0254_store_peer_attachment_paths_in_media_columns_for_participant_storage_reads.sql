CREATE OR REPLACE FUNCTION public.send_humraaz_voice_reply(target_thread_id uuid, audio_body text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  caller uuid := auth.uid();
  new_id uuid;
  media_path text;
BEGIN
  IF caller IS NULL THEN RAISE EXCEPTION 'Authentication required' USING ERRCODE = '28000'; END IF;
  IF audio_body IS NULL OR length(audio_body) > 2000 OR audio_body !~ '^\{"kind":"audio","path":"[a-f0-9-]+/chat/[a-f0-9-]+/[^" ]+"\}$' THEN
    RAISE EXCEPTION 'Invalid voice reply attachment' USING ERRCODE = '22023';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.chat_threads t WHERE t.id=target_thread_id AND (t.member_id=caller OR t.target_profile_id=caller)) THEN
    RAISE EXCEPTION 'Conversation not found for authenticated member' USING ERRCODE = '42501';
  END IF;
  media_path := (audio_body::jsonb)->>'path';
  INSERT INTO public.chat_messages(thread_id,sender_id,is_bot,body,media_url,media_type)
  VALUES(target_thread_id,NULL,TRUE,audio_body,media_path,'audio')
  RETURNING id INTO new_id;
  RETURN new_id;
END;
$$;
REVOKE ALL ON FUNCTION public.send_humraaz_voice_reply(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_humraaz_voice_reply(uuid, text) TO authenticated;
