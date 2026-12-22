'use client'

import {useEffect, useState} from 'react'
import {useRouter} from 'next/navigation'

import {ReadingDesk} from '@/components/reading-desk'
import {fetchJson} from '@/lib/client/http'

export function GoManualButton({worksheetId}: {worksheetId: string}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function start() {
    setBusy(true)
    setError(null)

    try {
      const response = await fetchJson('/api/worksheets/' + worksheetId + '/go-manual', {
        method: 'POST',
      })

      if (!response.ok) {
        let message = 'Could not switch to manual entry.'

        try {
          const detail = (await response.json()) as {error?: string}
          if (detail.error) message = detail.error
        } catch {
          message = 'Could not switch to manual entry.'
        }

        throw new Error(message)
      }

      const body = (await response.json()) as {next: string}
      router.push(body.next)
    } catch (err) {
      setBusy(false)
      setError(err instanceof Error ? err.message : 'Could not switch to manual entry.')
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={start}
        disabled={busy}
        className="btn btn-secondary sm:w-auto sm:px-6"
      >
        {busy ? 'Switching…' : 'Add questions manually instead'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

const READING_UNTIL = 0.8
const VERIFYING_UNTIL = 0.95

export function SampleRunner({
  worksheetId,
  title,
  lines,
  holdMs,
}: {
  worksheetId: string
  title: string
  lines: string[]
  holdMs: number
}) {
  const router = useRouter()
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const startedAt = Date.now()

    const tick = setInterval(() => {
      const next = Math.min(Date.now() - startedAt, holdMs)
      setElapsed(next)

      if (next >= holdMs) {
        clearInterval(tick)
        router.push('/worksheets/' + worksheetId + '/check')
      }
    }, 200)

    return () => clearInterval(tick)
  }, [holdMs, router, worksheetId])

  const progress = elapsed / holdMs
  const percent = Math.round(progress * 100)

  const found = Math.min(
    lines.length,
    Math.floor((progress / READING_UNTIL) * lines.length),
  )

  let message = 'Sorting the questions into topics.'

  if (progress < READING_UNTIL) {
    let noun = 'questions'
    if (found === 1) noun = 'question'

    message = 'Reading your worksheet. ' + found + ' ' + noun + ' found so far.'
  } else if (progress < VERIFYING_UNTIL) {
    message = 'Checking every question was picked up, and going back over anything that was missed.'
  }

  return (
    <>
      <ReadingDesk
        title={title}
        lines={lines.slice(0, found)}
        percent={percent}
        live={progress < 1}
      />

      <p aria-live="polite" className="mt-3 text-pretty">
        {message}
      </p>
    </>
  )
}
