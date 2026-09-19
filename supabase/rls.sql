alter table public.users enable row level security;
alter table public.wallets enable row level security;
alter table public.instruments enable row level security;

create policy users_self_select on public.users
  for select using (auth.uid()::text = "supabaseId");

create policy wallets_owner_select on public.wallets
  for select using (
    "userId" in (select id from public.users where auth.uid()::text = "supabaseId")
  );

create policy instruments_public_select on public.instruments
  for select using (true);
