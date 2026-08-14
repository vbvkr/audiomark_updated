import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { annotationsAPI } from '../services/api'
import StatusBadge from '../components/common/StatusBadge'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function ReviewListPage() {
  const [pending, setPending] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    annotationsAPI.pendingReview()
      .then(({ data }) => setPending(data.results || data))
      .catch(() => toast.error('Failed to load review queue'))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-5 fade-in">
      <div>
        <h2 className="text-xl font-semibold text-white">Review Queue</h2>
        <p className="text-gray-400 text-sm mt-1">{pending.length} annotation{pending.length !== 1 ? 's' : ''} awaiting review</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : pending.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface-700 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-300 font-medium">All caught up!</p>
          <p className="text-gray-500 text-sm mt-1">No annotations pending review</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {pending.map(ann => (
            <div key={ann.id} className="card-hover p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs text-gray-500">#{ann.id}</span>
                    <StatusBadge status={ann.status} />
                    {ann.category && (
                      <span className="text-xs bg-surface-700 text-gray-400 px-2 py-0.5 rounded-lg">{ann.category}</span>
                    )}
                  </div>
                  <p className="text-gray-100 font-medium line-clamp-2">{ann.question}</p>
                  <p className="text-xs text-gray-500 mt-1.5">
                    Audio: {ann.audio_title} · By {ann.created_by_name} · Submitted {format(new Date(ann.created_at), 'MMM d, yyyy')}
                  </p>
                </div>
                <Link
                  to={`/reviews/${ann.id}`}
                  className="btn-primary flex-shrink-0 flex items-center gap-2 text-sm"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Review
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
