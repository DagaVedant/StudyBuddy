import {Highlighter} from '@/components/highlighter'
import {Pencil} from '@/components/pencil'

const MARK_MS = 800

export function Written({
  children,
  length,
  delay = 0,
  markDelay,
}: {
  children: React.ReactNode
  length: number
  delay?: number
  markDelay?: number
}) {
  let duration = Math.min(1000, 300 + length * 15)
  let timing = {
    animationDuration: duration + 'ms',
    animationDelay: delay + 'ms',
  }

  let lineClass = 'written-line'
  let markTiming = undefined
  let marker = null

  if (markDelay !== undefined) {
    lineClass = lineClass + ' marked marked-sweep'
    markTiming = {animationDuration: MARK_MS + 'ms', animationDelay: markDelay + 'ms'}
    marker = (
      <span aria-hidden="true" className="marker-tip" style={markTiming}>
        <Highlighter />
      </span>
    )
  }

  return (
    <span className="written">
      <span className={lineClass} style={markTiming}>
        <span className="written-ink" style={timing}>
          {children}
        </span>
        <span aria-hidden="true" className="written-tip" style={timing}>
          <Pencil />
        </span>
        {marker}
      </span>
    </span>
  )
}
