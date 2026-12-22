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

function PencilLine() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 80 6"
      preserveAspectRatio="none"
      fill="none"
      stroke="var(--pencil-dark)"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="draw absolute inset-x-1 bottom-1.5 h-1.5 w-[calc(100%-0.5rem)] sm:inset-x-3 sm:w-[calc(100%-1.5rem)]"
    >
      <path
        d="M2 3.6C18 2.2 34 4.4 50 3 60 2.2 70 3.6 78 2.6"
        pathLength={1}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

export function NavLinks() {
  const pathname = usePathname()

  let items = []

  for (let item of NAV) {
    let active = false
    if (pathname === item.href) active = true
    if (pathname.startsWith(item.href + '/')) active = true

    let className =
      'relative flex min-h-11 items-center whitespace-nowrap text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:px-3 sm:text-[0.9375rem] '

    if (active) {
      className = className + 'font-semibold text-fg'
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
          {active && <PencilLine />}
        </Link>
      </li>,
    )
  }

  return (
    <nav aria-label="Main" className="order-3 w-full min-w-0 md:order-2 md:w-auto md:flex-1">
      <ul className="flex flex-wrap items-center justify-between gap-x-0.5 max-[359px]:justify-center md:justify-center md:gap-x-1">
        {items}
      </ul>
    </nav>
  )
}
