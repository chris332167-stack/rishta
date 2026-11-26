REVOKE ALL ON TABLE public.member_profiles, public.chat_threads, public.chat_messages, public.user_activity_events, public.payment_submissions FROM anon, authenticated;
GRANT SELECT ON TABLE public.member_profiles TO authenticated;
GRANT UPDATE (display_name, phone, profile_data, selfie_path, gallery_paths, photo_blurred) ON TABLE public.member_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.chat_threads TO authenticated;
GRANT SELECT, INSERT ON TABLE public.chat_messages TO authenticated;
GRANT UPDATE (read_at) ON TABLE public.chat_messages TO authenticated;
GRANT SELECT, INSERT ON TABLE public.user_activity_events TO authenticated;
GRANT SELECT, INSERT ON TABLE public.payment_submissions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.member_profiles, public.chat_threads, public.chat_messages, public.user_activity_events, public.payment_submissions TO service_role;