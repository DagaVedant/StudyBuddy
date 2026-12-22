import {useEffect, useRef} from 'react'

export function useTopInView(shownId: string | undefined) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = ref.current
    if (element && element.getBoundingClientRect().top < 0) element.scrollIntoView()
  }, [shownId])

  return ref
}
