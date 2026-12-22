import Link from 'next/link'

import {type OperatorUsage} from '@/lib/ai/usage'

export function UsageNotice({usage, samplesHref}: {usage: OperatorUsage; samplesHref: string}) {
  if (usage.level === 'ok') return null

  let lead = 'Free reads are almost used up for today. '
  let body = "A new upload might not be read automatically."

  if (usage.level === 'exhausted') {
    lead = 'Free reads are used up for today. '
    body =
      "If you upload a worksheet now, you'll have to type in its questions."
  }

  return (
    <div
      role="status"
      className="rounded-xl border border-caution/40 bg-caution/10 px-3 py-2 text-left text-sm text-caution"
    >
      <p className="text-pretty">
        <strong className="font-medium">{lead}</strong>
        {body} The{' '}
        <Link href={samplesHref} className="underline">
          sample worksheets
        </Link>{' '}
        still work.
      </p>
    </div>
  )
}
