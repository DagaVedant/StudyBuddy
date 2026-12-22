import {PageTurn} from '@/components/page-turn'
import {Written} from '@/components/written'

export function MainRegion({children}: {children: React.ReactNode}) {
  return (
    <div
      id="main"
      tabIndex={-1}
      className="flex min-w-0 flex-1 flex-col outline-none"
    >
      <PageTurn>{children}</PageTurn>
    </div>
  )
}

export function PageHead({
  title,
  children,
}: {
  title: string
  children?: React.ReactNode
}) {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="max-w-2xl">
          <h1 className="text-balance font-display text-3xl font-normal leading-[1.1] sm:text-4xl">
            <Written length={title.length} delay={300}>
              {title}
            </Written>
          </h1>
        </div>
        {children && <div className="shrink-0">{children}</div>}
      </div>
      <div className="mt-6 border-b-2 border-rule-heavy" />
    </>
  )
}
