import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { annotationsAPI } from '../services/api'
import AudioPlayer from '../components/audio/AudioPlayer'
import StatusBadge from '../components/common/StatusBadge'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { format } from 'date-fns'

export default function AnnotationDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [annotation, setAnnotation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    annotationsAPI.get(id)
      .then(({ data }) => setAnnotation(data))
      .catch(() => { toast.error('Annotation not found'); navigate('/annotations') })
      .finally(() => setLoading(false))
  }, [id])

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      const { data } = await annotationsAPI.submit(id)
      setAnnotation(data)
      toast.success('Submitted for review!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to submit')
    } finally { setSubmitting(false) }
  }

  const handleStartReview = async () => {
    setSubmitting(true)
    try {
      const { data } = await annotationsAPI.startReview(id)
      setAnnotation(data)
      toast.success('Review started')
      navigate(`/reviews/${id}`)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start review')
    } finally { setSubmitting(false) }
  }

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!annotation) return null

  const review = annotation.review
  const canSubmit = annotation.status === 'draft' && annotation.created_by === user?.id
  const canReview = ['submitted'].includes(annotation.status) && ['reviewer','admin'].includes(user?.role)
  const isUnderReview = annotation.status === 'under_review'

  const fieldHasRevision = (fieldName) => {
    if (!review) return false
    return review[`${fieldName}_revision`]
  }

  const RevisionFlag = ({ field }) => fieldHasRevision(field) ? (
    <span className="ml-2 text-xs bg-orange-500/15 text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded-full">
      Needs revision
    </span>
  ) : null

  return (
    <div className="fade-in">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/annotations')} className="text-gray-500 hover:text-gray-300 transition-colors">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-semibold text-white">Annotation #{annotation.id}</h2>
            <StatusBadge status={annotation.status} />
          </div>
          <p className="text-gray-400 text-sm mt-0.5">
            By {annotation.created_by_name} · {format(new Date(annotation.created_at), 'MMM d, yyyy HH:mm')}
          </p>
        </div>
        <div className="flex gap-2">
          {canSubmit && (
            <button onClick={handleSubmit} disabled={submitting} className="btn-primary">
              {submitting ? 'Submitting…' : 'Submit for Review'}
            </button>
          )}
          {canReview && (
            <button onClick={handleStartReview} disabled={submitting} className="btn-primary">
              Start Review
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* LEFT — Annotation content */}
        <div className="space-y-5">
          {/* Audio */}
          {annotation.audio_detail && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Audio File</h3>
              <AudioPlayer url={annotation.audio_detail.file_url} title={annotation.audio_detail.title} />
            </div>
          )}

          {/* Question & Choices */}
          <div className="card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-300 flex items-center">
              Question & Choices <RevisionFlag field="question" /> <RevisionFlag field="choices" /> <RevisionFlag field="answer" />
            </h3>
            <div className={`p-4 rounded-xl ${fieldHasRevision('question') ? 'bg-orange-500/5 border border-orange-500/20' : 'bg-surface-700'}`}>
              <p className="text-gray-100">{annotation.question}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {['A','B','C','D'].map(letter => {
                const val = annotation[`choice_${letter.toLowerCase()}`]
                const isCorrect = annotation.correct_answer === letter
                return (
                  <div key={letter} className={`p-3 rounded-xl border text-sm ${
                    isCorrect ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-surface-700 border-surface-500 text-gray-300'
                  }`}>
                    <span className={`font-bold mr-2 ${isCorrect ? 'text-green-400' : 'text-gray-500'}`}>{letter}.</span>
                    {val}
                    {isCorrect && <span className="ml-1 text-xs text-green-400">✓</span>}
                  </div>
                )
              })}
            </div>
          </div>

          {/* Reasoning */}
          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-300 flex items-center">
              Reasoning Chain <RevisionFlag field="reasoning" />
            </h3>
            <div className={`p-4 rounded-xl font-mono text-sm text-gray-300 whitespace-pre-wrap leading-relaxed ${
              fieldHasRevision('reasoning') ? 'bg-orange-500/5 border border-orange-500/20' : 'bg-surface-700'
            }`}>
              {annotation.reasoning_chain}
            </div>
            {annotation.cue && (
              <div>
                <p className="text-xs text-gray-500 mb-1">Audio Cue:</p>
                <div className="p-3 rounded-xl bg-surface-700 text-sm text-gray-400">{annotation.cue}</div>
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3 flex items-center">
              Classification <RevisionFlag field="category" /> <RevisionFlag field="modality" />
            </h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Category', annotation.category], ['Sub-Category', annotation.sub_category || '—'],
                ['Modality', annotation.modality], ['Language', annotation.language],
                ['Version', `v${annotation.version}`], ['Reviewed by', annotation.reviewed_by_name || '—'],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-gray-500 text-xs mb-0.5">{k}</p>
                  <p className="text-gray-200 capitalize">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT — Review panel */}
        <div className="space-y-5">
          {review ? (
            <div className="card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-300">Review Result</h3>
                <StatusBadge status={review.final_status} />
              </div>
              <div className="space-y-2">
                {[
                  ['question_revision', 'Question'],
                  ['choices_revision', 'Choices'],
                  ['answer_revision', 'Answer'],
                  ['reasoning_revision', 'Reasoning'],
                  ['category_revision', 'Category'],
                  ['modality_revision', 'Modality'],
                  ['cue_revision', 'Cue'],
                ].map(([key, label]) => (
                  <div key={key} className="flex items-center justify-between py-2 border-b border-surface-600">
                    <span className="text-sm text-gray-400">{label}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      review[key] ? 'bg-orange-500/15 text-orange-400' : 'bg-green-500/15 text-green-400'
                    }`}>
                      {review[key] ? 'Needs Revision' : 'OK'}
                    </span>
                  </div>
                ))}
              </div>
              {review.comments && (
                <div>
                  <p className="text-xs text-gray-500 mb-2">Reviewer Comments</p>
                  <div className="p-3 bg-surface-700 rounded-xl text-sm text-gray-300">{review.comments}</div>
                </div>
              )}
            </div>
          ) : (
            <div className="card p-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-surface-700 flex items-center justify-center mx-auto mb-3">
                <svg className="w-6 h-6 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <p className="text-gray-400 text-sm">No review yet</p>
              <p className="text-gray-600 text-xs mt-1">
                {annotation.status === 'draft' ? 'Submit annotation to queue it for review' : 'Review pending'}
              </p>
            </div>
          )}

          {/* History */}
          {annotation.history?.length > 0 && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Version History</h3>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {annotation.history.map(h => (
                  <div key={h.id} className="flex items-start gap-3 text-sm">
                    <div className="w-1.5 h-1.5 rounded-full bg-accent-primary mt-2 flex-shrink-0" />
                    <div>
                      <p className="text-gray-300">v{h.version} — {h.changed_by_name}</p>
                      <p className="text-gray-500 text-xs">{format(new Date(h.created_at), 'MMM d, HH:mm')}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
