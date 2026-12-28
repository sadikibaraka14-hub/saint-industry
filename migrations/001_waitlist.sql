create table if not exists waitlist_signups (
  id bigserial primary key,
  name text not null,
  email text not null,
  created_at timestamptz not null default now(),
  stage text not null default 'production'
);

create unique index if not exists waitlist_signups_email_stage_idx
  on waitlist_signups (lower(email), stage);