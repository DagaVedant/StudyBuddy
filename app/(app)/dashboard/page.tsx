import Link from 'next/link'
import {redirect} from 'next/navigation'

import {auth} from '@/auth'
import {canSortTopicsHere} from '@/lib/ai/resolve'
import {TopicSorter} from '@/components/topic-sorter'
import {AccuracyLabel, Meter} from '@/components/meter'
import {countExportableQuestions} from '@/lib/blooket'
import {db} from '@/lib/db'
import {getDistractorPatterns, getOverview, getRecentWorksheets, listUntaggedWorksheets, getStudyCalendar, getStudyStreak, getTopicStats} from '@/lib/dashboard'
import {StudyCalendar} from '@/components/study-calendar'
import {Section} from '@/components/section'
import {WrittenWords, writingTime} from '@/components/written-words'
import {rankWeaknesses} from '@/lib/ranking'
import {destination, MIN_ATTEMPTS} from '@/lib/upload'

export const metadata = {title: 'Dashboard · StudyBuddy'}

const PERCENT = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 0,
})

const WHEN = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const CALENDAR_WEEKS = 17
const WRITE_DELAY_MS = 300

function Verdict({
  dueNow,
  weakest,
  hasData,
}: {
  dueNow: number
  weakest: {topicName: string} | undefined
  hasData: boolean
}) {
  let before = ''
  let marked = ''
  let after = ''

  if (!hasData) {
    before = 'Nothing tracked yet'
  } else if (dueNow === 1) {
    marked = '1 question'
    after = 'is due for review today'
  } else if (dueNow > 1) {
    marked = dueNow + ' questions'
    after = 'are due for review today'
  } else if (weakest) {
    before = 'Nothing is due today.'
    marked = weakest.topicName
    after = 'is your weakest topic right now'
  } else {
    before = 'Nothing is due today'
  }

  let markedStart = WRITE_DELAY_MS + writingTime(before)
  let afterStart = markedStart + writingTime(marked)
  let sweepStart = afterStart + writingTime(after)

  return (
    <>
      {before !== '' && <WrittenWords text={before} delay={WRITE_DELAY_MS} />}{' '}
      {marked !== '' && (
        <>
          <WrittenWords text={marked} delay={markedStart} markDelay={sweepStart} />{' '}
          <WrittenWords text={after} delay={afterStart} />
        </>
      )}
    </>
  )
}

function Empty({children}: {children: React.ReactNode}) {
  return <div className="text-muted">{children}</div>
}

