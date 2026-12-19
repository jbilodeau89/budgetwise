-- Household foundation
--
-- The app is now family-only: no subscriptions, and one shared budget per
-- household instead of one per user. The earlier tables were scaffolding and
-- never held real data, so they are replaced rather than migrated.
--
-- Shape:
--   households         one per family, with a join code for the second adult
--   household_members  who belongs to which household (one household per user)
--   categories         the household's budget lines (income / need / want)
--   budget_years       which years have been opened; each opens on first use
--   monthly_plans      planned amount per category per month, per year
--   transactions       every expense or income entry; "actual" is their sum
--   bonus_split_rules  how irregular income is divided

-- ============ remove the old per-user scaffolding ============
drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();
drop table if exists public.subscriptions cascade;
drop table if exists public.budget_entries cascade;
drop table if exists public.bonus_split_rules cascade;
drop table if exists public.categories cascade;
drop function if exists public.check_budget_entry_category_owner();
drop type if exists subscription_status;
drop type if exists billing_plan;

-- category_tier ('income' | 'need' | 'want') and set_updated_at() are kept
-- from the initial migration.

-- ============ households ============
create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our household' check (char_length(trim(name)) > 0),
  join_code text not null unique,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger households_set_updated_at
  before update on public.households
  for each row execute function public.set_updated_at();

-- Short, unambiguous code (no 0/O, 1/I/L) that is easy to read aloud or text.
create or replace function public.generate_join_code()
returns text
language plpgsql
set search_path = public
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..8 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.households where join_code = code);
  end loop;
  return code;
end;
$$;

-- ============ household_members ============
create table public.household_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  display_name text,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now()
);

create index household_members_household_idx on public.household_members(household_id);

-- Membership check used by every policy. security definer so the policies on
-- household_members itself don't recurse.
create or replace function public.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.household_members
    where household_id = hid and user_id = auth.uid()
  );
$$;

create or replace function public.my_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id from public.household_members where user_id = auth.uid();
$$;

-- ============ categories ============
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  tier category_tier not null,
  default_planned numeric(12,2) not null default 0,
  -- Months (1-12) this line is planned for, e.g. heating {10,11,12,1,2,3}.
  -- null means every month.
  seasonal_months smallint[] check (
    seasonal_months is null
    or seasonal_months <@ array[1,2,3,4,5,6,7,8,9,10,11,12]::smallint[]
  ),
  note text,
  is_placeholder boolean not null default false,
  is_archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (household_id, name)
);

create index categories_household_idx on public.categories(household_id);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

-- ============ budget_years ============
create table public.budget_years (
  household_id uuid not null references public.households(id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  opened_at timestamptz not null default now(),
  primary key (household_id, year)
);

-- ============ monthly_plans ============
create table public.monthly_plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  month smallint not null check (month between 1 and 12),
  planned numeric(12,2) not null default 0,
  updated_at timestamptz not null default now(),
  unique (category_id, year, month)
);

create index monthly_plans_period_idx on public.monthly_plans(household_id, year, month);

create trigger monthly_plans_set_updated_at
  before update on public.monthly_plans
  for each row execute function public.set_updated_at();

-- ============ transactions ============
create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  category_id uuid not null references public.categories(id) on delete restrict,
  amount numeric(12,2) not null check (amount <> 0),
  spent_on date not null default current_date,
  note text,
  -- How it was entered: 'app', 'quick_add', 'claude', 'import'.
  source text not null default 'app',
  added_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index transactions_household_date_idx on public.transactions(household_id, spent_on desc);
create index transactions_category_idx on public.transactions(category_id);

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- ============ bonus_split_rules ============
create table public.bonus_split_rules (
  household_id uuid primary key references public.households(id) on delete cascade,
  debt_paydown_percent numeric(5,2) not null default 40,
  retirement_percent numeric(5,2) not null default 30,
  house_savings_percent numeric(5,2) not null default 30,
  updated_at timestamptz not null default now(),
  constraint bonus_split_percentages_sum_to_100
    check (debt_paydown_percent + retirement_percent + house_savings_percent = 100)
);

create trigger bonus_split_rules_set_updated_at
  before update on public.bonus_split_rules
  for each row execute function public.set_updated_at();

-- ============ cross-household guard ============
-- A foreign key only proves the category exists, not that it belongs to the
-- same household as the row pointing at it.
create or replace function public.check_category_household()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.categories
    where id = new.category_id and household_id = new.household_id
  ) then
    raise exception 'category does not belong to this household';
  end if;
  return new;
end;
$$;

create trigger monthly_plans_check_category
  before insert or update on public.monthly_plans
  for each row execute function public.check_category_household();

create trigger transactions_check_category
  before insert or update on public.transactions
  for each row execute function public.check_category_household();

-- ============ row level security ============
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.categories enable row level security;
alter table public.budget_years enable row level security;
alter table public.monthly_plans enable row level security;
alter table public.transactions enable row level security;
alter table public.bonus_split_rules enable row level security;

create policy "Members see their household"
  on public.households for select
  using (public.is_household_member(id));

create policy "Members rename their household"
  on public.households for update
  using (public.is_household_member(id))
  with check (public.is_household_member(id));

create policy "Members see who is in their household"
  on public.household_members for select
  using (public.is_household_member(household_id));

create policy "Members edit their own display name"
  on public.household_members for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "Members manage categories"
  on public.categories for all
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "Members see opened years"
  on public.budget_years for select
  using (public.is_household_member(household_id));

create policy "Members manage monthly plans"
  on public.monthly_plans for all
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "Members manage transactions"
  on public.transactions for all
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

create policy "Members manage the bonus split"
  on public.bonus_split_rules for all
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

