import { useQuery } from '@tanstack/react-query'
import { fetchMyCertificates, isSafeHttpUrl } from '../api'
import {
  RecapErrorState,
  RecapLoadingState,
  RecapNav,
} from '../components/RecapStates'

export function MyCertificatesPage() {
  const { data, isPending, error } = useQuery({
    queryKey: ['my-certificates'],
    queryFn: fetchMyCertificates,
  })

  return (
    <div className="min-h-screen bg-slate-50">
      <RecapNav />

      <main className="mx-auto max-w-5xl space-y-6 px-5 py-10 sm:px-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My certificates</h1>
          <p className="mt-1 text-slate-600">
            Certificates issued to your account.
          </p>
        </div>

        {isPending && <RecapLoadingState label="Loading certificates..." />}

        {!isPending && error && (
          <RecapErrorState
            title="Could not load certificates"
            message={error.message}
          />
        )}

        {data && data.certificates.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            You do not have any certificates yet.
          </p>
        )}

        {data && data.certificates.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.certificates.map((cert) => (
              <article
                key={cert.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
              >
                {cert.event?.banner_url && isSafeHttpUrl(cert.event.banner_url) && (
                  <img
                    src={cert.event.banner_url}
                    alt={cert.event.title}
                    className="h-32 w-full object-cover"
                  />
                )}

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {cert.event?.title ?? 'Event certificate'}
                    </h2>
                    {cert.event?.venue && (
                      <p className="mt-1 text-sm text-slate-600">{cert.event.venue}</p>
                    )}
                    <p className="mt-1 text-xs text-slate-500">
                      Issued {new Date(cert.issued_at).toLocaleDateString('en-IN')}
                    </p>
                  </div>

                  {isSafeHttpUrl(cert.file_url) && (
                    <a
                      href={cert.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={`certificate-${cert.event_id}`}
                      className="mt-4 inline-flex items-center justify-center rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700"
                    >
                      Download
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
