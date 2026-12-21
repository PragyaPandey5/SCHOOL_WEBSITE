-- GENERATED CONSOLIDATED SETUP: migrations in timestamp order, excluding final-step-revoke-anon.sql.
-- Safe to re-run: existing types, tables, triggers, policies, and named constraints are guarded.
-- Run this file once in the Supabase SQL Editor; run the final-step file only after Edge Function deployment.
BEGIN;

-- 20260628065048_d78311d0-1cd4-4889-9b67-ca3c69fe2553.sql


-- Roles
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Admission enquiries
CREATE TABLE IF NOT EXISTS public.admission_enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_name text NOT NULL,
  parent_name text NOT NULL,
  grade text NOT NULL,
  phone text NOT NULL,
  email text NOT NULL,
  message text,
  status text NOT NULL DEFAULT 'new',
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.admission_enquiries TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.admission_enquiries TO authenticated;
GRANT ALL ON public.admission_enquiries TO service_role;

ALTER TABLE public.admission_enquiries ENABLE ROW LEVEL SECURITY;

-- Anyone (including unauthenticated visitors) may submit an enquiry.
DROP POLICY IF EXISTS "Anyone can submit an enquiry" ON public.admission_enquiries;
CREATE POLICY "Anyone can submit an enquiry"
ON public.admission_enquiries FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(student_name) BETWEEN 2 AND 120
  AND length(parent_name) BETWEEN 2 AND 120
  AND length(grade) BETWEEN 1 AND 40
  AND length(phone) BETWEEN 7 AND 20
  AND length(email) BETWEEN 5 AND 200
  AND (message IS NULL OR length(message) <= 1000)
);

-- Only admins can read / manage submissions.
DROP POLICY IF EXISTS "Admins can view enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can view enquiries"
ON public.admission_enquiries FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can update enquiries"
ON public.admission_enquiries FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can delete enquiries"
ON public.admission_enquiries FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 20260628065105_a3186551-500d-41dc-ae51-3b3687f0ec7c.sql

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;

-- 20260628065124_e1c39a4e-9453-42c8-aadc-9fd3b8061602.sql

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;

-- 20260628065152_352e7a1e-5624-4db5-b3b4-514bb29bea95.sql


CREATE OR REPLACE FUNCTION public.grant_first_user_admin()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_grant_admin ON auth.users;
CREATE TRIGGER on_auth_user_created_grant_admin
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.grant_first_user_admin();

-- 20260628065206_70d3981d-8ab8-4548-8f4e-e9016d63696a.sql

REVOKE EXECUTE ON FUNCTION public.grant_first_user_admin() FROM PUBLIC, anon, authenticated;

-- 20260630000000_b2b1d3e2-6f22-4a8b-9d3e-123456789abc.sql

-- Contact messages
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text NOT NULL,
  phone text NOT NULL,
  message text,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
CREATE POLICY "Anyone can submit a contact message"
ON public.contact_messages FOR INSERT
TO anon, authenticated
WITH CHECK (
  length(name) BETWEEN 2 AND 80
  AND length(email) BETWEEN 5 AND 200
  AND length(phone) BETWEEN 7 AND 20
  AND (message IS NULL OR length(message) <= 1000)
);

DROP POLICY IF EXISTS "Authenticated admins can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Authenticated admins can view contact messages" ON public.contact_messages;
CREATE POLICY "Authenticated admins can view contact messages"
ON public.contact_messages FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 20260819000000_create_site_images.sql

-- Create site_images table for image management
CREATE TABLE IF NOT EXISTS public.site_images (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  slot_key text UNIQUE NOT NULL,
  image_url text,
  storage_path text,
  file_name text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz
);

-- 20261030000000_create_site_content.sql

DROP TRIGGER IF EXISTS on_auth_user_created_grant_admin ON auth.users;
DROP FUNCTION IF EXISTS public.grant_first_user_admin();

CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  detail text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.notices TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.notices TO authenticated;
GRANT ALL ON public.notices TO service_role;

DROP POLICY IF EXISTS "Anyone can view notices" ON public.notices;
DROP POLICY IF EXISTS "Anyone can view notices" ON public.notices;
CREATE POLICY "Anyone can view notices"
ON public.notices FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can insert notices" ON public.notices;
CREATE POLICY "Admins can insert notices"
ON public.notices FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can update notices" ON public.notices;
CREATE POLICY "Admins can update notices"
ON public.notices FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can delete notices" ON public.notices;
CREATE POLICY "Admins can delete notices"
ON public.notices FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.gallery_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  caption text NOT NULL DEFAULT '',
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.gallery_photos ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.gallery_photos TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.gallery_photos TO authenticated;
GRANT ALL ON public.gallery_photos TO service_role;

