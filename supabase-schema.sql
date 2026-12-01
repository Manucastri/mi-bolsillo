-- Ejecuta este script completo en Supabase > SQL Editor > New query.
-- Row Level Security (RLS) garantiza que cada usuario solo vea sus propios registros.

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text not null check (type in ('income','expense')),
  description text not null,
  amount numeric(14,2) not null check (amount > 0),
  transaction_date date not null,
  category text not null default 'Otros',
  status text not null default 'paid' check (status in ('paid','pending')),
  created_at timestamptz not null default now()
);

create table if not exists public.fixed_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  monthly_amount numeric(14,2) not null check (monthly_amount > 0),
  payment_day integer not null check (payment_day between 1 and 31),
  category text not null default 'Otros',
  necessity text not null default 'useful' check (necessity in ('essential','useful','optional')),
  usage_frequency text not null default 'often' check (usage_frequency in ('often','sometimes','rarely')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  target_amount numeric(14,2) not null check (target_amount > 0),
  saved_amount numeric(14,2) not null default 0 check (saved_amount >= 0),
  target_date date,
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;
alter table public.fixed_expenses enable row level security;
alter table public.savings_goals enable row level security;

drop policy if exists "Users manage own transactions" on public.transactions;
create policy "Users manage own transactions" on public.transactions
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own fixed expenses" on public.fixed_expenses;
create policy "Users manage own fixed expenses" on public.fixed_expenses
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own savings goals" on public.savings_goals;
create policy "Users manage own savings goals" on public.savings_goals
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Recomendado: en Authentication > URL Configuration, configura la URL de tu GitHub Pages.
