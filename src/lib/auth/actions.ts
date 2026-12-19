'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type AuthFormState = { error?: string; message?: string } | undefined

export async function login(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const email = (formData.get('email') as string)?.trim()
  const password = formData.get('password') as string

  if (!email || !password) {
    return { error: 'Enter your email and password.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return { error: error.message }
  }

  redirect('/dashboard')
}

export async function signup(
  _prevState: AuthFormState,
  formData: FormData
): Promise<AuthFormState> {
  const displayName = (formData.get('display_name') as string)?.trim()
  const email = (formData.get('email') as string)?.trim()
  const password = formData.get('password') as string
  const joinCode = (formData.get('join_code') as string)?.trim().toUpperCase()

  if (!displayName || !email || !password) {
    return { error: 'Enter your name, email and a password.' }
  }
  if (password.length < 8) {
    return { error: 'Password must be at least 8 characters.' }
  }

  const supabase = await createClient()

  if (joinCode) {
    const { data: exists } = await supabase.rpc('join_code_exists', { p_code: joinCode })
    if (!exists) {
      return { error: 'That household code was not found. Check it and try again.' }
    }
  }

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/confirm`,
      data: { display_name: displayName, ...(joinCode ? { join_code: joinCode } : {}) },
    },
  })

  if (error) {
    return { error: error.message }
  }

  if (!data.session) {
    return {
      message: 'Check your email to confirm your account, then log in.',
    }
  }

  redirect('/dashboard')
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
