'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { signup } from '@/lib/auth/actions'

const inputClass =
  'rounded-xl border border-neutral-300 bg-white px-4 py-3 text-base dark:border-neutral-700 dark:bg-neutral-900'

export function SignupForm({ initialCode }: { initialCode: string }) {
  const [state, formAction, pending] = useActionState(signup, undefined)
  const joining = initialCode !== ''

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center gap-6 px-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold">
          {joining ? 'Join your household' : 'Create your account'}
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          {joining
            ? 'You’ll share one budget with the rest of your household.'
            : 'Joining someone else’s budget? Enter the household code they gave you.'}
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <Field label="Your first name" htmlFor="display_name">
          <input id="display_name" name="display_name" autoComplete="given-name" required className={inputClass} />
        </Field>
        <Field label="Email" htmlFor="email">
          <input id="email" name="email" type="email" autoComplete="email" required className={inputClass} />
        </Field>
        <Field label="Password" htmlFor="password">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            className={inputClass}
          />
        </Field>
        <Field label={joining ? 'Household code' : 'Household code (optional)'} htmlFor="join_code">
          <input
            id="join_code"
            name="join_code"
            defaultValue={initialCode}
            autoCapitalize="characters"
            autoComplete="off"
            maxLength={8}
            className={`${inputClass} font-mono uppercase tracking-widest`}
          />
        </Field>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state?.message && <p className="text-sm text-green-700">{state.message}</p>}

        <button
          type="submit"
          disabled={pending}
          className="rounded-xl bg-neutral-900 px-4 py-3 text-base font-medium text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        >
          {pending ? 'Creating account…' : joining ? 'Join household' : 'Create account'}
        </button>
      </form>

      <p className="text-sm text-neutral-500">
        Already have an account?{' '}
        <Link href="/login" className="underline">
          Log in
        </Link>
      </p>
    </main>
  )
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
      </label>
      {children}
    </div>
  )
}
