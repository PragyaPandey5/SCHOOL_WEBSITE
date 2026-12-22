-- Combined Phase 1 security migration for Supabase SQL Editor`r`n-- Run after base schema/migrations.`r`n
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'editor';


CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  table_name text NOT NULL,
  record_id text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.audit_log FROM anon;
GRANT SELECT ON public.audit_log TO authenticated;

CREATE OR REPLACE FUNCTION public.write_audit_log()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  changed jsonb;
  record_id text;
BEGIN
  changed := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  record_id := COALESCE(
    changed->>'id',
    changed->>'slot_key',
    changed->>'content_key',
    changed->>'user_id'
  );

  INSERT INTO public.audit_log (user_id, action, table_name, record_id)
  VALUES (
    auth.uid(),
    CASE TG_OP WHEN 'INSERT' THEN 'create' WHEN 'UPDATE' THEN 'update' ELSE 'delete' END,
    TG_TABLE_NAME,
    record_id
  );
  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

REVOKE ALL ON FUNCTION public.write_audit_log() FROM PUBLIC, anon;

DO $$
DECLARE
  table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'admission_enquiries','contact_messages','notices','gallery_albums','gallery_photos',
    'gallery_images','staff','events','site_images','website_content','downloads','site_settings'
  ]
  LOOP
    IF to_regclass('public.' || table_name) IS NOT NULL THEN
      EXECUTE format('DROP TRIGGER IF EXISTS audit_%I ON public.%I', table_name, table_name);
      EXECUTE format(
        'CREATE TRIGGER audit_%I AFTER INSERT OR UPDATE OR DELETE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.write_audit_log()',
        table_name, table_name
      );
    END IF;
  END LOOP;
END;
$$;

DROP POLICY IF EXISTS "Admins and editors can read audit log" ON public.audit_log;
CREATE POLICY "Admins and editors can read audit log"
ON public.audit_log FOR SELECT TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR public.has_role(auth.uid(), 'editor')
);

-- Editor access is limited to notices, gallery, events and faculty.
DROP POLICY IF EXISTS "Editors can manage notices" ON public.notices;
CREATE POLICY "Editors can manage notices"
ON public.notices FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Editors can manage gallery" ON public.gallery_albums;
CREATE POLICY "Editors can manage gallery"
ON public.gallery_albums FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Editors can manage gallery photos" ON public.gallery_photos;
CREATE POLICY "Editors can manage gallery photos"
ON public.gallery_photos FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Editors can manage legacy gallery" ON public.gallery_images;
CREATE POLICY "Editors can manage legacy gallery"
ON public.gallery_images FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Editors can manage staff" ON public.staff;
CREATE POLICY "Editors can manage staff"
ON public.staff FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Editors can manage events" ON public.events;
CREATE POLICY "Editors can manage events"
ON public.events FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'editor') OR public.has_role(auth.uid(), 'admin'));
