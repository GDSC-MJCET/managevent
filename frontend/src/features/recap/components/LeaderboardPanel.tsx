import type { LeaderboardEntry } from '../types'

interface LeaderboardPanelProps {
  items: LeaderboardEntry[]
  source?: 'mock' | 'live'
  title?: string
}

/**
 * Reusable ranked leaderboard component (BR-P3: ties share rank).
 * Embedded in AD-07 recap page until Amar's AM-08 component lands.
 */
export function LeaderboardPanel({
  items,
  source = 'mock',
  title = 'Leaderboard',
}: LeaderboardPanelProps) {
  return (
    <section aria-labelledby="leaderboard-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="leaderboard-heading" className="text-lg font-bold text-slate-900">
          {title}
        </h2>
        {source === 'mock' && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
            Sample data
          </span>
        )}
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
          No leaderboard entries yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3 text-right">Quiz</th>
                <th className="px-4 py-3 text-right">Manual</th>
                <th className="px-4 py-3 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.map((entry) => (
                <tr key={entry.user_id}>
                  <td className="px-4 py-3 font-semibold text-slate-700">{entry.rank}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{entry.name}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{entry.quiz_points}</td>
                  <td className="px-4 py-3 text-right text-slate-600">
                    {entry.manual_points > 0 ? `+${entry.manual_points}` : '0'}
                  </td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-900">
                    {entry.total_points}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
