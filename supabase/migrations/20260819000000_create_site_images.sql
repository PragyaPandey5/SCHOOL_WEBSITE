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
