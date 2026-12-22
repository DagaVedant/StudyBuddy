import styles from './logo.module.css'

const LETTERS = 'StudyBuddy'
const LEAVES = LETTERS.length / 2
const CYCLE_MS = 12000

export function Logo() {
  let leaves = []

  for (let i = 0; i < LEAVES; i++) {
    let progress = (1.1 - i / LEAVES) % 1

    leaves.push(
      <span
        key={i}
        className={styles.leaf}
        style={{
          animationDuration: CYCLE_MS + 'ms',
          animationDelay: -Math.round(progress * CYCLE_MS) + 'ms',
        }}
      >
        <span className={styles.face}>{LETTERS[i * 2 + 1]}</span>
        <span className={styles.face + ' ' + styles.back}>
          {LETTERS[(i * 2 + 2) % LETTERS.length]}
        </span>
      </span>,
    )
  }

  return (
    <span className={styles.scene}>
      <span className="sr-only">StudyBuddy</span>
      <span aria-hidden="true" className={styles.book}>
        <span className={styles.page + ' ' + styles.left}>S</span>
        <span className={styles.page + ' ' + styles.right}>B</span>
        {leaves}
      </span>
    </span>
  )
}
