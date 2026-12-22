import {operatorCloudEnabled} from '@/lib/ai/resolve'
import {operatorUsage} from '@/lib/ai/usage'
import {db} from '@/lib/db'

export async function DemoBanner() {
  if (!operatorCloudEnabled()) return null

  const usage = await operatorUsage(db)
  let left = Math.max(0, usage.cap - usage.calls)

  return (
    <aside
      aria-label="Demo notice"
      className="flex flex-wrap items-baseline justify-between gap-x-6 border-b border-rule bg-tint-butter px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-sm text-fg sm:px-6"
    >
      <p>Demo setup: can&apos;t handle many requests</p>
      <p className="font-semibold tabular-nums">
        {left} of {usage.cap} requests left today
      </p>
    </aside>
  )
}
