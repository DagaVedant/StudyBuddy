import {type StudyDay} from '@/lib/dashboard'

const DAY_MS = 86_400_000

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

const FILLS = [
  'bg-fg/10',
  'bg-marker/30',
  'bg-marker/55',
  'bg-marker/80',
  'bg-marker',
]

type Cell = {
  date: Date
  day: StudyDay | undefined
}

function key(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function level(total: number): number {
  if (total === 0) return 0
  if (total < 5) return 1
  if (total < 15) return 2
  if (total < 30) return 3
  return 4
}

function describe(date: Date, day: StudyDay | undefined): string {
  let when = key(date)
  if (!day) return when + ': nothing'

  return (
    when +
    ': ' +
    day.total +
    ' answered, ' +
    day.correct +
    ' right, ' +
    day.wrong +
    ' missed'
  )
}

function bestRun(days: StudyDay[]): number {
  let best = 0
  let run = 0
  let previous: number | null = null

  for (let day of days) {
    let at = Date.parse(day.day + 'T00:00:00Z')

    if (previous !== null && at - previous === DAY_MS) {
      run = run + 1
    } else {
      run = 1
    }

    if (run > best) best = run
    previous = at
  }

  return best
}

export function StudyCalendar({
  days,
  streak,
  weeks,
}: {
  days: StudyDay[]
  streak: number
  weeks: number
}) {
  let byDay = new Map<string, StudyDay>()
  for (let day of days) byDay.set(day.day, day)

  let today = new Date()
  let end = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()),
  )
  let start = new Date(end.getTime() - (weeks * 7 - 1) * DAY_MS)
  start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7))

  let columns: Cell[][] = []

  let cursor = new Date(start)
  while (cursor <= end) {
    let weekday = (cursor.getUTCDay() + 6) % 7
    if (weekday === 0) columns.push([])

    let date = new Date(cursor)
    columns[columns.length - 1].push({date: date, day: byDay.get(key(date))})
    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  let studied = days.length
  let total = 0
  for (let day of days) total = total + day.total
  let best = bestRun(days)

  let weekdays = []
  for (let row = 0; row < WEEKDAYS.length; row++) {
    let name = ''
    if (row % 2 === 1) name = WEEKDAYS[row]

    weekdays.push(
      <span
        key={row}
        className="font-mono text-[9px] leading-[12px] text-muted"
      >
        {name}
      </span>,
    )
  }

  let lastLabelAt = -99
  let monthLabels = []
  let weekCells = []

  for (let index = 0; index < columns.length; index++) {
    let week = columns[index]
    let first = week[0].date

    let isNewMonth = true
    if (index > 0) {
      let previous = columns[index - 1][0].date
      if (previous.getUTCMonth() === first.getUTCMonth()) isNewMonth = false
    }

    let roomSinceLast = index - lastLabelAt >= 3
    let showLabel = isNewMonth && roomSinceLast
    if (showLabel) lastLabelAt = index

    let label = ''
    if (showLabel) label = MONTHS[first.getUTCMonth()]

    monthLabels.push(
      <span
        key={key(first)}
        aria-hidden="true"
        className="w-[12px] font-mono text-[9px] leading-[12px] text-muted"
      >
        {label}
      </span>,
    )

    let squares = []
    for (let cell of week) {
      let dayTotal = 0
      if (cell.day) dayTotal = cell.day.total

      squares.push(
        <span
          key={key(cell.date)}
          title={describe(cell.date, cell.day)}
          className={'size-[12px] ' + FILLS[level(dayTotal)]}
        />,
      )
    }

    weekCells.push(
      <div key={index} className="grid grid-rows-7 gap-[3px]">
        {squares}
      </div>,
    )
  }

  let legend = []
  for (let fill of FILLS) {
    legend.push(<span key={fill} className={'size-[10px] ' + fill} />)
  }

  let streakWord = 'days'
  if (streak === 1) streakWord = 'day'

  let bestWord = 'days'
  if (best === 1) bestWord = 'day'

  let questionWord = 'questions'
  if (total === 1) questionWord = 'question'

  return (
    <div>
      <dl className="mb-3 flex flex-wrap gap-x-6 gap-y-1">
        <Figure label="Current run" value={streak} unit={streakWord} />
        <Figure label="Best run" value={best} unit={bestWord} />
        <Figure label="Days studied" value={studied} unit={'of ' + weeks * 7} />
      </dl>

      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div className="flex min-w-max gap-1.5">
          <div
            aria-hidden="true"
            className="grid shrink-0 grid-rows-7 gap-[3px] pt-[15px] text-right"
          >
            {weekdays}
          </div>

          <div>
            <div className="flex gap-[3px]">{monthLabels}</div>
            <div className="mt-[3px] flex gap-[3px]">{weekCells}</div>
          </div>
        </div>
      </div>

      <p className="sr-only">
        You have studied on {studied} of the last {weeks * 7} days, {total}{' '}
        {questionWord} in total. Your current run is {streak} {streakWord} and your
        best run in this period is {best} {bestWord}.
      </p>

      <div
        aria-hidden="true"
        className="mt-2 flex items-center justify-start gap-1.5"
      >
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
          Lighter
        </span>
        {legend}
        <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-muted">
          Heavier
        </span>
      </div>
    </div>
  )
}

function Figure({
  label,
  value,
  unit,
}: {
  label: string
  value: number
  unit: string
}) {
  return (
    <div>
      <dt className="eyebrow">{label}</dt>
      <dd className="font-display text-xl font-semibold tabular-nums">
        {value}{' '}
        <span className="font-sans text-xs font-normal text-muted">{unit}</span>
      </dd>
    </div>
  )
}
