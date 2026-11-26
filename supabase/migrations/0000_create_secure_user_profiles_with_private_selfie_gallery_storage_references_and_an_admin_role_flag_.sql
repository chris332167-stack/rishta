CREATE TABLE public.member_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  profile_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  selfie_path TEXT,
  selfie_status TEXT NOT NULL DEFAULT 'Selfie Pending Verification' CHECK (selfie_status IN ('Selfie Pending Verification', 'Verified', 'Rejected')),
  gallery_paths TEXT[] NOT NULL DEFAULT '{}',
  photo_blurred BOOLEAN NOT NULL DEFAULT TRUE,
  plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'gold', 'platinum', 'vip')),
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
GRANT SELECT, INSERT, UPDATE ON TABLE public.member_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.member_profiles TO service_role;
ALTER TABLE public.member_profiles ENABLE ROW LEVEL SECURITY;