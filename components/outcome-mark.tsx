import {Cross, Dash, Tick} from '@/components/hand'

export function OutcomeMark({
  outcome,
  className = '',
  draw = false,
}: {
  outcome: 'correct' | 'unsure' | 'wrong'
  className?: string
  draw?: boolean
}) {
  if (outcome === 'correct') {
    return <Tick className={'text-success ' + className} draw={draw} />
  }

  if (outcome === 'wrong') {
    return <Cross className={'text-danger ' + className} draw={draw} />
  }

  return <Dash className={'text-caution ' + className} draw={draw} />
}
