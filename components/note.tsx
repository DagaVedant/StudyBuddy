export function Note({
  labelledBy,
  className = '',
  children,
}: {
  labelledBy?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section aria-labelledby={labelledBy} className={'card p-5 ' + className}>
      {children}
    </section>
  )
}

export function SectionHead({id, title}: {id: string; title: string}) {
  return (
    <h2 id={id} className="mb-4 text-lg font-semibold">
      {title}
    </h2>
  )
}

export function Callout({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section className="border-t border-rule pt-5">
      <h2 className="text-lg font-semibold">{label}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

export function MarginNote({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section className="border-t border-rule pt-5">
      <h2 className="text-lg font-semibold">{label}</h2>
      <div className="mt-2">{children}</div>
    </section>
  )
}