-- Only the server-side functions below change membership, the join code or
-- the role, so clients may only touch these columns.
revoke update on public.households from authenticated;
revoke update on public.household_members from authenticated;

grant usage on schema public to authenticated;
grant select on public.households to authenticated;
grant update (name) on public.households to authenticated;
grant select on public.household_members to authenticated;
grant update (display_name) on public.household_members to authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select on public.budget_years to authenticated;
grant select, insert, update, delete on public.monthly_plans to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.bonus_split_rules to authenticated;

-- ============ opening a year ============
-- Called by the app whenever it shows a year. The first call for a year
-- writes that year's monthly plans from each category's default amount
-- (honoring seasonal months). Later calls do nothing, so plans edited during
-- the year are never overwritten. This is what lets the budget roll into
-- 2028, 2029 and on without anyone setting it up.
create or replace function public.ensure_year(p_year integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.my_household_id();
begin
  if hid is null then
    raise exception 'not a member of any household';
  end if;
  if p_year not between 2000 and 2100 then
    raise exception 'year out of range';
  end if;

  insert into public.budget_years (household_id, year)
  values (hid, p_year)
  on conflict do nothing;

  if not found then
    return;
  end if;

  insert into public.monthly_plans (household_id, category_id, year, month, planned)
  select
    c.household_id,
    c.id,
    p_year,
    m.month,
    case
      when c.seasonal_months is null or m.month = any (c.seasonal_months)
        then c.default_planned
      else 0
    end
  from public.categories c
  cross join generate_series(1, 12) as m(month)
  where c.household_id = hid and not c.is_archived
  on conflict (category_id, year, month) do nothing;
end;
$$;

-- A category added mid-year gets plans for the rest of every opened year.
create or replace function public.fill_plans_for_new_category()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.monthly_plans (household_id, category_id, year, month, planned)
  select
    new.household_id,
    new.id,
    y.year,
    m.month,
    case
      when new.seasonal_months is null or m.month = any (new.seasonal_months)
        then new.default_planned
      else 0
    end
  from public.budget_years y
  cross join generate_series(1, 12) as m(month)
  where y.household_id = new.household_id
    and make_date(y.year, m.month, 1) >= date_trunc('month', current_date)::date
  on conflict (category_id, year, month) do nothing;
  return new;
end;
$$;

create trigger categories_fill_plans
  after insert on public.categories
  for each row execute function public.fill_plans_for_new_category();

-- ============ join code ============
create or replace function public.regenerate_join_code()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  hid uuid := public.my_household_id();
  new_code text;
begin
  if not exists (
    select 1 from public.household_members
    where user_id = auth.uid() and household_id = hid and role = 'owner'
  ) then
    raise exception 'only the household owner can change the join code';
  end if;

  new_code := public.generate_join_code();
  update public.households set join_code = new_code where id = hid;
  return new_code;
end;
$$;

-- Lets the sign-up form check a code before creating the account, so a typo
-- gets a clear message. Reveals only whether a random 8-character code exists.
create or replace function public.join_code_exists(p_code text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.households where join_code = upper(trim(p_code))
  );
$$;

-- ============ new sign-ups ============
-- With a join code (passed as sign-up metadata), the new user joins that
-- household. Without one, they get a new household with a starter set of
-- categories. A wrong code fails the sign-up rather than quietly creating a
-- separate household.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  code text := upper(nullif(trim(new.raw_user_meta_data ->> 'join_code'), ''));
  display text := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');
  hid uuid;
begin
  if code is not null then
    select id into hid from public.households where join_code = code;
    if hid is null then
      raise exception 'That household code was not found. Check it and try again.';
    end if;

    insert into public.household_members (user_id, household_id, display_name, role)
    values (new.id, hid, display, 'member');
    return new;
  end if;

  insert into public.households (join_code, created_by)
  values (public.generate_join_code(), new.id)
  returning id into hid;

  insert into public.household_members (user_id, household_id, display_name, role)
  values (new.id, hid, display, 'owner');

  insert into public.bonus_split_rules (household_id) values (hid);

  insert into public.categories (household_id, name, tier, default_planned, seasonal_months, sort_order)
  values
    (hid, 'Salary', 'income', 0, null, 0),
    (hid, 'Other Income / Bonus', 'income', 0, null, 1),
    (hid, 'Mortgage / Rent', 'need', 0, null, 0),
    (hid, 'Utilities', 'need', 0, null, 1),
    (hid, 'Heating', 'need', 0, array[10,11,12,1,2,3]::smallint[], 2),
    (hid, 'Groceries', 'need', 0, null, 3),
    (hid, 'Gas', 'need', 0, null, 4),
    (hid, 'Insurance', 'need', 0, null, 5),
    (hid, 'Healthcare', 'need', 0, null, 6),
    (hid, 'Going Out', 'want', 0, null, 0),
    (hid, 'Subscriptions', 'want', 0, null, 1),
    (hid, 'Gifts', 'want', 0, null, 2),
    (hid, 'Clothes', 'want', 0, null, 3),
    (hid, 'Travel', 'want', 0, null, 4);

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============ function permissions ============
revoke execute on function public.generate_join_code() from public, anon, authenticated;
revoke execute on function public.check_category_household() from public, anon, authenticated;
revoke execute on function public.fill_plans_for_new_category() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.is_household_member(uuid) from public, anon;
revoke execute on function public.my_household_id() from public, anon;
revoke execute on function public.ensure_year(integer) from public, anon;
revoke execute on function public.regenerate_join_code() from public, anon;
revoke execute on function public.join_code_exists(text) from public;

grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.my_household_id() to authenticated;
grant execute on function public.ensure_year(integer) to authenticated;
grant execute on function public.regenerate_join_code() to authenticated;
grant execute on function public.join_code_exists(text) to anon, authenticated;
