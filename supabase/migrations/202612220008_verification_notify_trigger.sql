-- ============================================================================
-- goonucart: Notify student automatically when verification request is reviewed
-- ============================================================================

create or replace function private.notify_on_verification_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.status = 'pending' and new.status = 'approved' then
    insert into public.notifications (user_id, type, title, body, href, metadata)
    values (
      new.user_id,
      'verification_approved',
      'You are now a Verified Student!',
      'Your Student ID was approved and permanently deleted from our servers. Your Verified badge is now live across goonucart.',
      '/profile',
      jsonb_build_object('verification_id', new.id)
    );
  elsif old.status = 'pending' and new.status = 'rejected' then
    insert into public.notifications (user_id, type, title, body, href, metadata)
    values (
      new.user_id,
      'verification_rejected',
      'Student verification needs a new photo',
      coalesce(
        'Reason: ' || nullif(trim(new.rejection_reason), '') || '. Your previous ID photo was deleted — you can resubmit anytime.',
        'We could not verify your Student ID. Your previous ID photo was deleted — please upload a clearer photo.'
      ),
      '/profile/verify',
      jsonb_build_object('verification_id', new.id)
    );
  end if;
  return new;
end;
$$;

revoke all on function private.notify_on_verification_review() from public, anon, authenticated;

drop trigger if exists trg_verification_notify_user on public.verification_requests;
create trigger trg_verification_notify_user
  after update on public.verification_requests
  for each row execute function private.notify_on_verification_review();
