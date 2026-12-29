import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { fetchEventRecap, isSafeHttpUrl, RecapApiError } from '../api'
import { GallerySection } from '../components/GallerySection'
import { LeaderboardPanel } from '../components/LeaderboardPanel'
import {
  RecapErrorState,
  RecapLoadingState,
  RecapLockedState,
  RecapNav,
  RecapUnpublishedState,
} from '../components/RecapStates'
import { SpeakersSection } from '../components/SpeakersSection'
import { TechLinksSection } from '../components/TechLinksSection'
import { DEMO_EVENT_ID } from '../mock-data'

function formatEventDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function RecapPage() {
  const { id } = useParams<{ id: string }>()
  const eventId = id ?? DEMO_EVENT_ID

  const { data, isPending, error } = useQuery({
    queryKey: ['recap', eventId],
    queryFn: () => fetchEventRecap(eventId),
  })

  return (
    <div className="min-h-screen bg-slate-50">
      <RecapNav eventId={eventId} />

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8">
        <Link to="/" className="text-sm font-semibold text-slate-500 hover:underline">
          ← Home
        </Link>

        {isPending && <RecapLoadingState />}

        {!isPending && error instanceof RecapApiError && error.code === 'RECAP_LOCKED' && (
          <RecapLockedState message={error.message} />
        )}

        {!isPending && error instanceof RecapApiError && error.code === 'FORBIDDEN' && (
          <RecapUnpublishedState />
        )}

        {!isPending &&
          error &&
          !(
            error instanceof RecapApiError &&
            (error.code === 'RECAP_LOCKED' || error.code === 'FORBIDDEN')
          ) && (
            <RecapErrorState
              title="Unable to load event recap"
              message={error.message}
            />
          )}

        {data && (
          <>
            {!data.recap.published && (
              <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                Draft preview — this recap is hidden from students until published.{' '}
                <Link
                  to={`/club/events/${eventId}/recap/edit`}
                  className="font-semibold underline"
                >
                  Open editor
                </Link>
              </p>
            )}

            <section>
              {data.event.banner_url && isSafeHttpUrl(data.event.banner_url) ? (
                <img
                  src={data.event.banner_url}
                  alt={data.event.title}
                  className="h-56 w-full rounded-2xl object-cover"
                />
              ) : (
                <div className="flex h-56 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-800 to-slate-600 text-2xl font-bold text-white">
                  {data.event.club.name}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-sm font-semibold text-slate-500">
                    {data.event.club.name} · {formatEventDate(data.event.starts_at)} · {data.event.venue}
                  </p>
                  <h1 className="mt-1 text-3xl font-bold text-slate-900">
                    {data.event.title}
                  </h1>
                  <p className="mt-3 text-slate-700">{data.event.description}</p>
                </div>

                <div className="flex flex-wrap gap-2 text-sm font-semibold">
                  <Link
                    to="/me/certificates"
                    className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 hover:bg-slate-50"
                  >
                    My certificates
                  </Link>
                  <Link
                    to={`/club/events/${eventId}/recap/edit`}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
                  >
                    Edit recap
                  </Link>
                </div>
              </div>
            </section>

            <GallerySection items={data.gallery} />
            <TechLinksSection links={data.links} />
            <SpeakersSection speakers={data.speakers} />
            <LeaderboardPanel
              items={data.leaderboard.items}
              source={data.leaderboard.source}
            />
          </>
        )}
      </main>
    </div>
  )
}
