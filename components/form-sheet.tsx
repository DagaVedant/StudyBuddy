import Link from 'next/link'

import {Logo} from '@/components/logo'
import {WrittenWords} from '@/components/written-words'

export function FormSheet({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
      <Link
        href="/"
        className="mb-4 inline-flex min-h-11 items-center self-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Logo />
      </Link>

      <div className="card p-6 sm:p-8">
        <h1 className="font-semibold tracking-tight text-3xl leading-tight">
          <WrittenWords text={title} delay={300} />
        </h1>
        {children}
      </div>
    </main>
  )
}
