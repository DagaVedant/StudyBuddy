'use client'

import Link from 'next/link'
import {useActionState} from 'react'

import {FormSheet} from '@/components/form-sheet'
import {type FormState, requestPasswordReset} from '@/lib/auth/actions'

export default function ForgotForm({mailReady}: {mailReady: boolean}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    requestPasswordReset,
    {},
  )

  if (!mailReady) {
    return (
      <FormSheet title="Forgot your password">
        <p
          role="status"
          className="mt-6 rounded-xl border border-caution/40 bg-caution/10 px-3 py-2 text-sm text-pretty text-caution"
        >
          Password reset isn&apos;t working yet because this site can&apos;t send email.
        </p>
        <p className="hint mt-6">
          Remembered it?{' '}
          <Link href="/signin" className="text-accent">
            Sign in
          </Link>
        </p>
      </FormSheet>
    )
  }

  return (
    <FormSheet title="Forgot your password">
      <p className="hint text-pretty">
        We&apos;ll email you a link to set a new one
      </p>

      {state.error && (
        <p
          role="alert"
          className="mt-6 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {state.error}
        </p>
      )}

      {state.message && (
        <p role="status" className="mt-6 text-pretty text-sm">
          {state.message}
        </p>
      )}

      {!state.message && (
        <form action={action} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="field"
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={pending}>
            {pending ? 'Sending...' : 'Email me a link'}
          </button>
        </form>
      )}

      <p className="hint mt-6">
        Remembered it?{' '}
        <Link href="/signin" className="text-accent">
          Sign in
        </Link>
      </p>
    </FormSheet>
  )
}
