-- ============================================================================
-- goonucart: Database Functions, Triggers & Realtime Publication
-- ============================================================================

-- 1. Automatic updated_at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_campuses_updated_at before update on public.campuses
  for each row execute function public.set_updated_at();
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger trg_profile_contacts_updated_at before update on public.profile_contacts
  for each row execute function public.set_updated_at();
create trigger trg_listings_updated_at before update on public.listings
  for each row execute function public.set_updated_at();
create trigger trg_listing_boosts_updated_at before update on public.listing_boosts
  for each row execute function public.set_updated_at();
create trigger trg_requests_updated_at before update on public.requests
  for each row execute function public.set_updated_at();
create trigger trg_request_offers_updated_at before update on public.request_offers
  for each row execute function public.set_updated_at();
create trigger trg_bundles_updated_at before update on public.bundles
  for each row execute function public.set_updated_at();
create trigger trg_deals_updated_at before update on public.deals
  for each row execute function public.set_updated_at();

-- 2. Prevent non-admins from escalating privileges or altering ratings/verified flags
create or replace function public.guard_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := auth.uid();
  v_is_admin boolean := false;
  v_is_mod boolean := false;
begin
  -- Allow service_role / postgres migrations (where auth.uid() is null and current_user is privileged)
  if v_actor is null and current_user in ('postgres', 'supabase_admin', 'service_role') then
    return new;
  end if;

  if v_actor is not null then
    v_is_admin := private.is_admin(v_actor);
    v_is_mod := private.is_admin_or_mod(v_actor);
  end if;

  if new.role is distinct from old.role and not v_is_admin then
    raise exception 'Only admins can change user roles';
  end if;

  if (new.is_verified is distinct from old.is_verified or new.is_banned is distinct from old.is_banned)
     and not v_is_mod then
    raise exception 'Only admins or moderators can change verification or ban status';
  end if;

  if (new.rating_avg is distinct from old.rating_avg or new.rating_count is distinct from old.rating_count)
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Ratings are system-computed';
  end if;

  return new;
end;
$$;

create trigger trg_profiles_guard_privileged
  before update on public.profiles
  for each row execute function public.guard_profile_privileged_columns();

-- 3. Auto-create profile row when a new auth.users record is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_default_campus uuid;
  v_full_name text;
