import { useState } from 'react'
import { uploadFile } from '../api'
import type { ApprovalMode, EventDetailData, EventInput } from '../types'

const STEPS = ['Details', 'Schedule', 'Seats and price']
const field = 'mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm'

/** ISO string to the local value a datetime-local input expects. */
function toLocal(iso?: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}

interface Props {
  initial?: EventDetailData
  submitLabel: string
  saving: boolean
  serverError: string | null
  onSubmit: (input: EventInput) => void
}

/** Multi-step host form (AY-06). */
export function EventForm({ initial, submitLabel, saving, serverError, onSubmit }: Props) {
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [v, setV] = useState({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    banner_url: initial?.banner_url ?? '',
    venue: initial?.venue ?? '',
    starts_at: toLocal(initial?.starts_at),
    ends_at: toLocal(initial?.ends_at),
    capacity: String(initial?.capacity ?? 50),
    approval_mode: (initial?.approval_mode ?? 'auto_until_full') as ApprovalMode,
    is_paid: initial?.is_paid ?? false,
    price: String(initial?.price ?? ''),
    qr_url: initial?.qr_url ?? '',
  })
  const set = (patch: Partial<typeof v>) => setV((old) => ({ ...old, ...patch }))

  /** Same limits as the backend contract. */
  function problem(): string {
    if (step === 0) {
      if (v.title.trim().length < 3) return 'Title needs at least 3 characters.'
      if (!v.description.trim()) return 'Add a description.'
      if (v.banner_url && !URL.canParse(v.banner_url)) return 'Banner must be a full URL.'
    }
    if (step === 1) {
      if (!v.venue.trim()) return 'Add a venue.'
      if (!v.starts_at || !v.ends_at) return 'Pick a start and end time.'
      if (new Date(v.ends_at) <= new Date(v.starts_at)) return 'The end must be after the start.'
    }
    if (step === 2) {
      const capacity = Number(v.capacity)
      if (!Number.isInteger(capacity) || capacity < 1) return 'Capacity must be a whole number above 0.'
      if (v.is_paid && !(Number(v.price) > 0)) return 'Enter a price above 0.'
    }
    return ''
  }

  function next(e: React.FormEvent) {
    e.preventDefault()
    const message = problem()
    setError(message)
    if (message) return
    if (step < STEPS.length - 1) return setStep(step + 1)
    onSubmit({
      title: v.title.trim(),
      description: v.description.trim(),
      banner_url: v.banner_url || null,
      venue: v.venue.trim(),
      starts_at: new Date(v.starts_at).toISOString(),
      ends_at: new Date(v.ends_at).toISOString(),
      capacity: Number(v.capacity),
      approval_mode: v.approval_mode,
      is_paid: v.is_paid,
      price: v.is_paid ? Number(v.price) : null,
      qr_url: v.is_paid ? v.qr_url || null : null,
    })
  }

  async function uploadQr(file: File | undefined) {
    if (!file) return
    setUploading(true)
    setError('')
    try {
      set({ qr_url: await uploadFile(file) })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  return (
    <form onSubmit={next} noValidate className="space-y-4">
      <p className="text-sm font-semibold text-slate-500">
        Step {step + 1} of {STEPS.length}: {STEPS[step]}
      </p>

      {step === 0 && (
        <>
          <label className="block text-sm">Title
            <input className={field} value={v.title} maxLength={150} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="block text-sm">Description
            <textarea className={field} rows={5} maxLength={5000} value={v.description} onChange={(e) => set({ description: e.target.value })} />
          </label>
          <label className="block text-sm">Banner URL (optional)
            <input className={field} value={v.banner_url} onChange={(e) => set({ banner_url: e.target.value })} />
          </label>
        </>
      )}

      {step === 1 && (
        <>
          <label className="block text-sm">Venue
            <input className={field} value={v.venue} maxLength={200} onChange={(e) => set({ venue: e.target.value })} />
          </label>
          <label className="block text-sm">Starts
            <input type="datetime-local" className={field} value={v.starts_at} onChange={(e) => set({ starts_at: e.target.value })} />
          </label>
          <label className="block text-sm">Ends
            <input type="datetime-local" className={field} value={v.ends_at} onChange={(e) => set({ ends_at: e.target.value })} />
          </label>
        </>
      )}

      {step === 2 && (
        <>
          <label className="block text-sm">Capacity
            <input type="number" min={1} className={field} value={v.capacity} onChange={(e) => set({ capacity: e.target.value })} />
          </label>
          <label className="block text-sm">Approval
            <select className={field} value={v.approval_mode} onChange={(e) => set({ approval_mode: e.target.value as ApprovalMode })}>
              <option value="auto_until_full">Automatic until full</option>
              <option value="manual">Club approves each request</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={v.is_paid} onChange={(e) => set({ is_paid: e.target.checked })} />
            Paid event
          </label>
          {v.is_paid && (
            <>
              <label className="block text-sm">Price (₹)
                <input type="number" min={1} step="0.01" className={field} value={v.price} onChange={(e) => set({ price: e.target.value })} />
              </label>
              <label className="block text-sm">Payment QR (required before publishing)
                <input type="file" accept="image/*" className={field} onChange={(e) => uploadQr(e.target.files?.[0])} />
              </label>
              {uploading && <p className="text-sm text-slate-500">Uploading...</p>}
              {v.qr_url && <img src={v.qr_url} alt="Payment QR" className="h-32 rounded-lg border border-slate-200" />}
            </>
          )}
        </>
      )}

      {(error || serverError) && <p role="alert" className="text-sm text-rose-700">{error || serverError}</p>}

      <div className="flex gap-3">
        {step > 0 && (
          <button type="button" onClick={() => { setError(''); setStep(step - 1) }} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">
            Back
          </button>
        )}
        <button type="submit" disabled={saving || uploading} className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40">
          {step < STEPS.length - 1 ? 'Next' : saving ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  )
}
