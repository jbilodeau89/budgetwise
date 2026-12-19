import { SignupForm } from './signup-form'

export default async function SignupPage({ searchParams }: PageProps<'/signup'>) {
  const { code } = await searchParams
  return <SignupForm initialCode={typeof code === 'string' ? code : ''} />
}
