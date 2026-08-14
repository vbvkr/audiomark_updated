import { useState, useEffect } from 'react'
import { questionnaireAPI } from '../../services/api'
import clsx from 'clsx'

/**
 * AudioSelector
 * Displays a searchable list of audio files for the user to pick from.
 * Fetches from the questionnaire-specific audio endpoint which also returns
 * whether each audio has a questionnaire configured.
 */
export default function AudioSelector({ selectedAudio, onSelect }) {
  const [audios, setAudios] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')

  useEffect(() => {
    loadAudios()
  }, [])

  const loadAudios = async (searchTerm = '') => {
    try {
      setLoading(true)
      setError(null)
      const params = searchTerm ? { search: searchTerm } : {}
      const { data } = await questionnaireAPI.getAudios(params)
      setAudios(data)
    } catch (err) {
      console.error('Failed to load audios:', err)
      setError('Failed to load audio files. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      loadAudios(search)
    }, 400)
    return () => clearTimeout(timer)
  }, [search])

  const formatDuration = (seconds) => {
    if (!seconds) return '--:--'
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div className="card p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-300 mb-3">Select Audio</h3>

        {/* Search input */}
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
          <input
            type="text"
            className="input pl-10"
            placeholder="Search audio files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search audio files"
          />
        </div>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-accent-primary rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
          <span className="ml-3 text-sm text-gray-400">Loading audio files...</span>
        </div>
      )}

      {/* Error state */}
      {error && !loading && (
        <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <svg className="w-5 h-5 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-red-400">{error}</p>
          <button
            onClick={() => loadAudios(search)}
            className="ml-auto text-xs text-red-400 underline hover:text-red-300"
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && audios.length === 0 && (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <svg className="w-12 h-12 text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
          </svg>
          <p className="text-gray-400 text-sm">No audio files available.</p>
          <p className="text-gray-600 text-xs mt-1">Upload audio files to get started.</p>
        </div>
      )}

      {/* Audio list */}
      {!loading && !error && audios.length > 0 && (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {audios.map((audio) => (
            <button
              key={audio.id}
              onClick={() => onSelect(audio)}
              aria-pressed={selectedAudio?.id === audio.id}
              className={clsx(
                'w-full text-left p-3 rounded-lg border transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-accent-primary/50',
                selectedAudio?.id === audio.id
                  ? 'bg-accent-primary/15 border-accent-primary/40 text-accent-primary'
                  : 'bg-surface-700 border-surface-500 text-gray-300 hover:border-surface-400 hover:bg-surface-600'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{audio.title}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-500">ID: {audio.id}</span>
                    {audio.file_format && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-surface-600 text-gray-400 uppercase">
                        {audio.file_format}
                      </span>
                    )}
                    {audio.duration && (
                      <span className="text-xs text-gray-500">{formatDuration(audio.duration)}</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 flex-shrink-0">
                  {audio.has_questionnaire ? (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400">
                      Questionnaire
                    </span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-surface-600 border border-surface-500 text-gray-500">
                      No questionnaire
                    </span>
                  )}
                  {selectedAudio?.id === audio.id && (
                    <svg className="w-4 h-4 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
