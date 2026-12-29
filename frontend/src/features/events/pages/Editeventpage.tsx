import { Link, useParams } from 'react-router-dom'
import { EventForm } from '../components/EventForm'
import { StatusActions } from '../components/StatusActions'
import { useEvent, useUpdateEvent } from '../hooks'

export function EditEventPage() {
  const { id = '' } = useParams()
  const { data: event, isPending, isError, error } = useEvent(id)
  const update = useUpdateEvent(id)

  if (isPending) return <p className="p-10 text-slate-500">Loading event...</p>

  if (isError) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-10">
        <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
          {error.message}
        </p>
        <Link to="/club/events" className="mt-4 inline-block text-sm font-semibold underline">
          Back to your events
        </Link>
      </main>
    )
  }

  if (!event.is_owner) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-10">
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
          Only the club that owns this event can edit it.
        </p>
      </main>
    )
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-5 py-10 sm:px-8">
      <div>
        <Link to="/club/events" className="text-sm font-semibold text-slate-500 hover:underline">
          ← Your events
        </Link>
        <h1 className="mt-3 text-3xl font-bold text-slate-900">{event.title}</h1>
      </div>

      <StatusActions event={event} />

      <section>
        <h2 className="mb-4 text-lg font-bold text-slate-900">Edit details</h2>
        <EventForm
          key={event.id}
          initial={event}
          submitLabel="Save changes"
          saving={update.isPending}
          serverError={update.error?.message ?? null}
          onSubmit={(input) => update.mutate(input)}
        />
        {update.isSuccess && !update.isPending && (
          <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
            Changes saved.
          </p>
        )}
      </section>

      <Link to={`/club/events/${event.id}/doubts`} className="inline-block text-sm font-semibold underline">
        Open the doubts moderation panel
      </Link>
    </main>
  )
}