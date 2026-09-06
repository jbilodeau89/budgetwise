import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/supabase/current-user'
import { getSubscriptionStatus, hasAppAccess } from '@/lib/supabase/subscription'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  const status = await getSubscriptionStatus(user.id)
  if (!hasAppAccess(status)) {
    redirect('/select-plan')
  }

  return <>{children}</>
}
