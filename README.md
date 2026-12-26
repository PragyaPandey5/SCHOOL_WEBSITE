# Holy Faith School Website

Production website for Holy Faith School, Madli, Champawat, Uttarakhand. It uses TanStack Start, React, TypeScript, Tailwind CSS, Supabase, and the Cloudflare Nitro preset.

## Run locally on Windows

1. Open PowerShell in the project folder and install dependencies with `npm install`.
2. Copy `.env.example` to `.env` if you do not already have a local `.env`, then fill in the required public Supabase URL/key. Keep service-role and API secrets out of all `VITE_` variables and out of Git.
3. Start the development server with `npm run dev`.
4. Open **http://localhost:3000/** in your browser. The public pages still render with static/empty fallbacks when Supabase is not configured or its content tables are unavailable; form submissions require the deployed Supabase Edge Functions.
5. Run checks with `npm run test`, `npm run lint`, and `npm run build`.

### Environment variables

| Variable                        | Used by                              | Purpose                                                                      |
| ------------------------------- | ------------------------------------ | ---------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Browser                              | Supabase project URL                                                         |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser                              | Public Supabase publishable key                                              |
| `VITE_SUPABASE_ANON_KEY`        | Browser                              | Legacy fallback if the publishable key is not available                      |
| `VITE_SUPABASE_PROJECT_ID`      | Browser/build                        | Supabase project reference ID                                                |
| `SUPABASE_URL`                  | Server and Edge Functions            | Supabase project URL                                                         |
| `SUPABASE_PUBLISHABLE_KEY`      | Cloudflare server                    | Public key used to validate Supabase sessions                                |
| `SUPABASE_PROJECT_ID`           | Server and Edge Functions            | Supabase project reference ID                                                |
| `SUPABASE_SERVICE_ROLE_KEY`     | Cloudflare server and Edge Functions | Server-only key for privileged database inserts; never expose or commit it   |
| `VITE_SITE_URL`                 | Build                                | Public canonical site origin, for example `https://your-school-domain.in`    |
| `VITE_GA_ID`                    | Browser                              | Optional Google Analytics measurement ID; analytics is not loaded when unset |
| `VITE_TURNSTILE_SITE_KEY`       | Browser                              | Public Cloudflare Turnstile site key                                         |
| `TURNSTILE_SECRET_KEY`          | Edge Functions                       | Private Turnstile verification secret                                        |
| `RESEND_API_KEY`                | Edge Functions                       | Private Resend API key                                                       |
| `RESEND_FROM_EMAIL`             | Edge Functions                       | Verified Resend sender address                                               |

The complete variable-name list is in `.env.example`. The checked-in `robots.txt` contains `https://{{DOMAIN}}/sitemap.xml`; replace the domain placeholder before launch and set the same origin in `VITE_SITE_URL`.

## First-time database setup

1. For project `pobezxdjtgoqpxfxodsj`, open **SQL Editor** in that Supabase project, paste the complete contents of [`supabase/all-migrations-for-sql-editor.sql`](./supabase/all-migrations-for-sql-editor.sql), and run it. It applies the migrations in order and may be re-run safely. Do not apply [`supabase/final-step-revoke-anon.sql`](./supabase/final-step-revoke-anon.sql) yet.
2. In **Authentication → Users**, create the first staff account. Disable public sign-ups in **Authentication → Settings**; `supabase/config.toml` only controls local Supabase CLI use.
3. Copy the staff user's UUID and grant admin access in SQL Editor:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   VALUES ('REPLACE-WITH-AUTH-USER-UUID', 'admin');
   ```
   Admins are assigned manually; no trigger promotes the first account. The `/auth` page is sign-in only and the dashboard checks the authenticated user's admin role.
4. Configure the Turnstile and Resend secrets, deploy both Edge Functions, and verify form submissions:
   ```sh
   supabase secrets set TURNSTILE_SECRET_KEY=YOUR_TURNSTILE_SECRET RESEND_API_KEY=YOUR_RESEND_API_KEY RESEND_FROM_EMAIL=YOUR_VERIFIED_SENDER
   supabase functions deploy submit-enquiry
   supabase functions deploy submit-contact
   ```
   Set values securely in your terminal or the Supabase Dashboard; never commit them. Supabase supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.
5. Only after both functions are deployed and tested, paste and run [`supabase/final-step-revoke-anon.sql`](./supabase/final-step-revoke-anon.sql) in SQL Editor. This is intentionally outside `supabase/migrations` so `supabase db push` cannot revoke direct inserts before the functions are ready.

The functions validate submissions, verify Turnstile server-side, insert with the service role, and email `schoolholyfaith686@gmail.com`. If the functions are not deployed, the forms show a clear message and do not crash. If you use the SQL Editor bundle, do not separately apply the same migration files with `supabase db push` unless you first reconcile the Supabase migration history.

## Cloudflare deployment

1. Configure the production build variables in Cloudflare Workers: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SITE_URL`, and `VITE_TURNSTILE_SITE_KEY`. Add `VITE_GA_ID` only if analytics is wanted.
2. Add server-side runtime variables/secrets: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`. Keep the service-role key secret and server-only.
3. Connect the repository to Cloudflare Workers/Pages with the Nitro Cloudflare preset from `vite.config.ts`. Build with `bun run build` (or `npm run build`) and deploy the generated output using the project's configured Cloudflare workflow. For a CLI deployment, use `npx nitro deploy --prebuilt` after the production build.
4. Add the custom domain in Cloudflare, configure DNS/TLS, set `VITE_SITE_URL` to the canonical HTTPS origin, update the `Sitemap:` line in `public/robots.txt`, and submit `/sitemap.xml` in Google Search Console.
5. Replace the map embed token, fill the remaining school-information placeholders, and replace the neutral SVG image placeholders with approved school photographs before publishing.

## Content and privacy

The admin dashboard manages enquiries, contact messages, notices, gallery images, faculty, and events. Public CMS content is shown only when published. Review the privacy policy and obtain parent/guardian consent before publishing identifiable images of children.

Placeholder image dimensions, file names, and consent guidance are documented in [public/images/README.md](./public/images/README.md) and [public/images/gallery/README.md](./public/images/gallery/README.md).
