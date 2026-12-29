import { Link } from 'react-router-dom'
import { formatDateTime, formatPrice } from '../format'
import type { EventCardData, EventStatus } from '../types'

const statusStyles: Record<EventStatus, string> = {
  draft: 'bg-slate-100 text-slate-600',
  open: 'bg-emerald-100 text-emerald-700',
  live: 'bg-rose-100 text-rose-700',
  ended: 'bg-slate-200 text-slate-600',
}

function seatsLabel(event: EventCardData): string {
  if (event.status === 'ended') return 'Ended'
  if (event.status === 'live') return 'Happening now'
  return event.seats_left > 0 ? `${event.seats_left} seats left` : 'Full'
}

/** Reusable card for the feed, club pages and my tickets (AY-04). */
export function EventCard({ event }: { event: EventCardData }) {
  return (
    <Link
      to={`/events/${event.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
    >
      {event.banner_url ? (
        <img src={event.banner_url} alt="" className="h-36 w-full object-cover" />
      ) : (
        <div className="flex h-36 items-center justify-center bg-gradient-to-br from-slate-800 to-slate-600 px-4 text-center text-lg font-bold text-white">
          {event.club.name}
        </div>
      )}

      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold text-slate-500">{event.club.name}</span>
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${statusStyles[event.status]}`}>
            {event.status}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 group-hover:underline">{event.title}</h3>

        <p className="text-sm text-slate-600">{formatDateTime(event.starts_at)}</p>
        <p className="text-sm text-slate-500">{event.venue}</p>

        <div className="mt-auto flex items-center justify-between pt-2 text-sm">
          <span className="font-semibold text-slate-900">{formatPrice(event.is_paid, event.price)}</span>
          <span className="text-slate-500">{seatsLabel(event)}</span>
        </div>
      </div>
    </Link>
  )
}