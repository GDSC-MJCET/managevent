import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useChangeStatus, useDeleteEvent } from '../hooks'
import type { EventDetailData, EventStatus } from '../types'
import { StatusChip } from './StatusChip'

/** Forward only, one step at a time (BR-E1). */
const NEXT: Record<EventStatus, { to: EventStatus; label: string } | null> = {
  draft: { to: 'open', label: 'Publish' },
  open: { to: 'live', label: 'Go live' },
  live: { to: 'ended', label: 'End event' },
  ended: null,
}

export function StatusActions({ event }: { event: EventDetailData }) {
  const navigate = useNavigate()
  const change = useChangeStatus(event.id)
  const remove = useDeleteEvent(event.id)
  const [confirming, setConfirming] = useState<'next' | 'delete' | null>(null)

  const next = NEXT[event.status]
  const needsQr = event.status === 'draft' && event.is_paid && !event.qr_url
  const error = change.error ?? remove.error

  function confirm() {
    if (confirming === 'delete') {
      remove.mutate(undefined, { onSuccess: () => navigate('/club/events') })
    } else if (next) {
      change.mutate(next.to)
    }
    setConfirming(null)
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center gap-3">
        <StatusChip status={event.status} />
        {next && (
          <button
            type="button"
            disabled={needsQr || change.isPending}
            onClick={() => setConfirming('next')}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {next.label}
          </button>
        )}
        {event.status === 'draft' && (
          <button type="button" onClick={() => setConfirming('delete')} className="text-sm font-semibold text-rose-700">
            Delete draft
          </button>
        )}
      </div>
      {needsQr && <p className="mt-2 text-sm text-amber-700">Upload a payment QR and save before publishing.</p>}
      {confirming && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <span>{confirming === 'delete' ? 'Delete this draft?' : `${next?.label}? This cannot be undone.`}</span>
          <button type="button" onClick={confirm} className="font-semibold underline">Yes</button>
          <button type="button" onClick={() => setConfirming(null)} className="text-slate-500">Cancel</button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-rose-700">{error.message}</p>}
    </section>
  )
}
