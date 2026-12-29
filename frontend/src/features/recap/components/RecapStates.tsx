import { Link } from 'react-router-dom'
import { DEMO_EVENT_ID } from '../mock-data'
import { isRecapMockMode } from '../session'

export function RecapNav({ eventId = DEMO_EVENT_ID }: { eventId?: string }) {
  const mock = isRecapMockMode()
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
        <div className="flex items-center gap-3">
          <Link to="/" className="text-base font-bold text-slate-900">
            managevent
          </Link>
          {mock && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              Mock data
            </span>
          )}
        </div>

        <nav aria-label="Recap navigation" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
          <Link
            to={`/events/${eventId}/recap`}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900 hover:bg-slate-50"
          >
            Recap
          </Link>
          <Link
            to={`/club/events/${eventId}/recap/edit`}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900 hover:bg-slate-50"
          >
            Edit recap
          </Link>
          <Link
            to={`/club/events/${eventId}/certificates`}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900 hover:bg-slate-50"
          >
            Certificates
          </Link>
          <Link
            to="/me/certificates"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900 hover:bg-slate-50"
          >
            My certificates
          </Link>
        </nav>
      </div>
    </header>
  )
}

export function RecapLockedState({ message }: { message?: string }) {
  return (
    <div role="alert" className="rounded-xl bg-amber-50 p-6 text-sm text-amber-800">
      <p className="font-semibold">Recap is locked</p>
      <p className="mt-1">
        {message ?? 'The recap editor and public recap unlock once the event has ended.'}
      </p>
    </div>
  )
}

export function RecapUnpublishedState() {
  return (
    <div role="alert" className="rounded-xl bg-slate-100 p-6 text-sm text-slate-700">
      <p className="font-semibold text-slate-900">This recap is not published yet</p>
      <p className="mt-1">
        The event has ended, and the club will publish the recap when it is ready.
      </p>
      <Link
        to="/"
        className="mt-4 inline-block text-sm font-semibold underline"
      >
        Back to home
      </Link>
    </div>
  )
}

export function RecapErrorState({ title, message }: { title: string; message: string }) {
  return (
    <div role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
      <p className="font-semibold">{title}</p>
      <p className="mt-1">{message}</p>
    </div>
  )
}

export function RecapLoadingState({ label = 'Loading recap...' }: { label?: string }) {
  return <p className="py-10 text-slate-500">{label}</p>
}
