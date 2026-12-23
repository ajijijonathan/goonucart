# goonucart — Campus Marketplace

**Trade runs both ways on campus.** goonucart is a mobile-first, student-focused marketplace launching at **University of Jos (UNIJOS)** with a multi-campus PostgreSQL schema ready to expand to additional Nigerian universities with zero code changes.

- **Sellers** post listings in under 60 seconds with browser-compressed photos (up to 5 photos), ₦ pricing, negotiable flags, 30-day auto-expiry + one-tap renew, and public seller shops (`/s/[username]`).
- **Buyers** post **Goonu Requests** ("I need X, budget ₦Y, by this date") so sellers respond with competing offers (linked to an existing listing or a new photo) and sellers following categories receive real-time alerts.
- **Graduating / relocating students** sell sets together as **Move-out Bundles** with discounted bundle prices vs per-item prices.
- **Safety & trust:** Auth-gated WhatsApp contacts (`profile_contacts` isolated by RLS), Student ID verification with **immediate post-review ID image deletion**, buyer-only **4-digit handover deal codes** unlocking one-per-side verified ratings, prohibited-item blocking, rate limiting, and an **NDPA 2023** Privacy Policy + self-service account deletion.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript strict, Node.js runtime on Vercel Fluid Compute)
- **UI & Styling:** Tailwind CSS v4, shadcn/ui (Radix primitives), `next-themes` (Light & Dark mode, WCAG AA contrast), `lucide-react`, `sonner`
- **Backend & Data:** Supabase (PostgreSQL 17, Auth, Storage, Realtime, strict Row Level Security on every table)
- **Validation:** Zod on every Server Action and Route Handler
- **Share Cards & SEO:** `next/og` dynamic `1200×630` Open Graph images + downloadable `1080×1920` (9:16) WhatsApp Status cards, short links (`/l/`, `/r/`, `/b/`), `sitemap.ts`, `robots.ts`
- **PWA:** Web App Manifest (`src/app/manifest.ts`), offline service worker (`public/sw.js`), `/offline` page, and install banner
- **Testing:** Vitest (unit + live Supabase RLS tests) and Playwright (E2E at `360px` & `1280px`)

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and fill in your Supabase keys
cp .env.example .env.local

# 3. Start dev server
npm run dev
```

### Environment Variables (`.env.example`)

| Variable | Target | Description |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Prod / Dev | Canonical origin (`https://[YOUR_DOMAIN]` in prod; Preview auto-uses `VERCEL_URL`). |
| `NEXT_PUBLIC_SUPABASE_URL` | All | Supabase project API URL. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | All | Supabase publishable key (`sb_publishable_...`). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Optional; required for `/api/cron/expire` scheduled 30-day expiry cleanup. |
| `CRON_SECRET` | Server-only | Bearer token protecting `/api/cron/expire`. |
| `DEAL_CODE_SECRET` | Server-only | Random 32+ char pepper for deal-code helpers. |

---

## Scripts & Testing

```bash
npm run typecheck   # TypeScript strict check
npm run lint        # ESLint (Next.js core-web-vitals + TypeScript)
npm run test:unit   # Vitest unit tests (validators, deal-code crypto, prohibited filter, bundles)
npm run test:rls    # Live Supabase RLS security tests against configured project
npm run test:e2e    # Playwright E2E tests (360px mobile + 1280px desktop)
npm run build       # Production Next.js build
```

---

## Database Migrations & Seed Data

All SQL migrations live in `supabase/migrations/` and seed data in `supabase/seed.sql` (University of Jos + 11 campus areas + 8 categories).

### Applying Migrations to Production

Using the Supabase CLI (recommended for CI/CD):

```bash
npx supabase login
npx supabase link --project-ref <YOUR_PROD_PROJECT_REF>
npx supabase db push
```

Then seed the launch campus and categories (idempotent):

```bash
npx supabase db execute --file supabase/seed.sql
```

### Promoting Your First Admin Account

