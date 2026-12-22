'use client'

import Link from 'next/link'
import {useActionState} from 'react'

import {type FormState, requestPasswordReset} from '@/lib/auth/actions'

export default function ForgotForm({mailReady}: {mailReady: boolean}) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    requestPasswordReset,
    {},
  )

  if (!mailReady) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Forgot your password</h1>
        <p
          role="status"
          className="mt-6 rounded-xl border border-caution/40 bg-caution/10 px-3 py-2 text-sm text-pretty text-caution"
        >
          This site cannot send email yet, so password reset by email does not work.
          Ask the person who runs StudyBuddy to set it up.
        </p>
        <p className="hint mt-6">
          Remembered it?{' '}
          <Link href="/signin" className="text-accent">
            Sign in
          </Link>
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-col justify-center px-6 py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Forgot your password</h1>
      <p className="hint text-pretty">
        Give us the address you signed up with and we will email you a link to set a
        new one. This also works if you have only ever signed in with Google and want
        a password as well.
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
            {pending ? 'Sending…' : 'Email me a link'}
          </button>
        </form>
      )}

      <p className="hint mt-6">
        Remembered it?{' '}
        <Link href="/signin" className="text-accent">
          Sign in
        </Link>
      </p>
    </main>
  )
}