begin
  select id into v_default_campus
  from public.campuses
  where slug = 'unijos'
  limit 1;

  v_full_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'student'), '@', 1)
  );

  insert into public.profiles (id, full_name, avatar_url, campus_id)
  values (
    new.id,
    left(trim(v_full_name), 80),
    new.raw_user_meta_data ->> 'avatar_url',
    v_default_campus
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4. Maintain request offer_count automatically
create or replace function public.sync_request_offer_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req_id uuid := coalesce(new.request_id, old.request_id);
begin
  update public.requests
  set offer_count = (
    select count(*)::integer
    from public.request_offers
    where request_id = v_req_id
      and status <> 'withdrawn'
  )
  where id = v_req_id;
  return null;
end;
$$;

create trigger trg_request_offers_count
  after insert or update or delete on public.request_offers
  for each row execute function public.sync_request_offer_count();

-- 5. Recompute user rating_avg & rating_count on rating insert/delete
create or replace function public.sync_profile_ratings()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ratee uuid := coalesce(new.ratee_id, old.ratee_id);
begin
  update public.profiles
  set
    rating_avg = coalesce((select round(avg(score)::numeric, 2) from public.ratings where ratee_id = v_ratee), 0),
    rating_count = (select count(*)::integer from public.ratings where ratee_id = v_ratee)
  where id = v_ratee;
  return null;
end;
$$;

create trigger trg_ratings_sync_profile
  after insert or delete on public.ratings
  for each row execute function public.sync_profile_ratings();

-- 6. Notify followers when a new Goonu Request is posted in their followed category + campus
create or replace function public.notify_request_followers()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'open' and new.is_demo = false then
    insert into public.notifications (user_id, type, title, body, href, metadata)
    select
      cf.user_id,
      'request_match',
      'New request in a category you follow',
      new.title || ' — Budget: ₦' || to_char(new.budget_ngn, 'FM999,999,999'),
      '/requests/' || new.id,
      jsonb_build_object('request_id', new.id, 'category_id', new.category_id)
    from public.category_follows cf
    where cf.category_id = new.category_id
      and cf.campus_id = new.campus_id
      and cf.user_id <> new.buyer_id;
  end if;
  return new;
end;
$$;

create trigger trg_requests_notify_followers
  after insert on public.requests
  for each row execute function public.notify_request_followers();

-- 7. Notify buyer when a seller submits an offer
create or replace function public.notify_on_new_offer()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid;
  v_req_title text;
begin
  select buyer_id, title into v_buyer_id, v_req_title
  from public.requests
  where id = new.request_id;

  if v_buyer_id is not null and v_buyer_id <> new.seller_id then
    insert into public.notifications (user_id, type, title, body, href, metadata)
    values (
      v_buyer_id,
      'new_offer',
      'New offer on your request',
      'Someone offered ₦' || to_char(new.price_ngn, 'FM999,999,999') || ' for "' || left(v_req_title, 60) || '"',
      '/requests/' || new.request_id,
      jsonb_build_object('request_id', new.request_id, 'offer_id', new.id)
    );
  end if;
  return new;
end;
$$;

create trigger trg_offers_notify_buyer
  after insert on public.request_offers
  for each row execute function public.notify_on_new_offer();

-- 8. Clean up deal_secrets if a deal is cancelled
create or replace function public.cleanup_deal_secret_on_close()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status in ('completed', 'cancelled', 'expired') and old.status = 'pending_handover' then
    delete from public.deal_secrets where deal_id = new.id;
    -- Release reserved listing/bundle if cancelled
    if new.status in ('cancelled', 'expired') then
      if new.listing_id is not null then
        update public.listings set status = 'active'
        where id = new.listing_id and status = 'reserved';
      end if;
      if new.bundle_id is not null then
        update public.bundles set status = 'active'
        where id = new.bundle_id and status = 'reserved';
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_deals_cleanup_secret
  after update on public.deals
  for each row execute function public.cleanup_deal_secret_on_close();

-- 9. Controlled RPC: Create Deal with Server-Generated 4-Digit Buyer-Only Code
create or replace function public.create_deal_with_code(
  p_buyer_id uuid,
  p_listing_id uuid default null,
  p_request_id uuid default null,
  p_offer_id uuid default null,
  p_bundle_id uuid default null,
  p_agreed_price_ngn integer default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seller_id uuid := auth.uid();
  v_item_title text;
  v_price integer;
  v_code char(4);
  v_hash text;
  v_deal_id uuid;
begin
  if v_seller_id is null then
    raise exception 'Authentication required';
  end if;

  if not private.is_not_banned(v_seller_id) then
    raise exception 'Account is suspended';
  end if;

  if p_buyer_id = v_seller_id then
    raise exception 'Cannot create a deal with yourself';
  end if;

  if p_listing_id is not null then
    select title, price_ngn into v_item_title, v_price
    from public.listings
    where id = p_listing_id
      and seller_id = v_seller_id
      and status = 'active'
    for update;

    if v_item_title is null then
      raise exception 'Listing not found, not owned by you, or not active';
    end if;

    update public.listings set status = 'reserved' where id = p_listing_id;

  elsif p_bundle_id is not null then
    select title, bundle_price_ngn into v_item_title, v_price
    from public.bundles
    where id = p_bundle_id
      and seller_id = v_seller_id
      and status = 'active'
    for update;

    if v_item_title is null then
      raise exception 'Bundle not found, not owned by you, or not active';
    end if;

    update public.bundles set status = 'reserved' where id = p_bundle_id;

  elsif p_request_id is not null and p_offer_id is not null then
    select r.title, o.price_ngn into v_item_title, v_price
    from public.requests r
    join public.request_offers o on o.request_id = r.id and o.id = p_offer_id
    where r.id = p_request_id
      and o.seller_id = v_seller_id
      and r.buyer_id = p_buyer_id
      and o.status = 'accepted';

    if v_item_title is null then
      raise exception 'Accepted offer not found for this request';
    end if;
  else
    raise exception 'Must specify a listing, bundle, or accepted request offer';
  end if;

  v_price := coalesce(p_agreed_price_ngn, v_price);

  -- Cryptographically random 4-digit code (0000 - 9999)
  v_code := lpad(
    (
      (get_byte(extensions.gen_random_bytes(2), 0) * 256 + get_byte(extensions.gen_random_bytes(2), 1)) % 10000
    )::text,
    4,
    '0'
  );
  v_hash := extensions.crypt(v_code, extensions.gen_salt('bf', 8));

  insert into public.deals (
    seller_id, buyer_id, listing_id, request_id, offer_id, bundle_id,
    item_title, agreed_price_ngn, code_hash
  )
  values (
    v_seller_id, p_buyer_id, p_listing_id, p_request_id, p_offer_id, p_bundle_id,
    v_item_title, v_price, v_hash
  )
  returning id into v_deal_id;

  insert into public.deal_secrets (deal_id, buyer_id, plain_code)
  values (v_deal_id, p_buyer_id, v_code);

  insert into public.notifications (user_id, type, title, body, href, metadata)
  values (
    p_buyer_id,
    'deal_created',
    'Your 4-digit deal code is ready',
    'Item "' || left(v_item_title, 60) || '" is reserved for you. Share your 4-digit code with the seller ONLY after inspecting the item at handover.',
    '/deals/' || v_deal_id,
    jsonb_build_object('deal_id', v_deal_id)
  );

  return v_deal_id;
end;
$$;

-- 10. Controlled RPC: Seller Verifies 4-Digit Code at Handover (Max 5 Attempts)
create or replace function public.verify_deal_code(
  p_deal_id uuid,
  p_code text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_seller_id uuid := auth.uid();
  v_deal public.deals%rowtype;
begin
  if v_seller_id is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  if p_code is null or p_code !~ '^[0-9]{4}$' then
    return jsonb_build_object('ok', false, 'error', 'Enter a valid 4-digit code');
  end if;

  select * into v_deal
  from public.deals
  where id = p_deal_id
    and seller_id = v_seller_id
  for update;

  if v_deal.id is null then
    return jsonb_build_object('ok', false, 'error', 'Deal not found');
  end if;

  if v_deal.status <> 'pending_handover' then
    return jsonb_build_object('ok', false, 'error', 'This deal is no longer pending handover');
  end if;

  if v_deal.expires_at < now() then
    update public.deals set status = 'expired' where id = v_deal.id;
    return jsonb_build_object('ok', false, 'error', 'This deal code has expired');
  end if;

  if v_deal.verify_attempts >= 5 then
    update public.deals set status = 'cancelled' where id = v_deal.id;
    return jsonb_build_object('ok', false, 'error', 'Too many incorrect attempts. Deal cancelled for safety.');
  end if;

  if extensions.crypt(p_code, v_deal.code_hash) <> v_deal.code_hash then
    update public.deals
    set verify_attempts = verify_attempts + 1
    where id = v_deal.id;

    return jsonb_build_object(
      'ok', false,
      'error', 'Incorrect code. ' || (5 - (v_deal.verify_attempts + 1)) || ' attempts remaining.'
    );
  end if;

  -- Code matches! Complete the deal and update linked item status
  update public.deals
  set status = 'completed', completed_at = now()
  where id = v_deal.id;

  delete from public.deal_secrets where deal_id = v_deal.id;

  if v_deal.listing_id is not null then
    update public.listings set status = 'sold' where id = v_deal.listing_id;
  end if;

  if v_deal.bundle_id is not null then
    update public.bundles set status = 'sold' where id = v_deal.bundle_id;
  end if;

  if v_deal.request_id is not null then
    update public.requests set status = 'fulfilled' where id = v_deal.request_id;
  end if;

  insert into public.notifications (user_id, type, title, body, href, metadata)
  values
    (
      v_deal.buyer_id,
      'deal_completed',
      'Deal completed — rate your seller',
      'Handover confirmed for "' || left(v_deal.item_title, 60) || '". Leave a quick rating!',
      '/deals/' || v_deal.id,
      jsonb_build_object('deal_id', v_deal.id)
    ),
    (
      v_deal.seller_id,
      'deal_completed',
      'Deal completed — rate your buyer',
      'Handover confirmed for "' || left(v_deal.item_title, 60) || '". Leave a quick rating!',
      '/deals/' || v_deal.id,
      jsonb_build_object('deal_id', v_deal.id)
    );

  return jsonb_build_object('ok', true, 'deal_id', v_deal.id);
end;
$$;

-- 11. Controlled RPC: Postgres-backed sliding-window rate limiter
create or replace function public.consume_rate_limit(
  p_action text,
  p_max_requests integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_bucket timestamptz;
  v_key text;
  v_count integer;
begin
  if v_uid is null then
    return false;
  end if;

  v_bucket := to_timestamp(
    floor(extract(epoch from now()) / greatest(p_window_seconds, 1)) * greatest(p_window_seconds, 1)
  );
  v_key := p_action || ':' || v_uid::text;

  -- Opportunistic cleanup of old rate-limit buckets
  delete from public.rate_limits where window_start < now() - interval '2 days';

  insert into public.rate_limits (rate_key, window_start, request_count)
  values (v_key, v_bucket, 1)
  on conflict (rate_key, window_start)
  do update set request_count = public.rate_limits.request_count + 1
  returning request_count into v_count;

  return v_count <= p_max_requests;
end;
$$;

-- 12. Controlled RPC: NDPA 2023 Self-Service Account Deletion
-- Deletes the authenticated user's own auth.users row (cascading profiles, contacts, listings, etc.)
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  -- Remove user's files from storage buckets first
  delete from storage.objects
  where (storage.foldername(name))[1] = v_uid::text
    and bucket_id in ('listing-images', 'offer-images', 'avatars', 'student-ids');

  -- Delete auth user (cascades to public.profiles and all owned tables)
  delete from auth.users where id = v_uid;
end;
$$;

-- Lock down EXECUTE grants explicitly on security definer RPCs
revoke all on function public.create_deal_with_code(uuid, uuid, uuid, uuid, uuid, integer) from public;
grant execute on function public.create_deal_with_code(uuid, uuid, uuid, uuid, uuid, integer) to authenticated;

revoke all on function public.verify_deal_code(uuid, text) from public;
grant execute on function public.verify_deal_code(uuid, text) to authenticated;

revoke all on function public.consume_rate_limit(text, integer, integer) from public;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

revoke all on function public.delete_own_account() from public;
grant execute on function public.delete_own_account() to authenticated;

-- 13. Enable Supabase Realtime on notifications & deals
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'deals'
  ) then
    alter publication supabase_realtime add table public.deals;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'request_offers'
  ) then
    alter publication supabase_realtime add table public.request_offers;
  end if;
end;
$$;
