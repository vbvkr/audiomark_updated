import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { annotationsAPI } from '../services/api'
import StatusBadge from '../components/common/StatusBadge'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function AnnotationListPage() {
  const [annotations, setAnnotations] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const { user } = useAuth()

  const fetchAnnotations = () => {
    setLoading(true)
    const params = { search, page }
    if (statusFilter) params.status = statusFilter
    annotationsAPI.list(params)
      .then(({ data }) => {
        setAnnotations(data.results || data)
        if (data.count) setTotalPages(Math.ceil(data.count / 20))
      })
      .catch(() => toast.error('Failed to load annotations'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchAnnotations() }, [search, statusFilter, page])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this annotation?')) return
    try {
      await annotationsAPI.delete(id)
      setAnnotations(prev => prev.filter(a => a.id !== id))
      toast.success('Annotation deleted')
    } catch { toast.error('Cannot delete') }
  }

  const STATUSES = ['', 'draft', 'submitted', 'under_review', 'approved', 'rejected']

  return (
    <div className="space-y-5 fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Annotations</h2>
          <p className="text-gray-400 text-sm mt-1">{annotations.length} results</p>
        </div>
        <Link to="/annotations/new" className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Annotation
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
          </svg>
          <input className="input pl-10" placeholder="Search annotations…"
            value={search} onChange={e => { setSearch(e.target.value); setPage(1) }} />
        </div>
        <select className="select w-auto min-w-36" value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1) }}>
          {STATUSES.map(s => (
            <option key={s} value={s}>{s ? s.replace('_', ' ') : 'All statuses'}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : annotations.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-surface-700 flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
              </svg>
            </div>
            <p className="text-gray-400">No annotations found</p>
            <Link to="/annotations/new" className="btn-primary inline-flex mt-4">Create first annotation</Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-surface-600">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Question</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Audio</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Created</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-700">
                {annotations.map(ann => (
                  <tr key={ann.id} className="hover:bg-surface-700/50 transition-colors">
                    <td className="px-5 py-4">
                      <p className="text-sm text-gray-200 line-clamp-2 max-w-xs">{ann.question}</p>
                      <p className="text-xs text-gray-500 mt-0.5">#{ann.id} · {ann.created_by_name}</p>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-400 max-w-[140px] truncate">{ann.audio_title}</td>
                    <td className="px-5 py-4">
                      <span className="text-xs text-gray-400 bg-surface-700 px-2 py-1 rounded-lg">{ann.category || '—'}</span>
                    </td>
                    <td className="px-5 py-4"><StatusBadge status={ann.status} /></td>
                    <td className="px-5 py-4 text-xs text-gray-500">
                      {format(new Date(ann.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Link to={`/annotations/${ann.id}`} className="btn-secondary text-xs px-3 py-1.5">View</Link>
                        {(user?.role === 'admin' || ann.created_by === user?.id) && ann.status === 'draft' && (
                          <button onClick={() => handleDelete(ann.id)}
                            className="text-gray-500 hover:text-red-400 transition-colors p-1">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                            </svg>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-surface-600">
            <p className="text-sm text-gray-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40">← Prev</button>
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40">Next →</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
