import {MIN_ATTEMPTS} from '@/lib/upload'

const PERCENT = new Intl.NumberFormat(undefined, {
  style: 'percent',
  maximumFractionDigits: 0,
})

function fill(accuracy: number, ranked: boolean) {
  if (!ranked) return 'bg-muted/40'
  if (accuracy < 0.5) return 'bg-danger'
  if (accuracy < 0.7) return 'bg-warning'
  if (accuracy < 0.85) return 'bg-caution'
  return 'bg-success'
}

export function Meter({
  accuracy,
  ranked = true,
  label,
  thick = false,
}: {
  accuracy: number
  ranked?: boolean
  label: string
  thick?: boolean
}) {
  let pct = Math.round(accuracy * 100)

  let height = 'h-1.5'
  if (thick) height = 'h-3'

  if (!ranked) {
    return (
      <div
        aria-hidden={true}
        className={'w-full overflow-hidden bg-fg/15 ' + height}
      >
        <div
          className={'h-full ' + fill(accuracy, ranked)}
        />
      </div>
    )
  }

  let width = pct
  if (width < 2) width = 2

  return (
    <div
      role="meter"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label + ': ' + PERCENT.format(accuracy) + ' correct'}
      className={'w-full overflow-hidden bg-fg/15 ' + height}
    >
      <div
        className={'fill-in ink-fill h-full ' + fill(accuracy, ranked)}
        style={{transform: 'scaleX(' + width / 100 + ')'}}
      />
    </div>
  )
}

export function AccuracyLabel({
  accuracy,
  ranked,
  attempts,
}: {
  accuracy: number
  ranked: boolean
  attempts: number
}) {
  if (!ranked) {
    return (
      <span className="text-sm text-muted">
        {attempts} of {MIN_ATTEMPTS} answered
      </span>
    )
  }

  return (
    <span className="text-sm font-medium tabular-nums">
      {PERCENT.format(accuracy)}
    </span>
  )
}