function Trend({trend}: {trend: string | null}) {
  if (trend === 'up') return <span className="text-sm text-success">improving</span>
  if (trend === 'down') {
    return <span className="text-sm text-danger">getting worse</span>
  }
  return null
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session || !session.user || !session.user.id) redirect('/signin')

  const userId = session.user.id

  const [
    overview,
    stats,
    recent,
    distractors,
    exportable,
    streak,
    calendar,
    untagged,
    canSortHere,
  ] = await Promise.all([
    getOverview(db, userId), getTopicStats(db, userId),
    getRecentWorksheets(db, userId, 3), getDistractorPatterns(db, userId),
    countExportableQuestions(db, userId), getStudyStreak(db, userId),
    getStudyCalendar(db, userId, CALENDAR_WEEKS * 7),
    listUntaggedWorksheets(db, userId), canSortTopicsHere(db, userId),
  ])

  const weakest = rankWeaknesses(stats).slice(0, 3)
  const hasData = overview.attemptsLogged > 0

  let layout = 'mt-8 max-w-3xl'
  if (hasData) {
    layout =
      'mt-8 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]'
  }

  return (
    <main className="w-full px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="max-w-2xl">
          <h1 className="text-balance font-semibold tracking-tight text-3xl leading-tight sm:text-4xl">
            <Verdict
              dueNow={overview.dueNow}
              weakest={weakest[0]}
              hasData={hasData}
            />
          </h1>
        </div>
        <div className="flex flex-col gap-2">
          <Link href="/upload" className="btn btn-primary sm:w-auto sm:px-5">
            Try a sample worksheet
          </Link>
          <Link
            href="/upload#add-heading"
            className="hint inline-flex min-h-11 items-center text-accent sm:min-h-6 sm:justify-center hover:text-fg"
          >
            or upload your own
          </Link>
        </div>
      </div>

      <div className={layout}>
          {hasData && (
            <div className="min-w-0 space-y-10">
              <Section id="weakest" title="Weakest topics">
                {weakest.length === 0 ? (
                  <Empty>
                    {untagged.length > 0 ? (
                      <>
                        {untagged.length === 1
                          ? "1 worksheet isn't sorted into topics yet. "
                          : untagged.length + " worksheets aren't sorted into topics yet. "}
                        {canSortHere ? (
                          <span className="mt-3 block">
                            <TopicSorter
                              worksheets={untagged}
                              label={
                                untagged.length === 1
                                  ? 'Sort it into topics'
                                  : 'Sort them into topics'
                              }
                            />
                          </span>
                        ) : (
                          <>
                            Open {untagged.length === 1 ? 'it' : 'one'} from{' '}
                            <Link
                              href="/worksheets"
                              className="text-accent"
                            >
                              your worksheets
                            </Link>{' '}
                            to see why.
                          </>
                        )}
                      </>
                    ) : (
                      <>Answer {MIN_ATTEMPTS} questions on a topic to see it here</>
                    )}
                  </Empty>
                ) : (
                  <ul className="-my-4 divide-y divide-rule/40">
                    {weakest.map((topic) => (
                      <li key={topic.topicId}>
                        <Link
                          href={'/topics/' + topic.topicId}
                          className="block py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                        >
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0 flex-1 truncate font-medium">
                              {topic.topicName}
                            </span>
                            <span className="flex shrink-0 items-baseline gap-1.5">
                              <AccuracyLabel
                                accuracy={topic.accuracy}
                                ranked
                                attempts={topic.attempts}
                              />
                              <Trend trend={topic.trend} />
                            </span>
                          </div>
                          <div className="mt-2">
                            <Meter accuracy={topic.accuracy} label={topic.topicName} />
                          </div>
                          <p className="mt-1.5 text-sm tabular-nums text-muted">
                            {topic.wrong} missed of {topic.attempts}
                            {topic.unsure > 0 && ', ' + topic.unsure + ' unsure'}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>

              {distractors.length > 0 && (
                <Section id="repeated" title="Repeated wrong answers">
                  <ul>
                    {distractors.map((row) => (
                      <li key={row.questionId + '-' + row.choiceLabel} className="py-2">
                        <p className="truncate">{row.promptText}</p>
                        <p className="text-sm text-muted">
                          Picked {row.choiceLabel}. {row.choiceText}{' '}
                          <span className="tabular-nums">{row.timesChosen}</span> times
                        </p>
                      </li>
                    ))}
                  </ul>
                </Section>
              )}
            </div>
          )}

        <div className="min-w-0 space-y-10">
          <Section id="recent" title="Recent worksheets">
            {recent.length === 0 ? (
              <Empty>Nothing uploaded yet</Empty>
            ) : (
              <ul className="-my-2.5">
                {recent.map((sheet) => (
                  <li key={sheet.id} className="py-2.5">
                    <div className="flex items-baseline gap-3">
                      <Link
                        href={destination(sheet.id, sheet).href}
                        className="min-w-0 flex-1 truncate text-accent max-sm:-my-3 max-sm:py-3"
                      >
                        {sheet.title}
                      </Link>
                      {sheet.markedCount > 0 && (
                        <span className="shrink-0 text-sm font-medium tabular-nums">
                          {PERCENT.format(sheet.correctCount / sheet.markedCount)}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm tabular-nums text-muted">
                      <span>{WHEN.format(sheet.createdAt)}</span>
                      <span>
                        {sheet.questionCount}{' '}
                        {sheet.questionCount === 1 ? 'question' : 'questions'}
                      </span>
                      {sheet.wrongCount > 0 && <span>{sheet.wrongCount} missed</span>}
                    </p>

                    {sheet.topics.length > 0 && (
                      <p className="truncate text-sm text-muted">
                        {sheet.topics
                          .slice(0, 3)
                          .map((topic) => topic.topicName)
                          .join(', ')}
                        {sheet.topics.length > 3 && ' +' + (sheet.topics.length - 3)}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Section>

        {hasData && (
          <Section id="history" title="Study history">
            <StudyCalendar days={calendar} streak={streak} weeks={CALENDAR_WEEKS} />
          </Section>
        )}

        {exportable > 0 && (
          <Section id="blooket" title="Export to Blooket">
            <a
              href="/api/export/blooket"
              download
              className="btn btn-secondary sm:w-auto sm:px-4"
            >
              Download CSV
            </a>
            <p className="hint">
              <span className="tabular-nums">{exportable}</span>{' '}
              {exportable === 1 ? 'question' : 'questions'}
            </p>
          </Section>
        )}
        </div>
      </div>
    </main>
  )
}
