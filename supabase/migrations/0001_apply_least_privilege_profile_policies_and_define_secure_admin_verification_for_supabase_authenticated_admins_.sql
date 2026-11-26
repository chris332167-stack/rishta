CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.member_profiles p
    JOIN auth.users u ON u.id = p.id
    WHERE p.id = (SELECT auth.uid())
      AND p.is_admin = TRUE
      AND u.email_confirmed_at IS NOT NULL
  );
$$;
GRANT EXECUTE ON FUNCTION public.is_current_user_admin() TO authenticated;
CREATE POLICY member_profiles_select_self_or_admin ON public.member_profiles
FOR SELECT TO authenticated USING (id = (SELECT auth.uid()) OR public.is_current_user_admin());
CREATE POLICY member_profiles_insert_self_non_admin ON public.member_profiles
FOR INSERT TO authenticated WITH CHECK (id = (SELECT auth.uid()) AND is_admin = FALSE);
CREATE POLICY member_profiles_update_self_non_admin ON public.member_profiles
FOR UPDATE TO authenticated USING (id = (SELECT auth.uid()) AND is_admin = FALSE) WITH CHECK (id = (SELECT auth.uid()) AND is_admin = FALSE);
CREATE POLICY member_profiles_admin_update ON public.member_profiles
FOR UPDATE TO authenticated USING (public.is_current_user_admin()) WITH CHECK (public.is_current_user_admin());