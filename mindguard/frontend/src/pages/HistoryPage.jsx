import { useEffect, useState } from 'react'
import api from '../services/api'

const CATEGORY_STYLES = {
  Educational: 'bg-green-900/40 text-green-400 border-green-700',
  Entertainment: 'bg-yellow-900/40 text-yellow-400 border-yellow-700',
  Toxic: 'bg-red-900/40 text-red-400 border-red-700',
}

function truncateUrl(url, max = 60) {
  try {
    const u = new URL(url)
    const display = u.hostname + u.pathname
    return display.length > max ? display.slice(0, max) + '…' : display
  } catch {
    return url.slice(0, max)
  }
}

export default function HistoryPage() {
  const [sessions, setSessions] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const PAGE_SIZE = 20

  useEffect(() => {
    setLoading(true)
    api
      .get(`/history?page=${page}&page_size=${PAGE_SIZE}`)
      .then((res) => {
        setSessions(res.data.sessions)
        setTotal(res.data.total)
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [page])

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold text-white mb-6">Browsing History</h1>

      {loading ? (
        <div className="text-slate-400 text-center py-20">Loading…</div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-slate-500">No history yet.</p>
          <p className="text-slate-600 text-sm mt-2">Install the extension and start browsing!</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {sessions.map((s) => (
              <div
                key={s.id}
                className="bg-slate-800 border border-slate-700 rounded-xl p-4 flex items-start justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${CATEGORY_STYLES[s.category] || ''}`}
                    >
                      {s.category}
                    </span>
                    <span className="text-xs text-slate-500">
                      {new Date(s.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 font-medium truncate">
                    {s.page_title || truncateUrl(s.url)}
                  </p>
                  <p className="text-xs text-slate-500 truncate">{truncateUrl(s.url)}</p>
                  {s.reason && (
                    <p className="text-xs text-slate-400 mt-1 italic">"{s.reason}"</p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`text-sm font-bold ${s.score_delta >= 0 ? 'text-green-400' : 'text-red-400'}`}
                  >
                    {s.score_delta >= 0 ? `+${s.score_delta}` : s.score_delta}
                  </span>
                  <p className="text-xs text-slate-500 mt-0.5">{s.time_spent_seconds}s</p>
                  <p className="text-xs text-slate-600">{Math.round(s.confidence)}% sure</p>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-4 py-2 text-sm rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40 hover:bg-slate-700 transition-colors"
              >
                ← Prev
              </button>
              <span className="px-4 py-2 text-sm text-slate-400">
                Page {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-4 py-2 text-sm rounded-lg bg-slate-800 border border-slate-700 text-slate-300 disabled:opacity-40 hover:bg-slate-700 transition-colors"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
