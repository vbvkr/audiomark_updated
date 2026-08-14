import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { audioAPI } from '../services/api'
import AudioPlayer from '../components/audio/AudioPlayer'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function AudioListPage() {
  const [audio, setAudio] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [playing, setPlaying] = useState(null)
  const { user } = useAuth()

  const fetchAudio = () => {
    setLoading(true)
    audioAPI.list({ search })
      .then(({ data }) => setAudio(data.results || data))
      .catch(() => toast.error('Failed to load audio files'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchAudio() }, [search])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this audio file?')) return
    try {
      await audioAPI.delete(id)
      setAudio(prev => prev.filter(a => a.id !== id))
      toast.success('Audio deleted')
    } catch { toast.error('Failed to delete') }
  }

  const formatDuration = (s) => {
    if (!s) return '—'
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)
    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="space-y-6 fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white">Audio Library</h2>
          <p className="text-gray-400 text-sm mt-1">{audio.length} files available</p>
        </div>
        <Link to="/audio/upload" className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Upload
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input
          className="input pl-10"
          placeholder="Search audio files…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : audio.length === 0 ? (
        <div className="card p-16 text-center">
          <div className="w-16 h-16 rounded-2xl bg-surface-700 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
            </svg>
          </div>
          <p className="text-gray-400 font-medium">No audio files found</p>
          <p className="text-gray-600 text-sm mt-1">Upload your first audio file to get started</p>
          <Link to="/audio/upload" className="btn-primary inline-flex mt-4">Upload Audio</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {audio.map(a => (
            <div key={a.id} className="card-hover p-5">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-accent-primary/10 border border-accent-primary/20 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-gray-100 truncate">{a.title}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {a.uploaded_by_name} · {formatDuration(a.duration)} · {a.file_format?.toUpperCase() || '—'} · {a.file_size_mb ? `${a.file_size_mb} MB` : '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs text-gray-500 bg-surface-700 px-2 py-1 rounded-lg">
                    {a.annotation_count} annotation{a.annotation_count !== 1 ? 's' : ''}
                  </span>
                  <Link
                    to={`/annotations/new?audio=${a.id}`}
                    className="btn-secondary text-xs px-3 py-1.5"
                  >
                    Annotate
                  </Link>
                  {(user?.role === 'admin' || a.uploaded_by === user?.id) && (
                    <button
                      onClick={() => handleDelete(a.id)}
                      className="p-1.5 text-gray-500 hover:text-red-400 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>

              {playing === a.id ? (
                <div>
                  <AudioPlayer url={a.file_url} title={a.title} />
                  <button
                    onClick={() => setPlaying(null)}
                    className="mt-2 text-xs text-gray-500 hover:text-gray-300 transition-colors"
                  >
                    ✕ Close player
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setPlaying(a.id)}
                  className="flex items-center gap-2 text-sm text-gray-400 hover:text-accent-primary transition-colors group"
                >
                  <div className="w-7 h-7 rounded-full bg-accent-primary/10 border border-accent-primary/20 flex items-center justify-center group-hover:bg-accent-primary/20 transition-colors">
                    <svg className="w-3.5 h-3.5 text-accent-primary ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                      <path fillRule="evenodd" d="M4.5 5.653c0-1.426 1.529-2.33 2.779-1.643l11.54 6.348c1.295.712 1.295 2.573 0 3.285L7.28 19.991c-1.25.687-2.779-.217-2.779-1.643V5.653z" clipRule="evenodd" />
                    </svg>
                  </div>
                  Preview audio
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
