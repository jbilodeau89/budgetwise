import Link from 'next/link'

export default function ErrorPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold">Sorry, something went wrong</h1>
      <p className="text-sm text-neutral-600">
        That link may have expired. Try logging in again, or request a new one.
      </p>
      <Link href="/login" className="text-sm underline">
        Back to log in
      </Link>
    </main>
  )
}
