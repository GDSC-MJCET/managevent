import { useEffect, useState } from 'react'
import { EventCard } from '../components/EventCard'
import { useEvents, useFeedClubs } from '../hooks'

type PaidFilter = 'all' | 'free' | 'paid'

const PAGE_SIZE = 6

function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return debounced
}

export function DiscoverPage() {
  const [search, setSearch] = useState('')
  const [paid, setPaid] = useState<PaidFilter>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [club, setClub] = useState('')
  const { data: clubs } = useFeedClubs()

  const q = useDebounced(search, 300)

  const { data, isPending, isError, error, isFetching } = useEvents({
    q: q || undefined,
    club: club || undefined,
    paid: paid === 'all' ? undefined : paid === 'paid',
    // Whole days in the viewer's time zone, so the "to" day is included.
    from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
    page,
    limit: PAGE_SIZE,
  })

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <h1 className="text-3xl font-bold text-slate-900">Discover events</h1>
      <p className="mt-1 text-slate-600">Every MJCET club event in one place.</p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <input
          value={search}
          onChange={(e) => {
            setSearch(e.target.value)
            setPage(1)
          }}
          placeholder="Search events"
          aria-label="Search events"
          className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-slate-500"
        />
        <select
          value={club}
          onChange={(e) => {
            setClub(e.target.value)
            setPage(1)
          }}
          aria-label="Filter by club"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm"
        >
          <option value="">All clubs</option>
          {clubs?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={paid}
          onChange={(e) => {
            setPaid(e.target.value as PaidFilter)
            setPage(1)
          }}
          aria-label="Filter by price"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm"
        >
          <option value="all">Free and paid</option>
          <option value="free">Free only</option>
          <option value="paid">Paid only</option>
        </select>
        {([['From', from, setFrom], ['To', to, setTo]] as const).map(([label, value, set]) => (
          <label key={label} className="flex items-center gap-2 text-sm text-slate-600">
            {label}
            <input
              type="date"
              value={value}
              onChange={(e) => {
                set(e.target.value)
                setPage(1)
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2"
            />
          </label>
        ))}
      </div>

      <div className="mt-8">
        {isPending && <p className="text-slate-500">Loading events...</p>}

        {isError && (
          <p role="alert" className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            {error.message}
          </p>
        )}

        {data && data.items.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            No events match your search.
          </p>
        )}

        {data && data.items.length > 0 && (
          <div
            className={`grid gap-5 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? 'opacity-70' : ''}`}
          >
            {data.items.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>

      {data && data.total > data.limit && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600">
            Page {data.page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </main>
  )
}