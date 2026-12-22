'use client'
import {PageHead} from '@/components/page-head'

import {useId, useState, type FormEvent} from 'react'

import {Meter} from '@/components/meter'
import type {AccountAccuracy} from '@/lib/dashboard'
import {fetchJson} from '@/lib/client/http'
import {MIN_ATTEMPTS} from '@/lib/upload'

type Props = {
  name: string | null
  username: string | null
  email: string
  image: string | null
  memberSince: string
  worksheetsUploaded: number
  accuracy: AccountAccuracy
  streak: number
}

function initialsOf(source: string): string {
  const text = source.trim()
  const words = text.split(/\s+/)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  return text.slice(0, 2).toUpperCase()
}

function Avatar({
  name,
  username,
  email,
  image,
}: {
  name: string | null
  username: string | null
  email: string
  image: string | null
}) {
  if (image) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        width={64}
        height={64}
        className="h-16 w-16 rounded-full object-cover"
      />
    )
  }

  const initials = initialsOf(name || username || email)

  return (
    <div
      aria-hidden="true"
      className="flex h-16 w-16 items-center justify-center rounded-full bg-tint-lavender text-lg font-semibold text-fg"
    >
      {initials}
    </div>
  )
}

export default function ProfileClient({
  name,
  username,
  email,
  image,
  memberSince,
  worksheetsUploaded,
  accuracy,
  streak,
}: Props) {
  const nameId = useId()
  const usernameId = useId()
  const errorId = useId()

  let startingName = ''
  if (name) startingName = name

  let startingUsername = ''
  if (username) startingUsername = username

  let accuracyLine = '—'
  let accuracyHint = accuracy.attempts + ' of ' + MIN_ATTEMPTS + ' answers needed'
  if (accuracy.ranked) {
    accuracyLine = Math.round(accuracy.accuracy * 100) + '%'
    accuracyHint = ''
  }

  let streakLine = '—'
  if (streak > 0) {
    let noun = 'days'
    if (streak === 1) noun = 'day'

    streakLine = streak + ' ' + noun
  }

  const [nameValue, setNameValue] = useState(startingName)
  const [usernameValue, setUsernameValue] = useState(startingUsername)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function save() {
    setBusy(true)
    setError(null)
    setSaved(false)

    try {
      const response = await fetchJson('/api/account/identity', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: nameValue.trim() || null,
          username: usernameValue.trim() || null,
        }),
      })

      if (!response.ok) {
        let message = 'Could not save your profile.'

        try {
          const body = (await response.json()) as {error?: string}
          if (body.error) message = body.error
        } catch {
          message = 'Could not save your profile.'
        }

        throw new Error(message)
      }

      const body = (await response.json()) as {name?: string | null; username?: string | null}

      let savedName = ''
      if (body.name) savedName = body.name

      let savedUsername = ''
      if (body.username) savedUsername = body.username

      setNameValue(savedName)
      setUsernameValue(savedUsername)
      setSaved(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your profile.')
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void save()
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <PageHead title="Profile" />

      <div className="mt-6">
        <div className="flex items-center gap-4">
          <Avatar name={nameValue} username={usernameValue} email={email} image={image} />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">
              {nameValue || usernameValue || email}
            </p>
            <p className="hint truncate">{email}</p>
            <p className="hint">Member since {memberSince}</p>
          </div>
        </div>

        <form className="mt-5 space-y-4" onSubmit={onSubmit}>
          <div>
            <label htmlFor={nameId} className="label">
              Name
            </label>
            <input
              id={nameId}
              type="text"
              value={nameValue}
              onChange={(event) => {
                setNameValue(event.target.value)
                setSaved(false)
              }}
              maxLength={80}
              placeholder="How your name shows up around the app"
              className="field"
            />
          </div>

          <div>
            <label htmlFor={usernameId} className="label">
              Username
            </label>
            <input
              id={usernameId}
              type="text"
              autoComplete="off"
              spellCheck={false}
              value={usernameValue}
              onChange={(event) => {
                setUsernameValue(event.target.value)
                setSaved(false)
              }}
              maxLength={20}
              placeholder="A handle, not a login"
              aria-invalid={error !== null}
              aria-describedby={error !== null ? errorId : undefined}
              className="field"
            />
            <p className="hint text-pretty">
              Letters, numbers and underscores, starting with a letter. Sign-in stays
              your email either way.
            </p>
          </div>

          {error && (
            <p id={errorId} role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
          {saved && !error && (
            <p role="status" className="text-sm text-success">
              Saved.
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn btn-primary sm:w-auto sm:px-6"
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </form>
      </div>

      <section aria-labelledby="stats-heading" className="mt-8">
        <h2 id="stats-heading" className="mb-4 border-b border-fg/20 pb-2 text-lg font-semibold">
          Your record
        </h2>

        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-sm text-muted">Worksheets</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums text-fg">
              {worksheetsUploaded}
            </dd>
          </div>

          <div>
            <dt className="text-sm text-muted">Study streak</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums text-fg">
              {streakLine}
            </dd>
          </div>

          <div className="col-span-2 sm:col-span-1">
            <dt className="text-sm text-muted">Overall accuracy</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums text-fg">
              {accuracyLine}
            </dd>
            {accuracyHint !== '' && <dd className="hint">{accuracyHint}</dd>}
          </div>
        </dl>

        {accuracy.ranked && (
          <div className="mt-4">
            <Meter accuracy={accuracy.accuracy} label="Overall accuracy" />
          </div>
        )}
      </section>
    </main>
  )
}
