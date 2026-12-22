export function ProgressBar({
  percent,
  label,
  className = '',
}: {
  percent: number
  label: string
  className?: string
}) {
  let shown = percent
  if (shown < 2) shown = 2

  return (
    <div
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={'h-1.5 overflow-hidden rounded bg-wash-strong ' + className}
    >
      <div
        className="ink-fill h-full bg-accent"
        style={{transform: 'scaleX(' + shown / 100 + ')'}}
      />
    </div>
  )
}
