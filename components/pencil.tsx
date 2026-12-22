export function Pencil({className = ''}: {className?: string}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 96"
      className={'pointer-events-none select-none ' + className}
    >
      <g transform="translate(2 94) rotate(-48)">
        <path d="M0 0 20 -6.5V6.5Z" fill="var(--pencil-wood)" />
        <path d="M0 0 7 -2.3V2.3Z" fill="var(--fg)" />
        <path d="M20 -6.5H92V-2H20Z" fill="var(--pencil-light)" />
        <path d="M20 -2H92V2.4H20Z" fill="var(--pencil)" />
        <path d="M20 2.4H92V6.5H20Z" fill="var(--pencil-dark)" />
        <path d="M92 -6.5H102V6.5H92Z" fill="var(--rule)" />
        <path
          d="M102 -6.5H110C113 -6.5 115 -4 115 0S113 6.5 110 6.5H102Z"
          fill="var(--pencil-eraser)"
        />
      </g>
    </svg>
  )
}
