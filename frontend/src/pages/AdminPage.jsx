import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { dashboardAPI } from '../services/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import toast from 'react-hot-toast'

export default function AdminPage() {
  const [stats, setStats] = useState(null)
  const [extra, setExtra] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([dashboardAPI.stats(), dashboardAPI.adminStats()])
      .then(([s, e]) => { setStats(s.data); setExtra(e.data) })
      .catch(() => toast.error('Failed to load stats'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="space-y-6 fade-in">
      <div>
        <h2 className="text-xl font-semibold text-white">Admin Panel</h2>
        <p className="text-gray-400 text-sm mt-1">Platform overview and management</p>
      </div>

      {/* Quick stat row */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: stats.total_users, color: 'bg-indigo-500/10 text-indigo-400', border: 'border-indigo-500/20' },
            { label: 'Annotators', value: stats.total_annotators, color: 'bg-blue-500/10 text-blue-400', border: 'border-blue-500/20' },
            { label: 'Reviewers', value: stats.total_reviewers, color: 'bg-violet-500/10 text-violet-400', border: 'border-violet-500/20' },
            { label: 'Audio Files', value: stats.total_audio, color: 'bg-green-500/10 text-green-400', border: 'border-green-500/20' },
          ].map(s => (
            <div key={s.label} className={`card p-5 border ${s.border}`}>
              <p className="text-gray-500 text-sm">{s.label}</p>
              <p className={`text-3xl font-bold mt-1 ${s.color.split(' ')[1]}`}>{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Annotation status */}
        {stats && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Annotation Status Overview</h3>
            <div className="space-y-3">
              {[
                { key: 'approved', label: 'Approved', color: 'bg-green-500' },
                { key: 'submitted', label: 'Submitted / Pending', color: 'bg-blue-500' },
                { key: 'under_review', label: 'Under Review', color: 'bg-violet-500' },
                { key: 'rejected', label: 'Rejected', color: 'bg-red-500' },
                { key: 'draft', label: 'Draft', color: 'bg-gray-500' },
              ].map(s => {
                const val = stats[s.key] || 0
                const pct = stats.total_annotations ? Math.round((val / stats.total_annotations) * 100) : 0
                return (
                  <div key={s.key}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-gray-400">{s.label}</span>
                      <span className="text-gray-300 font-medium">{val} ({pct}%)</span>
                    </div>
                    <div className="h-2 bg-surface-700 rounded-full overflow-hidden">
                      <div className={`h-full ${s.color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Category breakdown */}
        {extra?.annotations_by_category?.length > 0 && (
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-4">Top Categories</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={extra.annotations_by_category.slice(0, 7)} layout="vertical">
                <XAxis type="number" tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis dataKey="category" type="category" tick={{ fill: '#9ca3af', fontSize: 11 }} width={120} />
                <Tooltip contentStyle={{ background: '#21252f', border: '1px solid #353c4e', borderRadius: 8 }}
                  labelStyle={{ color: '#9ca3af' }} itemStyle={{ color: '#818cf8' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Admin quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/admin/users" className="card-hover p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-accent-primary/10 border border-accent-primary/20">
            <svg className="w-5 h-5 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-200">Manage Users</p>
            <p className="text-xs text-gray-500">Add, edit, or deactivate users</p>
          </div>
        </Link>
        <Link to="/annotations" className="card-hover p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/20">
            <svg className="w-5 h-5 text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-200">All Annotations</p>
            <p className="text-xs text-gray-500">Browse and manage all entries</p>
          </div>
        </Link>
        <Link to="/reviews" className="card-hover p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
            <svg className="w-5 h-5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-200">Review Queue</p>
            <p className="text-xs text-gray-500">{stats?.pending_review || 0} pending</p>
          </div>
        </Link>
      </div>
    </div>
  )
}
