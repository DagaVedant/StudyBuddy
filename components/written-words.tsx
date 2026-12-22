import {Highlighter} from '@/components/highlighter'
import {Pencil} from '@/components/pencil'

const PER_LETTER_MS = 28
const MARK_PER_LETTER_MS = 70

export function writingTime(text: string) {
  return text.length * PER_LETTER_MS
}

export function WrittenWords({
  text,
  delay = 0,
  markDelay,
}: {
  text: string
  delay?: number
  markDelay?: number
}) {
  let words = text.split(' ')
  let pieces = []
  let start = delay
  let markStart = 0
  if (markDelay !== undefined) markStart = markDelay

  for (let i = 0; i < words.length; i++) {
    let word = words[i]
    let duration = writingTime(word + ' ')
    let timing = {animationDuration: duration + 'ms', animationDelay: start + 'ms'}

    let lineClass = 'written-line'
    let markTiming = undefined
    let marker = null

    if (markDelay !== undefined) {
      if (i < words.length - 1) word = word + ' '

      let markDuration = word.length * MARK_PER_LETTER_MS
      lineClass = lineClass + ' marked marked-sweep whitespace-pre px-0'
      markTiming = {
        animationDuration: markDuration + 'ms',
        animationDelay: markStart + 'ms',
      }
      marker = (
        <span className="marker-tip" style={markTiming}>
          <Highlighter />
        </span>
      )
      markStart = markStart + markDuration
    } else if (i > 0) {
      pieces.push(' ')
    }

    pieces.push(
      <span key={i} className={lineClass} style={markTiming}>
        <span className="written-word" style={timing}>
          {word}
        </span>
        <span className="written-tip" style={timing}>
          <Pencil />
        </span>
        {marker}
      </span>,
    )

    start = start + duration
  }

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{pieces}</span>
    </>
  )
}
