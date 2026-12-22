'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'

const NAV = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: 'M4 20h16M7 16v-5M12 16V5M17 16V8',
  },
  {
    href: '/worksheets',
    label: 'Worksheets',
    icon: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h4',
  },
  {
    href: '/review',
    label: 'Review',
    icon: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5',
  },
  {
    href: '/topics',
    label: 'Topics',
    icon: 'M4 4h8l8 8-8 8-8-8zM8.5 8.5h.01',
  },
  {
    href: '/settings',
    label: 'Settings',
    icon: 'M4 8h9M17 8h3M4 16h3M11 16h9M13 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  },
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
      className="draw absolute inset-x-3 bottom-0.5 h-1.5 w-[calc(100%-1.5rem)] md:bottom-1.5"
    >
      <path
        d="M2 3.6C18 2.2 34 4.4 50 3 60 2.2 70 3.6 78 2.6"
        pathLength={1}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function TabIcon({path}: {path: string}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-6 md:hidden"
    >
      <path d={path} />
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
      'relative flex items-center whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-accent max-md:h-(--tab-bar) max-md:flex-col max-md:justify-center max-md:gap-0.5 max-md:pb-1 max-md:text-[0.6875rem] max-md:touch-manipulation max-md:focus-visible:-outline-offset-2 md:min-h-11 md:px-3 md:text-[0.9375rem] md:focus-visible:outline-offset-2 '

    if (active) {
      className = className + 'font-semibold text-fg'
    } else {
      className = className + 'font-normal text-muted hover:text-fg'
    }

    items.push(
      <li key={item.href} className="max-md:min-w-0 max-md:flex-1">
        <Link
          href={item.href}
          aria-current={active ? 'page' : undefined}
          className={className}
        >
          <TabIcon path={item.icon} />
          {item.label}
          {active && <PencilLine />}
        </Link>
      </li>,
    )
  }

  return (
    <nav aria-label="Main" className="tab-bar md:order-2 md:min-w-0 md:flex-1">
      <ul className="flex items-center md:flex-wrap md:justify-center md:gap-x-1">
        {items}
      </ul>
    </nav>
  )
}
