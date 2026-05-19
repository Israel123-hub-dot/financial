
-- TRANSACTIONS
create type public.txn_type as enum ('income','expense');

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type public.txn_type not null,
  category text not null,
  amount numeric(14,2) not null check (amount >= 0),
  date date not null default current_date,
  created_at timestamptz not null default now()
);
alter table public.transactions enable row level security;
create policy "own txns select" on public.transactions for select using (auth.uid() = user_id);
create policy "own txns insert" on public.transactions for insert with check (auth.uid() = user_id);
create policy "own txns update" on public.transactions for update using (auth.uid() = user_id);
create policy "own txns delete" on public.transactions for delete using (auth.uid() = user_id);
create index on public.transactions (user_id, date desc);

-- BILLS
create type public.bill_status as enum ('pending','paid');

create table public.bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  bill_type text not null,
  provider text not null,
  amount numeric(14,2) not null check (amount >= 0),
  due_date date not null,
  status public.bill_status not null default 'pending',
  paid_at timestamptz,
  upi_id text,
  created_at timestamptz not null default now()
);
alter table public.bills enable row level security;
create policy "own bills select" on public.bills for select using (auth.uid() = user_id);
create policy "own bills insert" on public.bills for insert with check (auth.uid() = user_id);
create policy "own bills update" on public.bills for update using (auth.uid() = user_id);
create policy "own bills delete" on public.bills for delete using (auth.uid() = user_id);
create index on public.bills (user_id, due_date);

-- WALLET TRANSACTIONS
create type public.wallet_action as enum ('deposit','withdraw');

create table public.wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action public.wallet_action not null,
  amount numeric(14,2) not null check (amount > 0),
  note text,
  date date not null default current_date,
  created_at timestamptz not null default now()
);
alter table public.wallet_transactions enable row level security;
create policy "own wallet select" on public.wallet_transactions for select using (auth.uid() = user_id);
create policy "own wallet insert" on public.wallet_transactions for insert with check (auth.uid() = user_id);
create policy "own wallet update" on public.wallet_transactions for update using (auth.uid() = user_id);
create policy "own wallet delete" on public.wallet_transactions for delete using (auth.uid() = user_id);
create index on public.wallet_transactions (user_id, date desc);

-- INVESTMENTS (sip / gold)
create type public.investment_kind as enum ('sip','gold');

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind public.investment_kind not null,
  name text not null,
  amount numeric(14,2) not null check (amount >= 0),
  units numeric(14,4),
  rate numeric(14,4),
  date date not null default current_date,
  created_at timestamptz not null default now()
);
alter table public.investments enable row level security;
create policy "own inv select" on public.investments for select using (auth.uid() = user_id);
create policy "own inv insert" on public.investments for insert with check (auth.uid() = user_id);
create policy "own inv update" on public.investments for update using (auth.uid() = user_id);
create policy "own inv delete" on public.investments for delete using (auth.uid() = user_id);
create index on public.investments (user_id, date desc);
