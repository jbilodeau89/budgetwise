import { getCurrentUser } from '@/lib/supabase/current-user'
import { logout } from '@/lib/auth/actions'

export default async function DashboardPage() {
  const user = await getCurrentUser()

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-semibold">You&apos;re in, {user?.email}</h1>
      <p className="text-sm text-neutral-600">
        The monthly budget view is built in the next stage.
      </p>
      <form action={logout}>
        <button type="submit" className="text-sm underline">
          Log out
        </button>
      </form>
    </main>
  )
}
