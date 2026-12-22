'use client'

import Link from 'next/link'
import {useSession} from 'next-auth/react'

import {TRIAL_WORKSHEET_LIMIT} from '@/lib/ai/types'

export default function HomeCta() {
  const {data: session} = useSession()

  if (session && session.user) {
    return (
      <div className="mt-8 flex">
        <Link href="/dashboard" className="btn btn-primary sm:w-auto sm:px-8">
          Go to your dashboard
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link href="/signup" className="btn btn-primary sm:w-auto sm:px-8">
          Get started
        </Link>
        <Link href="/signin" className="btn btn-secondary sm:w-auto sm:px-8">
          Sign in
        </Link>
      </div>

      <p className="hint mt-4 max-w-[34rem] text-pretty">
        Free, no card. Your first {TRIAL_WORKSHEET_LIMIT} worksheets are read
        by AI with no setup. After that it stays free: add questions yourself,
        or connect your own AI provider and there is no limit.
      </p>
    </>
  )
}
