import { useSpeakers } from '../hooks'

/** Placeholder preview on the event page. Swap for Ayub's SpeakerSection (AB-08) when it lands. */
export function SpeakersPreview({ eventId }: { eventId: string }) {
  const { data } = useSpeakers(eventId)

  // The section is optional: show nothing while loading, on error or with no speakers.
  if (!Array.isArray(data) || data.length === 0) return null

  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-slate-900">Speakers</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {[...data]
          .sort((a, b) => a.position - b.position)
          .map((speaker) => (
            <li key={speaker.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              {speaker.photo_url ? (
                <img src={speaker.photo_url} alt="" className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-800 font-bold text-white">
                  {speaker.name.charAt(0)}
                </span>
              )}
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">{speaker.name}</p>
                {speaker.topic && <p className="text-sm text-slate-500">{speaker.topic}</p>}
              </div>
            </li>
          ))}
      </ul>
    </section>
  )
}
