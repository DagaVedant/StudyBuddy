import Link from 'next/link'

import {DemoBanner} from '@/components/demo-banner'
import {MainRegion} from '@/components/page-head'

export const revalidate = 60

export default function PublicLayout({children}: {children: React.ReactNode}) {
  return (
    <>
      <DemoBanner />
      <MainRegion>{children}</MainRegion>

      <footer className="mx-auto w-full max-w-[82rem] px-5 pb-8 text-sm lg:px-10 text-muted">
        <nav aria-label="Policies" className="flex gap-5">
          <Link href="/privacy" className="hover:text-fg">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-fg">
            Terms
          </Link>
          <Link href="/dmca" className="hover:text-fg">
            Copyright
          </Link>
        </nav>
      </footer>
    </>
  )
}
