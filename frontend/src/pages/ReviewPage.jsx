import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { annotationsAPI, reviewsAPI } from '../services/api'
import AudioPlayer from '../components/audio/AudioPlayer'
import StatusBadge from '../components/common/StatusBadge'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const RevisionToggle = ({ label, field, value, onChange }) => (
  <div className="flex items-center justify-between py-3 border-b border-surface-600 last:border-0">
    <div>
      <p className="text-sm font-medium text-gray-300">{label}</p>
      <p className="text-xs text-gray-500">Does this field need revision?</p>
    </div>
    <div className="flex gap-2">
      <button
        onClick={() => onChange(field, false)}
        className={clsx(
          'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
          value === false
            ? 'bg-green-500/20 border-green-500/40 text-green-400'
            : 'bg-surface-700 border-surface-500 text-gray-500 hover:border-green-500/30'
        )}
      >✓ OK</button>
      <button
        onClick={() => onChange(field, true)}
        className={clsx(
          'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all',
          value === true
            ? 'bg-orange-500/20 border-orange-500/40 text-orange-400'
            : 'bg-surface-700 border-surface-500 text-gray-500 hover:border-orange-500/30'
        )}
      >⚠ Revise</button>
    </div>
  </div>
)

const defaultReview = {
  question_revision: false, choices_revision: false, answer_revision: false,
  reasoning_revision: false, category_revision: false, modality_revision: false,
  cue_revision: false, comments: '', final_status: ''
}