DROP POLICY IF EXISTS "Anyone can view gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Anyone can view gallery photos" ON public.gallery_photos;
CREATE POLICY "Anyone can view gallery photos"
ON public.gallery_photos FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can insert gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins can insert gallery photos"
ON public.gallery_photos FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can update gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins can update gallery photos"
ON public.gallery_photos FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can delete gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins can delete gallery photos"
ON public.gallery_photos FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

ALTER TABLE public.site_images ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.site_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_images TO authenticated;
GRANT ALL ON public.site_images TO service_role;

DROP POLICY IF EXISTS "Anyone can view site images" ON public.site_images;
DROP POLICY IF EXISTS "Anyone can view site images" ON public.site_images;
CREATE POLICY "Anyone can view site images"
ON public.site_images FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Admins can insert site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can insert site images" ON public.site_images;
CREATE POLICY "Admins can insert site images"
ON public.site_images FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can update site images" ON public.site_images;
CREATE POLICY "Admins can update site images"
ON public.site_images FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can delete site images" ON public.site_images;
CREATE POLICY "Admins can delete site images"
ON public.site_images FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-images',
  'site-images',
  true,
  10485760,
  ARRAY['image/avif', 'image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view site images" ON storage.objects;
DROP POLICY IF EXISTS "Public can view site images" ON storage.objects;
CREATE POLICY "Public can view site images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'site-images');

DROP POLICY IF EXISTS "Admins can upload site images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload site images" ON storage.objects;
CREATE POLICY "Admins can upload site images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'site-images'
  AND public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Admins can update site images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update site images" ON storage.objects;
CREATE POLICY "Admins can update site images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'site-images'
  AND public.has_role(auth.uid(), 'admin')
)
WITH CHECK (
  bucket_id = 'site-images'
  AND public.has_role(auth.uid(), 'admin')
);

DROP POLICY IF EXISTS "Admins can delete site images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete site images" ON storage.objects;
CREATE POLICY "Admins can delete site images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'site-images'
  AND public.has_role(auth.uid(), 'admin')
);

-- 20261030010000_owner_dashboard.sql

DROP TRIGGER IF EXISTS on_auth_user_created_grant_admin ON auth.users;
DROP FUNCTION IF EXISTS public.grant_first_user_admin();

CREATE TABLE IF NOT EXISTS public.owner_accounts (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.owner_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.owner_accounts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.owner_accounts TO service_role;

CREATE OR REPLACE FUNCTION public.is_current_user_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.owner_accounts
    WHERE user_id = auth.uid()
  )
$$;

REVOKE ALL ON FUNCTION public.is_current_user_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_current_user_owner() TO anon, authenticated;

CREATE TABLE IF NOT EXISTS public.website_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content_key text NOT NULL UNIQUE,
  section text NOT NULL,
  label text NOT NULL,
  published_value text NOT NULL DEFAULT '',
  is_published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.website_content ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.website_content TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.website_content TO authenticated;
GRANT ALL ON public.website_content TO service_role;

