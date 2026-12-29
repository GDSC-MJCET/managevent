import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  bulkAddGallery,
  createTechLink,
  deleteGalleryItem,
  deleteTechLink,
  fetchEventRecap,
  patchGallery,
  publishEventRecap,
  RecapApiError,
  updateTechLink,
} from '../api'
import { GallerySection } from '../components/GallerySection'
import {
  RecapErrorState,
  RecapLoadingState,
  RecapLockedState,
  RecapNav,
} from '../components/RecapStates'
import { TechLinksSection } from '../components/TechLinksSection'
import { DEMO_EVENT_ID, getMockRecapState, setMockEventStatus } from '../mock-data'
import { isRecapMockMode } from '../session'
import type { EventStatus } from '../types'

export function RecapEditorPage() {
  const { id } = useParams<{ id: string }>()
  const eventId = id ?? DEMO_EVENT_ID
  const queryClient = useQueryClient()
  const mockMode = isRecapMockMode()
  const [mockStatus, setMockStatus] = useState<EventStatus>(() =>
    getMockRecapState().event.status,
  )
  const [publishBusy, setPublishBusy] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)

  const { data, isPending, error } = useQuery({
    queryKey: ['recap', eventId],
    queryFn: () => fetchEventRecap(eventId),
  })

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['recap', eventId] })
  }

  const handleTogglePublish = async () => {
    if (!data) return
    setPublishBusy(true)
    setPublishError(null)
    try {
      await publishEventRecap(eventId, !data.recap.published)
      await refresh()
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Failed to update publish status')
    } finally {
      setPublishBusy(false)
    }
  }

  const handleMockStatusChange = async (status: EventStatus) => {
    setMockStatus(status)
    setMockEventStatus(status)
    await refresh()
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RecapNav eventId={eventId} />

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link
              to={`/events/${eventId}/recap`}
              className="text-sm font-semibold text-slate-500 hover:underline"
            >
              ← Public recap
            </Link>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              {data?.event.title ?? 'Edit recap'}
            </h1>
            <p className="mt-1 text-slate-600">
              Manage gallery photos, technical links, and publish visibility.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
            {mockMode && (
              <label className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700">
                Status
                <select
                  aria-label="Mock event status"
                  value={mockStatus}
                  onChange={(e) => handleMockStatusChange(e.target.value as EventStatus)}
                  className="bg-transparent font-semibold text-slate-900 focus:outline-none"
                >
                  <option value="ended">ended</option>
                  <option value="live">live</option>
                  <option value="open">open</option>
                  <option value="draft">draft</option>
                </select>
              </label>
            )}
            <Link
              to={`/club/events/${eventId}/certificates`}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-900 hover:bg-slate-50"
            >
              Certificates
            </Link>
            <Link
              to={`/events/${eventId}/recap`}
              className="rounded-xl bg-slate-900 px-4 py-2 text-white hover:bg-slate-700"
            >
              Preview
            </Link>
          </div>
        </div>

        {isPending && <RecapLoadingState label="Loading editor..." />}

        {!isPending && error instanceof RecapApiError && error.code === 'RECAP_LOCKED' && (
          <RecapLockedState message={error.message} />
        )}

        {!isPending &&
          error &&
          !(error instanceof RecapApiError && error.code === 'RECAP_LOCKED') && (
            <RecapErrorState
              title="Cannot open recap editor"
              message={error.message}
            />
          )}

        {data && (
          <>
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                      data.recap.published
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {data.recap.published ? 'published' : 'draft'}
                  </span>
                  <h2 className="font-bold text-slate-900">
                    {data.recap.published ? 'Visible to students' : 'Hidden from students'}
                  </h2>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {data.recap.published && data.recap.published_at
                    ? `Published ${new Date(data.recap.published_at).toLocaleString('en-IN')}.`
                    : 'Students can view this recap only after you publish it.'}
                </p>
                {publishError && (
                  <p role="alert" className="mt-2 text-sm text-rose-700">
                    {publishError}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={publishBusy}
                onClick={handleTogglePublish}
                className={
                  data.recap.published
                    ? 'rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-40'
                    : 'rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40'
                }
              >
                {data.recap.published ? 'Unpublish' : 'Publish recap'}
              </button>
            </section>

            <GallerySection
              items={data.gallery}
              editable
              onBulkAdd={async (newItems) => {
                await bulkAddGallery(eventId, newItems)
                await refresh()
              }}
              onSaveOrderAndCaptions={async (patches) => {
                await patchGallery(eventId, patches)
                await refresh()
              }}
              onDelete={async (galleryItemId) => {
                await deleteGalleryItem(galleryItemId)
                await refresh()
              }}
            />

            <TechLinksSection
              links={data.links}
              editable
              onCreate={async (input) => {
                await createTechLink(eventId, input)
                await refresh()
              }}
              onUpdate={async (linkId, input) => {
                await updateTechLink(linkId, input)
                await refresh()
              }}
              onDelete={async (linkId) => {
                await deleteTechLink(linkId)
                await refresh()
              }}
            />
          </>
        )}
      </main>
    </div>
  )
}
