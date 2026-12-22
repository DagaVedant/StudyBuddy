'use client'

import {useEffect, useState} from 'react'

import {Cross, Tick} from '@/components/hand'
import {Pencil} from '@/components/pencil'
import {Written} from '@/components/written'
import {SheetRow, WorksheetSheet} from '@/components/worksheet-sheet'

import styles from './styles.module.css'

type SheetQuestion = {
  prompt: string
  choices: string[]
  picked: number
  missed: boolean
}

const QUESTIONS: SheetQuestion[] = [
  {
    prompt: 'If 3x + 7 = 22, what is the value of x?',
    choices: ['3', '5', '7', '9'],
    picked: 1,
    missed: false,
  },
  {
    prompt: 'What is 15% of 240?',
    choices: ['24', '30', '36', '40'],
    picked: 2,
    missed: false,
  },
  {
    prompt: 'If y = 2x - 4 and x = 6, what is y?',
    choices: ['6', '8', '10', '12'],
    picked: 0,
    missed: true,
  },
  {
    prompt: 'Simplify: 4(2x + 3) - 5x',
    choices: ['3x + 12', '3x + 3', '13x + 12', '8x + 7'],
    picked: 1,
    missed: true,
  },
  {
    prompt: 'What is the slope of the line through (1, 2) and (5, 10)?',
    choices: ['1', '2', '3', '4'],
    picked: 1,
    missed: false,
  },
]

const RECORD = [
  {topic: 'Linear equations', right: 1, total: 3, note: 'Missed questions 3 and 4'},
  {topic: 'Percent of a number', right: 1, total: 1, note: 'Nothing missed'},
  {
    topic: 'Slope, intercepts and linear graphs',
    right: 1,
    total: 1,
    note: 'Nothing missed',
  },
]

const LETTERS = ['A', 'B', 'C', 'D']
const PER_LINE_MS = 1000
const MARKS_START_MS = 5100
const FIRST_MARK_MS = 5390
const PER_MARK_MS = 404
const HIGHLIGHT_MS = 7600
const PER_HIGHLIGHT_MS = 850
const TURN_AFTER_MS = 11200

function questionRows(startAfter: number) {
  let rows = []
  let highlightAt = startAfter + HIGHLIGHT_MS

  for (let i = 0; i < QUESTIONS.length; i++) {
    let question = QUESTIONS[i]
    let writeDelay = startAfter + i * PER_LINE_MS
    let delay = startAfter + FIRST_MARK_MS + i * PER_MARK_MS

    let mark = <Tick className="size-5" draw delay={delay} />
    if (question.missed) mark = <Cross className="size-5" draw delay={delay} />

    let markDelay = undefined
    if (question.missed) {
      markDelay = highlightAt
      highlightAt = highlightAt + PER_HIGHLIGHT_MS
    }

    let choices = []
    for (let c = 0; c < question.choices.length; c++) {
      let choiceClass = 'whitespace-nowrap'
      if (c === question.picked) {
        choiceClass = choiceClass + ' font-semibold text-fg underline decoration-2 underline-offset-4'
      }

      choices.push(
        <span key={c} className={choiceClass}>
          {LETTERS[c]} {question.choices[c]}
        </span>,
      )
    }

    rows.push(
      <SheetRow key={i} mark={mark}>
        <div className="flex gap-2">
          <span className="shrink-0 text-muted tabular-nums">{i + 1}</span>
          <span className="min-w-0 flex-1">
            <Written
              length={question.prompt.length}
              delay={writeDelay}
              markDelay={markDelay}
            >
              {question.prompt}
            </Written>
          </span>
        </div>
        <p
          style={{animationDelay: writeDelay + 700 + 'ms'}}
          className="rise flex gap-x-4 overflow-hidden pl-5 text-sm leading-8 text-muted sm:gap-x-7"
        >
          {choices}
        </p>
      </SheetRow>,
    )
  }

  return rows
}

function recordRows(shown: boolean) {
  let rows = []

  for (let item of RECORD) {
    let tone = 'bg-success'
    if (item.right < item.total) tone = 'bg-danger'

    let barClass = 'h-full ' + tone + ' ' + styles.bar
    if (shown) barClass = barClass + ' ' + styles.barShown

    rows.push(
      <li key={item.topic} className="px-5 pt-8 leading-8 sm:pl-14">
        <div className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 truncate font-medium">{item.topic}</span>
          <span className="shrink-0 text-sm tabular-nums">
            {item.right} of {item.total} right
          </span>
        </div>
        <div className="h-1.5 overflow-hidden bg-fg/15">
          <div
            className={barClass}
            style={{'--share': item.right / item.total} as React.CSSProperties}
          />
        </div>
        <p className="text-sm leading-8 text-muted">{item.note}</p>
      </li>,
    )
  }

  return rows
}

export function HeroSheet({startAfter}: {startAfter: number}) {
  const [turned, setTurned] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    if (touched) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timer = setTimeout(() => setTurned(true), startAfter + TURN_AFTER_MS)
    return () => clearTimeout(timer)
  }, [touched, startAfter])

  function turn() {
    setTouched(true)
    setTurned(!turned)
  }

  let frontClass = styles.front
  if (turned) frontClass = frontClass + ' ' + styles.turned

  let action = 'Turn the page'
  if (turned) action = 'Back to the worksheet'

  return (
    <div className={styles.stage}>
      <div className={styles.pages}>
        <div aria-hidden={!turned}>
          <WorksheetSheet title="What it recorded" meta="5 questions">
            <ul>{recordRows(turned)}</ul>
          </WorksheetSheet>
        </div>

        <div className={frontClass} aria-hidden={turned}>
          <WorksheetSheet title="Algebra practice A" meta="Page 1 of 2">
            <ol>{questionRows(startAfter)}</ol>
          </WorksheetSheet>
          <div
            className={styles.pencil}
            style={{animationDelay: startAfter + MARKS_START_MS + 'ms'}}
          >
            <Pencil />
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6">
        <p className="text-sm text-muted">
          Example: the first five questions of a sample worksheet
        </p>
        <button
          type="button"
          onClick={turn}
          className="min-h-11 text-sm font-medium text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-accent"
        >
          {action}
        </button>
      </div>
    </div>
  )
}
