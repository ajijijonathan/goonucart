-- ============================================================================
-- goonucart: Atomic Buyer Offer Acceptance RPC
-- Verifies buyer ownership, accepts chosen offer, declines other pending offers,
-- marks request fulfilled, and notifies winning & declined sellers atomically.
-- ============================================================================

create or replace function public.accept_request_offer(
  p_request_id uuid,
  p_offer_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_request public.requests%rowtype;
  v_offer public.request_offers%rowtype;
begin
  if v_buyer_id is null then
    return jsonb_build_object('ok', false, 'error', 'Authentication required');
  end if;

  if not private.is_not_banned(v_buyer_id) then
    return jsonb_build_object('ok', false, 'error', 'Account is suspended');
  end if;

  select * into v_request
  from public.requests
  where id = p_request_id
    and buyer_id = v_buyer_id
  for update;

  if v_request.id is null then
    return jsonb_build_object('ok', false, 'error', 'Request not found or not owned by you');
  end if;

  if v_request.status <> 'open' then
    return jsonb_build_object('ok', false, 'error', 'This request is no longer open');
  end if;

  select * into v_offer
  from public.request_offers
  where id = p_offer_id
    and request_id = p_request_id
    and status = 'pending'
  for update;

  if v_offer.id is null then
    return jsonb_build_object('ok', false, 'error', 'Offer not found or no longer pending');
  end if;

  -- Accept winning offer
  update public.request_offers
  set status = 'accepted'
  where id = v_offer.id;

  -- Decline all other pending offers on this request
  update public.request_offers
  set status = 'declined'
  where request_id = p_request_id
    and id <> v_offer.id
    and status = 'pending';

  -- Mark request fulfilled
  update public.requests
  set
    status = 'fulfilled',
    accepted_offer_id = v_offer.id
  where id = p_request_id;

  -- Notify winning seller
  insert into public.notifications (user_id, type, title, body, href, metadata)
  values (
    v_offer.seller_id,
    'offer_accepted',
    'Your offer was picked!',
    'The buyer accepted your ₦' || to_char(v_offer.price_ngn, 'FM999,999,999') || ' offer for "' || left(v_request.title, 60) || '". Message them on WhatsApp to arrange campus handover.',
    '/requests/' || p_request_id,
    jsonb_build_object('request_id', p_request_id, 'offer_id', v_offer.id)
  );

  -- Notify other sellers whose pending offers were declined
  insert into public.notifications (user_id, type, title, body, href, metadata)
  select
    o.seller_id,
    'offer_declined',
    'Request fulfilled by another seller',
    'The buyer picked another offer for "' || left(v_request.title, 60) || '". Keep an eye on new campus requests!',
    '/requests',
    jsonb_build_object('request_id', p_request_id, 'offer_id', o.id)
  from public.request_offers o
  where o.request_id = p_request_id
    and o.id <> v_offer.id
    and o.status = 'declined';

  return jsonb_build_object('ok', true, 'offer_id', v_offer.id, 'seller_id', v_offer.seller_id);
end;
$$;

revoke execute on function public.accept_request_offer(uuid, uuid) from public, anon;
grant execute on function public.accept_request_offer(uuid, uuid) to authenticated;
