import { Link, useParams } from 'react-router-dom'
import { DoubtsBoard } from '../components/DoubtsBoard'
import { useEvent } from '../hooks'

/**
 * Temporary standalone pages for the doubts board. Amar owns the live room,
 * so the audience tab will eventually be <DoubtsBoard mode="audience" /> inside his page.
 */
function DoubtsPage({ mode }: { mode: 'audience' | 'club' }) {
  const { id = '' } = useParams()
  const { data: event } = useEvent(id)

  const back = mode === 'club' ? `/club/events/${id}/edit` : `/events/${id}`

  return (
    <main className="mx-auto max-w-2xl px-5 py-10 sm:px-8">
      <Link to={back} className="text-sm font-semibold text-slate-500 hover:underline">
        ← Back to event
      </Link>
      <h1 className="mt-3 text-3xl font-bold text-slate-900">
        {mode === 'club' ? 'Doubts moderation' : 'Live doubts'}
      </h1>
      {event && <p className="mt-1 mb-6 text-slate-600">{event.title}</p>}
      <DoubtsBoard eventId={id} mode={mode} />
    </main>
  )
}

export function AudienceDoubtsPage() {
  return <DoubtsPage mode="audience" />
}

export function ClubDoubtsPage() {
  return <DoubtsPage mode="club" />
}