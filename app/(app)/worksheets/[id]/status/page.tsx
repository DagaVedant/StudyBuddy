import {and, asc, desc, eq} from 'drizzle-orm'
import Link from 'next/link'
import {notFound, redirect} from 'next/navigation'
import {after} from 'next/server'

import {auth} from '@/auth'
import {ReadingDesk} from '@/components/reading-desk'
import {WrittenWords} from '@/components/written-words'
import {db} from '@/lib/db'
import {attempts, processingJobs, questions, worksheets} from '@/lib/schema'
import {queueDepth} from '@/lib/queue'
import {phaseFor} from '@/lib/worker/apply'
import {kickDrain} from '@/lib/worker/jobs'
import {destination, findSample} from '@/lib/upload'

import {GoManualButton, SampleRunner} from './status-client'

export const metadata = {title: 'Processing · StudyBuddy'}

export const revalidate = 0

export default async function StatusPage({
  params,
  searchParams,
}: {
  params: Promise<{id: string}>
  searchParams: Promise<{sample?: string}>
}) {
  const {id} = await params
  const sample = findSample((await searchParams).sample)

  const session = await auth()
  if (!session || !session.user || !session.user.id) redirect('/signin')

  const [[worksheet], found, markup] = await Promise.all([
    db.select().from(worksheets).where(eq(worksheets.id, id)).limit(1),
    db
      .select({id: questions.id, promptText: questions.promptText})
      .from(questions)
      .where(eq(questions.worksheetId, id))
      .orderBy(asc(questions.ordinal)),
    db
      .select({id: attempts.id})
      .from(attempts)
      .innerJoin(questions, eq(attempts.questionId, questions.id))
      .where(and(eq(questions.worksheetId, id), eq(attempts.source, 'markup')))
      .limit(1),
  ])

  if (!worksheet || worksheet.userId !== session.user.id) notFound()

  let lines = []
  for (let question of found) lines.push(question.promptText.replace(/\s+/g, ' '))

  if (sample && worksheet.status === 'awaiting_review' && found.length > 0) {
    return (
      <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:py-14">
        <h1 className="text-balance font-semibold tracking-tight text-3xl leading-tight">
          <WrittenWords text="Working on it" delay={300} />
        </h1>

        <SampleRunner
          worksheetId={id}
          title={worksheet.title}
          lines={lines}
          holdMs={sample.seconds * 1000}
        />
      </main>
    )
  }

  const target = destination(id, {
    status: worksheet.status,
    questionCount: found.length,
    markedCount: markup.length,
  })
  if (target.href !== '/worksheets/' + id + '/status') redirect(target.href)

  const [job] = await db
    .select()
    .from(processingJobs)
    .where(eq(processingJobs.worksheetId, id))
    .orderBy(desc(processingJobs.createdAt))
    .limit(1)

  const depth = await queueDepth(db, 'server')

  if (depth.pending > 0 || depth.staleRunning > 0) {
    after(() => kickDrain('status page'))
  }

  let failed = worksheet.status === 'failed'
  let progress = 0
  let jobError = 'Processing failed.'

  if (job) {
    if (job.status === 'failed') failed = true
    progress = job.progress
    if (job.error) jobError = job.error
  }

  const percent = Math.round(progress * 100)

  const phase = phaseFor(progress)

  const expected = worksheet.expectedQuestionCount
  const countIsTrustworthy = !expected || found.length < expected
  const stillReading = phase === 'reading' && countIsTrustworthy

  const stalled = !job && worksheet.status === 'uploading'

  let progressNote: string

  if (stalled) {
    progressNote =
      "This upload didn't finish. Upload it again, or add its questions by hand."
  } else if (stillReading) {
    let noun = 'questions'
    if (found.length === 1) noun = 'question'

    progressNote = 'Reading your worksheet, ' + found.length + ' ' + noun + ' found'
  } else if (phase === 'classifying') {
    progressNote = 'Sorting the questions into topics'
  } else {
    progressNote = 'Checking for missed questions'
  }

  if (!stalled && depth.pending > 1) {
    progressNote = progressNote + '. ' + depth.pending + ' worksheets are ahead of yours.'
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-10 sm:py-14">
      <h1 className="text-balance font-semibold tracking-tight text-3xl leading-tight">
        <WrittenWords text={failed ? 'Something went wrong' : 'Working on it'} delay={300} />
      </h1>

      {failed ? (
        <>
          <p className="hint text-pretty">{worksheet.title}</p>
          <p className="mt-6 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
            {jobError}
            {worksheet.tierUsed === 'trial' &&
              " This didn't use up a trial worksheet."}
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={'/worksheets/' + id + '/edit'}
              className="btn btn-primary sm:w-auto sm:px-6"
            >
              Add questions manually
            </Link>
            <Link href="/dashboard" className="btn btn-secondary sm:w-auto sm:px-6">
              Back to dashboard
            </Link>
          </div>
        </>
      ) : (
        <>
          <ReadingDesk
            title={worksheet.title}
            lines={lines}
            percent={percent}
            live={!stalled}
          />

          <p aria-live="polite" className="mt-3 text-pretty">
            {progressNote}
          </p>

          {!stalled && <p className="hint text-pretty">You can close this page</p>}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            {stalled && <GoManualButton worksheetId={id} />}
            <Link href="/dashboard" className="btn btn-secondary sm:w-auto sm:px-6">
              Back to dashboard
            </Link>
          </div>
        </>
      )}
    </main>
  )
}
