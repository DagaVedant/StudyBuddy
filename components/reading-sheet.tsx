'use client'

import {useEffect, useState} from 'react'

import {Tick} from '@/components/hand'
import {SheetRow, WorksheetSheet} from '@/components/worksheet-sheet'
import {Written} from '@/components/written'

const ROWS_PER_PAGE = 6
const PER_LINE_MS = 1250

function Page({
  title,
  lines,
  page,
  draw,
}: {
  title: string
  lines: string[]
  page: number
  draw: boolean
}) {
  let rows = []
  let start = page * ROWS_PER_PAGE
  let end = Math.min(lines.length, start + ROWS_PER_PAGE)

  for (let i = start; i < end; i++) {
    let text = <span className="block truncate">{lines[i]}</span>
    if (draw) text = <Written length={lines[i].length}>{lines[i]}</Written>

    rows.push(
      <SheetRow
        key={i}
        mark={<Tick className="size-4 text-muted" draw={draw} delay={1000} />}
      >
        <div className="flex gap-2">
          <span className="shrink-0 text-muted tabular-nums">{i + 1}</span>
          <span className="min-w-0 flex-1">{text}</span>
        </div>
      </SheetRow>,
    )
  }

  let meta = ''
  if (end > start) meta = 'Questions ' + (start + 1) + ' to ' + end
  if (end === start + 1) meta = 'Question ' + end

  return (
    <WorksheetSheet title={title} meta={meta}>
      <ol className="h-56">{rows}</ol>
    </WorksheetSheet>
  )
}

export function ReadingSheet({title, lines}: {title: string; lines: string[]}) {
  const [shown, setShown] = useState(Math.max(0, lines.length - ROWS_PER_PAGE))

  const total = lines.length

  useEffect(() => {
    if (shown >= total) return

    const timer = setTimeout(() => setShown(shown + 1), PER_LINE_MS)
    return () => clearTimeout(timer)
  }, [shown, total])

  let written = lines.slice(0, shown)

  let page = 0
  if (written.length > 0) page = Math.floor((written.length - 1) / ROWS_PER_PAGE)

  return (
    <div aria-hidden="true" className="relative grid *:[grid-area:1/1]">
      <Page title={title} lines={written} page={page} draw />

      {page > 0 && (
        <div key={page} className="turn-away">
          <Page title={title} lines={written} page={page - 1} draw={false} />
        </div>
      )}
    </div>
  )
}
