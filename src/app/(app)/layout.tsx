import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/supabase/current-user'
import { getHousehold } from '@/lib/household'

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const user = await getCurrentUser()
  if (!user) {
    redirect('/login')
  }

  const household = await getHousehold()
  if (!household) {
    redirect('/error?reason=no-household')
  }

  return <>{children}</>
}
