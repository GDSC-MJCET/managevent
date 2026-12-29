import { useState } from 'react'
import { Link } from 'react-router-dom'
import { StatusChip } from '../components/StatusChip'
import { formatDateTime, formatPrice } from '../format'
import { useClubEvents } from '../hooks'
import { currentClubId } from '../session'
import type { EventStatus } from '../types'

type Filter = EventStatus | 'all'
const FILTERS: Filter[] = ['all', 'draft', 'open', 'live', 'ended']

/** The club's own events, drafts included (AY-06). */
export function ClubEventsPage() {
  const [filter, setFilter] = useState<Filter>('all')
  const clubId = currentClubId()
  const { data, isPending, isError, error } = useClubEvents(clubId, filter === 'all' ? undefined : filter)

  return (
    <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">Your club's events</h1>
        <Link
          to="/club/events/new"
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          New event
        </Link>
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Filter by status">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            role="tab"
            aria-selected={filter === item}
            onClick={() => setFilter(item)}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold capitalize ${
              filter === item ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {isPending && <p className="text-slate-500">Loading events...</p>}
        {isError && (
          <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            {error.message}
          </p>
        )}

        {data && data.items.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            No events here yet.
          </p>
        )}

        {data && data.items.length > 0 && (
          <ul className="space-y-3">
            {data.items.map((event) => (
              <li
                key={event.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusChip status={event.status} />
                    <span className="text-xs text-slate-500">{formatPrice(event.is_paid, event.price)}</span>
                  </div>
                  <p className="mt-1 truncate font-bold text-slate-900">{event.title}</p>
                  <p className="text-sm text-slate-500">
                    {formatDateTime(event.starts_at)} · {event.venue}
                  </p>
                  <p className="text-xs text-slate-500">
                    {event.capacity - event.seats_left} of {event.capacity} seats taken
                  </p>
                </div>

                <div className="flex gap-2 text-sm font-semibold">
                  <Link to={`/club/events/${event.id}/edit`} className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-50">
                    Manage
                  </Link>
                  <Link to={`/club/events/${event.id}/doubts`} className="rounded-lg border border-slate-300 px-4 py-2 hover:bg-slate-50">
                    Doubts
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  )
}