DROP POLICY IF EXISTS "Published website content is public" ON public.website_content;
DROP POLICY IF EXISTS "Owner can insert website content" ON public.website_content;
DROP POLICY IF EXISTS "Owner can update website content" ON public.website_content;
DROP POLICY IF EXISTS "Owner can delete website content" ON public.website_content;
DROP POLICY IF EXISTS "Published website content is public" ON public.website_content;
CREATE POLICY "Published website content is public"
ON public.website_content FOR SELECT TO anon, authenticated
USING (is_published OR public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can insert website content" ON public.website_content;
CREATE POLICY "Owner can insert website content"
ON public.website_content FOR INSERT TO authenticated
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update website content" ON public.website_content;
CREATE POLICY "Owner can update website content"
ON public.website_content FOR UPDATE TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete website content" ON public.website_content;
CREATE POLICY "Owner can delete website content"
ON public.website_content FOR DELETE TO authenticated
USING (public.is_current_user_owner());

CREATE TABLE IF NOT EXISTS public.website_content_drafts (
  content_key text PRIMARY KEY REFERENCES public.website_content(content_key) ON DELETE CASCADE,
  draft_value text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.website_content_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.website_content_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.website_content_drafts TO authenticated;
GRANT ALL ON public.website_content_drafts TO service_role;
DROP POLICY IF EXISTS "Owner can manage website content drafts" ON public.website_content_drafts;
DROP POLICY IF EXISTS "Owner can manage website content drafts" ON public.website_content_drafts;
CREATE POLICY "Owner can manage website content drafts"
ON public.website_content_drafts FOR ALL TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());

INSERT INTO public.website_content
  (content_key, section, label, published_value, is_published)
VALUES
  ('school_name', 'School information', 'School name', 'Holy Faith School', true),
  ('school_description', 'School information', 'School description', 'Quality education from Nursery to Class VIII in Madli, Champawat, Uttarakhand.', true),
  ('home_heading', 'Homepage', 'Main heading', 'Nurturing young minds in the heart of Champawat.', true),
  ('home_intro', 'Homepage', 'Introduction', 'Holy Faith School invites applications for Nursery to Class VIII. Since 2018, we have been committed to quality education in a disciplined, warm and joyful environment — right here in the hills of Uttarakhand.', true),
  ('about_history', 'About Us', 'School history', 'Our school was established in 2018 by Mrs. Jyoti Pandey with the vision of providing quality education and shaping responsible citizens. It began with only 20 students and 5 teachers in a modest building.', true),
  ('school_mission', 'About Us', 'School mission', 'To provide an education that strengthens academic ability, builds strong moral character, and nurtures curiosity, creativity and confidence.', true),
  ('principal_message', 'About Us', 'Principal message', 'Welcome to Holy Faith School. We are committed to nurturing every child through learning, care and strong values.', true),
  ('academic_description', 'Academics', 'Academic information', 'Our curriculum balances strong fundamentals with curiosity, creativity and character — preparing every child for the years ahead.', true),
  ('classes_offered', 'Academics', 'Classes offered', 'Nursery, LKG, UKG, Class I, Class II, Class III, Class IV, Class V, Class VI, Class VII, Class VIII', true),
  ('infrastructure_description', 'Infrastructure', 'Infrastructure description', 'Our campus includes classrooms, a science laboratory, library and playground to support well-rounded learning.', true),
  ('activities_description', 'Activities', 'Activities and events', 'Cultural events, literary programmes, sports and creative arts are an integral part of school life.', true),
  ('admissions_process', 'Admissions', 'Admissions information', 'Contact the school to learn about available classes, requirements and the admissions process.', true),
  ('admissions_notice', 'Admissions', 'Admission information', 'Admissions are open. Contact the school to learn more about the application process.', true),
  ('contact_phone', 'Contact information', 'Phone number', '+91 85340 17345', true),
  ('contact_email', 'Contact information', 'Email address', 'schoolholyfaith686@gmail.com', true),
  ('school_address', 'Contact information', 'School address', 'Madli, Champawat, Uttarakhand, India', true),
  ('social_links', 'Contact information', 'Social media links', '', true)
ON CONFLICT (content_key) DO NOTHING;

INSERT INTO public.website_content_drafts (content_key, draft_value)
SELECT content_key, published_value
FROM public.website_content
ON CONFLICT (content_key) DO NOTHING;

ALTER TABLE public.notices
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.notices ALTER COLUMN is_published SET DEFAULT false;

CREATE TABLE IF NOT EXISTS public.notice_drafts (
  notice_id uuid PRIMARY KEY REFERENCES public.notices(id) ON DELETE CASCADE,
  title text NOT NULL,
  detail text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.notice_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.notice_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notice_drafts TO authenticated;
GRANT ALL ON public.notice_drafts TO service_role;
DROP POLICY IF EXISTS "Owner can manage notice drafts" ON public.notice_drafts;
DROP POLICY IF EXISTS "Owner can manage notice drafts" ON public.notice_drafts;
CREATE POLICY "Owner can manage notice drafts"
ON public.notice_drafts FOR ALL TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
INSERT INTO public.notice_drafts (notice_id, title, detail)
SELECT id, title, detail FROM public.notices
ON CONFLICT (notice_id) DO NOTHING;

ALTER TABLE public.gallery_photos
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'School gallery',
  ADD COLUMN IF NOT EXISTS event_date date,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS album_id uuid;
ALTER TABLE public.gallery_photos ALTER COLUMN is_published SET DEFAULT false;

CREATE TABLE IF NOT EXISTS public.gallery_albums (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date date,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gallery_photos
  DROP CONSTRAINT IF EXISTS gallery_photos_album_id_fkey;
ALTER TABLE public.gallery_photos
  ADD CONSTRAINT gallery_photos_album_id_fkey
  FOREIGN KEY (album_id) REFERENCES public.gallery_albums(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.gallery_album_drafts (
  album_id uuid PRIMARY KEY REFERENCES public.gallery_albums(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gallery_album_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gallery_album_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_album_drafts TO authenticated;
GRANT ALL ON public.gallery_album_drafts TO service_role;
DROP POLICY IF EXISTS "Owner can manage album drafts" ON public.gallery_album_drafts;
DROP POLICY IF EXISTS "Owner can manage album drafts" ON public.gallery_album_drafts;
CREATE POLICY "Owner can manage album drafts"
ON public.gallery_album_drafts FOR ALL TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());

CREATE TABLE IF NOT EXISTS public.gallery_photo_drafts (
  photo_id uuid PRIMARY KEY REFERENCES public.gallery_photos(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  storage_path text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.gallery_photo_drafts
  ADD COLUMN IF NOT EXISTS storage_path text;
ALTER TABLE public.gallery_photo_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.gallery_photo_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.gallery_photo_drafts TO authenticated;
GRANT ALL ON public.gallery_photo_drafts TO service_role;
DROP POLICY IF EXISTS "Owner can manage photo drafts" ON public.gallery_photo_drafts;
DROP POLICY IF EXISTS "Owner can manage photo drafts" ON public.gallery_photo_drafts;
CREATE POLICY "Owner can manage photo drafts"
ON public.gallery_photo_drafts FOR ALL TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());

INSERT INTO public.gallery_album_drafts (album_id, title, description, event_date)
SELECT id, title, description, event_date FROM public.gallery_albums
ON CONFLICT (album_id) DO NOTHING;
INSERT INTO public.gallery_photo_drafts (photo_id, title, description)
SELECT id, title, description FROM public.gallery_photos
ON CONFLICT (photo_id) DO NOTHING;

UPDATE public.gallery_photos AS photos
SET storage_path = images.storage_path
FROM public.site_images AS images
WHERE photos.storage_path IS NULL
  AND photos.url = images.image_url
  AND images.storage_path IS NOT NULL;

ALTER TABLE public.site_images
  ADD COLUMN IF NOT EXISTS title text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS description text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS section text NOT NULL DEFAULT 'Website',
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.site_images ALTER COLUMN is_published SET DEFAULT false;

CREATE TABLE IF NOT EXISTS public.site_image_drafts (
  slot_key text PRIMARY KEY,
  title text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  section text NOT NULL DEFAULT 'Website',
  file_name text,
  storage_path text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_image_drafts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.site_image_drafts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.site_image_drafts TO authenticated;
GRANT ALL ON public.site_image_drafts TO service_role;
DROP POLICY IF EXISTS "Owner can manage site image drafts" ON public.site_image_drafts;
DROP POLICY IF EXISTS "Owner can manage site image drafts" ON public.site_image_drafts;
CREATE POLICY "Owner can manage site image drafts"
ON public.site_image_drafts FOR ALL TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());

ALTER TABLE public.gallery_albums ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.gallery_albums TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.gallery_albums TO authenticated;
GRANT ALL ON public.gallery_albums TO service_role;
DROP POLICY IF EXISTS "Published albums are public" ON public.gallery_albums;
DROP POLICY IF EXISTS "Owner can insert albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Owner can update albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Owner can delete albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Published albums are public" ON public.gallery_albums;
CREATE POLICY "Published albums are public"
ON public.gallery_albums FOR SELECT TO anon, authenticated
USING (is_published OR public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can insert albums" ON public.gallery_albums;
CREATE POLICY "Owner can insert albums"
ON public.gallery_albums FOR INSERT TO authenticated
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update albums" ON public.gallery_albums;
CREATE POLICY "Owner can update albums"
ON public.gallery_albums FOR UPDATE TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete albums" ON public.gallery_albums;
CREATE POLICY "Owner can delete albums"
ON public.gallery_albums FOR DELETE TO authenticated
USING (public.is_current_user_owner());

DROP POLICY IF EXISTS "Anyone can view notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can insert notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can update notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can delete notices" ON public.notices;
DROP POLICY IF EXISTS "Published notices are public" ON public.notices;
DROP POLICY IF EXISTS "Owner can insert notices" ON public.notices;
DROP POLICY IF EXISTS "Owner can update notices" ON public.notices;
DROP POLICY IF EXISTS "Owner can delete notices" ON public.notices;
DROP POLICY IF EXISTS "Published notices are public" ON public.notices;
CREATE POLICY "Published notices are public"
ON public.notices FOR SELECT TO anon, authenticated
USING (is_published OR public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can insert notices" ON public.notices;
CREATE POLICY "Owner can insert notices"
ON public.notices FOR INSERT TO authenticated
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update notices" ON public.notices;
CREATE POLICY "Owner can update notices"
ON public.notices FOR UPDATE TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete notices" ON public.notices;
CREATE POLICY "Owner can delete notices"
ON public.notices FOR DELETE TO authenticated
USING (public.is_current_user_owner());

DROP POLICY IF EXISTS "Anyone can view gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can insert gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can update gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can delete gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Published gallery photos are public" ON public.gallery_photos;
DROP POLICY IF EXISTS "Owner can insert gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Owner can update gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Owner can delete gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Published gallery photos are public" ON public.gallery_photos;
CREATE POLICY "Published gallery photos are public"
ON public.gallery_photos FOR SELECT TO anon, authenticated
USING (
  public.is_current_user_owner()
  OR (
    is_published
    AND (
      album_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.gallery_albums AS albums
        WHERE albums.id = gallery_photos.album_id
          AND albums.is_published
      )
    )
  )
);
DROP POLICY IF EXISTS "Owner can insert gallery photos" ON public.gallery_photos;
CREATE POLICY "Owner can insert gallery photos"
ON public.gallery_photos FOR INSERT TO authenticated
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update gallery photos" ON public.gallery_photos;
CREATE POLICY "Owner can update gallery photos"
ON public.gallery_photos FOR UPDATE TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete gallery photos" ON public.gallery_photos;
CREATE POLICY "Owner can delete gallery photos"
ON public.gallery_photos FOR DELETE TO authenticated
USING (public.is_current_user_owner());

ALTER TABLE public.site_images ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.site_images TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.site_images TO authenticated;
GRANT ALL ON public.site_images TO service_role;
DROP POLICY IF EXISTS "Anyone can view site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can insert site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can update site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can delete site images" ON public.site_images;
DROP POLICY IF EXISTS "Published site images are public" ON public.site_images;
DROP POLICY IF EXISTS "Owner can insert site images" ON public.site_images;
DROP POLICY IF EXISTS "Owner can update site images" ON public.site_images;
DROP POLICY IF EXISTS "Owner can delete site images" ON public.site_images;
DROP POLICY IF EXISTS "Published site images are public" ON public.site_images;
CREATE POLICY "Published site images are public"
ON public.site_images FOR SELECT TO anon, authenticated
USING (is_published OR public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can insert site images" ON public.site_images;
CREATE POLICY "Owner can insert site images"
ON public.site_images FOR INSERT TO authenticated
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update site images" ON public.site_images;
CREATE POLICY "Owner can update site images"
ON public.site_images FOR UPDATE TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete site images" ON public.site_images;
CREATE POLICY "Owner can delete site images"
ON public.site_images FOR DELETE TO authenticated
USING (public.is_current_user_owner());

DROP POLICY IF EXISTS "Admins can view enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can update enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can view enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can update enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can delete enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can view enquiries" ON public.admission_enquiries;
CREATE POLICY "Owner can view enquiries"
ON public.admission_enquiries FOR SELECT TO authenticated
USING (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update enquiries" ON public.admission_enquiries;
CREATE POLICY "Owner can update enquiries"
ON public.admission_enquiries FOR UPDATE TO authenticated
USING (public.is_current_user_owner())
WITH CHECK (public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete enquiries" ON public.admission_enquiries;
CREATE POLICY "Owner can delete enquiries"
ON public.admission_enquiries FOR DELETE TO authenticated
USING (public.is_current_user_owner());

DROP POLICY IF EXISTS "Authenticated admins can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Owner can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Owner can view contact messages" ON public.contact_messages;
CREATE POLICY "Owner can view contact messages"
ON public.contact_messages FOR SELECT TO authenticated
USING (public.is_current_user_owner());

DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
REVOKE INSERT, UPDATE, DELETE ON public.user_roles FROM anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-images',
  'site-images',
  true,
  10485760,
  ARRAY['image/avif', 'image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'site-image-drafts',
  'site-image-drafts',
  false,
  10485760,
  ARRAY['image/avif', 'image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view site images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload site images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update site images" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can read site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can upload site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can update site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can delete site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can read site images" ON storage.objects;
CREATE POLICY "Owner can read site images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'site-images' AND public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can upload site images" ON storage.objects;
CREATE POLICY "Owner can upload site images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'site-images' AND public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update site images" ON storage.objects;
CREATE POLICY "Owner can update site images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'site-images' AND public.is_current_user_owner())
WITH CHECK (bucket_id = 'site-images' AND public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete site images" ON storage.objects;
CREATE POLICY "Owner can delete site images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'site-images' AND public.is_current_user_owner());

DROP POLICY IF EXISTS "Owner can read draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can upload draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can update draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can delete draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can read draft site images" ON storage.objects;
CREATE POLICY "Owner can read draft site images"
ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'site-image-drafts' AND public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can upload draft site images" ON storage.objects;
CREATE POLICY "Owner can upload draft site images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'site-image-drafts' AND public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can update draft site images" ON storage.objects;
CREATE POLICY "Owner can update draft site images"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'site-image-drafts' AND public.is_current_user_owner())
WITH CHECK (bucket_id = 'site-image-drafts' AND public.is_current_user_owner());
DROP POLICY IF EXISTS "Owner can delete draft site images" ON storage.objects;
CREATE POLICY "Owner can delete draft site images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'site-image-drafts' AND public.is_current_user_owner());

-- 20261221182300_remove_first_user_admin_trigger.sql

DROP TRIGGER IF EXISTS on_auth_user_created_grant_admin ON auth.users;
DROP FUNCTION IF EXISTS public.grant_first_user_admin();

-- 20261221190000_database_content_cms.sql

ALTER TABLE public.notices
  ADD COLUMN IF NOT EXISTS body text,
  ADD COLUMN IF NOT EXISTS published_at timestamptz;

UPDATE public.notices
SET body = COALESCE(body, detail, ''),
    published_at = COALESCE(published_at, created_at, now());

ALTER TABLE public.notices
  ALTER COLUMN body SET DEFAULT '',
  ALTER COLUMN body SET NOT NULL,
  ALTER COLUMN detail SET DEFAULT '',
  ALTER COLUMN published_at SET DEFAULT now(),
  ALTER COLUMN published_at SET NOT NULL,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.gallery_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  image_path text NOT NULL,
  caption text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'General',
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  designation text NOT NULL,
  qualification text NOT NULL DEFAULT '',
  photo_path text,
  sort_order integer NOT NULL DEFAULT 0,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  event_date date NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admission_enquiries
  ADD COLUMN IF NOT EXISTS internal_notes text NOT NULL DEFAULT '';

ALTER TABLE public.contact_messages
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new',
  ADD COLUMN IF NOT EXISTS internal_notes text NOT NULL DEFAULT '';

ALTER TABLE public.contact_messages
  DROP CONSTRAINT IF EXISTS contact_messages_name_length,
  DROP CONSTRAINT IF EXISTS contact_messages_email_length,
  DROP CONSTRAINT IF EXISTS contact_messages_phone_length,
  DROP CONSTRAINT IF EXISTS contact_messages_message_length;

ALTER TABLE public.contact_messages
  ADD CONSTRAINT contact_messages_name_length
    CHECK (char_length(btrim(name)) BETWEEN 2 AND 80) NOT VALID,
  ADD CONSTRAINT contact_messages_email_length
    CHECK (char_length(btrim(email)) BETWEEN 3 AND 120) NOT VALID,
  ADD CONSTRAINT contact_messages_phone_length
    CHECK (char_length(btrim(phone)) BETWEEN 7 AND 15) NOT VALID,
  ADD CONSTRAINT contact_messages_message_length
    CHECK (message IS NULL OR char_length(message) <= 1000) NOT VALID;

ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admission_enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.notices, public.gallery_images, public.staff, public.events TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.notices, public.gallery_images, public.staff, public.events TO authenticated;
GRANT SELECT, UPDATE, DELETE ON public.admission_enquiries TO authenticated;
GRANT INSERT ON public.admission_enquiries TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON public.contact_messages TO authenticated;
GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT ALL ON public.notices, public.gallery_images, public.staff, public.events,
  public.admission_enquiries, public.contact_messages TO service_role;

DROP POLICY IF EXISTS "Anyone can view notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can insert notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can update notices" ON public.notices;
DROP POLICY IF EXISTS "Admins can delete notices" ON public.notices;
DROP POLICY IF EXISTS "Owner can insert notices" ON public.notices;
DROP POLICY IF EXISTS "Owner can update notices" ON public.notices;
DROP POLICY IF EXISTS "Owner can delete notices" ON public.notices;
DROP POLICY IF EXISTS "Public can view published notices" ON public.notices;
CREATE POLICY "Public can view published notices"
  ON public.notices FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert notices" ON public.notices;
CREATE POLICY "Admins can insert notices"
  ON public.notices FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update notices" ON public.notices;
CREATE POLICY "Admins can update notices"
  ON public.notices FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete notices" ON public.notices;
CREATE POLICY "Admins can delete notices"
  ON public.notices FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can view gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Public can view published gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Admins can insert gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Admins can update gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Admins can delete gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Public can view published gallery images" ON public.gallery_images;
CREATE POLICY "Public can view published gallery images"
  ON public.gallery_images FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert gallery images" ON public.gallery_images;
CREATE POLICY "Admins can insert gallery images"
  ON public.gallery_images FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update gallery images" ON public.gallery_images;
CREATE POLICY "Admins can update gallery images"
  ON public.gallery_images FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete gallery images" ON public.gallery_images;
CREATE POLICY "Admins can delete gallery images"
  ON public.gallery_images FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Public can view published staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can insert staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can update staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can delete staff" ON public.staff;
DROP POLICY IF EXISTS "Public can view published staff" ON public.staff;
CREATE POLICY "Public can view published staff"
  ON public.staff FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert staff" ON public.staff;
CREATE POLICY "Admins can insert staff"
  ON public.staff FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update staff" ON public.staff;
CREATE POLICY "Admins can update staff"
  ON public.staff FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete staff" ON public.staff;
CREATE POLICY "Admins can delete staff"
  ON public.staff FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Public can view published events" ON public.events;
DROP POLICY IF EXISTS "Admins can insert events" ON public.events;
DROP POLICY IF EXISTS "Admins can update events" ON public.events;
DROP POLICY IF EXISTS "Admins can delete events" ON public.events;
DROP POLICY IF EXISTS "Public can view published events" ON public.events;
CREATE POLICY "Public can view published events"
  ON public.events FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert events" ON public.events;
CREATE POLICY "Admins can insert events"
  ON public.events FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update events" ON public.events;
CREATE POLICY "Admins can update events"
  ON public.events FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete events" ON public.events;
CREATE POLICY "Admins can delete events"
  ON public.events FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can update enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can view enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can update enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can delete enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can view enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can view enquiries"
  ON public.admission_enquiries FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can update enquiries"
  ON public.admission_enquiries FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can delete enquiries"
  ON public.admission_enquiries FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
DROP POLICY IF EXISTS "Authenticated admins can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Owner can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can insert contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can update contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can delete contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
CREATE POLICY "Anyone can submit a contact message"
  ON public.contact_messages FOR INSERT TO anon, authenticated
  WITH CHECK (true);
DROP POLICY IF EXISTS "Admins can view contact messages" ON public.contact_messages;
CREATE POLICY "Admins can view contact messages"
  ON public.contact_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can insert contact messages" ON public.contact_messages;
CREATE POLICY "Admins can insert contact messages"
  ON public.contact_messages FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update contact messages" ON public.contact_messages;
CREATE POLICY "Admins can update contact messages"
  ON public.contact_messages FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete contact messages" ON public.contact_messages;
CREATE POLICY "Admins can delete contact messages"
  ON public.contact_messages FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can insert website content" ON public.website_content;
DROP POLICY IF EXISTS "Owner can update website content" ON public.website_content;
DROP POLICY IF EXISTS "Owner can delete website content" ON public.website_content;
DROP POLICY IF EXISTS "Admins can insert website content" ON public.website_content;
DROP POLICY IF EXISTS "Admins can update website content" ON public.website_content;
DROP POLICY IF EXISTS "Admins can delete website content" ON public.website_content;
DROP POLICY IF EXISTS "Published website content is public" ON public.website_content;
DROP POLICY IF EXISTS "Published website content is public" ON public.website_content;
CREATE POLICY "Published website content is public"
  ON public.website_content FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert website content" ON public.website_content;
CREATE POLICY "Admins can insert website content"
  ON public.website_content FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update website content" ON public.website_content;
CREATE POLICY "Admins can update website content"
  ON public.website_content FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete website content" ON public.website_content;
CREATE POLICY "Admins can delete website content"
  ON public.website_content FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can manage website content drafts" ON public.website_content_drafts;
DROP POLICY IF EXISTS "Admins can manage website content drafts" ON public.website_content_drafts;
DROP POLICY IF EXISTS "Admins can manage website content drafts" ON public.website_content_drafts;
CREATE POLICY "Admins can manage website content drafts"
  ON public.website_content_drafts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage notice drafts" ON public.notice_drafts;
DROP POLICY IF EXISTS "Admins can manage notice drafts" ON public.notice_drafts;
DROP POLICY IF EXISTS "Admins can manage notice drafts" ON public.notice_drafts;
CREATE POLICY "Admins can manage notice drafts"
  ON public.notice_drafts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can insert albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Owner can update albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Owner can delete albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Published albums are public" ON public.gallery_albums;
DROP POLICY IF EXISTS "Admins can insert albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Admins can update albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Admins can delete albums" ON public.gallery_albums;
DROP POLICY IF EXISTS "Published albums are public" ON public.gallery_albums;
CREATE POLICY "Published albums are public"
  ON public.gallery_albums FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert albums" ON public.gallery_albums;
CREATE POLICY "Admins can insert albums"
  ON public.gallery_albums FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update albums" ON public.gallery_albums;
CREATE POLICY "Admins can update albums"
  ON public.gallery_albums FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete albums" ON public.gallery_albums;
CREATE POLICY "Admins can delete albums"
  ON public.gallery_albums FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage album drafts" ON public.gallery_album_drafts;
DROP POLICY IF EXISTS "Admins can manage album drafts" ON public.gallery_album_drafts;
DROP POLICY IF EXISTS "Admins can manage album drafts" ON public.gallery_album_drafts;
CREATE POLICY "Admins can manage album drafts"
  ON public.gallery_album_drafts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can insert gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Owner can update gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Owner can delete gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Published gallery photos are public" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can insert gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can update gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Admins can delete gallery photos" ON public.gallery_photos;
DROP POLICY IF EXISTS "Published gallery photos are public" ON public.gallery_photos;
CREATE POLICY "Published gallery photos are public"
  ON public.gallery_photos FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins can insert gallery photos"
  ON public.gallery_photos FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins can update gallery photos"
  ON public.gallery_photos FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete gallery photos" ON public.gallery_photos;
CREATE POLICY "Admins can delete gallery photos"
  ON public.gallery_photos FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage photo drafts" ON public.gallery_photo_drafts;
DROP POLICY IF EXISTS "Admins can manage photo drafts" ON public.gallery_photo_drafts;
DROP POLICY IF EXISTS "Admins can manage photo drafts" ON public.gallery_photo_drafts;
CREATE POLICY "Admins can manage photo drafts"
  ON public.gallery_photo_drafts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can insert site images" ON public.site_images;
DROP POLICY IF EXISTS "Owner can update site images" ON public.site_images;
DROP POLICY IF EXISTS "Owner can delete site images" ON public.site_images;
DROP POLICY IF EXISTS "Published site images are public" ON public.site_images;
DROP POLICY IF EXISTS "Admins can insert site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can update site images" ON public.site_images;
DROP POLICY IF EXISTS "Admins can delete site images" ON public.site_images;
DROP POLICY IF EXISTS "Published site images are public" ON public.site_images;
CREATE POLICY "Published site images are public"
  ON public.site_images FOR SELECT TO anon, authenticated
  USING (is_published = true);
DROP POLICY IF EXISTS "Admins can insert site images" ON public.site_images;
CREATE POLICY "Admins can insert site images"
  ON public.site_images FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update site images" ON public.site_images;
CREATE POLICY "Admins can update site images"
  ON public.site_images FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete site images" ON public.site_images;
CREATE POLICY "Admins can delete site images"
  ON public.site_images FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage site image drafts" ON public.site_image_drafts;
DROP POLICY IF EXISTS "Admins can manage site image drafts" ON public.site_image_drafts;
DROP POLICY IF EXISTS "Admins can manage site image drafts" ON public.site_image_drafts;
CREATE POLICY "Admins can manage site image drafts"
  ON public.site_image_drafts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can read site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can upload site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can update site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can delete site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can read draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can upload draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can update draft site images" ON storage.objects;
DROP POLICY IF EXISTS "Owner can delete draft site images" ON storage.objects;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'school-media',
  'school-media',
  true,
  10485760,
  ARRAY['image/avif', 'image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view school media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can upload school media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update school media" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete school media" ON storage.objects;
DROP POLICY IF EXISTS "Public can view school media" ON storage.objects;
CREATE POLICY "Public can view school media"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'school-media');
DROP POLICY IF EXISTS "Admins can upload school media" ON storage.objects;
CREATE POLICY "Admins can upload school media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can update school media" ON storage.objects;
CREATE POLICY "Admins can update school media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins can delete school media" ON storage.objects;
CREATE POLICY "Admins can delete school media"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'));
COMMIT;
