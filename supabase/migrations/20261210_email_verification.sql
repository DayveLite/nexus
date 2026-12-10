-- Apply this migration to an existing Nexus waitlist database.
alter table public.waitlist_members
  add column if not exists email_verified boolean not null default false,
  add column if not exists verification_token text,
  add column if not exists verification_expires_at timestamptz;

create unique index if not exists waitlist_verification_token_unique
  on public.waitlist_members(verification_token)
  where verification_token is not null;

-- Existing records are not forced through verification again.
update public.waitlist_members
set email_verified = true
where verification_token is null and created_at < now();
