import {and, desc, eq, sql} from 'drizzle-orm'
import Link from 'next/link'
import {notFound, redirect} from 'next/navigation'

import {auth} from '@/auth'
import {AccuracyLabel, Meter} from '@/components/meter'
import {db} from '@/lib/db'
import {summarize} from '@/lib/ranking'
import {answerChoices, attempts, questionTopics, questions, topics, worksheets} from '@/lib/schema'
import {CHOICE_ORDER} from '@/lib/questions/queries'
import {pathBySlug} from '@/lib/taxonomy'
import {countGenerated, getLesson, hasOwnExtractedQuestions} from '@/lib/practice'
import {Prose} from '@/components/prose'
import {RevisitQuestion} from '@/components/revisit-question'
import {WrittenWords} from '@/components/written-words'
import {GenerateLessonButton} from '@/components/generate-lesson'
import {GeneratePracticeButton} from '@/components/generate-practice'

export const metadata = {title: 'Topic · StudyBuddy'}
export const dynamic = 'force-dynamic'

export default async function TopicPage({
  params,
}: {
  params: Promise<{topicId: string}>
}) {
  const {topicId} = await params

  const session = await auth()
  if (!session || !session.user || !session.user.id) redirect('/signin')
  const userId = session.user.id

  const [topic] = await db.select().from(topics).where(eq(topics.id, topicId)).limit(1)
  if (!topic) notFound()

  let path = pathBySlug().get(topic.slug)
  if (!path) path = topic.name
  const lesson = await getLesson(db, topicId, userId)
  const generated = await countGenerated(db, userId, topicId)
  const hasQuestions = await hasOwnExtractedQuestions(db, userId, topicId)

  const [tally] = await db
    .select({
      correct: sql<number>`count(*) filter (where ${attempts.outcome} = 'correct')::int`,
      unsure: sql<number>`count(*) filter (where ${attempts.outcome} = 'unsure')::int`,
      wrong: sql<number>`count(*) filter (where ${attempts.outcome} = 'wrong')::int`,
    })
    .from(attempts)
    .innerJoin(questionTopics, eq(questionTopics.questionId, attempts.questionId))
    .innerJoin(questions, eq(questions.id, attempts.questionId))
    .where(
      and(
        eq(attempts.userId, userId),
        eq(questionTopics.topicId, topicId),
        eq(questions.origin, 'extracted'),
      ),
    )

  const stats = summarize({
    topicId,
    topicName: topic.name,
    topicPath: path,
    subjectRoot: topic.subjectRoot,
    trend: null,
    correct: tally.correct,
    unsure: tally.unsure,
    wrong: tally.wrong,
  })

  const vault = await db
    .select({
      questionId: questions.id,
      promptText: questions.promptText,
      outcome: attempts.outcome,
      answeredAt: attempts.createdAt,
      selectedChoiceId: attempts.selectedChoiceId,
      freeText: attempts.freeTextAnswer,
      worksheetTitle: worksheets.title,
    })
    .from(attempts)
    .innerJoin(questions, eq(questions.id, attempts.questionId))
    .innerJoin(questionTopics, eq(questionTopics.questionId, questions.id))
    .innerJoin(worksheets, eq(worksheets.id, questions.worksheetId))
    .where(
      and(
        eq(attempts.userId, userId),
        eq(questionTopics.topicId, topicId),
        sql`${attempts.outcome} in ('wrong','unsure')`,
      ),
    )
    .orderBy(desc(attempts.createdAt))
    .limit(50)

  let anyChosen = false
  for (const row of vault) {
    if (row.selectedChoiceId) anyChosen = true
  }

  let choiceRows: {
    id: string
    label: string
    text: string
    isCorrect: boolean
    questionId: string
  }[] = []

  if (anyChosen) {
    choiceRows = await db
      .select({
        id: answerChoices.id,
        label: answerChoices.label,
        text: answerChoices.text,
        isCorrect: answerChoices.isCorrect,
        questionId: answerChoices.questionId,
      })
      .from(answerChoices)
      .innerJoin(questions, eq(questions.id, answerChoices.questionId))
      .innerJoin(questionTopics, eq(questionTopics.questionId, questions.id))
      .where(eq(questionTopics.topicId, topicId))
      .orderBy(...CHOICE_ORDER)
  }

  let lessonModel = 'a model'
  if (lesson && lesson.model) lessonModel = lesson.model

  let practiceLine =
    'This writes new questions on the same topic so there is something to practise once you have worked through your own.'

  if (generated > 0) {
    practiceLine =
      generated +
      ' written for you so far. They sit in your review queue alongside the questions you missed, and they are kept out of your accuracy, because a model wrote the answer key.'
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <nav aria-label="Breadcrumb" className="mb-4 text-sm">
        <Link
          href="/dashboard"
          className="btn-compact text-muted hover:text-fg"
        >
          Dashboard
        </Link>
      </nav>

      <h1 className="text-balance font-display text-3xl leading-tight">
        <WrittenWords text={topic.name} delay={300} />
      </h1>
      <p className="hint mb-6 text-pretty">{path}</p>

      <section aria-labelledby="mastery-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="mastery-heading" className="text-lg font-semibold">
            Accuracy
          </h2>
          <AccuracyLabel
            accuracy={stats.accuracy}
            ranked={stats.ranked}
            attempts={stats.attempts}
          />
        </div>

        <div className="mt-3">
          <Meter accuracy={stats.accuracy} ranked={stats.ranked} label={topic.name} />
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div>
            <dt className="text-muted">Got it</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums">{stats.correct}</dd>
          </div>
          <div>
            <dt className="text-muted">Unsure</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums">{stats.unsure}</dd>
          </div>
          <div>
            <dt className="text-muted">Missed</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums">{stats.wrong}</dd>
          </div>
        </dl>

        {!stats.ranked && (
          <p className="hint text-pretty">
            Not enough answers here yet to call this a strength or a weakness.
          </p>
        )}
      </section>

      {!lesson && (
        <section aria-labelledby="lesson-heading" className="mt-6">
          <h2 id="lesson-heading" className="text-lg font-semibold">
            How this works
          </h2>
          {hasQuestions ? (
            <>
              <p className="hint mt-1 text-pretty">
                Nobody has written an explanation for this topic yet.
              </p>
              <div className="mt-3">
                <GenerateLessonButton topicId={topicId} />
              </div>
            </>
          ) : (
            <p className="hint mt-1 text-pretty">
              You have no questions filed under this topic yet, so there is nothing
              to write a lesson from.
            </p>
          )}
        </section>
      )}

      {lesson && (
        <section aria-labelledby="lesson-heading" className="mt-6">
          <h2 id="lesson-heading" className="text-lg font-semibold">
            How this works
          </h2>

          <div className="mt-3">
            <Prose markdown={lesson.bodyMd} />
          </div>

          {lesson.examples.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold">Worked examples</h3>
              <ol className="mt-2 space-y-4">
                {lesson.examples.map((example, index) => (
                  <li key={index} className="rounded-xl p-3">
                    <p className="text-pretty text-sm font-medium">{example.question}</p>
                    <div className="mt-2">
                      <Prose markdown={example.working} />
                    </div>
                    <p className="mt-2 text-sm">
                      <span className="text-muted">Answer: </span>
                      <span className="font-semibold">{example.answer}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </>
          )}

          {lesson.commonErrors.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold">
                Where people go wrong
              </h3>
              <ul className="mt-2 space-y-3">
                {lesson.commonErrors.map((error, index) => (
                  <li key={index}>
                    <p className="text-pretty text-sm font-medium">{error.mistake}</p>
                    <p className="hint text-pretty">{error.why}</p>
                    <p className="mt-0.5 text-pretty text-sm">
                      <span className="text-muted">Instead: </span>
                      {error.fix}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="hint mt-6 text-pretty">
            Written by {lessonModel}, not by a teacher.
          </p>
        </section>
      )}

      <section aria-labelledby="practice-heading" className="mt-6">
        <h2 id="practice-heading" className="text-lg font-semibold">
          Practice questions
        </h2>
        <p className="hint mt-1 text-pretty">{practiceLine}</p>
        {hasQuestions ? (
          <div className="mt-3">
            <GeneratePracticeButton topicId={topicId} />
          </div>
        ) : (
          <p className="hint mt-1 text-pretty">
            Practice questions unlock once one of your questions is filed under this
            topic.
          </p>
        )}
      </section>

      <section aria-labelledby="vault-heading" className="mt-6">
        <h2 id="vault-heading" className="text-lg font-semibold">
          Questions to revisit
        </h2>
        <p className="hint mb-3 text-pretty">
          Everything in this topic you missed or guessed, newest first.
        </p>

        {vault.length === 0 ? (
          <p className="card p-5 text-sm text-muted">
            Nothing to revisit here. You have not missed a question in this topic.
          </p>
        ) : (
          <ul className="divide-y divide-fg/20">
            {vault.map((row, index) => {
              let chosen = undefined
              let correct = undefined

              for (const choice of choiceRows) {
                if (choice.id === row.selectedChoiceId) chosen = choice

                if (choice.questionId === row.questionId && choice.isCorrect) {
                  if (!correct) correct = choice
                }
              }

              return (
                <RevisitQuestion
                  key={row.questionId + '-' + index}
                  promptText={row.promptText}
                  outcome={row.outcome}
                  answeredAt={row.answeredAt}
                  worksheetTitle={row.worksheetTitle}
                  chosen={chosen}
                  correct={correct}
                  freeText={row.freeText}
                />
              )
            })}
          </ul>
        )}

        {vault.length > 0 && (
          <div className="mt-4">
            <Link
              href={'/review?topic=' + topicId}
              className="btn btn-primary sm:w-auto sm:px-6"
            >
              Review these now
            </Link>
          </div>
        )}
      </section>
    </main>
  )
}
