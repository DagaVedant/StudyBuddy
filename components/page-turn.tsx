'use client'

import {usePathname} from 'next/navigation'
import {useLayoutEffect, ViewTransition} from 'react'

let shown = ''

function keepTopInView(pathname: string) {
  const main = document.getElementById('main')

  if (shown !== '' && shown !== pathname && main && main.getBoundingClientRect().top >= 0) {
    window.scrollTo(0, 0)
  }

  shown = pathname
}

export function PageTurn({children}: {children: React.ReactNode}) {
  const pathname = usePathname()

  useLayoutEffect(() => keepTopInView(pathname), [pathname])

  return (
    <ViewTransition key={pathname} enter="page-under" exit="page-turn" default="none">
      {children}
    </ViewTransition>
  )
}
