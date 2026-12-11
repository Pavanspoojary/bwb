create table if not exists public.ad_slots (
  id text primary key check (id in ('left-1','left-2','left-3','right-1','right-2','right-3')),
  status text not null default 'available' check (status in ('available','pending','active')),
  title text,
  tagline text,
  target_url text,
  icon_url text,
  dodo_payment_id text,
  dodo_subscription_id text,
  reserved_until timestamptz,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.ad_slots (id)
values ('left-1'), ('left-2'), ('left-3'), ('right-1'), ('right-2'), ('right-3')
on conflict (id) do nothing;

alter table public.ad_slots enable row level security;

drop policy if exists "Public read ad_slots" on public.ad_slots;
create policy "Public read ad_slots"
  on public.ad_slots for select
  using (true);
