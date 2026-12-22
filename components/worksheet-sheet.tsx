export function WorksheetSheet({
  title,
  meta,
  children,
}: {
  title: string
  meta?: string
  children: React.ReactNode
}) {
  return (
    <div className="card ruled h-full overflow-hidden pb-8">
      <div className="flex h-24 items-end justify-between gap-2 border-b border-rule pl-14 pr-4 sm:gap-4 sm:pr-5">
        <p className="min-w-0 truncate font-semibold leading-8 sm:text-lg sm:leading-8">{title}</p>
        {meta && (
          <p className="shrink-0 text-sm leading-8 text-muted">{meta}</p>
        )}
      </div>
      {children}
    </div>
  )
}

export function SheetRow({
  mark,
  children,
}: {
  mark?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <li className="grid grid-cols-[3.5rem_minmax(0,1fr)] pr-5 text-[0.9375rem] leading-8">
      <span className="flex h-8 items-center justify-center">{mark}</span>
      <div className="min-w-0">{children}</div>
    </li>
  )
}
