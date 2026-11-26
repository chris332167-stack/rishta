INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('rishta-private-media', 'rishta-private-media', FALSE, 10485760, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE SET public = FALSE, file_size_limit = 10485760, allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp'];
CREATE POLICY rishta_media_select_owner_or_admin ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'rishta-private-media' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR public.is_current_user_admin()));
CREATE POLICY rishta_media_insert_owner ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'rishta-private-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY rishta_media_update_owner ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'rishta-private-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text) WITH CHECK (bucket_id = 'rishta-private-media' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);
CREATE POLICY rishta_media_delete_owner_or_admin ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'rishta-private-media' AND ((storage.foldername(name))[1] = (SELECT auth.uid())::text OR public.is_current_user_admin()));
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE storage.objects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE storage.objects TO service_role;