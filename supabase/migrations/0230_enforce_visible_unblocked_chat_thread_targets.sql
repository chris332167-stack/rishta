DROP POLICY IF EXISTS chat_threads_insert_owner ON public.chat_threads;
CREATE POLICY chat_threads_insert_owner_visible_target ON public.chat_threads
FOR INSERT TO authenticated
WITH CHECK (
  member_id = (SELECT auth.uid())
  AND target_profile_id <> (SELECT auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.member_profiles p
    WHERE p.id = chat_threads.target_profile_id
      AND COALESCE(p.profile_data->>'profileVisible', 'true') <> 'false'
  )
  AND NOT EXISTS (
    SELECT 1 FROM public.blocked_users b
    WHERE (b.user_id = (SELECT auth.uid()) AND b.blocked_user_id = chat_threads.target_profile_id)
       OR (b.user_id = chat_threads.target_profile_id AND b.blocked_user_id = (SELECT auth.uid()))
  )
);

DROP POLICY IF EXISTS chat_threads_update_owner_or_admin ON public.chat_threads;
CREATE POLICY chat_threads_update_owner_or_admin ON public.chat_threads
FOR UPDATE TO authenticated
USING (member_id = (SELECT auth.uid()) OR public.is_current_user_admin())
WITH CHECK (
  (
    member_id = (SELECT auth.uid())
    AND target_profile_id <> (SELECT auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.member_profiles p
      WHERE p.id = chat_threads.target_profile_id
        AND COALESCE(p.profile_data->>'profileVisible', 'true') <> 'false'
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.blocked_users b
      WHERE (b.user_id = (SELECT auth.uid()) AND b.blocked_user_id = chat_threads.target_profile_id)
         OR (b.user_id = chat_threads.target_profile_id AND b.blocked_user_id = (SELECT auth.uid()))
    )
  ) OR public.is_current_user_admin()
);
