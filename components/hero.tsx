import Link from 'next/link'

import {HeroSheet} from '@/components/hero-sheet'
import {Logo} from '@/components/logo'
import {WrittenWords, writingTime} from '@/components/written-words'

import styles from './styles.module.css'

const HEADLINE =
  'Turn the worksheets you have already done into a record of what you actually know'

export function Hero({children}: {children: React.ReactNode}) {
  return (
    <section className={styles.hero}>
      <p>
        <Link href="/" className="inline-flex min-h-11 items-center">
          <Logo />
        </Link>
      </p>

      <div className={styles.split}>
        <div>
          <h1 className={styles.title}>
            <WrittenWords text={HEADLINE} delay={150} />
          </h1>

          <p className="mt-5 max-w-[34rem] text-pretty text-lg text-muted">
            Upload a worksheet, mark what you missed, and StudyBuddy tracks which
            topics are actually costing you marks.
          </p>

          {children}
        </div>

        <HeroSheet startAfter={150 + writingTime(HEADLINE)} />
      </div>
    </section>
  )
}
