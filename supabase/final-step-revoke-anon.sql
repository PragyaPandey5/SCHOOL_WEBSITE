-- LAST STEP: deploy submit-enquiry and submit-contact before running this file.
-- Do not apply until both Edge Functions are deployed and tested.
BEGIN;

REVOKE INSERT ON public.admission_enquiries FROM anon;
REVOKE INSERT ON public.contact_messages FROM anon;

COMMIT;
