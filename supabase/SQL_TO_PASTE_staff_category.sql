ALTER TABLE public.staff
  ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'staff';

UPDATE public.staff
SET category = 'staff'
WHERE category IS NULL OR btrim(category) = '';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'staff_category_check'
      AND conrelid = 'public.staff'::regclass
  ) THEN
    ALTER TABLE public.staff
      ADD CONSTRAINT staff_category_check
      CHECK (category IN ('manager', 'principal', 'staff'));
  END IF;
END $$;
