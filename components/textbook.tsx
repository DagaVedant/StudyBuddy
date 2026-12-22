import styles from './textbook.module.css'

const LEAVES = 14
const FLIP_MS = 1500
const KINDS = 4

function Print({left = false, kind}: {left?: boolean; kind: number}) {
  let className = styles.print
  if (left) className = className + ' ' + styles.printLeft

  let figure = null
  if (kind === 1) figure = 'M36 128V76L108 128ZM36 118H46V128'
  if (kind === 2) figure = 'M28 76V130H116M34 124C58 122 74 112 86 84'
  if (kind === 3) figure = 'M28 78H116V130H28ZM28 95H116M28 112H116M57 78V130M86 78V130'

  let lines = []
  for (let i = 0; i < 9; i++) {
    let y = 34 + i * 14
    if (figure !== null && i > 2 && i < 7) continue

    let width = 112
    if (i % 3 === 2) width = 74

    lines.push(
      <path key={i} d={'M16 ' + y + 'h' + width} stroke="var(--rule)" strokeWidth="3" />,
    )
  }

  return (
    <svg viewBox="0 0 144 180" preserveAspectRatio="none" className={className}>
      <path d="M16 18h56" stroke="var(--fg)" strokeWidth="6" />
      {figure === null && <path d="M14 62h90" stroke="var(--marker)" strokeWidth="11" />}
      {lines}
      {figure !== null && (
        <path
          d={figure}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}

export function Textbook({flipping}: {flipping: boolean}) {
  let leaves = []

  if (flipping) {
    for (let i = 0; i < LEAVES; i++) {
      leaves.push(
        <div
          key={i}
          className={styles.leaf}
          style={{animationDelay: (i * -FLIP_MS) / LEAVES + 'ms'}}
        >
          <div className={styles.face}>
            <Print kind={(i + 1) % KINDS} />
          </div>
          <div className={styles.face + ' ' + styles.back}>
            <Print left kind={(i * 3) % KINDS} />
          </div>
        </div>,
      )
    }
  }

  return (
    <div aria-hidden="true" className={styles.scene}>
      <div className={styles.book}>
        <div className={styles.page + ' ' + styles.left}>
          <Print left kind={0} />
        </div>
        <div className={styles.page + ' ' + styles.right}>
          <Print kind={1} />
        </div>
        {leaves}
      </div>
    </div>
  )
}
