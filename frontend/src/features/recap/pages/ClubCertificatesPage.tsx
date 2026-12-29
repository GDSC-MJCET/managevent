import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'
import {
  assignEventCertificates,
  fetchEventCertificates,
  isSafeHttpUrl,
  isStrictHttpUrl,
  uploadAsset,
} from '../api'
import {
  RecapErrorState,
  RecapLoadingState,
  RecapNav,
} from '../components/RecapStates'
import { DEMO_ATTENDEES, DEMO_EVENT_ID } from '../mock-data'
import { isRecapMockMode } from '../session'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function ClubCertificatesPage() {
  const { id } = useParams<{ id: string }>()
  const eventId = id ?? DEMO_EVENT_ID
  const queryClient = useQueryClient()
  const mockMode = isRecapMockMode()

  const [userIdInput, setUserIdInput] = useState('')
  const [fileUrlInput, setFileUrlInput] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const { data, isPending, error } = useQuery({
    queryKey: ['event-certificates', eventId],
    queryFn: () => fetchEventCertificates(eventId),
  })

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['event-certificates', eventId] })
    await queryClient.invalidateQueries({ queryKey: ['my-certificates'] })
  }

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setBusy(true)
    setFeedback(null)
    try {
      const uploaded = await uploadAsset(file, 'pdf', 'private')
      setFileUrlInput(uploaded.url)
      setFeedback({
        kind: 'ok',
        text: `Uploaded ${file.name}${uploaded.mocked ? ' (preview upload)' : ''}.`,
      })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Upload failed',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleAssignSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanUrl = fileUrlInput.trim()
    if (!cleanUrl || !isSafeHttpUrl(cleanUrl)) {
      setFeedback({
        kind: 'error',
        text: 'Upload a certificate file or paste a valid http:// or https:// URL.',
      })
      return
    }
    if (!mockMode && !isStrictHttpUrl(cleanUrl)) {
      setFeedback({
        kind: 'error',
        text: 'Provide an http:// or https:// URL from POST /api/uploads.',
      })
      return
    }

    const targetIds =
      selectedIds.length > 0 ? selectedIds : [userIdInput.trim()].filter(Boolean)

    if (targetIds.length === 0) {
      setFeedback({
        kind: 'error',
        text: 'Select one or more attendees or enter a student UUID.',
      })
      return
    }

    if (!mockMode && !targetIds.every((uid) => UUID_REGEX.test(uid))) {
      setFeedback({ kind: 'error', text: 'Enter a valid student UUID.' })
      return
    }

    setBusy(true)
    setFeedback(null)
    try {
      await assignEventCertificates(
        eventId,
        targetIds.map((uid) => ({ user_id: uid, file_url: cleanUrl })),
      )
      setSelectedIds([])
      setUserIdInput('')
      setFileUrlInput('')
      await refresh()
      setFeedback({
        kind: 'ok',
        text: `Assigned certificate to ${targetIds.length} attendee(s).`,
      })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to assign certificate',
      })
    } finally {
      setBusy(false)
    }
  }

  const toggleAttendee = (uid: string) => {
    setSelectedIds((prev) =>
      prev.includes(uid) ? prev.filter((item) => item !== uid) : [...prev, uid],
    )
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <RecapNav eventId={eventId} />

      <main className="mx-auto max-w-5xl space-y-8 px-5 py-10 sm:px-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Certificates</h1>
          <p className="mt-1 text-slate-600">
            Assign certificates to approved or checked-in attendees.
          </p>
        </div>

        <form
          onSubmit={handleAssignSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-lg font-bold text-slate-900">Issue certificate</h2>

          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50">
              Upload PDF or image
              <input
                type="file"
                accept=".pdf,image/*"
                disabled={busy}
                onChange={handleFileUpload}
                className="sr-only"
              />
            </label>
            <input
              type="text"
              value={fileUrlInput}
              onChange={(e) => setFileUrlInput(e.target.value)}
              placeholder="Or paste private URL from /api/uploads"
              className="min-w-[260px] flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
          </div>

          {mockMode ? (
            <div className="space-y-2">
              <p className="text-sm text-slate-600">Select attendees:</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {DEMO_ATTENDEES.map((att) => {
                  const checked = selectedIds.includes(att.user_id)
                  const alreadyIssued = Boolean(
                    data?.certificates.some((c) => c.user_id === att.user_id),
                  )
                  const eligible = att.rsvp_status === 'approved' || att.checked_in
                  return (
                    <label
                      key={att.user_id}
                      className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-sm ${
                        checked
                          ? 'border-slate-900 bg-slate-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAttendee(att.user_id)}
                          className="h-4 w-4 accent-slate-900"
                        />
                        <div>
                          <p className="font-semibold text-slate-900">{att.name}</p>
                          <p className="text-xs text-slate-500">
                            {att.roll_number ?? att.email}
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1 text-xs font-semibold">
                        <span
                          className={`rounded-full px-2 py-0.5 ${
                            eligible
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {att.checked_in ? 'checked-in' : att.rsvp_status}
                        </span>
                        {alreadyIssued && (
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-slate-600">
                            issued
                          </span>
                        )}
                      </div>
                    </label>
                  )
                })}
              </div>
            </div>
          ) : (
            <input
              type="text"
              value={userIdInput}
              onChange={(e) => setUserIdInput(e.target.value)}
              placeholder="Student UUID"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500 sm:max-w-md"
            />
          )}

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
          >
            Assign certificate{selectedIds.length > 1 ? `s (${selectedIds.length})` : ''}
          </button>

          {feedback && (
            <p
              role={feedback.kind === 'error' ? 'alert' : 'status'}
              className={`rounded-xl p-3 text-sm ${
                feedback.kind === 'ok'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </form>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Issued certificates{data ? ` (${data.count})` : ''}
          </h2>

          {isPending && <RecapLoadingState label="Loading issued certificates..." />}
          {!isPending && error && (
            <RecapErrorState
              title="Could not load event certificates"
              message={error.message}
            />
          )}

          {data && data.certificates.length === 0 && (
            <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
              No certificates issued yet.
            </p>
          )}

          {data && data.certificates.length > 0 && (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Roll no.</th>
                    <th className="px-4 py-3">Issued</th>
                    <th className="px-4 py-3 text-right">File</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {data.certificates.map((cert) => (
                    <tr key={cert.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {cert.user?.name ?? cert.user_id}
                        </p>
                        {cert.user?.email && (
                          <p className="text-xs text-slate-500">{cert.user.email}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {cert.user?.roll_number ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {new Date(cert.issued_at).toLocaleString('en-IN')}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isSafeHttpUrl(cert.file_url) && (
                          <a
                            href={cert.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-slate-900 hover:underline"
                          >
                            View
                          </a>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
