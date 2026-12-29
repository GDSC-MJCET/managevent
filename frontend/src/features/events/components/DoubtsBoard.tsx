import { useState } from 'react'
import { useDoubtActions, useDoubts } from '../hooks'
import type { Doubt } from '../types'

interface Props {
  eventId: string
  mode: 'audience' | 'club'
}

/** Audience tab and club moderation panel (AY-07). Reusable inside Amar's live room. */
export function DoubtsBoard({ eventId, mode }: Props) {
  const { data, isPending, error } = useDoubts(eventId)
  const { ask, vote, moderate } = useDoubtActions(eventId)
  const [text, setText] = useState('')
  const actionError = ask.error ?? vote.error ?? moderate.error

  if (isPending) return <p className="text-slate-500">Loading doubts...</p>
  if (!data) return <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{error?.message}</p>

  return (
    <div className="space-y-4">
      {mode === 'audience' && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            ask.mutate(text.trim(), { onSuccess: () => setText('') })
          }}
        >
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            aria-label="Your doubt"
            placeholder="Ask your doubt"
            className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm"
          />
          <button type="submit" disabled={text.trim().length < 3 || ask.isPending} className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
            Ask
          </button>
        </form>
      )}

      {actionError && <p role="alert" className="text-sm text-rose-700">{actionError.message}</p>}
      {data.items.length === 0 && <p className="text-slate-500">No doubts yet.</p>}

      <ul className="space-y-3">
        {data.items.map((doubt) => (
          <DoubtItem
            key={doubt.id}
            doubt={doubt}
            mode={mode}
            onVote={() => vote.mutate(doubt.id)}
            onModerate={(change) => moderate.mutate({ id: doubt.id, ...change })}
          />
        ))}
      </ul>
    </div>
  )
}

function DoubtItem({ doubt, mode, onVote, onModerate }: {
  doubt: Doubt
  mode: Props['mode']
  onVote: () => void
  onModerate: (change: { answer?: string; pinned?: boolean }) => void
}) {
  const [answer, setAnswer] = useState('')

  return (
    <li className={`rounded-2xl border bg-white p-4 ${doubt.pinned ? 'border-amber-400' : 'border-slate-200'}`}>
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onVote}
          disabled={mode === 'club' || doubt.has_voted}
          aria-label="Upvote"
          className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold disabled:bg-slate-100"
        >
          ▲ {doubt.votes}
        </button>
        <div className="min-w-0 flex-1">
          <p className="break-words text-slate-900">{doubt.text}</p>
          <p className="text-xs text-slate-500">
            {doubt.pinned && 'Pinned · '}
            {mode === 'club' && doubt.author_name ? doubt.author_name : doubt.is_mine ? 'You' : ''}
          </p>
          {doubt.answer && <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-sm text-emerald-800">{doubt.answer}</p>}
        </div>
      </div>

      {mode === 'club' && (
        <form
          className="mt-3 flex flex-wrap gap-2 text-sm"
          onSubmit={(e) => {
            e.preventDefault()
            if (answer.trim()) onModerate({ answer: answer.trim() })
            setAnswer('')
          }}
        >
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            maxLength={2000}
            aria-label="Answer"
            placeholder={doubt.answer ? 'Edit answer' : 'Write an answer'}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-1.5"
          />
          <button type="submit" className="rounded-lg border border-slate-300 px-3">Answer</button>
          <button type="button" onClick={() => onModerate({ pinned: !doubt.pinned })} className="rounded-lg border border-slate-300 px-3">
            {doubt.pinned ? 'Unpin' : 'Pin'}
          </button>
        </form>
      )}
    </li>
  )
}
