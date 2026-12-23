-- ============================================================================
-- goonucart: Security Helpers, Row Level Security & Storage Policies
-- Follows Supabase security best practices:
--   - RLS enabled on every public table
--   - Explicit TO anon / TO authenticated clauses (no deprecated auth.role())
--   - Private schema for SECURITY DEFINER helpers (not exposed via PostgREST)
--   - Isolated WhatsApp numbers (profile_contacts) and buyer-only deal codes (deal_secrets)
-- ============================================================================

-- Helper functions inside private schema (never exposed as PostgREST endpoints)
create or replace function private.is_admin(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = p_uid
      and role = 'admin'
      and is_banned = false
  );
$$;

create or replace function private.is_admin_or_mod(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = p_uid
      and role in ('admin', 'moderator')
      and is_banned = false
  );
$$;

create or replace function private.is_not_banned(p_uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = p_uid
      and is_banned = false
  );
$$;

revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;
revoke all on all functions in schema private from public;
grant execute on function private.is_admin(uuid) to authenticated, service_role;
grant execute on function private.is_admin_or_mod(uuid) to authenticated, service_role;
grant execute on function private.is_not_banned(uuid) to authenticated, service_role;

-- ============================================================================
-- Enable RLS on ALL tables in public
-- ============================================================================
alter table public.campuses enable row level security;
alter table public.categories enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.listings enable row level security;
alter table public.listing_images enable row level security;
alter table public.listing_boosts enable row level security;
alter table public.requests enable row level security;
alter table public.request_offers enable row level security;
alter table public.category_follows enable row level security;
alter table public.bundles enable row level security;
alter table public.bundle_items enable row level security;
alter table public.deals enable row level security;
alter table public.deal_secrets enable row level security;
alter table public.ratings enable row level security;
alter table public.verification_requests enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
alter table public.rate_limits enable row level security;

-- ============================================================================
-- 1. Campuses & Categories Policies
-- ============================================================================
create policy "campuses_select_public"
  on public.campuses for select
  to anon, authenticated
  using (is_active = true or private.is_admin_or_mod((select auth.uid())));

create policy "campuses_admin_insert"
  on public.campuses for insert
  to authenticated
  with check (private.is_admin((select auth.uid())));

create policy "campuses_admin_update"
  on public.campuses for update
  to authenticated
  using (private.is_admin((select auth.uid())))
  with check (private.is_admin((select auth.uid())));

create policy "campuses_admin_delete"
  on public.campuses for delete
  to authenticated
  using (private.is_admin((select auth.uid())));

create policy "categories_select_public"
  on public.categories for select
  to anon, authenticated
  using (is_active = true or private.is_admin_or_mod((select auth.uid())));

create policy "categories_admin_insert"
  on public.categories for insert
  to authenticated
  with check (private.is_admin((select auth.uid())));

create policy "categories_admin_update"
  on public.categories for update
  to authenticated
  using (private.is_admin((select auth.uid())))
  with check (private.is_admin((select auth.uid())));

create policy "categories_admin_delete"
  on public.categories for delete
  to authenticated
  using (private.is_admin((select auth.uid())));

-- ============================================================================
-- 2. Profiles & Isolated Profile Contacts
-- ============================================================================
create policy "profiles_select_public"
  on public.profiles for select
  to anon, authenticated
  using (
    is_banned = false
    or id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (
    id = (select auth.uid())
    and role = 'student'
    and is_verified = false
    and is_banned = false
  );

create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (
    id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  )
  with check (
    id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

-- CRITICAL PRIVACY POLICY: WhatsApp numbers are NEVER readable by anon/crawlers.
create policy "profile_contacts_select_authenticated_only"
  on public.profile_contacts for select
  to authenticated
  using (
    (select auth.uid()) is not null
    and coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) = false
    and private.is_not_banned((select auth.uid()))
  );

create policy "profile_contacts_insert_own"
  on public.profile_contacts for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "profile_contacts_update_own"
  on public.profile_contacts for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "profile_contacts_delete_own_or_admin"
  on public.profile_contacts for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_admin((select auth.uid()))
  );