export default function ReviewPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [annotation, setAnnotation] = useState(null)
  const [review, setReview] = useState(defaultReview)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [started, setStarted] = useState(false)

  useEffect(() => {
    annotationsAPI.get(id)
      .then(({ data }) => {
        setAnnotation(data)
        if (data.status === 'under_review') setStarted(true)
      })
      .catch(() => { toast.error('Not found'); navigate('/reviews') })
      .finally(() => setLoading(false))
  }, [id])

  const handleStartReview = async () => {
    try {
      const { data } = await annotationsAPI.startReview(id)
      setAnnotation(data)
      setStarted(true)
      toast.success('Review started')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to start')
    }
  }

  const setField = (field, val) => setReview(r => ({ ...r, [field]: val }))

  const submitReview = async (finalStatus) => {
    if (!finalStatus) { toast.error('Select a final decision'); return }
    setSubmitting(true)
    try {
      await reviewsAPI.create({ annotation: parseInt(id), ...review, final_status: finalStatus })
      toast.success(`Annotation ${finalStatus === 'approved' ? 'approved' : finalStatus === 'rejected' ? 'rejected' : 'sent back for revision'}!`)
      navigate('/reviews')
    } catch (err) {
      const data = err.response?.data
      toast.error(data ? Object.values(data).flat().join(' ') : 'Failed to submit review')
    } finally { setSubmitting(false) }
  }

  if (loading) return (
    <div className="flex justify-center py-16">
      <div className="w-8 h-8 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )

  if (!annotation) return null

  const hasAnyRevision = Object.entries(review)
    .filter(([k]) => k.endsWith('_revision'))
    .some(([, v]) => v)

  return (
    <div className="fade-in">
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => navigate('/reviews')} className="text-gray-500 hover:text-gray-300">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
          </svg>
        </button>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold text-white">Review Annotation #{annotation.id}</h2>
            <StatusBadge status={annotation.status} />
          </div>
          <p className="text-gray-400 text-sm mt-0.5">By {annotation.created_by_name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* LEFT — Annotation content */}
        <div className="space-y-5">
          {annotation.audio_detail && (
            <div className="card p-5">
              <h3 className="text-sm font-semibold text-gray-300 mb-3">Audio</h3>
              <AudioPlayer url={annotation.audio_detail.file_url} title={annotation.audio_detail.title} />
            </div>
          )}

          <div className="card p-5 space-y-4">
            <h3 className="text-sm font-semibold text-gray-300">Question</h3>
            <div className="p-4 bg-surface-700 rounded-xl text-gray-100">{annotation.question}</div>
            <div className="grid grid-cols-2 gap-2">
              {['A','B','C','D'].map(letter => {
                const val = annotation[`choice_${letter.toLowerCase()}`]
                const correct = annotation.correct_answer === letter
                return (
                  <div key={letter} className={`p-3 rounded-lg text-sm border ${
                    correct ? 'bg-green-500/10 border-green-500/30 text-green-300' : 'bg-surface-700 border-surface-600 text-gray-400'
                  }`}>
                    <span className={`font-bold mr-1.5 ${correct ? 'text-green-400' : 'text-gray-600'}`}>{letter}.</span>{val}
                  </div>
                )
              })}
            </div>
          </div>

          <div className="card p-5 space-y-3">
            <h3 className="text-sm font-semibold text-gray-300">Chain-of-Thought Reasoning</h3>
            <div className="p-4 bg-surface-700 rounded-xl font-mono text-sm text-gray-300 whitespace-pre-wrap">
              {annotation.reasoning_chain}
            </div>
          </div>

          <div className="card p-5">
            <h3 className="text-sm font-semibold text-gray-300 mb-3">Classification</h3>
            <div className="grid grid-cols-2 gap-3 text-sm">
              {[
                ['Category', annotation.category], ['Sub-Category', annotation.sub_category || '—'],
                ['Modality', annotation.modality], ['Language', annotation.language],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-gray-500 text-xs mb-0.5">{k}</p>
                  <p className="text-gray-200 capitalize">{v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* RIGHT — Review controls */}
        <div className="space-y-5">
          {!started ? (
            <div className="card p-8 text-center">
              <p className="text-gray-300 font-medium mb-2">Start the review process</p>
              <p className="text-gray-500 text-sm mb-4">This will mark the annotation as "Under Review"</p>
              <button onClick={handleStartReview} className="btn-primary mx-auto">
                Begin Review
              </button>
            </div>
          ) : (
            <>
              <div className="card p-5">
                <h3 className="text-sm font-semibold text-gray-300 mb-1">Field Review</h3>
                <p className="text-xs text-gray-500 mb-4">Mark which fields need correction</p>
                {[
                  ['question_revision', 'Question'],
                  ['choices_revision', 'Answer Choices'],
                  ['answer_revision', 'Correct Answer'],
                  ['reasoning_revision', 'Reasoning Chain'],
                  ['category_revision', 'Category / Sub-category'],
                  ['modality_revision', 'Modality'],
                  ['cue_revision', 'Audio Cue'],
                ].map(([field, label]) => (
                  <RevisionToggle key={field} label={label} field={field}
                    value={review[field]} onChange={setField} />
                ))}
              </div>

              <div className="card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-gray-300">Reviewer Comments</h3>
                <textarea
                  rows={4}
                  className="input resize-none"
                  placeholder="Optional: Add specific feedback or suggestions for the annotator…"
                  value={review.comments}
                  onChange={e => setField('comments', e.target.value)}
                />
              </div>

              {hasAnyRevision && (
                <div className="p-3 bg-orange-500/5 border border-orange-500/20 rounded-xl text-sm text-orange-400">
                  ⚠ {Object.entries(review).filter(([k,v]) => k.endsWith('_revision') && v).length} field(s) marked for revision
                </div>
              )}

              {/* Final decision */}
              <div className="card p-5 space-y-3">
                <h3 className="text-sm font-semibold text-gray-300">Final Decision</h3>
                <p className="text-xs text-gray-500">Choose the outcome for this annotation</p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    onClick={() => submitReview('approved')}
                    disabled={submitting || hasAnyRevision}
                    className="btn-success py-3 flex items-center justify-center gap-2 disabled:opacity-40"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                    </svg>
                    Approve Annotation
                  </button>
                  <button
                    onClick={() => submitReview('revision_required')}
                    disabled={submitting || !hasAnyRevision}
                    className="py-3 rounded-lg border transition-all flex items-center justify-center gap-2 text-sm font-medium bg-orange-500/10 border-orange-500/30 text-orange-400 hover:bg-orange-500/20 disabled:opacity-40"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                    Send Back for Revision
                  </button>
                  <button
                    onClick={() => submitReview('rejected')}
                    disabled={submitting}
                    className="btn-danger py-3 flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Reject Annotation
                  </button>
                </div>
                {submitting && (
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-400">
                    <div className="w-4 h-4 border-2 border-accent-primary border-t-transparent rounded-full animate-spin" />
                    Submitting review…
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
