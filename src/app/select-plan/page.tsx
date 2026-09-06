import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/supabase/current-user'
import { getSubscriptionStatus, hasAppAccess } from '@/lib/supabase/subscription'
import { logout } from '@/lib/auth/actions'

export default async function SelectPlanPage() {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  const status = await getSubscriptionStatus(user.id)
  if (hasAppAccess(status)) {
    redirect('/dashboard')
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-8 px-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">Choose your plan</h1>
        <p className="mt-2 text-sm text-neutral-600">
          Start a 14-day free trial. Cancel anytime.
        </p>
      </div>

      <div className="grid w-full gap-4 sm:grid-cols-2">
        <PlanCard title="Monthly" />
        <PlanCard title="Annual" />
      </div>

      <p className="text-xs text-neutral-500">
        Stripe checkout connects in the next stage — these buttons are placeholders.
      </p>

      <form action={logout}>
        <button type="submit" className="text-sm underline">
          Log out
        </button>
      </form>
    </main>
  )
}

function PlanCard({ title }: { title: string }) {
  return (
    <div className="rounded-lg border border-neutral-300 p-6">
      <h2 className="text-lg font-medium">{title}</h2>
      <button
        type="button"
        disabled
        className="mt-4 w-full rounded-md bg-neutral-200 px-4 py-2 text-sm text-neutral-500"
      >
        Start free trial (coming soon)
      </button>
    </div>
  )
}
