import {eq} from 'drizzle-orm'
import Link from 'next/link'
import {redirect} from 'next/navigation'
import {PageHead} from '@/components/page-head'

import {auth} from '@/auth'
import {db} from '@/lib/db'
import {topics} from '@/lib/schema'
import {countReviewQueue, getDueCards} from '@/lib/review'

import ReviewSession from './review-client'

export const metadata = {title: 'Review · StudyBuddy'}

const SITTING = 20

export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{topic?: string | string[]}>
}) {
  const session = await auth()
  if (!session || !session.user || !session.user.id) redirect('/signin')

  const raw = (await searchParams).topic

  let requested: string | undefined = undefined
  if (Array.isArray(raw)) requested = raw[0]
  else if (raw) requested = raw

  let topic = null

  if (requested) {
    const found = await db
      .select({id: topics.id, name: topics.name})
      .from(topics)
      .where(eq(topics.id, requested))
      .limit(1)

    if (found.length > 0) topic = found[0]
  }

  let topicId = null
  if (topic) topicId = topic.id

  const [queue, waiting] = await Promise.all([
    getDueCards(db, session.user.id, SITTING, new Date(), topicId),
    countReviewQueue(db, session.user.id, new Date(), topicId),
  ])

  let heading = 'Nothing due today'

  if (topic) {
    heading = topic.name
  } else if (waiting > 0) {
    let noun = 'questions'
    if (waiting === 1) noun = 'question'

    heading = waiting + ' ' + noun + ' due'
  }

  let topicName = null
  if (topic) topicName = topic.name

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10 max-md:py-4">
      <PageHead title={heading} />

      {topic && (
        <p className="hint text-pretty">
          <Link href="/review" className="text-accent">
            Review all topics
          </Link>
        </p>
      )}

      {waiting > queue.length && (
        <p className="hint tabular-nums">First {queue.length} of {waiting}</p>
      )}

      <div className="mt-6 max-md:mt-4">
        <ReviewSession key={topicId || 'all'} items={queue} topicName={topicName} />
      </div>
    </main>
  )
}
