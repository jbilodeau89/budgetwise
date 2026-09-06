-- Extensions
create extension if not exists pgcrypto;

-- Enum for category tier
do $$
begin
  if not exists (select 1 from pg_type where typname = 'category_tier') then
    create type category_tier as enum ('income', 'need', 'want');
  end if;
end$$;

-- Shared updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============ categories ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  tier category_tier not null,
  default_planned numeric(12,2) not null default 0,
  note text,
  is_placeholder boolean not null default false,
  is_archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index categories_user_id_idx on public.categories(user_id);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

create policy "Users manage their own categories"
  on public.categories
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ budget_entries ============
create table public.budget_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  month_index integer not null check (month_index between 0 and 11),
  category_id uuid not null references public.categories(id) on delete cascade,
  planned numeric(12,2),
  actual numeric(12,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, year, month_index, category_id)
);

create index budget_entries_user_period_idx on public.budget_entries(user_id, year, month_index);
create index budget_entries_category_id_idx on public.budget_entries(category_id);

create trigger budget_entries_set_updated_at
  before update on public.budget_entries
  for each row execute function public.set_updated_at();

alter table public.budget_entries enable row level security;

create policy "Users manage their own budget entries"
  on public.budget_entries
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Defense in depth: a budget_entries FK only checks the category row exists,
-- not that it belongs to the same user. Block cross-user category linkage explicitly.
create or replace function public.check_budget_entry_category_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  category_owner uuid;
begin
  select user_id into category_owner from public.categories where id = new.category_id;
  if category_owner is null or category_owner <> new.user_id then
    raise exception 'category_id does not belong to user_id';
  end if;
  return new;
end;
$$;

create trigger budget_entries_check_category_owner
  before insert or update on public.budget_entries
  for each row execute function public.check_budget_entry_category_owner();

-- ============ bonus_split_rules ============
create table public.bonus_split_rules (
  user_id uuid primary key references auth.users(id) on delete cascade,
  debt_paydown_percent numeric(5,2) not null default 34,
  retirement_percent numeric(5,2) not null default 33,
  house_savings_percent numeric(5,2) not null default 33,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bonus_split_percentages_sum_to_100
    check (debt_paydown_percent + retirement_percent + house_savings_percent = 100)
);

create trigger bonus_split_rules_set_updated_at
  before update on public.bonus_split_rules
  for each row execute function public.set_updated_at();

alter table public.bonus_split_rules enable row level security;

create policy "Users manage their own bonus split rule"
  on public.bonus_split_rules
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============ seed defaults on signup ============
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.bonus_split_rules (user_id)
  values (new.id);

  insert into public.categories (user_id, name, tier, default_planned, sort_order)
  values
    (new.id, 'Salary', 'income', 4500, 0),
    (new.id, 'Other Income/Bonus', 'income', 0, 1),
    (new.id, 'Mortgage/Rent', 'need', 1800, 0),
    (new.id, 'Utilities', 'need', 250, 1),
    (new.id, 'Groceries', 'need', 600, 2),
    (new.id, 'Insurance', 'need', 200, 3),
    (new.id, 'Transportation', 'need', 300, 4),
    (new.id, 'Minimum Debt Payments', 'need', 150, 5),
    (new.id, 'Dining Out', 'want', 200, 0),
    (new.id, 'Subscriptions', 'want', 60, 1),
    (new.id, 'Entertainment', 'want', 100, 2),
    (new.id, 'Personal/Shopping', 'want', 150, 3);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ grants ============
-- RLS still governs row visibility; these grants enable authenticated
-- clients to reach the tables at all. No anon access is granted.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.budget_entries to authenticated;
grant select, insert, update, delete on public.bonus_split_rules to authenticated;
