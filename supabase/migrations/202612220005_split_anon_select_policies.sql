-- ============================================================================
-- goonucart: Split anon SELECT policies from authenticated/admin SELECT policies
-- Keeps `anon` completely isolated from `private` schema helpers while allowing
-- public read access to active campuses, categories, listings, requests, bundles,
-- and non-banned seller profiles.
-- ============================================================================

-- 1. campuses
drop policy if exists "campuses_select_public" on public.campuses;
create policy "campuses_select_anon"
  on public.campuses for select
  to anon
  using (is_active = true);
create policy "campuses_select_authenticated"
  on public.campuses for select
  to authenticated
  using (is_active = true or private.is_admin_or_mod((select auth.uid())));

-- 2. categories
drop policy if exists "categories_select_public" on public.categories;
create policy "categories_select_anon"
  on public.categories for select
  to anon
  using (is_active = true);
create policy "categories_select_authenticated"
  on public.categories for select
  to authenticated
  using (is_active = true or private.is_admin_or_mod((select auth.uid())));

-- 3. profiles
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_anon"
  on public.profiles for select
  to anon
  using (is_banned = false);
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (
    is_banned = false
    or id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

-- 4. listings
drop policy if exists "listings_select_visible" on public.listings;
create policy "listings_select_anon"
  on public.listings for select
  to anon
  using (
    status in ('active', 'reserved', 'sold')
    and (status <> 'active' or expires_at > now())
  );
create policy "listings_select_authenticated"
  on public.listings for select
  to authenticated
  using (
    (status in ('active', 'reserved', 'sold') and (status <> 'active' or expires_at > now()))
    or seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

-- 5. listing_images
drop policy if exists "listing_images_select_visible" on public.listing_images;
create policy "listing_images_select_anon"
  on public.listing_images for select
  to anon
  using (
    exists (
      select 1 from public.listings l
      where l.id = listing_id
        and l.status in ('active', 'reserved', 'sold')
    )
  );
create policy "listing_images_select_authenticated"
  on public.listing_images for select
  to authenticated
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

-- 6. requests
drop policy if exists "requests_select_visible" on public.requests;
create policy "requests_select_anon"
  on public.requests for select
  to anon
  using (status in ('open', 'fulfilled'));
create policy "requests_select_authenticated"
  on public.requests for select
  to authenticated
  using (
    status in ('open', 'fulfilled')
    or buyer_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

-- 7. bundles & bundle_items
drop policy if exists "bundles_select_visible" on public.bundles;
create policy "bundles_select_anon"
  on public.bundles for select
  to anon
  using (status in ('active', 'reserved', 'sold'));
create policy "bundles_select_authenticated"
  on public.bundles for select
  to authenticated
  using (
    status in ('active', 'reserved', 'sold')
    or seller_id = (select auth.uid())
    or private.is_admin_or_mod((select auth.uid()))
  );

drop policy if exists "bundle_items_select_visible" on public.bundle_items;
create policy "bundle_items_select_anon"
  on public.bundle_items for select
  to anon
  using (
    exists (
      select 1 from public.bundles b
      where b.id = bundle_id
        and b.status in ('active', 'reserved', 'sold')
    )
  );
create policy "bundle_items_select_authenticated"
  on public.bundle_items for select
  to authenticated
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
