import { isAxiosError } from 'axios'
import { Eye, EyeOff } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify/unstyled'
import { accountApi } from '../services/accountApi'
import type { AccountProfile } from '../services/accountApi'
import './account.css'

interface PasswordFieldProps {
  id: string
  label: string
  autoComplete: 'current-password' | 'new-password'
  minLength?: number
  message?: string
  invalid?: boolean
}

function PasswordField({ id, label, autoComplete, minLength, message, invalid }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="account-field">
      <label htmlFor={id}>{label}</label>
      <div className="account-password">
        <input id={id} name={id} type={visible ? 'text' : 'password'} required
          autoComplete={autoComplete} minLength={minLength} maxLength={128}
          aria-invalid={invalid || undefined} aria-describedby={message ? `${id}-message` : undefined} />
        <button className="icon-button" type="button" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          aria-controls={id} onClick={() => setVisible(!visible)}>
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {message && <p id={`${id}-message`} className={invalid ? 'account-error' : undefined}>{message}</p>}
    </div>
  )
}

export function Account({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'
  const [profile, setProfile] = useState<AccountProfile | null>(null)
  const [phase, setPhase] = useState<'checking' | 'idle' | 'submitting' | 'signing-out'>('checking')
  const busy = phase !== 'idle'
  const [mismatch, setMismatch] = useState(false)
  const [status, setStatus] = useState('')
  const heading = profile ? 'My account' : registering ? 'Create an account' : 'Sign in'

  useEffect(() => {
    const controller = new AbortController()
    accountApi.session(controller.signal)
      .then((account) => { if (!controller.signal.aborted) setProfile(account) })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('Could not check your session. You can try signing in.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setPhase('idle')
      })
    return () => controller.abort()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const password = String(fields.get('password'))

    if (registering && password !== fields.get('confirm-password')) {
      setMismatch(true)
      form.querySelector<HTMLInputElement>('#confirm-password')?.focus()
      return
    }

    setPhase('submitting')
    setStatus('')
    try {
      const credentials = { email: String(fields.get('email')).trim(), password }
      const account = registering
        ? await accountApi.register({ ...credentials, name: String(fields.get('name')).trim() })
        : await accountApi.login(credentials)
      form.reset()
      setProfile(account)
      toast.success(registering ? 'Your account was created. Welcome!' : 'You signed in successfully.')
    } catch (error) {
      const code = isAxiosError(error) ? error.response?.status : undefined
      let message = 'Could not reach the account service. Please try again.'
      if (code === 401) message = 'The email or password is incorrect.'
      if (code === 409) message = 'An account already uses this email. Sign in instead.'
      if (code === 400) message = 'Check your details and try again.'
      toast.error(message, { role: 'alert', toastId: message })
    } finally {
      setPhase('idle')
    }
  }

  async function logout() {
    setPhase('signing-out')
    setStatus('')
    try {
      await accountApi.logout()
      setProfile(null)
      toast.success('You signed out.')
    } catch {
      toast.error('Could not sign out. Please try again.', { role: 'alert', toastId: 'sign-out-error' })
    } finally {
      setPhase('idle')
    }
  }

  return (
    <section className="container account-page" aria-labelledby="account-title">
      <div className="account-layout">
        <div className="account-art" aria-hidden="true">
          <img src="/images/values.webp" alt="" width="627" height="627" />
        </div>
        <div className="account-panel">
          <h1 id="account-title">{heading}</h1>
          {profile ? (
            <div className="account-profile">
              <p><strong>{profile.name}</strong><br />{profile.email}</p>
              {profile.admin && <Link className="button" to="/admin">Manage products</Link>}
              <Link className="button" to="/shop">Continue shopping</Link>
              <button className="button button-outline" type="button" disabled={busy} onClick={logout}>
                {phase === 'signing-out' ? 'Signing out...' : 'Sign out'}
              </button>
            </div>
          ) : <>
          <form className="account-form" onSubmit={submit} aria-busy={busy} onInput={() => {
            setMismatch(false)
            setStatus('')
          }}>
            {registering && (
              <div className="account-field">
                <label htmlFor="full-name">Full name</label>
                <input id="full-name" name="name" autoComplete="name" maxLength={120} required />
              </div>
            )}
            <div className="account-field">
              <label htmlFor="account-email">Email address</label>
              <input id="account-email" name="email" type="email" autoComplete="email" maxLength={254} required />
            </div>
            <PasswordField id="password" label="Password" autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined} message={registering ? 'Use at least 8 characters.' : undefined} />
            {registering && (
              <PasswordField id="confirm-password" label="Confirm password" autoComplete="new-password"
                invalid={mismatch} message={mismatch ? 'Passwords do not match.' : undefined} />
            )}
            <button className="button" type="submit" disabled={busy}>
              {phase === 'submitting' ? (registering ? 'Creating account...' : 'Signing in...') : heading}
            </button>
          </form>
          <p className="account-switch">
            {registering ? 'Already have an account? ' : 'New to ParfumStore? '}
            <Link to={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create an account'}</Link>
          </p>
          </>}
          <p className="account-status" role="status">{status}</p>
        </div>
      </div>
    </section>
  )
}
