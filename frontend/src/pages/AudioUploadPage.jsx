import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { useNavigate } from 'react-router-dom'
import { audioAPI } from '../services/api'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function AudioUploadPage() {
  const [files, setFiles] = useState([])
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState({})
  const navigate = useNavigate()

  const onDrop = useCallback((accepted, rejected) => {
    if (rejected.length > 0) {
      toast.error('Only .mp3 and .wav files under 100MB are accepted')
    }
    const mapped = accepted.map(f => ({ file: f, title: f.name.replace(/\.[^/.]+$/, ''), description: '' }))
    setFiles(prev => [...prev, ...mapped])
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'audio/mpeg': ['.mp3'], 'audio/wav': ['.wav'] },
    maxSize: 100 * 1024 * 1024,
    multiple: true,
  })

  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx))

  const updateField = (idx, field, value) =>
    setFiles(prev => prev.map((f, i) => i === idx ? { ...f, [field]: value } : f))

  const uploadAll = async () => {
    if (files.length === 0) return
    setUploading(true)
    let successCount = 0

    for (let i = 0; i < files.length; i++) {
      const { file, title, description } = files[i]
      const formData = new FormData()
      formData.append('audio_file', file)
      formData.append('title', title || file.name)
      formData.append('description', description)

      try {
        await audioAPI.upload(formData, (pct) => {
          setProgress(prev => ({ ...prev, [i]: pct }))
        })
        setProgress(prev => ({ ...prev, [i]: 100 }))
        successCount++
      } catch (err) {
        const msg = err.response?.data?.audio_file?.[0] || `Failed to upload ${file.name}`
        toast.error(msg)
        setProgress(prev => ({ ...prev, [i]: -1 }))
      }
    }

    setUploading(false)
    if (successCount > 0) {
      toast.success(`${successCount} file${successCount > 1 ? 's' : ''} uploaded successfully!`)
      setTimeout(() => navigate('/audio'), 1000)
    }
  }

  const formatSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6 fade-in">
      <div>
        <h2 className="text-xl font-semibold text-white">Upload Audio Files</h2>
        <p className="text-gray-400 text-sm mt-1">Upload .mp3 or .wav files up to 100MB each</p>
      </div>

      {/* Dropzone */}
      <div
        {...getRootProps()}
        className={clsx(
          'border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-all duration-200',
          isDragActive
            ? 'border-accent-primary bg-accent-primary/5 glow-border'
            : 'border-surface-500 hover:border-accent-primary/50 hover:bg-surface-800/50'
        )}
      >
        <input {...getInputProps()} />
        <div className="flex flex-col items-center gap-4">
          <div className={clsx(
            'w-16 h-16 rounded-2xl flex items-center justify-center transition-colors',
            isDragActive ? 'bg-accent-primary/20' : 'bg-surface-700'
          )}>
            <svg className={clsx('w-8 h-8', isDragActive ? 'text-accent-primary' : 'text-gray-500')}
              fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
          </div>
          <div>
            <p className="text-base font-medium text-gray-200">
              {isDragActive ? 'Drop files here…' : 'Drag & drop audio files here'}
            </p>
            <p className="text-sm text-gray-500 mt-1">or <span className="text-accent-primary">click to browse</span></p>
            <p className="text-xs text-gray-600 mt-2">MP3, WAV · Max 100MB per file</p>
          </div>
        </div>
      </div>

      {/* File list */}
      {files.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-300">Files to Upload ({files.length})</h3>
          {files.map((item, idx) => {
            const pct = progress[idx]
            const done = pct === 100
            const failed = pct === -1
            return (
              <div key={idx} className="card p-4 space-y-3">
                <div className="flex items-start gap-3">
                  {/* Icon */}
                  <div className="w-10 h-10 rounded-lg bg-accent-primary/10 border border-accent-primary/20 flex items-center justify-center flex-shrink-0">
                    <svg className="w-5 h-5 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
                    </svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-400 truncate">{item.file.name} · {formatSize(item.file.size)}</p>
                    <input
                      className="input text-sm mt-1 py-1.5"
                      placeholder="Title"
                      value={item.title}
                      onChange={e => updateField(idx, 'title', e.target.value)}
                      disabled={uploading}
                    />
                    <input
                      className="input text-sm mt-1.5 py-1.5"
                      placeholder="Description (optional)"
                      value={item.description}
                      onChange={e => updateField(idx, 'description', e.target.value)}
                      disabled={uploading}
                    />
                  </div>
                  {!uploading && (
                    <button onClick={() => removeFile(idx)} className="p-1.5 text-gray-500 hover:text-red-400 transition-colors">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>

                {/* Progress */}
                {pct !== undefined && (
                  <div className="space-y-1">
                    <div className="h-1.5 bg-surface-600 rounded-full overflow-hidden">
                      <div
                        className={clsx(
                          'h-full rounded-full transition-all duration-300',
                          failed ? 'bg-red-500' : done ? 'bg-green-500' : 'bg-accent-primary'
                        )}
                        style={{ width: `${Math.max(0, pct)}%` }}
                      />
                    </div>
                    <p className={clsx('text-xs', failed ? 'text-red-400' : done ? 'text-green-400' : 'text-gray-500')}>
                      {failed ? 'Upload failed' : done ? 'Upload complete' : `${pct}%`}
                    </p>
                  </div>
                )}
              </div>
            )
          })}

          <div className="flex gap-3 pt-2">
            <button
              onClick={uploadAll}
              disabled={uploading || files.length === 0}
              className="btn-primary flex items-center gap-2"
            >
              {uploading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Uploading…</>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                  </svg>
                  Upload {files.length} file{files.length > 1 ? 's' : ''}
                </>
              )}
            </button>
            <button onClick={() => setFiles([])} disabled={uploading} className="btn-secondary">
              Clear All
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