After signing up with your own email and completing onboarding, promote your user to `admin` once via the Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin', is_verified = true
where username = 'your_username';
```

### Removing Demo Content Before Launch

Any demo listings/requests/bundles are tagged with `is_demo = true`. Remove them in one click inside **`/admin/listings`** ("Remove All Demo Content") or via SQL:

```sql
delete from public.listings where is_demo = true;
delete from public.requests where is_demo = true;
delete from public.bundles where is_demo = true;
```

---

## Connecting Your Custom Domain (`[YOUR_DOMAIN]`) on Vercel

1. **Add Domain in Vercel:**
   - Open your Vercel project **goonucart** → **Settings → Domains** → Add `[YOUR_DOMAIN]` and `www.[YOUR_DOMAIN]` (redirect `www` → apex or vice versa).
2. **Configure DNS Records at Your Registrar:**
   - **Apex domain (`[YOUR_DOMAIN]`):**
     - Type: `A` | Name: `@` | Value: `76.76.21.21` (or the exact IP shown in Vercel's Domains panel)
   - **`www` subdomain (`www.[YOUR_DOMAIN]`):**
     - Type: `CNAME` | Name: `www` | Value: `cname.vercel-dns.com`
3. **SSL Certificate:**
   - Vercel automatically provisions and renews Let's Encrypt TLS/SSL certificates once DNS propagates (typically 5–30 minutes). Verify HTTPS padlock and HTTP → HTTPS redirect.
4. **Update Production Environment Variable:**
   - In **Vercel → Settings → Environment Variables**, update `NEXT_PUBLIC_SITE_URL` (**Production** only) to `https://[YOUR_DOMAIN]` and redeploy.

---

## Supabase Auth & Google OAuth Setup

1. Open **Supabase Dashboard → Authentication → URL Configuration**:
   - **Site URL:** `https://[YOUR_DOMAIN]`
   - **Redirect URLs (add all):**
     - `https://[YOUR_DOMAIN]/auth/callback`
     - `https://www.[YOUR_DOMAIN]/auth/callback`
     - `https://goonucart.vercel.app/auth/callback`
     - `https://*-team-preview-urls.vercel.app/auth/callback` (use wildcard `https://*.vercel.app/auth/callback` if testing Preview deployments)
     - `http://localhost:3000/auth/callback`
2. **Enable Google OAuth (optional but recommended for students):**
   - In Google Cloud Console → **APIs & Services → Credentials → Create OAuth 2.0 Client ID (Web Application)**:
     - Authorized redirect URI: `https://<YOUR_SUPABASE_REF>.supabase.co/auth/v1/callback`
   - Paste the Google **Client ID** and **Client Secret** into **Supabase Dashboard → Authentication → Providers → Google** and toggle Enabled.
3. **Add `SUPABASE_SERVICE_ROLE_KEY` for Daily Expiry Schedule:**
   - Copy the **Service Role / Secret Key** from **Supabase Dashboard → Project Settings → API Keys** and add it to **Vercel → Environment Variables** as `SUPABASE_SERVICE_ROLE_KEY` (**Production** & **Preview** encrypted) so the daily `03:00 Africa/Lagos` Vercel Schedule at `/api/cron/expire` can mark 30-day expired listings automatically.

---

## Pre-Launch Checklist

- [ ] **Environment & Domain**
  - [ ] Custom domain `[YOUR_DOMAIN]` DNS propagated and SSL active on Vercel
  - [ ] `NEXT_PUBLIC_SITE_URL` set to `https://[YOUR_DOMAIN]` in Production
  - [ ] Separate Preview and Production env vars verified in Vercel
  - [ ] `SUPABASE_SERVICE_ROLE_KEY` and `CRON_SECRET` set for daily 30-day expiry schedule
- [ ] **Supabase & Auth**
  - [ ] All SQL migrations in `supabase/migrations/` applied to Production
  - [ ] `supabase/seed.sql` applied (UNIJOS + 8 categories verified)
  - [ ] Supabase Auth Site URL & Redirect URLs updated for `[YOUR_DOMAIN]`
  - [ ] Google OAuth enabled and tested end-to-end
  - [ ] At least one team member promoted to `role = 'admin'`
- [ ] **Security & Privacy (NDPA 2023)**
  - [ ] `npm run test:rls` passes against production/staging Supabase
  - [ ] Supabase Security Advisors reviewed (0 `ERROR` findings, 0 `anon` `SECURITY DEFINER` exposures)
  - [ ] Verified that logged-out visitors cannot see WhatsApp numbers in DOM or via PostgREST
  - [ ] Tested Student ID upload → Admin preview → Approve/Reject → confirmed file is permanently deleted from `student-ids` bucket
  - [ ] Tested self-service NDPA account deletion flow on a throwaway account
- [ ] **Product Readiness**
  - [ ] Demo content (`is_demo = true`) removed via `/admin/listings`
  - [ ] Verified mobile (`360px`) & desktop (`1280px`) layouts in Light & Dark mode
  - [ ] Tested WhatsApp Status 9:16 share card download & Open Graph preview on WhatsApp
  - [ ] Verified PWA install prompt & `/offline` screen on an Android phone
