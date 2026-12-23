-- ============================================================================
-- goonucart: Campus Marketplace — Core Schema Migration
-- Supports multi-campus expansion with zero code changes (Launch: UNIJOS)
-- ============================================================================

create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;

-- ============================================================================
-- 1. Campuses & Categories (Multi-campus & Admin-manageable Taxonomy)
-- ============================================================================

create table if not exists public.campuses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  short_name text not null,
  city text not null,
  state text not null,
  country text not null default 'Nigeria',
  currency text not null default 'NGN',
  areas text[] not null default '{}',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  icon text not null default 'tag',
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- 2. Profiles & Isolated Contacts (WhatsApp never exposed to anon/crawlers)
-- ============================================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  full_name text not null default '',
  avatar_url text,
  campus_id uuid references public.campuses(id) on delete set null,
  hostel_or_area text not null default '',
  bio text not null default '',
  role text not null default 'student' check (role in ('student', 'moderator', 'admin')),
  is_verified boolean not null default false,
  is_banned boolean not null default false,
  banned_reason text,
  rating_avg numeric(3,2) not null default 0,
  rating_count integer not null default 0,
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (
    username is null or username ~ '^[a-z0-9_]{3,24}$'
  )
);

create index if not exists idx_profiles_campus_id on public.profiles(campus_id);
create index if not exists idx_profiles_username on public.profiles(username);

-- Separate table for WhatsApp contact info so Postgres RLS blocks anon/crawlers
-- from ever reading phone numbers even via direct Data API queries.
create table if not exists public.profile_contacts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  whatsapp_number text not null check (whatsapp_number ~ '^\+[1-9][0-9]{7,14}$'),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- 3. Listings, Images & Paystack-Ready Boosts
-- ============================================================================

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 3000),
  price_ngn integer not null check (price_ngn >= 0 and price_ngn <= 100000000),
  is_negotiable boolean not null default false,
  condition text not null check (condition in ('new', 'like_new', 'good', 'fair', 'for_parts')),
  hostel_or_area text not null default '',
  status text not null default 'active' check (
    status in ('active', 'reserved', 'sold', 'expired', 'hidden', 'deleted')
  ),
  expires_at timestamptz not null default (now() + interval '30 days'),
  renewed_at timestamptz,
  boosted_until timestamptz,
  boost_tier text check (boost_tier is null or boost_tier in ('campus_top', 'category_top', 'urgent')),
  is_demo boolean not null default false,
  search_tsv tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(hostel_or_area, '')), 'C')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listings_campus_status on public.listings(campus_id, status, expires_at desc);
create index if not exists idx_listings_category_id on public.listings(category_id);
create index if not exists idx_listings_seller_id on public.listings(seller_id);
create index if not exists idx_listings_price on public.listings(price_ngn);
create index if not exists idx_listings_boosted on public.listings(boosted_until desc nulls last, created_at desc);
create index if not exists idx_listings_search_tsv on public.listings using gin(search_tsv);
create index if not exists idx_listings_title_trgm on public.listings using gin(title extensions.gin_trgm_ops);

create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  storage_path text not null,
  public_url text not null,
  position smallint not null check (position >= 0 and position <= 4),
  created_at timestamptz not null default now(),
  unique(listing_id, position)
);

create index if not exists idx_listing_images_listing_id on public.listing_images(listing_id, position);

-- Schema-ready table for future Paystack "boost listing" payments (out of scope for MVP UI)
create table if not exists public.listing_boosts (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null default 'paystack' check (provider in ('paystack')),
  reference text not null unique,
  tier text not null check (tier in ('campus_top', 'category_top', 'urgent')),
  amount_kobo integer not null check (amount_kobo > 0),
  currency text not null default 'NGN',
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'refunded')),
  starts_at timestamptz,
  ends_at timestamptz,
  provider_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_listing_boosts_listing_id on public.listing_boosts(listing_id);
create index if not exists idx_listing_boosts_user_id on public.listing_boosts(user_id);

-- ============================================================================
-- 4. Goonu Requests (Buyer-driven Demand) & Seller Offers & Category Follows
-- ============================================================================

