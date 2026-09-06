do $$
begin
  if not exists (select 1 from pg_type where typname = 'subscription_status') then
    create type subscription_status as enum ('incomplete', 'trialing', 'active', 'past_due', 'canceled');
  end if;
  if not exists (select 1 from pg_type where typname = 'billing_plan') then
    create type billing_plan as enum ('monthly', 'annual');
  end if;
end$$;

create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status subscription_status not null default 'incomplete',
  plan billing_plan,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

alter table public.subscriptions enable row level security;

-- Read-only from the client. Status changes come from the Stripe webhook
-- (server, using the service role key, which bypasses RLS) in a later stage.
create policy "Users view their own subscription"
  on public.subscriptions
  for select
  using (auth.uid() = user_id);

grant select on public.subscriptions to authenticated;

-- Seed a subscriptions row alongside the existing categories/bonus-split seed
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.bonus_split_rules (user_id)
  values (new.id);

  insert into public.subscriptions (user_id)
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
