export function Highlighter() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 96"
      className="pointer-events-none select-none"
    >
      <g transform="translate(4 92) rotate(-52)">
        <path d="M0 -4 16 -7V7L4 5Z" fill="var(--pencil)" />
        <path d="M16 -7 26 -11V11L16 7Z" fill="var(--fg)" />
        <path d="M26 -11H84V11H26Z" fill="var(--marker)" />
        <path d="M26 4H84V11H26Z" fill="var(--pencil)" />
        <path d="M84 -11H104C107 -11 108 -9 108 -7V7C108 9 107 11 104 11H84Z" fill="var(--fg)" />
      </g>
    </svg>
  )
}
