import { isStrictHttpUrl } from '../api'
import type { RecapSpeaker } from '../types'

export function SpeakersSection({ speakers }: { speakers: RecapSpeaker[] }) {
  return (
    <section aria-labelledby="speakers-heading" className="space-y-3">
      <h2 id="speakers-heading" className="text-lg font-bold text-slate-900">
        Speakers
      </h2>

      {speakers.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No speakers listed for this event.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {speakers.map((speaker) => {
            const initials = speaker.name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase() ?? '')
              .join('')

            const linkEntries = speaker.links
              ? Object.entries(speaker.links).filter(
                  (entry): entry is [string, string] =>
                    typeof entry[1] === 'string' && isStrictHttpUrl(entry[1]),
                )
              : []

            return (
              <article
                key={speaker.id}
                className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4"
              >
                {speaker.photo_url && isStrictHttpUrl(speaker.photo_url) ? (
                  <img
                    src={speaker.photo_url}
                    alt={speaker.name}
                    className="h-12 w-12 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-700">
                    {initials || 'S'}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h3 className="font-bold text-slate-900">{speaker.name}</h3>
                  {speaker.topic && (
                    <p className="text-sm font-medium text-slate-600">{speaker.topic}</p>
                  )}
                  {speaker.bio && <p className="mt-1 text-sm text-slate-600">{speaker.bio}</p>}
                  {linkEntries.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-semibold">
                      {linkEntries.map(([label, href]) => (
                        <a
                          key={label}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="capitalize text-slate-700 hover:underline"
                        >
                          {label}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
