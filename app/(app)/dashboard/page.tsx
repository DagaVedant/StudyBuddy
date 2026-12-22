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
import {Callout, MarginNote, Note, SectionHead} from '@/components/note'
import {WrittenWords, writingTime} from '@/components/written-words'
import {rankWeaknesses, summarize} from '@/lib/ranking'
import {pathBySlug} from '@/lib/taxonomy'
import {destination} from '@/lib/upload'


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
    before = 'Nothing is due today, and no topic has enough evidence yet'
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
  return <p className="py-1 text-sm text-muted">{children}</p>
}

function TrendArrow({trend}: {trend: string | null}) {
  if (trend === null) return null

  let glyph = '→'
  let colour = 'text-muted'
  let label = 'Holding steady'

  if (trend === 'up') {
    glyph = '↑'
    colour = 'text-success'
    label = 'Improving'
  }

  if (trend === 'down') {
    glyph = '↓'
    colour = 'text-danger'
    label = 'Getting worse'
  }

  return (
    <>
      <span aria-hidden="true" className={'text-sm ' + colour}>
        {glyph}
      </span>
      <span className="sr-only">{label} since you started this topic.</span>
    </>
  )
}

export default async function DashboardPage() {
  const session = await auth()
  if (!session || !session.user || !session.user.id) redirect('/signin')

  const userId = session.user.id

  const [
    overview,
    rawStats,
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

  const paths = pathBySlug()

  let stats = []
  for (let topic of rawStats) {
    let path = paths.get(topic.topicPath)
    if (!path) path = topic.topicName
    stats.push({...topic, topicPath: path})
  }

  const weakest = rankWeaknesses(stats).slice(0, 3)

  let thin = 0
  for (let topic of stats) {
    if (!summarize(topic).ranked) thin++
  }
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
          <h1 className="text-balance font-display text-3xl leading-tight sm:text-4xl">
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
            <div className="min-w-0 space-y-6">
              <Note labelledBy="costing">
                <SectionHead
                  id="costing"
                  title="What is costing you marks"
                />
                {weakest.length === 0 ? (
                  <Empty>
                    {untagged.length > 0 ? (
                      <>
                        {untagged.length === 1
                          ? 'One of your worksheets '
                          : untagged.length + ' of your worksheets '}
                        finished without topics assigned, so nothing from{' '}
                        {untagged.length === 1 ? 'it' : 'them'} can be ranked here.{' '}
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
                      <>
                        No topic has enough evidence yet.
                        {thin > 0 &&
                          ' ' +
                          thin +
                          (thin === 1 ? ' topic is' : ' topics are') +
                          ' still building up data.'}
                      </>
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
                              <TrendArrow trend={topic.trend} />
                            </span>
                          </div>
                          <p className="truncate text-xs text-muted">{topic.topicPath}</p>
                          <div className="mt-2">
                            <Meter accuracy={topic.accuracy} label={topic.topicName} />
                          </div>
                          <p className="mt-1 text-xs tabular-nums text-muted">
                            {topic.wrong} missed of {topic.attempts}
                            {topic.unsure > 0 && ', ' + topic.unsure + ' unsure'}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Note>

              {distractors.length > 0 && (
                <Note labelledBy="reaching">
                  <SectionHead
                    id="reaching"
                    title="Answers you keep reaching for"
                  />
                  <ul>
                    {distractors.map((row) => (
                      <li key={row.questionId + '-' + row.choiceLabel} className="py-2">
                        <p className="truncate text-sm">{row.promptText}</p>
                        <p className="text-xs text-muted">
                          Picked{' '}
                          <span className="font-medium">
                            {row.choiceLabel}. {row.choiceText}
                          </span>{' '}
                          <span className="tabular-nums">{row.timesChosen}</span> times
                        </p>
                      </li>
                    ))}
                  </ul>
                </Note>
              )}
            </div>
          )}

        <div className="min-w-0 space-y-8">
          <section aria-labelledby="lately" className="border-t border-rule pt-5">
            <h2 id="lately" className="mb-2 text-lg font-semibold">
              Lately
            </h2>
            {recent.length === 0 ? (
              <Empty>Nothing uploaded yet</Empty>
            ) : (
              <ul>
                {recent.map((sheet) => (
                  <li key={sheet.id} className="py-2.5">
                    <div className="flex items-baseline gap-3">
                      <Link
                        href={destination(sheet.id, sheet).href}
                        className="min-w-0 flex-1 truncate text-sm text-accent max-sm:-my-3 max-sm:py-3"
                      >
                        {sheet.title}
                      </Link>
                      {sheet.markedCount > 0 && (
                        <span className="shrink-0 text-xs font-medium tabular-nums">
                          {PERCENT.format(sheet.correctCount / sheet.markedCount)}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 flex flex-wrap gap-x-4 text-xs tabular-nums text-muted">
                      <span>{WHEN.format(sheet.createdAt)}</span>
                      <span>
                        {sheet.questionCount}{' '}
                        {sheet.questionCount === 1 ? 'question' : 'questions'}
                      </span>
                      {sheet.wrongCount > 0 && <span>{sheet.wrongCount} missed</span>}
                    </p>

                    {sheet.topics.length > 0 && (
                      <p className="mt-1 truncate text-xs text-muted">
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
          </section>

        <MarginNote label="The record">
          <p className="text-xs text-muted">
            <span className="tabular-nums">{overview.worksheetsUploaded}</span>{' '}
            {overview.worksheetsUploaded === 1 ? 'worksheet' : 'worksheets'},{' '}
            <span className="tabular-nums">{overview.questionsTracked}</span> questions
            tracked
          </p>
          {hasData && (
            <div className="mt-3">
              <StudyCalendar days={calendar} streak={streak} weeks={CALENDAR_WEEKS} />
            </div>
          )}
        </MarginNote>

        {exportable > 0 && (
          <Callout label="Play these in Blooket">
            <a
              href="/api/export/blooket"
              download
              className="btn btn-secondary sm:w-auto sm:px-4"
            >
              Download CSV
            </a>
            <p className="hint">
              <span className="tabular-nums">{exportable}</span>{' '}
              {exportable === 1 ? 'question' : 'questions'} to draw from
            </p>
          </Callout>
        )}
        </div>
      </div>
    </main>
  )
}
