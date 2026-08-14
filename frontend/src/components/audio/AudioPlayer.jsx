import { useEffect, useRef, useState } from 'react'

export default function AudioPlayer({ url, title }) {
  const containerRef = useRef(null)
  const wavesurferRef = useRef(null)

  const [playing, setPlaying] = useState(false)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [volume, setVolume] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    if (!url || !containerRef.current) return

    let ws = null

    import('wavesurfer.js').then(({ default: WaveSurfer }) => {
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy()
      }

      ws = WaveSurfer.create({
        container: containerRef.current,
        waveColor: '#353c4e',
        progressColor: '#6366f1',
        cursorColor: '#818cf8',
        barWidth: 2,
        barGap: 1,
        barRadius: 2,
        height: 64,
        normalize: true,

        // IMPORTANT FIX
        backend: 'MediaElement',
      })

      // Fix localhost issue
      const fixedUrl = url.replace('localhost', '127.0.0.1')

      console.log('Loading audio from:', fixedUrl)

      ws.load(fixedUrl)

      wavesurferRef.current = ws

      ws.on('ready', () => {
        console.log('Audio loaded successfully')

        setDuration(ws.getDuration())
        setLoading(false)
        setError(false)
      })

      ws.on('audioprocess', () => {
        setCurrentTime(ws.getCurrentTime())
      })

      ws.on('play', () => {
        setPlaying(true)
      })

      ws.on('pause', () => {
        setPlaying(false)
      })

      ws.on('finish', () => {
        setPlaying(false)
      })

      ws.on('error', (err) => {
        console.error('WaveSurfer Error:', err)

        setError(true)
        setLoading(false)
      })
    })

    return () => {
      if (ws) ws.destroy()
    }
  }, [url])

  const togglePlay = () => {
    wavesurferRef.current?.playPause()
  }

  const handleVolumeChange = (e) => {
    const v = parseFloat(e.target.value)

    setVolume(v)

    wavesurferRef.current?.setVolume(v)
  }

  const skip = (secs) => {
    const ws = wavesurferRef.current

    if (!ws) return

    ws.setTime(
      Math.max(
        0,
        Math.min(
          ws.getCurrentTime() + secs,
          ws.getDuration()
        )
      )
    )
  }

  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const sec = Math.floor(s % 60)

    return `${m}:${sec.toString().padStart(2, '0')}`
  }

  return (
    <div className="card p-4 space-y-4">
      {title && (
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-accent-primary animate-pulse" />

          <span className="text-sm font-medium text-gray-300 truncate">
            {title}
          </span>
        </div>
      )}

      {/* Waveform */}
      <div className="relative">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center bg-surface-700 rounded-lg">
            <div className="flex gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-1 bg-accent-primary rounded-full animate-bounce"
                  style={{
                    height: `${20 + Math.random() * 20}px`,
                    animationDelay: `${i * 0.1}s`,
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {error ? (
          <div className="h-16 flex items-center justify-center bg-surface-700 rounded-lg text-red-400 text-sm">
            Failed to load audio
          </div>
        ) : (
          <div
            ref={containerRef}
            className="rounded-lg overflow-hidden bg-surface-700 px-2"
          />
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        {/* Back */}
        <button
          onClick={() => skip(-5)}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-surface-700 transition-colors"
          title="Back 5s"
        >
          ⏪
        </button>

        {/* Play / Pause */}
        <button
          onClick={togglePlay}
          disabled={loading || error}
          className="w-10 h-10 rounded-full bg-accent-primary hover:bg-accent-hover flex items-center justify-center text-white transition-colors disabled:opacity-50 flex-shrink-0"
        >
          {playing ? '⏸' : '▶'}
        </button>

        {/* Forward */}
        <button
          onClick={() => skip(5)}
          className="p-2 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-surface-700 transition-colors"
          title="Forward 5s"
        >
          ⏩
        </button>

        {/* Timeline */}
        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs font-mono text-gray-400 w-10">
            {formatTime(currentTime)}
          </span>

          <div className="flex-1 h-1 bg-surface-600 rounded-full">
            <div
              className="h-full bg-accent-primary rounded-full transition-all"
              style={{
                width: duration
                  ? `${(currentTime / duration) * 100}%`
                  : '0%',
              }}
            />
          </div>

          <span className="text-xs font-mono text-gray-400 w-10 text-right">
            {formatTime(duration)}
          </span>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <span className="text-gray-400">🔊</span>

          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={handleVolumeChange}
            className="w-16 h-1 accent-indigo-500 cursor-pointer"
          />
        </div>
      </div>
    </div>
  )
}