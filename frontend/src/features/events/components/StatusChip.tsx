import type { EventStatus } from '../types'

const styles: Record<EventStatus, string> = {
  draft: 'bg-slate-100 text-slate-600',
  open: 'bg-emerald-100 text-emerald-700',
  live: 'bg-rose-100 text-rose-700',
  ended: 'bg-slate-200 text-slate-600',
}

export function StatusChip({ status }: { status: EventStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${styles[status]}`}>{status}</span>
}
