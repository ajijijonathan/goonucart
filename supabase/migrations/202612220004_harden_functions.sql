-- ============================================================================
-- goonucart: Harden SECURITY DEFINER functions & private tables
-- Moves all trigger functions and rate_limits out of exposed `public` schema
-- into `private`, and explicitly revokes `anon` execute on RPCs.
-- ============================================================================

-- Move rate_limits to private schema (never exposed via PostgREST)
alter table public.rate_limits set schema private;

-- Revoke anon execute explicitly on authenticated RPCs
revoke execute on function public.create_deal_with_code(uuid, uuid, uuid, uuid, uuid, integer) from public, anon;
grant execute on function public.create_deal_with_code(uuid, uuid, uuid, uuid, uuid, integer) to authenticated;

revoke execute on function public.verify_deal_code(uuid, text) from public, anon;
grant execute on function public.verify_deal_code(uuid, text) to authenticated;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;

-- Update consume_rate_limit to reference private.rate_limits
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

  delete from private.rate_limits where window_start < now() - interval '2 days';

  insert into private.rate_limits (rate_key, window_start, request_count)
  values (v_key, v_bucket, 1)
  on conflict (rate_key, window_start)
  do update set request_count = private.rate_limits.request_count + 1
  returning request_count into v_count;

  return v_count <= p_max_requests;
end;
$$;

revoke execute on function public.consume_rate_limit(text, integer, integer) from public, anon;
grant execute on function public.consume_rate_limit(text, integer, integer) to authenticated;

-- Move all SECURITY DEFINER trigger functions into private schema
alter function public.guard_profile_privileged_columns() set schema private;
alter function public.handle_new_user() set schema private;
alter function public.sync_request_offer_count() set schema private;
alter function public.sync_profile_ratings() set schema private;
alter function public.notify_request_followers() set schema private;
alter function public.notify_on_new_offer() set schema private;
alter function public.cleanup_deal_secret_on_close() set schema private;

revoke all on function private.guard_profile_privileged_columns() from public, anon, authenticated;
revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.sync_request_offer_count() from public, anon, authenticated;
revoke all on function private.sync_profile_ratings() from public, anon, authenticated;
revoke all on function private.notify_request_followers() from public, anon, authenticated;
revoke all on function private.notify_on_new_offer() from public, anon, authenticated;
revoke all on function private.cleanup_deal_secret_on_close() from public, anon, authenticated;
