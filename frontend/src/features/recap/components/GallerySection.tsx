import { useEffect, useState, type ChangeEvent } from 'react'
import { isSafeHttpUrl, isStrictHttpUrl, uploadAsset } from '../api'
import type { GalleryItem } from '../types'

interface GallerySectionProps {
  items: GalleryItem[]
  editable?: boolean
  onBulkAdd?: (newItems: { file_url: string; caption?: string | null; position: number }[]) => Promise<void>
  onSaveOrderAndCaptions?: (patches: { id: string; caption: string | null; position: number }[]) => Promise<void>
  onDelete?: (id: string) => Promise<void>
}

export function GallerySection({
  items,
  editable = false,
  onBulkAdd,
  onSaveOrderAndCaptions,
  onDelete,
}: GallerySectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [draftState, setDraftState] = useState<{
    source: GalleryItem[]
    list: GalleryItem[]
  } | null>(null)
  const [urlInput, setUrlInput] = useState('')
  const [captionInput, setCaptionInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)

  const draftItems = draftState && draftState.source === items ? draftState.list : items

  const setDraftList = (next: GalleryItem[]) => {
    setDraftState({ source: items, list: next })
  }

  useEffect(() => {
    if (lightboxIndex === null || items.length === 0) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxIndex(null)
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % items.length))
      }
      if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + items.length) % items.length,
        )
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightboxIndex, items.length])

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= draftItems.length || from === to) return
    const copy = [...draftItems]
    const [moved] = copy.splice(from, 1)
    if (!moved) return
    copy.splice(to, 0, moved)
    setDraftList(copy.map((item, idx) => ({ ...item, position: idx })))
  }

  const handleFilesSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    e.target.value = ''
    if (files.length === 0 || !onBulkAdd) return

    setBusy(true)
    setFeedback(null)
    try {
      const uploaded = await Promise.all(
        files.map((file) => uploadAsset(file, 'image', 'public')),
      )
      const startPos = draftItems.length
      await onBulkAdd(
        uploaded.map((res, idx) => ({
          file_url: res.url,
          caption: files[idx]?.name.replace(/\.[^.]+$/, '') ?? null,
          position: startPos + idx,
        })),
      )
      const usedMock = uploaded.some((u) => u.mocked)
      setFeedback({
        kind: 'ok',
        text: `Added ${uploaded.length} photo(s)${usedMock ? ' (preview upload)' : ''}.`,
      })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload photos',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleAddByUrl = async () => {
    const trimmed = urlInput.trim()
    if (!onBulkAdd) return
    if (!isStrictHttpUrl(trimmed)) {
      setFeedback({ kind: 'error', text: 'Enter a valid http:// or https:// image URL.' })
      return
    }
    setBusy(true)
    setFeedback(null)
    try {
      await onBulkAdd([
        {
          file_url: trimmed,
          caption: captionInput.trim() || null,
          position: draftItems.length,
        },
      ])
      setUrlInput('')
      setCaptionInput('')
      setFeedback({ kind: 'ok', text: 'Photo added.' })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to add photo',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleSaveChanges = async () => {
    if (!onSaveOrderAndCaptions || draftItems.length === 0) return
    setBusy(true)
    setFeedback(null)
    try {
      await onSaveOrderAndCaptions(
        draftItems.map((item, idx) => ({
          id: item.id,
          caption: item.caption?.trim() ? item.caption.trim() : null,
          position: idx,
        })),
      )
      setFeedback({ kind: 'ok', text: 'Changes saved.' })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to save gallery updates',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!onDelete) return
    setBusy(true)
    setFeedback(null)
    try {
      await onDelete(id)
      setFeedback({ kind: 'ok', text: 'Photo deleted.' })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete photo',
      })
    } finally {
      setBusy(false)
    }
  }

  const activeItem =
    lightboxIndex !== null && lightboxIndex < items.length ? items[lightboxIndex] : null

  return (
    <section aria-labelledby="gallery-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="gallery-heading" className="text-lg font-bold text-slate-900">
            Gallery
          </h2>
          {editable && (
            <p className="text-sm text-slate-600">
              Upload photos, edit captions, reorder by dragging or using Up/Down, then save.
            </p>
          )}
        </div>

        {editable && draftItems.length > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={handleSaveChanges}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
          >
            Save changes
          </button>
        )}
      </div>

      {editable && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50">
              Upload images
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={busy}
                onChange={handleFilesSelected}
                className="sr-only"
              />
            </label>
            <span className="text-xs text-slate-500">Uses POST /api/uploads</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-[1fr_220px_auto]">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Or paste image URL (https://...)"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
            <input
              type="text"
              value={captionInput}
              onChange={(e) => setCaptionInput(e.target.value)}
              placeholder="Caption (optional)"
              maxLength={500}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
            <button
              type="button"
              disabled={busy || !urlInput.trim()}
              onClick={handleAddByUrl}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
            >
              Add URL
            </button>
          </div>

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
        </div>
      )}

      {draftItems.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No gallery photos yet.
        </p>
      ) : editable ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {draftItems.map((item, idx) => (
            <article
              key={item.id}
              draggable
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null) moveItem(dragIndex, idx)
                setDragIndex(null)
              }}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            >
              <div className="aspect-[16/10] bg-slate-100">
                {isSafeHttpUrl(item.file_url) && (
                  <img
                    src={item.file_url}
                    alt={item.caption ?? `Gallery photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="space-y-2 p-3">
                <input
                  type="text"
                  aria-label={`Caption for photo ${idx + 1}`}
                  value={item.caption ?? ''}
                  maxLength={500}
                  placeholder="Add caption"
                  onChange={(e) => {
                    const value = e.target.value
                    setDraftList(
                      draftItems.map((p, i) => (i === idx ? { ...p, caption: value } : p)),
                    )
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm outline-none focus:border-slate-500"
                />

                <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || busy}
                      onClick={() => moveItem(idx, idx - 1)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      disabled={idx === draftItems.length - 1 || busy}
                      onClick={() => moveItem(idx, idx + 1)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Down
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(item.id)}
                    className="rounded-lg border border-rose-200 px-2.5 py-1 text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIndex(idx)}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:shadow-md"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-100">
                {isSafeHttpUrl(item.file_url) && (
                  <img
                    src={item.file_url}
                    alt={item.caption ?? `Gallery photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              {item.caption && (
                <p className="px-4 py-3 text-sm text-slate-700">{item.caption}</p>
              )}
            </button>
          ))}
        </div>
      )}

      {activeItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="w-full max-w-4xl overflow-hidden rounded-2xl bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3 text-sm text-slate-200">
              <span>
                {lightboxIndex + 1} of {items.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="rounded-lg border border-slate-600 px-3 py-1 text-xs font-semibold hover:bg-slate-800"
              >
                Close
              </button>
            </div>

            <div className="flex max-h-[70vh] items-center justify-center bg-black/40">
              {isSafeHttpUrl(activeItem.file_url) && (
                <img
                  src={activeItem.file_url}
                  alt={activeItem.caption ?? `Gallery photo ${lightboxIndex + 1}`}
                  className="max-h-[70vh] w-full object-contain"
                />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm text-slate-100">
              <p>{activeItem.caption ?? `Photo ${lightboxIndex + 1}`}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIndex((lightboxIndex - 1 + items.length) % items.length)
                  }
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold hover:bg-slate-800"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIndex((lightboxIndex + 1) % items.length)}
                  className="rounded-lg border border-slate-600 px-3 py-1.5 text-xs font-semibold hover:bg-slate-800"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
