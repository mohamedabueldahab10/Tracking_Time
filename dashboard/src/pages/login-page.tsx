import { useState } from 'react'
import { Navigate } from 'react-router'
import { Button } from '../components/button'
import { Field, FormError, Input } from '../components/field'
import { AuthLayout } from '../features/auth/auth-layout'
import { isManager } from '../features/auth/role'
import { signIn, useSession } from '../features/auth/session'

export function LoginPage() {
  const { session } = useSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (session && isManager(session.access_token)) return <Navigate to="/" replace />

  const submit = async () => {
    setPending(true)
    setError(await signIn(email.trim(), password))
    setPending(false)
  }

  return (
    <AuthLayout title="Sign in" text="With your manager account.">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        {error && <FormError>{error}</FormError>}
        <Field label="Email">
          <Input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" look="primary" loading={pending} className="w-full">
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
