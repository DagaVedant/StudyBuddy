const ROWS = ['w-3/5', 'w-4/5', 'w-1/2', 'w-2/3', 'w-2/5']

export default function Loading() {
  let rows = []

  for (let width of ROWS) {
    rows.push(
      <div key={width} className="flex h-16 items-center border-b border-rule/40">
        <div className={'h-3 rounded bg-fg/10 ' + width} />
      </div>,
    )
  }

  return (
    <main aria-busy="true" className="w-full px-4 py-8 sm:px-6">
      <p role="status" className="sr-only">
        Loading
      </p>
      <div aria-hidden="true">
        <div className="h-9 w-64 max-w-full rounded bg-fg/10" />
        <div className="mt-6 border-b-2 border-rule-heavy" />
        <div className="max-w-3xl">{rows}</div>
      </div>
    </main>
  )
}
