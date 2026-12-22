'use client'

import {useId, useRef, useState} from 'react'
import {useRouter} from 'next/navigation'

import {fetchJson} from '@/lib/client/http'
import {
  CLOUD_PROVIDERS,
  DEFAULT_CLOUD_MODEL,
  PROVIDER_COPY,
  type CloudProvider,
} from '@/lib/ai/types'

type Credential = {
  provider: string
  keyLast4: string | null
  visionModelName: string | null
  verified: boolean
}

type Props = {
  showCloud: boolean
  trialOnCloud: boolean
  credentials: Credential[]
  trial: {worksheetsRemaining: number; explanationsRemaining: number}
}

export default function SettingsClient({
  credentials,
  trial,
  showCloud,
  trialOnCloud,
}: Props) {
  let afterTrial = 'After that, you type in questions yourself.'
  if (showCloud) {
    afterTrial = 'After that, type in questions yourself or add your own API key.'
  }

  let whereTrialRuns =
    "Uploads can't be read automatically right now. You can still add questions by hand."
  if (trialOnCloud) {
    whereTrialRuns =
      'During the trial, the company running the AI model may use your pages to improve it.'
  }

  const router = useRouter()
  const cloudId = useId()
  const providerId = useId()
  const modelId = useId()

  const [provider, setProvider] = useState<CloudProvider>('anthropic')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const [justSaved, setJustSaved] = useState<Credential | null>(null)

  let cloud = justSaved

  if (!cloud) {
    for (const row of credentials) {
      if ((CLOUD_PROVIDERS as readonly string[]).includes(row.provider)) {
        cloud = row
        break
      }
    }
  }

  let providerLabel = ''
  if (cloud) {
    providerLabel = cloud.provider
    if ((CLOUD_PROVIDERS as readonly string[]).includes(cloud.provider)) {
      providerLabel = PROVIDER_COPY[cloud.provider as CloudProvider].label
    }
  }

  let explanationWord = 'explanations'
  if (trial.explanationsRemaining === 1) explanationWord = 'explanation'

  async function save(body: unknown) {
    setBusy(true)
    setError(null)
    setNotice(null)

    try {
      const response = await fetchJson('/api/settings/credentials', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(body),
      })
      const result = (await response.json()) as {
        error?: string
        last4?: string
        verified?: boolean
        message?: string
      }
      if (!response.ok) {
        let message = "Couldn't save that. Try again."
        if (result.error) message = result.error

        throw new Error(message)
      }

      setApiKey('')

      let notice = 'Saved.'
      if (result.message) notice = result.message

      setNotice(notice)

      if (result.last4) {
        let verified = false
        if (result.verified) verified = true

        setJustSaved({
          provider,
          keyLast4: result.last4,
          visionModelName: model || null,
          verified: verified,
        })
      }

      router.refresh()
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(target: string) {
    setBusy(true)
    setError(null)
    setNotice(null)

    try {
      const response = await fetchJson(
        '/api/settings/credentials?provider=' + target,
        {method: 'DELETE'},
      )

      if (!response.ok) {
        let message = "Couldn't remove that. Try again."

        try {
          const detail = (await response.json()) as {error?: string}
          if (detail.error) message = detail.error
        } catch {
          message = "Couldn't remove that. Try again."
        }

        throw new Error(message)
      }

      setJustSaved(null)
      setNotice('Removed.')
      router.refresh()
    } catch (cause) {
      setError((cause as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-xl bg-surface px-3 py-2 text-sm">
          {notice}
        </p>
      )}

      <section aria-labelledby="trial-heading">
        <h2 id="trial-heading" className="mb-3 text-lg font-semibold">
          Free trial
        </h2>
        <p className="text-pretty">
          <span className="tabular-nums">{trial.worksheetsRemaining}</span>{' '}
          {trial.worksheetsRemaining === 1 ? 'worksheet' : 'worksheets'} and{' '}
          <span className="tabular-nums">{trial.explanationsRemaining}</span>{' '}
          {explanationWord} left. {afterTrial}
        </p>
        <p className="mt-2 text-pretty">{whereTrialRuns}</p>
      </section>

      {showCloud && (
      <section aria-labelledby="cloud-heading">
        <h2 id="cloud-heading" className="mb-3 text-lg font-semibold">
          Your own API key
        </h2>
        <p className="text-pretty">
          No worksheet limit. You pay the provider directly, and we store the key
          encrypted.
        </p>

        {cloud ? (
          <div className="mt-3 flex items-center gap-3">
            <span className="flex-1 truncate rounded-xl px-3 py-2 text-sm">
              {providerLabel}, key ending {cloud.keyLast4}
              {cloud.visionModelName && ', ' + cloud.visionModelName}
              {!cloud.verified && (
                <span className="text-caution">, not checked yet</span>
              )}
            </span>
            <button
              type="button"
              className="rounded px-2 py-1 text-sm text-muted hover:text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              disabled={busy}
              onClick={() => void remove(cloud.provider)}
            >
              Remove
            </button>
          </div>
        ) : (
          <form
            className="mt-3 space-y-3"
            onSubmit={(event) => {
              event.preventDefault()
              if (busy || apiKey.trim().length < 10) return
              void save({provider, apiKey, model: model.trim() || null})
            }}
          >
            <div>
              <label className="label" htmlFor={providerId}>
                Provider
              </label>
              <select
                id={providerId}
                className="field"
                value={provider}
                onChange={(event) => {
                  setProvider(event.target.value as CloudProvider)
                  setModel('')
                }}
              >
                {CLOUD_PROVIDERS.map((option) => (
                  <option key={option} value={option}>
                    {PROVIDER_COPY[option].label}
                  </option>
                ))}
              </select>
              <p className="hint text-pretty">
                {PROVIDER_COPY[provider].note} Keys from{' '}
                {PROVIDER_COPY[provider].keysAt}.
              </p>
            </div>

            <div>
              <label className="label" htmlFor={cloudId}>
                API key
              </label>
              <input
                id={cloudId}
                type="password"
                autoComplete="off"
                spellCheck={false}
                placeholder={PROVIDER_COPY[provider].keyPlaceholder}
                minLength={10}
                className="field"
                value={apiKey}
                onChange={(event) => setApiKey(event.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor={modelId}>
                Model
              </label>
              <input
                id={modelId}
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder={DEFAULT_CLOUD_MODEL[provider]}
                className="field"
                value={model}
                onChange={(event) => setModel(event.target.value)}
              />
              <p className="hint text-pretty">
                Optional. It has to be a model that can read images.
              </p>
            </div>

            <button
              type="submit"
              className="btn btn-primary sm:w-auto sm:px-6"
              disabled={busy || apiKey.trim().length < 10}
            >
              {busy ? 'Saving...' : 'Save key'}
            </button>
          </form>
        )}
      </section>
      )}

    </div>
  )
}

export function DeleteAccount({email}: {email: string}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const keepRef = useRef<HTMLButtonElement>(null)
  const confirmId = useId()
  const titleId = useId()

  const [typed, setTyped] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const matches = typed.trim().toLowerCase() === email.toLowerCase()

  function openDialog() {
    const dialog = dialogRef.current
    if (dialog) dialog.showModal()

    const keep = keepRef.current
    if (keep) keep.focus()
  }

  function closeDialog() {
    const dialog = dialogRef.current
    if (dialog) dialog.close()
  }

  async function remove() {
    setDeleting(true)
    setError(null)

    try {
      const response = await fetchJson('/api/account', {
        method: 'DELETE',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({email: typed.trim()}),
      })

      if (!response.ok) {
        let message = "Couldn't delete the account. Try again."

        try {
          const detail = (await response.json()) as {error?: string}
          if (detail.error) message = detail.error
        } catch {
          message = "Couldn't delete the account. Try again."
        }

        throw new Error(message)
      }

      window.location.href = '/'
    } catch (cause) {
      setDeleting(false)
      setError(cause instanceof Error ? cause.message : "Couldn't delete the account. Try again.")
    }
  }

  return (
    <section id="delete-account" aria-labelledby="danger-heading" className="mt-10 scroll-mt-4">
      <h2 id="danger-heading" className="mb-3 text-lg font-semibold">
        Delete your account
      </h2>

      <button
        type="button"
        className="btn btn-secondary text-danger sm:w-auto sm:px-6"
        onClick={() => {
          setTyped('')
          setError(null)
          openDialog()
        }}
      >
        Delete account
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        className="card fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md p-6 text-fg backdrop:bg-black/50"
        onClose={() => setError(null)}
      >
        <h3 id={titleId} className="text-lg font-semibold">
          Delete this account?
        </h3>
        <p className="mt-2 text-pretty">
          This deletes your worksheets, answers, review schedule and saved API keys.
          You can&apos;t undo it.
        </p>

        <label className="label mt-4 block" htmlFor={confirmId}>
          Type <span className="font-medium text-fg">{email}</span> to confirm
        </label>
        <input
          id={confirmId}
          type="email"
          autoComplete="off"
          spellCheck={false}
          className="field"
          disabled={deleting}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger"
          >
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <button
            type="button"
            className="btn btn-danger touch-manipulation sm:w-auto sm:px-6"
            disabled={deleting || !matches}
            onClick={() => void remove()}
          >
            {deleting ? 'Deleting...' : 'Delete everything'}
          </button>
          <button
            ref={keepRef}
            type="button"
            className="btn btn-secondary touch-manipulation sm:w-auto sm:px-6"
            disabled={deleting}
            onClick={() => closeDialog()}
          >
            Keep my account
          </button>
        </div>
      </dialog>
    </section>
  )
}
