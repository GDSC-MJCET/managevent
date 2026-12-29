import { Link, useNavigate } from 'react-router-dom'
import { EventForm } from '../components/EventForm'
import { useCreateEvent } from '../hooks'

export function NewEventPage() {
  const navigate = useNavigate()
  const create = useCreateEvent()

  return (
    <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <Link to="/club/events" className="text-sm font-semibold text-slate-500 hover:underline">
        ← Your events
      </Link>
      <h1 className="mt-3 text-3xl font-bold text-slate-900">Create an event</h1>
      <p className="mt-1 mb-6 text-slate-600">It starts as a draft. Only your club can see it until you publish.</p>

      <EventForm
        submitLabel="Create draft"
        saving={create.isPending}
        serverError={create.error?.message ?? null}
        onSubmit={(input) =>
          create.mutate(input, { onSuccess: (created) => navigate(`/club/events/${created.id}/edit`) })
        }
      />
    </main>
  )
}