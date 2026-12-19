import { cache } from 'react'
import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/supabase/current-user'

export type HouseholdContext = {
  id: string
  name: string
  joinCode: string
  myRole: 'owner' | 'member'
  members: { userId: string; displayName: string | null; role: 'owner' | 'member' }[]
}

/** The signed-in user's household, or null if signed out or not in one. */
export const getHousehold = cache(async (): Promise<HouseholdContext | null> => {
  const user = await getCurrentUser()
  if (!user) return null

  const supabase = await createClient()
  const { data: me } = await supabase
    .from('household_members')
    .select('household_id, role')
    .eq('user_id', user.id)
    .maybeSingle()
  if (!me) return null

  const [{ data: household }, { data: members }] = await Promise.all([
    supabase.from('households').select('id, name, join_code').eq('id', me.household_id).single(),
    supabase
      .from('household_members')
      .select('user_id, display_name, role')
      .eq('household_id', me.household_id)
      .order('joined_at'),
  ])
  if (!household) return null

  return {
    id: household.id,
    name: household.name,
    joinCode: household.join_code,
    myRole: me.role,
    members: (members ?? []).map((m) => ({
      userId: m.user_id,
      displayName: m.display_name,
      role: m.role,
    })),
  }
})

/** Today's year and month (1-12) in the household's time zone. */
export function currentPeriod(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: process.env.HOUSEHOLD_TIME_ZONE || 'America/New_York',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return { year: get('year'), month: get('month') }
}

/**
 * Makes sure a budget year exists. The first visit in a new year sets up all
 * twelve months from each category's default amount; later calls do nothing.
 */
export const ensureYear = cache(async (year: number) => {
  const supabase = await createClient()
  const { error } = await supabase.rpc('ensure_year', { p_year: year })
  if (error) throw new Error(`Could not open ${year}: ${error.message}`)
})
