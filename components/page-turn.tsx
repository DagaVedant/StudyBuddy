'use client'

import {usePathname} from 'next/navigation'
import {ViewTransition} from 'react'

export function PageTurn({children}: {children: React.ReactNode}) {
  const pathname = usePathname()

  return (
    <ViewTransition key={pathname} enter="page-under" exit="page-turn" default="none">
      {children}
    </ViewTransition>
  )
}
