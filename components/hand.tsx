type MarkProps = {
  className?: string
  draw?: boolean
  delay?: number
}

function Stroke({
  paths,
  className = '',
  draw = false,
  delay = 0,
}: MarkProps & {paths: string[]}) {
  let classes = className
  if (draw) classes = classes + ' draw'

  let strokes = []

  for (let i = 0; i < paths.length; i++) {
    let style = undefined
    if (draw) style = {animationDelay: delay + i * 110 + 'ms'}

    strokes.push(<path key={i} d={paths[i]} pathLength={1} style={style} />)
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={classes}
    >
      {strokes}
    </svg>
  )
}

const TICK = ['M3.4 12.8C5.1 14.1 6.6 16 8.1 18.6 11.6 12.1 15.9 6.6 21 2.6']
const CROSS = [
  'M4.6 4.2C9.2 8.8 13.9 13.8 19.6 19.4',
  'M19.2 4.8C14.6 9.2 9.6 14.4 4.4 19.8',
]
const DASH = ['M4 13.2C8.4 11.4 14.2 12.6 20 10.8']

export function Tick({className, draw, delay}: MarkProps) {
  return <Stroke paths={TICK} className={className} draw={draw} delay={delay} />
}

export function Cross({className, draw, delay}: MarkProps) {
  return <Stroke paths={CROSS} className={className} draw={draw} delay={delay} />
}

export function Dash({className, draw, delay}: MarkProps) {
  return <Stroke paths={DASH} className={className} draw={draw} delay={delay} />
}