create table if not exists public.requests (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete restrict,
  category_id uuid not null references public.categories(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 2000),
  budget_ngn integer not null check (budget_ngn > 0 and budget_ngn <= 100000000),
  needed_by date not null,
  hostel_or_area text not null default '',
  status text not null default 'open' check (
    status in ('open', 'fulfilled', 'closed', 'expired', 'hidden')
  ),
  accepted_offer_id uuid,
  offer_count integer not null default 0,
  is_demo boolean not null default false,
  search_tsv tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_requests_campus_status on public.requests(campus_id, status, created_at desc);
create index if not exists idx_requests_category_id on public.requests(category_id);
create index if not exists idx_requests_buyer_id on public.requests(buyer_id);
create index if not exists idx_requests_search_tsv on public.requests using gin(search_tsv);

create table if not exists public.request_offers (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests(id) on delete cascade,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  price_ngn integer not null check (price_ngn >= 0 and price_ngn <= 100000000),
  message text not null check (char_length(message) between 5 and 1000),
  photo_url text,
  photo_storage_path text,
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'declined', 'withdrawn')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_request_offers_request_id on public.request_offers(request_id, created_at desc);
create index if not exists idx_request_offers_seller_id on public.request_offers(seller_id);

alter table public.requests
  drop constraint if exists requests_accepted_offer_fk;
alter table public.requests
  add constraint requests_accepted_offer_fk
  foreign key (accepted_offer_id) references public.request_offers(id) on delete set null;

create table if not exists public.category_follows (
  user_id uuid not null references public.profiles(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, category_id, campus_id)
);

create index if not exists idx_category_follows_lookup on public.category_follows(campus_id, category_id);

-- ============================================================================
-- 5. Move-out Bundles
-- ============================================================================

create table if not exists public.bundles (
  id uuid primary key default gen_random_uuid(),
  short_code text not null unique,
  seller_id uuid not null references public.profiles(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  description text not null check (char_length(description) between 10 and 2000),
  bundle_price_ngn integer not null check (bundle_price_ngn > 0 and bundle_price_ngn <= 100000000),
  hostel_or_area text not null default '',
  move_out_date date,
  status text not null default 'active' check (
    status in ('active', 'reserved', 'sold', 'expired', 'hidden')
  ),
  expires_at timestamptz not null default (now() + interval '30 days'),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_bundles_campus_status on public.bundles(campus_id, status, created_at desc);
create index if not exists idx_bundles_seller_id on public.bundles(seller_id);

create table if not exists public.bundle_items (
  id uuid primary key default gen_random_uuid(),
  bundle_id uuid not null references public.bundles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  individual_price_ngn integer not null check (individual_price_ngn >= 0 and individual_price_ngn <= 100000000),
  condition text not null default 'good' check (condition in ('new', 'like_new', 'good', 'fair', 'for_parts')),
  photo_url text,
  photo_storage_path text,
  is_sold boolean not null default false,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_bundle_items_bundle_id on public.bundle_items(bundle_id, position);

-- ============================================================================
-- 6. Deals, Buyer-Only Deal Secrets (4-digit code), & Verified Ratings
-- ============================================================================

create table if not exists public.deals (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  listing_id uuid references public.listings(id) on delete set null,
  request_id uuid references public.requests(id) on delete set null,
  offer_id uuid references public.request_offers(id) on delete set null,
  bundle_id uuid references public.bundles(id) on delete set null,
  item_title text not null,
  agreed_price_ngn integer not null check (agreed_price_ngn >= 0),
  code_hash text not null,
  verify_attempts smallint not null default 0 check (verify_attempts >= 0 and verify_attempts <= 10),
  status text not null default 'pending_handover' check (
    status in ('pending_handover', 'completed', 'cancelled', 'expired')
  ),
  expires_at timestamptz not null default (now() + interval '7 days'),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint deals_distinct_parties check (seller_id <> buyer_id),
  constraint deals_has_subject check (
    listing_id is not null or request_id is not null or bundle_id is not null
  )
);

create index if not exists idx_deals_seller_id on public.deals(seller_id, created_at desc);
create index if not exists idx_deals_buyer_id on public.deals(buyer_id, created_at desc);
create index if not exists idx_deals_listing_id on public.deals(listing_id);

-- Isolated table: ONLY the buyer can SELECT their 4-digit handover code.
-- Deleted automatically as soon as the deal completes or is cancelled.
create table if not exists public.deal_secrets (
  deal_id uuid primary key references public.deals(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  plain_code char(4) not null check (plain_code ~ '^[0-9]{4}$'),
  created_at timestamptz not null default now()
);

create table if not exists public.ratings (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals(id) on delete cascade,
  rater_id uuid not null references public.profiles(id) on delete cascade,
  ratee_id uuid not null references public.profiles(id) on delete cascade,
  score smallint not null check (score between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 500),
  created_at timestamptz not null default now(),
  unique(deal_id, rater_id),
  constraint ratings_distinct_users check (rater_id <> ratee_id)
);

create index if not exists idx_ratings_ratee_id on public.ratings(ratee_id, created_at desc);

-- ============================================================================
-- 7. Student Verification, Safety Reports, Notifications & Rate Limits
-- ============================================================================

create table if not exists public.verification_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  campus_id uuid not null references public.campuses(id) on delete restrict,
  id_storage_path text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  reviewer_id uuid references public.profiles(id) on delete set null,
  rejection_reason text,
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists idx_verification_requests_status on public.verification_requests(status, submitted_at asc);
create index if not exists idx_verification_requests_user_id on public.verification_requests(user_id, submitted_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('listing', 'request', 'bundle', 'user')),
  target_id uuid not null,
  reason text not null check (
    reason in ('prohibited_item', 'scam_fraud', 'fake_listing', 'harassment', 'stolen_goods', 'spam', 'other')
  ),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open', 'actioned', 'dismissed')),
  resolution_note text,
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists idx_reports_status on public.reports(status, created_at asc);
create index if not exists idx_reports_target on public.reports(target_type, target_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (
    type in (
      'request_match',
      'new_offer',
      'offer_accepted',
      'offer_declined',
      'deal_created',
      'deal_completed',
      'deal_cancelled',
      'rating_received',
      'verification_approved',
      'verification_rejected',
      'listing_expiring',
      'system'
    )
  ),
  title text not null,
  body text not null,
  href text,
  is_read boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_unread on public.notifications(user_id, is_read, created_at desc);

create table if not exists public.rate_limits (
  rate_key text not null,
  window_start timestamptz not null,
  request_count integer not null default 1,
  primary key (rate_key, window_start)
);

create index if not exists idx_rate_limits_window on public.rate_limits(window_start);
