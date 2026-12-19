import { createClient } from '@/lib/supabase/server'
import { currentPeriod, ensureYear, getHousehold } from '@/lib/household'
import { logout } from '@/lib/auth/actions'

// Placeholder home screen for the foundation step: proves the shared
// household and the year roll-over work. The real phone-first home screen
// replaces this in the next step.
export default async function DashboardPage() {
  const household = (await getHousehold())!
  const { year, month } = currentPeriod()
  await ensureYear(year)

  const supabase = await createClient()
  const monthStart = `${year}-${String(month).padStart(2, '0')}-01`
  const nextMonth = month === 12 ? `${year + 1}-01-01` : `${year}-${String(month + 1).padStart(2, '0')}-01`

  const [{ data: plans }, { data: spent }] = await Promise.all([
    supabase
      .from('monthly_plans')
      .select('planned, categories!inner(tier, is_archived)')
      .eq('year', year)
      .eq('month', month)
      .neq('categories.tier', 'income')
      .eq('categories.is_archived', false),
    supabase
      .from('transactions')
      .select('amount, categories!inner(tier)')
      .gte('spent_on', monthStart)
      .lt('spent_on', nextMonth)
      .neq('categories.tier', 'income'),
  ])

  const planned = (plans ?? []).reduce((sum, p) => sum + Number(p.planned), 0)
  const actual = (spent ?? []).reduce((sum, t) => sum + Number(t.amount), 0)
  const left = planned - actual
  const money = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
  const monthName = new Date(year, month - 1, 1).toLocaleString('en-US', { month: 'long' })
  const inviteLink = `${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/signup?code=${household.joinCode}`
  const alone = household.members.length < 2

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-8">
      <header className="flex items-baseline justify-between">
        <h1 className="text-lg font-semibold">{household.name}</h1>
        <span className="text-sm text-neutral-500">
          {household.members.map((m) => m.displayName ?? 'Member').join(' & ')}
        </span>
      </header>

      <section className="rounded-2xl bg-neutral-100 p-6 text-center dark:bg-neutral-900">
        <p className="text-sm text-neutral-500">Left to spend in {monthName}</p>
        <p className={`mt-1 text-5xl font-semibold tabular-nums ${left < 0 ? 'text-red-600' : ''}`}>
          {money(left)}
        </p>
        <p className="mt-2 text-sm text-neutral-500">
          {money(actual)} spent of {money(planned)} planned
        </p>
      </section>

      {alone && (
        <section className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
          <h2 className="font-medium">Add your spouse</h2>
          <p className="mt-1 text-sm text-neutral-500">
            Send them this link, or have them enter the code when they create an account.
          </p>
          <p className="mt-3 text-center font-mono text-2xl tracking-[0.3em]">{household.joinCode}</p>
          <p className="mt-2 break-all text-center text-xs text-neutral-500">{inviteLink}</p>
        </section>
      )}

      <p className="text-center text-sm text-neutral-500">
        The full home screen and quick add arrive in the next step.
      </p>

      <form action={logout} className="mt-auto text-center">
        <button type="submit" className="text-sm text-neutral-500 underline">
          Log out
        </button>
      </form>
    </main>
  )
}
