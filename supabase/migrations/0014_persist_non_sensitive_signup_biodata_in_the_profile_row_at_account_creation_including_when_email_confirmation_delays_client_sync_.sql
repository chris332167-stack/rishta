CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.member_profiles (id, email, display_name, profile_data, is_admin)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', ''),
    COALESCE(NEW.raw_user_meta_data -> 'profile_data', '{}'::jsonb),
    LOWER(NEW.email) = 'contact@easyrishtapk.com'
  )
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, display_name = EXCLUDED.display_name, profile_data = EXCLUDED.profile_data;
  RETURN NEW;
END;
$$;