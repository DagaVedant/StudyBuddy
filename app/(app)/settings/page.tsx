import Link from 'next/link'
import {redirect} from 'next/navigation'
import {PageHead} from '@/components/page-head'

import {auth} from '@/auth'
import {
  cloudExtractionEnabled,
  getCredentialSummary,
  getTrialState,
  operatorCloudEnabled,
} from '@/lib/ai/resolve'
import {db} from '@/lib/db'

import SettingsClient, {DeleteAccount} from './settings-client'

export const metadata = {title: 'Settings · StudyBuddy'}

export default async function SettingsPage() {
  const session = await auth()
  if (!session || !session.user || !session.user.id) redirect('/signin')

  const userId = session.user.id

  const [credentials, trial] = await Promise.all([
    getCredentialSummary(db, userId),
    getTrialState(db, userId),
  ])

  const listed = []

  for (const row of credentials) {
    listed.push({
      provider: row.provider,
      keyLast4: row.keyLast4,
      visionModelName: row.visionModelName,
      verified: row.verifiedAt !== null,
    })
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <div className="mb-8">
        <PageHead title="Settings" />
      </div>

      <SettingsClient
        showCloud={cloudExtractionEnabled()}
        trialOnCloud={operatorCloudEnabled()}
        credentials={listed}
        trial={{
          worksheetsRemaining: trial.worksheetsRemaining,
          explanationsRemaining: trial.explanationsRemaining,
        }}
      />

      <section aria-labelledby="profile-heading" className="mt-10">
        <h2 id="profile-heading" className="mb-3 text-lg font-semibold">
          Profile
        </h2>
        <Link href="/profile" className="btn btn-secondary sm:w-auto sm:px-6">
          Open your profile
        </Link>
      </section>

      {session.user.email && <DeleteAccount email={session.user.email} />}
    </main>
  )
}