-- ============================================================================
-- 3. Listings, Listing Images & Listing Boosts
-- ============================================================================
create policy "listings_select_visible"
  on public.listings for select
  to anon, authenticated
  using (
    (status in ('active', 'reserved', 'sold') and (status <> 'active' or expires_at > now()))
    or seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "listings_insert_own"
  on public.listings for insert
  to authenticated
  with check (
    seller_id = (select auth.uid())
    and private.is_not_banned((select auth.uid()))
  );

create policy "listings_update_own_or_admin"
  on public.listings for update
  to authenticated
  using (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  )
  with check (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "listings_delete_own_or_admin"
  on public.listings for delete
  to authenticated
  using (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "listing_images_select_visible"
  on public.listing_images for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (
          l.status in ('active', 'reserved', 'sold')
          or l.seller_id = (select auth.uid())
          or private.is_admin_or_mod((select auth.uid()))
        )
    )
  );

create policy "listing_images_insert_owner"
  on public.listing_images for insert
  to authenticated
  with check (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.seller_id = (select auth.uid())
    )
  );

create policy "listing_images_delete_owner_or_admin"
  on public.listing_images for delete
  to authenticated
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and (
          l.seller_id = (select auth.uid())
          or private.is_admin_or_mod((select auth.uid()))
        )
    )
  );

create policy "listing_boosts_select_own_or_admin"
  on public.listing_boosts for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_admin((select auth.uid()))
  );

