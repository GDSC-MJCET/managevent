import { Link, useParams } from 'react-router-dom'
import { SpeakersPreview } from '../components/SpeakersPreview'
import { formatDateTime, formatPrice } from '../format'
import { useEvent } from '../hooks'
import type { EventDetailData } from '../types'

/** RSVP button state per event status (AY-05). The RSVP page itself belongs to Ali. */
function RsvpAction({ event }: { event: EventDetailData }) {
  const base = 'inline-flex rounded-xl px-6 py-3 text-sm font-semibold'

  if (event.status === 'ended') {
    return <span className={`${base} bg-slate-200 text-slate-500`}>This event has ended</span>
  }
  if (event.status === 'live') {
    return <span className={`${base} bg-rose-100 text-rose-700`}>This event is live now</span>
  }
  if (event.status === 'draft') {
    return <span className={`${base} bg-slate-200 text-slate-500`}>Not open for RSVP yet</span>
  }

  const full = event.seats_left <= 0
  const label = !full ? 'RSVP now' : event.approval_mode === 'auto_until_full' ? 'Event full: join waitlist' : 'Event full'

  return (
    <Link to={`/events/${event.id}/rsvp`} className={`${base} bg-slate-900 text-white hover:bg-slate-700`}>
      {label}
    </Link>
  )
}

export function EventDetailPage() {
  const { id } = useParams()
  const { data: event, isPending, isError, error } = useEvent(id)

  if (isPending) return <p className="p-10 text-slate-500">Loading event...</p>

  if (isError) {
    return (
      <main className="mx-auto max-w-3xl px-5 py-10">
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          {error.message}
        </p>
        <Link to="/" className="mt-4 inline-block text-sm font-semibold underline">
          Back to events
        </Link>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8">
      <Link to="/" className="text-sm font-semibold text-slate-500 hover:underline">
        ← All events
      </Link>

      {event.banner_url ? (
        <img src={event.banner_url} alt="" className="mt-4 h-56 w-full rounded-2xl object-cover" />
      ) : (
        <div className="mt-4 flex h-56 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-600 text-2xl font-bold text-white">
          {event.club.name}
        </div>
      )}

      <p className="mt-6 text-sm font-semibold text-slate-500">{event.club.name}</p>
      <h1 className="mt-1 text-3xl font-bold text-slate-900">{event.title}</h1>

      <dl className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Starts</dt>
          <dd className="mt-1 text-slate-900">{formatDateTime(event.starts_at)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Ends</dt>
          <dd className="mt-1 text-slate-900">{formatDateTime(event.ends_at)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Venue</dt>
          <dd className="mt-1 text-slate-900">{event.venue}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Price</dt>
          <dd className="mt-1 text-slate-900">{formatPrice(event.is_paid, event.price)}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Seats left</dt>
          <dd className="mt-1 text-slate-900">
            {event.seats_left} of {event.capacity}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase text-slate-500">Approval</dt>
          <dd className="mt-1 text-slate-900">
            {event.approval_mode === 'manual' ? 'The club approves each request' : 'Automatic until full'}
          </dd>
        </div>
      </dl>

      <h2 className="mt-8 text-lg font-bold text-slate-900">About this event</h2>
      <p className="mt-2 whitespace-pre-line text-slate-700">{event.description}</p>

      <SpeakersPreview eventId={event.id} />

      <div className="mt-8">
        <RsvpAction event={event} />
      </div>
    </main>
  )
}