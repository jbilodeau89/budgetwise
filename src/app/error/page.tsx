import Link from 'next/link'

export default async function ErrorPage({ searchParams }: PageProps<'/error'>) {
  const { reason } = await searchParams
  const noHousehold = reason === 'no-household'

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-xl font-semibold">
        {noHousehold ? 'Your account isn’t linked to a household' : 'Sorry, something went wrong'}
      </h1>
      <p className="text-sm text-neutral-600">
        {noHousehold
          ? 'This can happen with an account made before the household update. Ask the household owner for help.'
          : 'That link may have expired. Try logging in again, or request a new one.'}
      </p>
      <Link href="/login" className="text-sm underline">
        Back to log in
      </Link>
    </main>
  )
}
