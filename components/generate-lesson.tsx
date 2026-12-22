'use client'

import {useRouter} from 'next/navigation'
import {useState} from 'react'

import {fetchJson} from '@/lib/client/http'

type LessonResponse = {
  error?: string
}

async function readBody(response: Response) {
  try {
    return (await response.json()) as LessonResponse
  } catch {
    return {} as LessonResponse
  }
}

export function GenerateLessonButton({topicId}: {topicId: string}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function generate() {
    setBusy(true)
    setError(null)

    try {
      const response = await fetchJson('/api/topics/' + topicId + '/lesson', {method: 'POST'})

      if (!response.ok) {
        const body = await readBody(response)

        let message = body.error
        if (!message) message = "Couldn't write the lesson. Try again."
        throw new Error(message)
      }

      router.refresh()
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setBusy(false)
    }
  }

  let buttonText = 'Generate lesson overview'
  if (busy) buttonText = 'Writing...'

  let hint = 'Written by AI from your questions'
  if (error) hint = error

  return (
    <div>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          generate()
        }}
        className="btn btn-secondary sm:w-auto"
      >
        {buttonText}
      </button>
      <p aria-live="polite" className="hint">
        {hint}
      </p>
    </div>
  )
}
