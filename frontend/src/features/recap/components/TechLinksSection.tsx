import { useState, type FormEvent } from 'react'
import { isStrictHttpUrl, isValidGitHubUrl } from '../api'
import type { TechLink } from '../types'

interface TechLinksSectionProps {
  links: TechLink[]
  editable?: boolean
  onCreate?: (input: {
    title: string
    description?: string | null
    github_url?: string | null
    url?: string | null
    position?: number
  }) => Promise<void>
  onUpdate?: (
    linkId: string,
    input: {
      title?: string
      description?: string | null
      github_url?: string | null
      url?: string | null
      position?: number
    },
  ) => Promise<void>
  onDelete?: (linkId: string) => Promise<void>
}

export function TechLinksSection({
  links,
  editable = false,
  onCreate,
  onUpdate,
  onDelete,
}: TechLinksSectionProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [url, setUrl] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)

  const resetForm = () => {
    setTitle('')
    setDescription('')
    setGithubUrl('')
    setUrl('')
    setEditingId(null)
  }

  const startEdit = (link: TechLink) => {
    setEditingId(link.id)
    setTitle(link.title)
    setDescription(link.description ?? '')
    setGithubUrl(link.github_url ?? '')
    setUrl(link.url ?? '')
    setFeedback(null)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const cleanTitle = title.trim()
    const cleanDesc = description.trim()
    const cleanGithub = githubUrl.trim()
    const cleanUrl = url.trim()

    if (!cleanTitle) {
      setFeedback({ kind: 'error', text: 'Title is required.' })
      return
    }
    if (cleanGithub && !isValidGitHubUrl(cleanGithub)) {
      setFeedback({
        kind: 'error',
        text: 'GitHub link must be a valid github.com or gist.github.com URL.',
      })
      return
    }
    if (cleanUrl && !isStrictHttpUrl(cleanUrl)) {
      setFeedback({
        kind: 'error',
        text: 'Resource URL must start with http:// or https://.',
      })
      return
    }

    setBusy(true)
    setFeedback(null)
    try {
      if (editingId && onUpdate) {
        await onUpdate(editingId, {
          title: cleanTitle,
          description: cleanDesc || null,
          github_url: cleanGithub || null,
          url: cleanUrl || null,
        })
        setFeedback({ kind: 'ok', text: 'Link updated.' })
      } else if (onCreate) {
        await onCreate({
          title: cleanTitle,
          description: cleanDesc || null,
          github_url: cleanGithub || null,
          url: cleanUrl || null,
          position: links.length,
        })
        setFeedback({ kind: 'ok', text: 'Link added.' })
      }
      resetForm()
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to save link',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleMove = async (index: number, delta: number) => {
    if (!onUpdate) return
    const targetIdx = index + delta
    const target = links[index]
    const swapWith = links[targetIdx]
    if (!target || !swapWith) return

    // Use index-based positions when two rows happen to share the same position value
    const samePos = target.position === swapWith.position
    const nextTargetPos = samePos ? targetIdx : swapWith.position
    const nextSwapPos = samePos ? index : target.position

    setBusy(true)
    setFeedback(null)
    try {
      await onUpdate(target.id, { position: nextTargetPos })
      await onUpdate(swapWith.id, { position: nextSwapPos })
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to reorder links',
      })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="tech-links-heading" className="space-y-4">
      <h2 id="tech-links-heading" className="text-lg font-bold text-slate-900">
        Technical links
      </h2>

      {editable && (
        <form
          onSubmit={handleSubmit}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title"
              maxLength={200}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description"
              maxLength={1000}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="GitHub URL (https://github.com/...)"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="Other link (slides, docs, demo)"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-slate-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
            >
              {editingId ? 'Save changes' : 'Add link'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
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
        </form>
      )}

      {links.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No technical links added yet.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {links.map((link, idx) => (
            <article
              key={link.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <h3 className="font-bold text-slate-900">{link.title}</h3>
                {link.description && (
                  <p className="mt-1 text-sm text-slate-600">{link.description}</p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <div className="flex flex-wrap gap-2">
                  {link.github_url && isValidGitHubUrl(link.github_url) && (
                    <a
                      href={link.github_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-white hover:bg-slate-700"
                    >
                      GitHub
                    </a>
                  )}
                  {link.url && isStrictHttpUrl(link.url) && (
                    <a
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900 hover:bg-slate-50"
                    >
                      Open link
                    </a>
                  )}
                </div>

                {editable && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0 || busy}
                      onClick={() => handleMove(idx, -1)}
                      className="rounded-lg border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      disabled={idx === links.length - 1 || busy}
                      onClick={() => handleMove(idx, 1)}
                      className="rounded-lg border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => startEdit(link)}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                    {onDelete && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true)
                          setFeedback(null)
                          try {
                            await onDelete(link.id)
                            if (editingId === link.id) resetForm()
                            setFeedback({ kind: 'ok', text: 'Link deleted.' })
                          } catch (err) {
                            setFeedback({
                              kind: 'error',
                              text: err instanceof Error ? err.message : 'Delete failed',
                            })
                          } finally {
                            setBusy(false)
                          }
                        }}
                        className="rounded-lg border border-rose-200 px-2.5 py-1 text-rose-700 hover:bg-rose-50"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
