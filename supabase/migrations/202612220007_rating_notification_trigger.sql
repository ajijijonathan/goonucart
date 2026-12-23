-- ============================================================================
-- goonucart: Notify user when they receive a verified rating from a completed deal
-- ============================================================================

create or replace function private.notify_on_new_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (user_id, type, title, body, href, metadata)
  values (
    new.ratee_id,
    'rating_received',
    'You received a ' || new.score || '-star verified rating',
    case
      when char_length(trim(new.comment)) > 0 then '"' || left(trim(new.comment), 100) || '"'
      else 'Your campus trade partner rated your completed deal.'
    end,
    '/deals/' || new.deal_id,
    jsonb_build_object('deal_id', new.deal_id, 'score', new.score)
  );
  return new;
end;
$$;

revoke all on function private.notify_on_new_rating() from public, anon, authenticated;

drop trigger if exists trg_ratings_notify_ratee on public.ratings;
create trigger trg_ratings_notify_ratee
  after insert on public.ratings
  for each row execute function private.notify_on_new_rating();
