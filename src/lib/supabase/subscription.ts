import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import type { Enums } from '@/lib/supabase/types'

type SubscriptionStatus = Enums<'subscription_status'>

const ACTIVE_STATUSES: SubscriptionStatus[] = ['trialing', 'active']

export const getSubscriptionStatus = cache(
  async (userId: string): Promise<SubscriptionStatus | null> => {
    const supabase = await createClient()
    const { data } = await supabase
      .from('subscriptions')
      .select('status')
      .eq('user_id', userId)
      .single()

    return data?.status ?? null
  }
)

export function hasAppAccess(status: SubscriptionStatus | null) {
  return status !== null && ACTIVE_STATUSES.includes(status)
}
