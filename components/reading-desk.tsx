import {ProgressBar} from '@/components/progress-bar'
import {ReadingSheet} from '@/components/reading-sheet'
import {Textbook} from '@/components/textbook'

export function ReadingDesk({
  title,
  lines,
  percent,
  live,
}: {
  title: string
  lines: string[]
  percent: number
  live: boolean
}) {
  return (
    <>
      <div className="mt-6 grid items-center gap-x-12 gap-y-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Textbook flipping={live} />
        <div className="min-w-0">
          <ReadingSheet title={title} lines={lines} />
        </div>
      </div>

      <ProgressBar percent={percent} label="Extraction progress" className="mt-8" />
    </>
  )
}
