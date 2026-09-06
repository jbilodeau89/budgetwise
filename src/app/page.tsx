import Link from 'next/link'

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-3xl font-semibold">Household Budget Tracker</h1>
      <p className="text-neutral-600">
        Placeholder home page — the real marketing page (hero, features, live
        pricing) is built in the UI stage.
      </p>
      <div className="flex gap-4">
        <Link
          href="/signup"
          className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white"
        >
          Start free trial
        </Link>
        <Link
          href="/login"
          className="rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium"
        >
          Log in
        </Link>
      </div>
    </main>
  )
}
