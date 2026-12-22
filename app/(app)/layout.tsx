import Link from 'next/link'
import {auth, signOut} from '@/auth'
import {NavLinks} from '@/components/nav-links'
import {DemoBanner} from '@/components/demo-banner'
import {Logo} from '@/components/logo'
import {MainRegion} from '@/components/page-head'

async function AppTopbar() {
  const session = await auth()
  if (!session || !session.user) return null

  return (
    <header className="inset-safe-top bg-bg">
      <div className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 sm:px-6 md:h-14 md:flex-nowrap md:py-0">
        <Link
          href="/"
          className="order-1 flex min-h-11 shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Logo />
        </Link>

        <NavLinks />

        <form
          className="order-2 ml-auto shrink-0 md:order-3 md:ml-0"
          action={async () => {
            'use server'
            await signOut({redirectTo: '/signin'})
          }}
        >
          <button
            type="submit"
            className="min-h-11 rounded-sm px-3 text-sm font-medium transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Sign out
          </button>
        </form>
      </div>
    </header>
  )
}

export default async function AppLayout({children}: {children: React.ReactNode}) {
  return (
    <>
      <DemoBanner />
      <AppTopbar />
      <MainRegion>{children}</MainRegion>
    </>
  )
}
