-- ============================================================
-- UNIVERSITY LOST & FOUND — SUPABASE DATABASE SCHEMA SETUP
-- Copy and paste all of this into your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/bxzuwioickdmbvifurqm/sql
-- ============================================================

-- 1. Create Items Table
CREATE TABLE IF NOT EXISTS public.items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('lost', 'found')),
  location TEXT NOT NULL,
  date TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  status TEXT DEFAULT 'active',
  owner_id TEXT,
  owner_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Chats Table (WARNING: DROPS OLD CHATS TO FIX SCHEMA ISSUES)
DROP TABLE IF EXISTS public.chats;

CREATE TABLE public.chats (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  item_id TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  sender_name TEXT,
  message TEXT NOT NULL,
  image_url TEXT,
  thread_key TEXT,
  deleted_by TEXT,
  deleted_by_users TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security and setup Public Policy for Chats
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public chats access" ON public.chats;
CREATE POLICY "Public chats access" ON public.chats FOR ALL USING (true) WITH CHECK (true);

-- Enable Realtime for Chats table (CRITICAL FOR NOTIFICATIONS)
ALTER PUBLICATION supabase_realtime ADD TABLE public.chats;


-- 3. Create Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT,
  student_id TEXT,
  role TEXT DEFAULT 'Student',
  avatar_url TEXT,
  password TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Create Login Events Table
CREATE TABLE IF NOT EXISTS public.user_logins (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  student_id TEXT,
  login_source TEXT DEFAULT 'signin',
  logged_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Create Staff SSO Settings Table
CREATE TABLE IF NOT EXISTS public.staff_sso_settings (
  id TEXT PRIMARY KEY,
  password TEXT NOT NULL DEFAULT '',
  allowed_emails TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO public.staff_sso_settings (id, password, allowed_emails)
VALUES ('staff-sso', 'wasishah', ARRAY['wasi62279@gmail.com'])
ON CONFLICT (id) DO NOTHING;

-- 6. Enable Row Level Security (RLS) & Public Policies (Allows reads & writes)
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_logins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_sso_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public items access" ON public.items;
DROP POLICY IF EXISTS "Public chats access" ON public.chats;
DROP POLICY IF EXISTS "Public profiles access" ON public.profiles;
DROP POLICY IF EXISTS "Public user logins access" ON public.user_logins;
DROP POLICY IF EXISTS "Public staff sso settings access" ON public.staff_sso_settings;
DROP POLICY IF EXISTS "Public access to item-images" ON storage.objects;

CREATE POLICY "Public items access" ON public.items FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public chats access" ON public.chats FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public profiles access" ON public.profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public user logins access" ON public.user_logins FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Public staff sso settings access" ON public.staff_sso_settings FOR ALL USING (true) WITH CHECK (true);

-- 7. Enable Storage Bucket for Item Images (up to 1000+ images)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('item-images', 'item-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public access to item-images" 
ON storage.objects FOR ALL 
USING (bucket_id = 'item-images') 
WITH CHECK (bucket_id = 'item-images');
