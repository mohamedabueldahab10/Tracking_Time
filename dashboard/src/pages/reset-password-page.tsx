import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../components/button'
import { buttonClass } from '../components/button-class'
import { Field, FormError, Input } from '../components/field'
import { AuthLayout } from '../features/auth/auth-layout'
import { isManager } from '../features/auth/role'
import { useSession } from '../features/auth/session'
import { supabase } from '../lib/supabase'

/** Opened from the link in the reset email, by employees as well as managers. */
export function ResetPasswordPage() {
  const { loading, session } = useSession()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [saved, setSaved] = useState(false)
  const [forManager, setForManager] = useState(false)

  if (saved) {
    return (
      <AuthLayout
        title="Password saved"
        text={
          forManager
            ? 'Sign in with your new password.'
            : 'Open the Time Tracker app on your phone and sign in with it.'
        }
      >
        {forManager && (
          <Link to="/login" className={buttonClass('primary')}>
            Go to sign-in
          </Link>
        )}
      </AuthLayout>
    )
  }

  if (loading) return null
  if (!session) {
    return (
      <AuthLayout
        title="This link does not work"
        text="It is too old or was already used. Ask for a new one with “Forgot password?” in the app."
      />
    )
  }

  const submit = async () => {
    setPending(true)
    const { error: failure } = await supabase.auth.updateUser({ password })
    if (failure) {
      setError(
        failure.code === 'same_password'
          ? 'Choose a password that is different from the old one.'
          : 'The password was not saved. Try a longer one, or ask for a new link.',
      )
    } else {
      setForManager(isManager(session.access_token))
      setSaved(true)
      await supabase.auth.signOut()
    }
    setPending(false)
  }

  return (
    <AuthLayout title="Set a new password" text={`For ${session.user.email ?? 'your account'}.`}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        {error && <FormError>{error}</FormError>}
        <Field label="New password" hint="At least 8 characters.">
          <Input
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>
        <Button type="submit" look="primary" loading={pending} className="w-full">
          Save password
        </Button>
      </form>
    </AuthLayout>
  )
}
