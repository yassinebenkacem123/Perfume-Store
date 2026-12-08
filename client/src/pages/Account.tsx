import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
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
          autoComplete={autoComplete} minLength={minLength}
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
  const heading = registering ? 'Create an account' : 'Sign in'
  const [mismatch, setMismatch] = useState(false)
  const [status, setStatus] = useState('')

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const password = form.elements.namedItem('password') as HTMLInputElement
    const confirmation = form.elements.namedItem('confirm-password') as HTMLInputElement | null

    if (confirmation && password.value !== confirmation.value) {
      setMismatch(true)
      confirmation.focus()
      return
    }

    form.reset()
    setStatus(registering ? 'Account registration is currently unavailable.' : 'Sign-in is currently unavailable.')
  }

  return (
    <section className="container account-page" aria-labelledby="account-title">
      <div className="account-layout">
        <div className="account-art" aria-hidden="true">
          <img src="/images/values.webp" alt="" width="627" height="627" />
        </div>
        <div className="account-panel">
          <h1 id="account-title">{heading}</h1>
          <form className="account-form" onSubmit={submit} onInput={() => {
            setMismatch(false)
            setStatus('')
          }}>
            {registering && (
              <div className="account-field">
                <label htmlFor="full-name">Full name</label>
                <input id="full-name" name="name" autoComplete="name" required />
              </div>
            )}
            <div className="account-field">
              <label htmlFor="account-email">Email address</label>
              <input id="account-email" name="email" type="email" autoComplete="email" required />
            </div>
            <PasswordField id="password" label="Password" autoComplete={registering ? 'new-password' : 'current-password'}
              minLength={registering ? 8 : undefined} message={registering ? 'Use at least 8 characters.' : undefined} />
            {registering && (
              <PasswordField id="confirm-password" label="Confirm password" autoComplete="new-password"
                invalid={mismatch} message={mismatch ? 'Passwords do not match.' : undefined} />
            )}
            <button className="button" type="submit">{heading}</button>
            <p className="account-status" role="status">{status}</p>
          </form>
          <p className="account-switch">
            {registering ? 'Already have an account? ' : 'New to ParfumStore? '}
            <Link to={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create an account'}</Link>
          </p>
        </div>
      </div>
    </section>
  )
}
