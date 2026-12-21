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
CREATE POLICY "Public can view published notices"
  ON public.notices FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert notices"
  ON public.notices FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update notices"
  ON public.notices FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete notices"
  ON public.notices FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can view gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Public can view published gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Admins can insert gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Admins can update gallery images" ON public.gallery_images;
DROP POLICY IF EXISTS "Admins can delete gallery images" ON public.gallery_images;
CREATE POLICY "Public can view published gallery images"
  ON public.gallery_images FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert gallery images"
  ON public.gallery_images FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update gallery images"
  ON public.gallery_images FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete gallery images"
  ON public.gallery_images FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Public can view published staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can insert staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can update staff" ON public.staff;
DROP POLICY IF EXISTS "Admins can delete staff" ON public.staff;
CREATE POLICY "Public can view published staff"
  ON public.staff FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert staff"
  ON public.staff FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update staff"
  ON public.staff FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete staff"
  ON public.staff FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Public can view published events" ON public.events;
DROP POLICY IF EXISTS "Admins can insert events" ON public.events;
DROP POLICY IF EXISTS "Admins can update events" ON public.events;
DROP POLICY IF EXISTS "Admins can delete events" ON public.events;
CREATE POLICY "Public can view published events"
  ON public.events FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert events"
  ON public.events FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update events"
  ON public.events FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete events"
  ON public.events FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can view enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can update enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Admins can delete enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can view enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can update enquiries" ON public.admission_enquiries;
DROP POLICY IF EXISTS "Owner can delete enquiries" ON public.admission_enquiries;
CREATE POLICY "Admins can view enquiries"
  ON public.admission_enquiries FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update enquiries"
  ON public.admission_enquiries FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete enquiries"
  ON public.admission_enquiries FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
DROP POLICY IF EXISTS "Authenticated admins can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Owner can view contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can insert contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can update contact messages" ON public.contact_messages;
DROP POLICY IF EXISTS "Admins can delete contact messages" ON public.contact_messages;
CREATE POLICY "Anyone can submit a contact message"
  ON public.contact_messages FOR INSERT TO anon, authenticated
  WITH CHECK (true);
CREATE POLICY "Admins can view contact messages"
  ON public.contact_messages FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert contact messages"
  ON public.contact_messages FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update contact messages"
  ON public.contact_messages FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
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
CREATE POLICY "Published website content is public"
  ON public.website_content FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert website content"
  ON public.website_content FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update website content"
  ON public.website_content FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete website content"
  ON public.website_content FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owner can manage website content drafts" ON public.website_content_drafts;
DROP POLICY IF EXISTS "Admins can manage website content drafts" ON public.website_content_drafts;
CREATE POLICY "Admins can manage website content drafts"
  ON public.website_content_drafts FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage notice drafts" ON public.notice_drafts;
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
CREATE POLICY "Published albums are public"
  ON public.gallery_albums FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert albums"
  ON public.gallery_albums FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update albums"
  ON public.gallery_albums FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete albums"
  ON public.gallery_albums FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage album drafts" ON public.gallery_album_drafts;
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
CREATE POLICY "Published gallery photos are public"
  ON public.gallery_photos FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert gallery photos"
  ON public.gallery_photos FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update gallery photos"
  ON public.gallery_photos FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete gallery photos"
  ON public.gallery_photos FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage photo drafts" ON public.gallery_photo_drafts;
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
CREATE POLICY "Published site images are public"
  ON public.site_images FOR SELECT TO anon, authenticated
  USING (is_published = true);
CREATE POLICY "Admins can insert site images"
  ON public.site_images FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update site images"
  ON public.site_images FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete site images"
  ON public.site_images FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Owner can manage site image drafts" ON public.site_image_drafts;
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
CREATE POLICY "Public can view school media"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'school-media');
CREATE POLICY "Admins can upload school media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update school media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete school media"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'school-media' AND public.has_role(auth.uid(), 'admin'));
