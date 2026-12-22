'use client'

import Link from 'next/link'
import {useRouter} from 'next/navigation'
import {useCallback, useEffect, useRef, useState} from 'react'

import {Prose} from '@/components/prose'
import {ReportButton} from '@/components/report-button'
import {Tick} from '@/components/hand'
import {reflowText} from '@/lib/questions/shape'
import type {ReviewItem} from '@/lib/review'
import {fetchJson} from '@/lib/client/http'
import {useTopInView} from '@/lib/client/top-in-view'

type Rating = 'again' | 'hard' | 'good' | 'easy'

const RATINGS: {value: Rating; label: string; key: string}[] = [
  {value: 'again', label: 'Again', key: '1'},
  {value: 'hard', label: 'Hard', key: '2'},
  {value: 'good', label: 'Good', key: '3'},
  {value: 'easy', label: 'Easy', key: '4'},
]

type Tally = Record<Rating, number>

const NO_TALLY: Tally = {again: 0, hard: 0, good: 0, easy: 0}

const RATING_COLOUR: Record<Rating, string> = {
  again: 'bg-danger',
  hard: 'bg-caution',
  good: 'bg-success',
  easy: 'bg-accent',
}

function barWidth(count: number, total: number): number {
  if (total <= 0) return 4

  const share = (count / total) * 100
  if (share < 4) return 4

  return share
}

function minutesSince(start: number): string {
  const minutes = Math.round((Date.now() - start) / 60000)
  if (minutes < 1) return 'under a minute'

  let noun = 'minutes'
  if (minutes === 1) noun = 'minute'

  return minutes + ' ' + noun
}

