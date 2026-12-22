'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'

const NAV = [
  {href: '/dashboard', label: 'Dashboard'},
  {href: '/worksheets', label: 'Worksheets'},
  {href: '/review', label: 'Review'},
  {href: '/topics', label: 'Topics'},
  {href: '/settings', label: 'Settings'},
]

export function NavLinks() {
  const pathname = usePathname()

  let items = []

  for (let item of NAV) {
    let active = false
    if (pathname === item.href) active = true
    if (pathname.startsWith(item.href + '/')) active = true

    let className =
      'block whitespace-nowrap px-1.5 py-2 font-mono text-[0.625rem] uppercase tracking-[0.08em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-3 sm:text-[0.6875rem] sm:tracking-[0.12em] '

    if (active) {
      className = className + 'font-bold text-fg'
    } else {
      className = className + 'font-normal text-muted hover:text-fg'
    }

    items.push(
      <li key={item.href}>
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={className}
        >
          {item.label}
        </Link>
      </li>,
    )
  }

  return (
    <nav aria-label="Main" className="order-3 w-full min-w-0 md:order-2 md:w-auto md:flex-1">
      <ul className="flex flex-wrap items-center justify-between gap-x-0.5 text-sm max-[359px]:justify-center md:justify-center md:gap-x-1">
        {items}
      </ul>
    </nav>
  )
}
