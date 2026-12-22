import Link from 'next/link'

export const metadata = {title: 'Page not found · StudyBuddy'}

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="text-balance font-semibold tracking-tight text-3xl leading-tight">
        Page not found
      </h1>
      <p className="hint text-pretty">
        It may have been deleted, or it belongs to another account
      </p>

      <p className="mt-6">
        <Link href="/dashboard" className="text-accent">
          Go to your dashboard
        </Link>
      </p>
    </main>
  )
}