-- ============================================================================
-- 4. Goonu Requests, Offers & Category Follows
-- ============================================================================
create policy "requests_select_visible"
  on public.requests for select
  to anon, authenticated
  using (
    status in ('open', 'fulfilled')
    or buyer_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "requests_insert_own"
  on public.requests for insert
  to authenticated
  with check (
    buyer_id = (select auth.uid())
    and private.is_not_banned((select auth.uid()))
  );

create policy "requests_update_own_or_admin"
  on public.requests for update
  to authenticated
  using (
    buyer_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  )
  with check (
    buyer_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "requests_delete_own_or_admin"
  on public.requests for delete
  to authenticated
  using (
    buyer_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "request_offers_select_participants"
  on public.request_offers for select
  to authenticated
  using (
    seller_id = (select auth.uid())
    or exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.buyer_id = (select auth.uid())
    )
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "request_offers_insert_seller"
  on public.request_offers for insert
  to authenticated
  with check (
    seller_id = (select auth.uid())
    and private.is_not_banned((select auth.uid()))
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.status = 'open'
        and r.buyer_id <> (select auth.uid())
    )
  );

create policy "request_offers_update_seller_or_buyer"
  on public.request_offers for update
  to authenticated
  using (
    seller_id = (select auth.uid())
    or exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.buyer_id = (select auth.uid())
    )
    or private.is_admin_or_mod((select auth.uid()))
  )
  with check (
    seller_id = (select auth.uid())
    or exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.buyer_id = (select auth.uid())
    )
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "request_offers_delete_seller_or_admin"
  on public.request_offers for delete
  to authenticated
  using (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "category_follows_manage_own"
  on public.category_follows for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ============================================================================
-- 5. Move-out Bundles & Bundle Items
-- ============================================================================
create policy "bundles_select_visible"
  on public.bundles for select
  to anon, authenticated
  using (
    status in ('active', 'reserved', 'sold')
    or seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "bundles_insert_own"
  on public.bundles for insert
  to authenticated
  with check (
    seller_id = (select auth.uid())
    and private.is_not_banned((select auth.uid()))
  );

create policy "bundles_update_own_or_admin"
  on public.bundles for update
  to authenticated
  using (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  )
  with check (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "bundles_delete_own_or_admin"
  on public.bundles for delete
  to authenticated
  using (
    seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "bundle_items_select_visible"
  on public.bundle_items for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.bundles b
      where b.id = bundle_id
        and (
          b.status in ('active', 'reserved', 'sold')
          or b.seller_id = (select auth.uid())
          or private.is_admin_or_mod((select auth.uid()))
        )
    )
  );

create policy "bundle_items_manage_owner"
  on public.bundle_items for all
  to authenticated
  using (
    exists (
      select 1 from public.bundles b
      where b.id = bundle_id
        and (
          b.seller_id = (select auth.uid())
          or private.is_admin_or_mod((select auth.uid()))
        )
    )
  )
  with check (
    exists (
      select 1 from public.bundles b
      where b.id = bundle_id
        and (
          b.seller_id = (select auth.uid())
          or private.is_admin_or_mod((select auth.uid()))
        )
    )
  );

-- ============================================================================
-- 6. Deals, Deal Secrets (BUYER-ONLY) & Verified Ratings
-- ============================================================================
create policy "deals_select_participants_or_admin"
  on public.deals for select
  to authenticated
  using (
    seller_id = (select auth.uid())
    or buyer_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

-- Deals are created and completed via controlled RPC functions to guarantee
-- the seller never sees the buyer's 4-digit code. Direct updates only for cancellation.
create policy "deals_update_cancel_by_participant"
  on public.deals for update
  to authenticated
  using (
    (seller_id = (select auth.uid()) or buyer_id = (select auth.uid()))
    and status = 'pending_handover'
  )
  with check (
    (seller_id = (select auth.uid()) or buyer_id = (select auth.uid()))
    and status = 'cancelled'
  );

-- CRITICAL SECURITY POLICY: ONLY the buyer can read plain_code. Seller gets 0 rows.
create policy "deal_secrets_select_buyer_only"
  on public.deal_secrets for select
  to authenticated
  using (buyer_id = (select auth.uid()));

create policy "ratings_select_public"
  on public.ratings for select
  to anon, authenticated
  using (true);

create policy "ratings_insert_completed_deal_participant"
  on public.ratings for insert
  to authenticated
  with check (
    rater_id = (select auth.uid())
    and exists (
      select 1 from public.deals d
      where d.id = deal_id
        and d.status = 'completed'
        and (
          (d.buyer_id = (select auth.uid()) and d.seller_id = ratee_id)
          or (d.seller_id = (select auth.uid()) and d.buyer_id = ratee_id)
        )
    )
  );

create policy "ratings_delete_admin_only"
  on public.ratings for delete
  to authenticated
  using (private.is_admin_or_mod((select auth.uid())));

-- ============================================================================
-- 7. Verification Requests, Reports & Notifications
-- ============================================================================
create policy "verification_requests_select_own_or_admin"
  on public.verification_requests for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "verification_requests_insert_own"
  on public.verification_requests for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewer_id is null
    and private.is_not_banned((select auth.uid()))
  );

create policy "verification_requests_update_admin_only"
  on public.verification_requests for update
  to authenticated
  using (private.is_admin_or_mod((select auth.uid())))
  with check (private.is_admin_or_mod((select auth.uid())));

create policy "reports_select_own_or_admin"
  on public.reports for select
  to authenticated
  using (
    reporter_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

create policy "reports_insert_authenticated"
  on public.reports for insert
  to authenticated
  with check (
    reporter_id = (select auth.uid())
    and status = 'open'
    and private.is_not_banned((select auth.uid()))
  );

create policy "reports_update_admin_only"
  on public.reports for update
  to authenticated
  using (private.is_admin_or_mod((select auth.uid())))
  with check (private.is_admin_or_mod((select auth.uid())));

create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications_delete_own"
  on public.notifications for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- ============================================================================
-- 8. Storage Buckets & Strict Storage RLS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-images', 'listing-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('offer-images', 'offer-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('student-ids', 'student-ids', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets: anyone can view; authenticated users manage files inside their <uid>/ prefix
create policy "public_media_select"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id in ('listing-images', 'offer-images', 'avatars'));

create policy "public_media_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('listing-images', 'offer-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_not_banned((select auth.uid()))
  );

create policy "public_media_update_own_folder"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('listing-images', 'offer-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id in ('listing-images', 'offer-images', 'avatars')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "public_media_delete_own_or_admin"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('listing-images', 'offer-images', 'avatars')
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or private.is_admin_or_mod((select auth.uid()))
    )
  );

-- Private bucket: student-ids
-- Students can ONLY upload into their own <uid>/ folder.
-- ONLY admins/moderators can read (signed preview URL) and delete immediately after review.
create policy "student_ids_insert_own_folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'student-ids'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_not_banned((select auth.uid()))
  );

create policy "student_ids_select_admin_only"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'student-ids'
    and private.is_admin_or_mod((select auth.uid()))
  );

create policy "student_ids_delete_admin_or_owner"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'student-ids'
    and (
      private.is_admin_or_mod((select auth.uid()))
      or (storage.foldername(name))[1] = (select auth.uid())::text
    )
  );
