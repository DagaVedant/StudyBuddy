import Link from 'next/link'

import {FormSheet} from '@/components/form-sheet'
import {findResetTarget} from '@/lib/auth/identity'
import {db} from '@/lib/db'

import ResetForm from './reset-form'

export const metadata = {title: 'Set a new password · StudyBuddy'}

type Params = {params: Promise<{token: string}>}

export default async function ResetPasswordPage({params}: Params) {
  const {token} = await params

  const target = await findResetTarget(db, token)

  return (
    <FormSheet title="Set a new password">
      {target ? (
        <>
          <ResetForm token={token} />
        </>
      ) : (
        <>
          <p className="hint text-pretty">
            This link has expired or was already used
          </p>
          <Link href="/forgot" className="btn btn-primary mt-6">
            Send me another
          </Link>
        </>
      )}
    </FormSheet>
  )
}