export default function ReviewSession({
  items,
  topicName,
}: {
  items: ReviewItem[]
  topicName: string | null
}) {
  const router = useRouter()
  const [sitting, setSitting] = useState<ReviewItem[]>(items)
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(0)
  const [explaining, setExplaining] = useState(false)
  const [explainError, setExplainError] = useState<string | null>(null)
  const [explainNotice, setExplainNotice] = useState<string | null>(null)
  const [generated, setGenerated] = useState<Record<string, string>>({})

  const [tally, setTally] = useState<Tally>(NO_TALLY)
  const [run, setRun] = useState(0)
  const [bestRun, setBestRun] = useState(0)
  const [startedAt] = useState(() => Date.now())

  const explainAbort = useRef<AbortController | null>(null)

  if (sitting.length === 0 && items.length > 0) {
    setSitting(items)
    setIndex(0)
    setRevealed(false)
  }

  async function explain(entry: ReviewItem) {
    const previous = explainAbort.current
    if (previous) previous.abort()

    const controller = new AbortController()
    explainAbort.current = controller

    setExplaining(true)
    setExplainError(null)
    setExplainNotice(null)

    try {
      const response = await fetchJson('/api/explain', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({questionId: entry.questionId}),
        signal: controller.signal,
      })
      const body = (await response.json()) as {
        explanation?: {body: string}
        error?: string
      }
      if (!response.ok) {
        let message = "Couldn't write an explanation. Try again."
        if (body.error) message = body.error

        throw new Error(message)
      }

      if (!body.explanation) {
        throw new Error("Couldn't write an explanation. Try again.")
      }

      const text = body.explanation.body

      setGenerated((current) => ({...current, [entry.questionId]: text}))
    } catch (cause) {
      if (controller.signal.aborted) return
      setExplainError((cause as Error).message)
    } finally {
      if (!controller.signal.aborted) setExplaining(false)
      if (explainAbort.current === controller) explainAbort.current = null
    }
  }

  const item = sitting[index]

  let currentQuestionId = undefined
  if (item) currentQuestionId = item.questionId
  const top = useTopInView(currentQuestionId)
  const answerRef = useRef<HTMLDivElement>(null)

  const ratingsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const answer = answerRef.current
    const ratings = ratingsRef.current
    if (!revealed || !answer || !answer.offsetParent || !ratings) return

    const cardTop = answer.offsetParent.getBoundingClientRect().top
    const answerEnd = cardTop + answer.offsetTop + answer.offsetHeight + 16
    const covered = answerEnd - ratings.getBoundingClientRect().top
    if (covered > 0) window.scrollBy(0, covered)
  }, [revealed])

  const [explainFor, setExplainFor] = useState(currentQuestionId)

  if (currentQuestionId !== explainFor) {
    setExplainFor(currentQuestionId)
    setExplaining(false)
    setExplainError(null)
    setExplainNotice(null)
  }

  useEffect(() => {
    return () => {
      const running = explainAbort.current
      if (running) running.abort()

      explainAbort.current = null
    }
  }, [currentQuestionId])

  const advance = useCallback(() => {
    setDone((count) => count + 1)

    if (index + 1 >= sitting.length) {
      setIndex(sitting.length)
    } else {
      setIndex((current) => current + 1)
      setRevealed(false)
    }
  }, [index, sitting.length])

  const retire = useCallback(async () => {
    if (!item || busy) return
    setBusy(true)
    setError(null)

    try {
      const response = await fetchJson('/api/review/retire', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({cardId: item.cardId}),
      })
      if (!response.ok) throw new Error('retire failed')

      advance()
    } catch {
      setError("Couldn't remove that question. Check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }, [item, busy, advance])

  const rate = useCallback(
    async (rating: Rating) => {
      if (!item || busy) return
      setBusy(true)
      setError(null)

      try {
        const response = await fetchJson('/api/review/rate', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({cardId: item.cardId, rating}),
        })
        if (!response.ok) throw new Error('rating failed')

        setTally((current) => ({...current, [rating]: current[rating] + 1}))
        setRun((current) => {
          const next = rating === 'again' ? 0 : current + 1
          setBestRun((best) => Math.max(best, next))
          return next
        })

        advance()
      } catch {
        setError("Couldn't save your rating. Check your connection and try again.")
      } finally {
        setBusy(false)
      }
    },
    [item, busy, advance],
  )

  useEffect(() => {
    if (index < sitting.length || done === 0) return
    router.refresh()
  }, [index, sitting.length, done, router])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (!revealed && (event.key === ' ' || event.key === 'Enter')) {
        event.preventDefault()
        setRevealed(true)
        return
      }

      if (revealed) {
        const match = RATINGS.find((rating) => rating.key === event.key)
        if (match) {
          event.preventDefault()
          void rate(match.value)
        }
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [revealed, rate])

  if (!item) {
    if (done > 0) {
      return (
        <Recap
          done={done}
          bestRun={bestRun}
          tally={tally}
          startedAt={startedAt}
        />
      )
    }

    if (topicName) {
      return (
        <div>
          <p className="text-pretty">Nothing due in {topicName} today</p>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Link href="/review" className="btn btn-primary sm:w-auto sm:px-6">
              Review everything due
            </Link>
            <Link href="/dashboard" className="btn btn-secondary sm:w-auto sm:px-6">
              Back to dashboard
            </Link>
          </div>
        </div>
      )
    }

    return (
      <div>
        <p className="max-w-md text-pretty">
          Questions you miss or guess on a worksheet show up here for review
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href="/upload" className="btn btn-primary sm:w-auto sm:px-6">
            Upload a worksheet
          </Link>
          <Link href="/dashboard" className="btn btn-secondary sm:w-auto sm:px-6">
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  let chosen = undefined
  let correctChoice = undefined

  for (const choice of item.choices) {
    if (choice.id === item.lastChoiceId) chosen = choice
    if (choice.isCorrect && !correctChoice) correctChoice = choice
  }

  let explanation: string | null = null

  if (generated[item.questionId]) {
    explanation = generated[item.questionId]
  } else if (item.explanation) {
    explanation = item.explanation.body
  }

  let answerLine = 'This worksheet had no answer key'
  if (item.correctAnswer) answerLine = item.correctAnswer

  let cardKey = item.cardId + '-front'
  let cardClass = 'card turn-in p-5 sm:p-6'

  if (revealed) {
    cardKey = item.cardId + '-back'
    cardClass = 'card turn-over relative p-5 sm:p-6'
  }

  let explainLabel = 'Explain this'
  if (explaining) explainLabel = 'Writing...'

  let explainHint = ''
  if (explainNotice !== null) explainHint = explainNotice
  if (explainError !== null) explainHint = explainError

  return (
    <div ref={top} className="space-y-4">
      <div>
        <div
          role="progressbar"
          aria-valuenow={index}
          aria-valuemin={0}
          aria-valuemax={sitting.length}
          aria-label="Review progress"
          className="h-1.5 overflow-hidden rounded bg-wash-strong"
        >
          <div
            className="ink-fill h-full bg-accent"
            style={{transform: 'scaleX(' + index / sitting.length + ')'}}
          />
        </div>

        <div className="mt-2 flex items-baseline justify-between gap-3">
          <p className="text-sm text-muted tabular-nums">
            Question {index + 1} of {sitting.length}
          </p>

          {run >= 2 && (
            <p aria-hidden="true" className="text-sm">
              <span className="marked font-semibold tabular-nums">{run}</span> in a row
            </p>
          )}
        </div>
      </div>

      <article key={cardKey} className={cardClass}>
        {item.topicName && (
          <p className="mb-2 text-sm text-muted">
            {item.topicName}
          </p>
        )}

        <p className="whitespace-pre-line text-pretty break-words">
          {reflowText(item.promptText)}
        </p>

        {item.choices.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {item.choices.map((choice) => {
              let tone = ''
              if (revealed) {
                if (choice.isCorrect) tone = 'bg-success/12 text-success'
                else if (choice.id === item.lastChoiceId) tone = 'bg-danger/12 text-danger'
              }

              return (
                <li
                  key={choice.id}
                  className={'flex gap-2 rounded-xl px-3 py-2 ' + tone}
                >
                  {revealed && choice.isCorrect && (
                    <Tick className="mt-0.5 size-4 shrink-0" draw delay={200} />
                  )}
                  <span className="min-w-0 break-words">
                    <span className="font-medium">{choice.label}.</span>{' '}
                    {choice.text}
                    {revealed && choice.isCorrect && (
                      <span className="sr-only"> (correct answer)</span>
                    )}
                    {revealed && choice === chosen && (
                      <span className="text-sm"> (your answer)</span>
                    )}
                  </span>
                </li>
              )
            })}
          </ul>
        )}

        {!revealed ? (
          <div className="thumb-bar mt-5 max-md:-mx-4 max-md:px-4 max-md:py-3">
            <button
              type="button"
              className="btn btn-primary touch-manipulation md:w-auto md:px-6"
              onClick={() => setRevealed(true)}
            >
              Show answer
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-4">
            <div ref={answerRef} className="space-y-4">
              {!correctChoice && (
                <div>
                  <h2 className="text-sm font-semibold">Answer</h2>
                  <p className="mt-1">{answerLine}</p>
                </div>
              )}

              {!chosen && item.lastFreeText && (
                <div>
                  <h2 className="text-sm font-semibold">Your answer</h2>
                  <p className="mt-1">{item.lastFreeText}</p>
                </div>
              )}

              {item.answerSource === 'ai_derived' && (
                <p className="text-sm text-muted">
                  AI worked out this answer, so it could be wrong
                </p>
              )}
            </div>

            <div>
              {explanation ? (
                <>
                  <h2 className="text-sm font-semibold">Explanation</h2>
                  <div className="mt-1">
                    <Prose markdown={explanation} />
                  </div>
                  <div className="mt-2">
                    <ReportButton
                      target={{kind: 'explanation', questionId: item.questionId}}
                      label="This explanation looks wrong"
                      placeholder="What is wrong with it?"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <button
                    type="button"
                    className="btn btn-secondary w-auto"
                    disabled={explaining}
                    onClick={() => void explain(item)}
                  >
                    {explainLabel}
                  </button>
                  <p aria-live="polite" className="hint empty:hidden">
                    {explainHint}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </article>

      {error && (
        <p
          role="alert"
          className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"
        >
          {error}
        </p>
      )}

      {revealed && (
        <div className="max-md:contents">
          <div
            ref={ratingsRef}
            className="thumb-bar max-md:-mx-6 max-md:mt-4 max-md:border-t max-md:border-rule max-md:px-6 max-md:pt-1 max-md:pb-3"
          >
            <p className="mb-2 mt-1.5 text-sm font-medium">How well did you remember it?</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {RATINGS.map((rating) => (
                <button
                  key={rating.value}
                  type="button"
                  disabled={busy}
                  onClick={() => void rate(rating.value)}
                  className="flex min-h-11 flex-col items-center card px-2 py-2 max-md:flex-row max-md:justify-between max-md:px-3 max-md:py-1.5 touch-manipulation hover:border-accent hover:bg-accent/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
                >
                  <span className="font-medium">{rating.label}</span>
                  <span className="text-sm tabular-nums text-muted">
                    {item.intervals[rating.value]}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <p className="hidden text-sm text-muted md:mt-2 md:block">
            Keys <kbd>1</kbd> to <kbd>4</kbd>
          </p>

          <div className="mt-4 pt-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => void retire()}
              className="btn-compact rounded-xl px-1 text-sm text-muted hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50"
            >
              Got it, stop asking me this one
            </button>
            {item.origin !== 'generated' && (
              <p className="hint">It still counts as missed</p>
            )}
          </div>
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        Question {index + 1} of {sitting.length}
        {revealed ? ', answer revealed' : ''}
      </p>
    </div>
  )
}

function Recap({
  done,
  bestRun,
  tally,
  startedAt,
}: {
  done: number
  bestRun: number
  tally: Tally
  startedAt: number
}) {
  let rated = 0
  for (const rating of RATINGS) rated = rated + tally[rating.value]
  const recalled = rated - tally.again
  const retired = done - rated
  const [took] = useState(() => minutesSince(startedAt))

  return (
    <div>
      <h2 className="text-4xl font-semibold tracking-tight tabular-nums">
        {rated} reviewed
      </h2>

      {retired > 0 && <p className="hint">{retired} removed from review</p>}

      {rated > 0 && (
        <>
          <div aria-hidden="true" className="mt-5 fill-in flex h-2.5 overflow-hidden">
            {RATINGS.filter((rating) => tally[rating.value] > 0).map((rating) => (
              <span
                key={rating.value}
                className={RATING_COLOUR[rating.value]}
                style={{width: barWidth(tally[rating.value], rated) + '%'}}
              />
            ))}
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
            {RATINGS.map((rating) => (
              <div key={rating.value} className="flex items-baseline gap-2">
                <span
                  aria-hidden="true"
                  className={'size-2 shrink-0 ' + RATING_COLOUR[rating.value]}
                />
                <dt className="flex-1 text-sm text-muted">{rating.label}</dt>
                <dd className="text-sm tabular-nums">
                  {tally[rating.value]}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <p className="mt-5 text-pretty">
        {rated > 0 && (
          <>
            You remembered <span className="tabular-nums">{recalled}</span> of{' '}
            <span className="tabular-nums">{rated}</span>
            {bestRun < 2 && ' in ' + took + '.'}
          </>
        )}
        {bestRun >= 2 && (
          <>
            , with{' '}
            <span className="marked marked-sweep font-semibold tabular-nums">{bestRun}</span>{' '}
            in a row, in {took}.
          </>
        )}
      </p>

      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <a href="/review" className="btn btn-primary sm:w-auto sm:px-6">
          Keep going
        </a>
        <Link href="/dashboard" className="btn btn-secondary sm:w-auto sm:px-6">
          Back to dashboard
        </Link>
      </div>
    </div>
  )
}
