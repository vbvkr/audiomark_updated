import { useState, useCallback } from 'react'
import toast from 'react-hot-toast'
import AudioSelector from '../components/questionnaire/AudioSelector'
import QuestionnairePanel from '../components/questionnaire/QuestionnairePanel'
import AudioPlayer from '../components/audio/AudioPlayer'
import { questionnaireAPI } from '../services/api'

/**
 * AudioQuestionnairePage
 *
 * Implements the full Audio Questionnaire workflow:
 *   Select Audio → Load Questionnaire → Answer Questions → Validate → Submit
 *
 * Layout:
 *   Desktop: 50/50 split (Audio section left | Questionnaire right)
 *   Mobile:  stacked (Audio → Player → Questionnaire → Submit)
 *
 * State is kept here; child components are pure/controlled.
 */
export default function AudioQuestionnairePage() {
  // ── Audio selection state ──────────────────────────────────────────────────
  const [selectedAudio, setSelectedAudio] = useState(null)

  // ── Questionnaire loading state ────────────────────────────────────────────
  const [questionnaireData, setQuestionnaireData] = useState(null)
  const [loadingQuestionnaire, setLoadingQuestionnaire] = useState(false)
  const [questionnaireError, setQuestionnaireError] = useState(null)

  // ── Answer state: { question_id: { selected_option, tag } } ───────────────
  const [answers, setAnswers] = useState({})

  // ── Validation errors: { question_id: errorMessage, __global: ... } ───────
  const [errors, setErrors] = useState({})

  // ── Submission state ───────────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  // ── Handle audio selection ─────────────────────────────────────────────────
  const handleAudioSelect = useCallback(async (audio) => {
    setSelectedAudio(audio)
    setQuestionnaireData(null)
    setAnswers({})
    setErrors({})
    setSubmitSuccess(false)
    setQuestionnaireError(null)

    if (!audio.has_questionnaire) {
      setQuestionnaireError('no_questionnaire')
      return
    }

    setLoadingQuestionnaire(true)
    try {
      const { data } = await questionnaireAPI.getAudioQuestionnaire(audio.id)
      setQuestionnaireData(data)
    } catch (err) {
      const status = err?.response?.status
      if (status === 404) {
        setQuestionnaireError('no_questionnaire')
      } else if (status === 401) {
        setQuestionnaireError('unauthorized')
      } else {
        setQuestionnaireError('server_error')
      }
      console.error('Failed to load questionnaire:', err)
    } finally {
      setLoadingQuestionnaire(false)
    }
  }, [])

  // ── Handle answer change ───────────────────────────────────────────────────
  const handleAnswerChange = useCallback((questionId, answerData) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answerData }))
    // Clear error for this question on change
    setErrors((prev) => {
      const next = { ...prev }
      delete next[questionId]
      delete next.__global
      return next
    })
  }, [])

  // ── Frontend validation ────────────────────────────────────────────────────
  const validateAnswers = useCallback(() => {
    if (!questionnaireData?.questions) return false
    const newErrors = {}
    let valid = true

    for (const question of questionnaireData.questions) {
      const answer = answers[question.question_id]

      if (question.required && !answer?.selected_option) {
        newErrors[question.question_id] = 'This question is required.'
        valid = false
        continue
      }

      if (answer?.selected_option) {
        const selectedOption = question.options.find(
          (o) => o.value === answer.selected_option
        )

        if (selectedOption?.tag_required && !answer.tag?.trim()) {
          newErrors[question.question_id] = 'A tag is required for the selected option.'
          valid = false
        }
      }
    }

    setErrors(newErrors)
    return valid
  }, [questionnaireData, answers])

  // ── Submit handler ─────────────────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    if (!validateAnswers()) {
      setErrors((prev) => ({
        ...prev,
        __global: 'Please fix the errors above before submitting.',
      }))
      return
    }

    setSubmitting(true)
    setErrors({})

    try {
      const answersPayload = Object.entries(answers).map(([questionId, answer]) => ({
        question_id: questionId,
        selected_option: answer.selected_option,
        tag: answer.tag || null,
      }))

      await questionnaireAPI.submitResponse(selectedAudio.id, { answers: answersPayload })

      setSubmitSuccess(true)
      toast.success('Questionnaire submitted successfully!')
    } catch (err) {
      const status = err?.response?.status
      const data = err?.response?.data

      if (status === 400 && data?.errors) {
        // Field-level validation errors from backend
        setErrors(data.errors)
        toast.error('Please fix the validation errors.')
      } else if (status === 400 && data?.error) {
        // e.g. duplicate submission
        toast.error(data.error)
      } else if (status === 401) {
        toast.error('You are not authorized. Please log in again.')
      } else if (status === 404) {
        toast.error('Questionnaire not found for this audio.')
      } else {
        toast.error('Failed to submit. Please try again.')
      }
      console.error('Submission error:', err)
    } finally {
      setSubmitting(false)
    }
  }, [answers, selectedAudio, validateAnswers])

  // ── Questionnaire right-panel content ─────────────────────────────────────
  const renderQuestionnaireSection = () => {
    if (!selectedAudio) {
      return (
        <div className="card p-8 flex flex-col items-center justify-center text-center h-full min-h-48">
          <svg className="w-12 h-12 text-gray-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-400 text-sm font-medium">Select an audio file to begin</p>
          <p className="text-gray-600 text-xs mt-1">Choose an audio from the left panel</p>
        </div>
      )
    }

    if (loadingQuestionnaire) {
      return (
        <div className="card p-8 flex flex-col items-center justify-center text-center h-full min-h-48">
          <div className="flex gap-1 mb-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-accent-primary rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
          <p className="text-gray-400 text-sm">Loading questionnaire...</p>
        </div>
      )
    }

    if (questionnaireError) {
      const messages = {
        no_questionnaire: {
          icon: (
            <svg className="w-12 h-12 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          ),
          title: 'No questionnaire configured',
          body: 'No questionnaire has been configured for this audio file.',
        },
        unauthorized: {
          icon: (
            <svg className="w-12 h-12 text-yellow-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          ),
          title: 'Unauthorized',
          body: 'You do not have permission to view this questionnaire.',
        },
        server_error: {
          icon: (
            <svg className="w-12 h-12 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          ),
          title: 'Something went wrong',
          body: 'Failed to load the questionnaire. Please try again.',
        },
      }
      const msg = messages[questionnaireError] || messages.server_error
      return (
        <div className="card p-8 flex flex-col items-center justify-center text-center h-full min-h-48">
          {msg.icon}
          <p className="text-gray-400 text-sm font-medium mt-3">{msg.title}</p>
          <p className="text-gray-600 text-xs mt-1">{msg.body}</p>
        </div>
      )
    }

    if (questionnaireData) {
      return (
        <QuestionnairePanel
          questionnaire={questionnaireData.questionnaire}
          questions={questionnaireData.questions}
          answers={answers}
          errors={errors}
          onAnswerChange={handleAnswerChange}
          onSubmit={handleSubmit}
          submitting={submitting}
          submitSuccess={submitSuccess}
          alreadySubmitted={questionnaireData.already_submitted}
        />
      )
    }

    return null
  }

  return (
    <div className="fade-in space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Audio Questionnaire</h2>
          <p className="text-gray-400 text-sm mt-1">
            Select an audio file and answer the questionnaire questions
          </p>
        </div>
        {selectedAudio && (
          <button
            onClick={() => {
              setSelectedAudio(null)
              setQuestionnaireData(null)
              setAnswers({})
              setErrors({})
              setSubmitSuccess(false)
              setQuestionnaireError(null)
            }}
            className="btn-secondary text-sm flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M4 4l16 16M4 20L20 4" />
            </svg>
            Change Audio
          </button>
        )}
      </div>

      {/* Main layout: 50/50 on desktop, stacked on mobile */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">

        {/* ── LEFT: Audio section ─────────────────────────────────────────── */}
        <div className="space-y-5">
          {/* Audio selector */}
          <AudioSelector
            selectedAudio={selectedAudio}
            onSelect={handleAudioSelect}
          />

          {/* Selected audio info + player */}
          {selectedAudio && (
            <div className="card p-5 space-y-4 fade-in">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-accent-primary/15 border border-accent-primary/20 flex items-center justify-center flex-shrink-0">
                  <svg className="w-5 h-5 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M9 9l10.5-3m0 6.553v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 11-.99-3.467l2.31-.66a2.25 2.25 0 001.632-2.163zm0 0V2.25L9 5.25v10.303m0 0v3.75a2.25 2.25 0 01-1.632 2.163l-1.32.377a1.803 1.803 0 01-.99-3.467l2.31-.66A2.25 2.25 0 009 15.553z" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-white truncate">
                    {selectedAudio.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-3 mt-1">
                    <span className="text-xs text-gray-500">ID: {selectedAudio.id}</span>
                    {selectedAudio.file_format && (
                      <span className="text-xs px-2 py-0.5 rounded bg-surface-600 text-gray-400 uppercase">
                        {selectedAudio.file_format}
                      </span>
                    )}
                    {selectedAudio.duration && (
                      <span className="text-xs text-gray-500">
                        {Math.floor(selectedAudio.duration / 60)}:{String(Math.floor(selectedAudio.duration % 60)).padStart(2, '0')}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Audio player — reuse existing component */}
              {questionnaireData?.audio?.file_url && (
                <AudioPlayer
                  url={questionnaireData.audio.file_url}
                  title={selectedAudio.title}
                />
              )}

              {/* If questionnaire hasn't loaded yet, use the audio's own URL */}
              {!questionnaireData && selectedAudio.file_url && (
                <AudioPlayer
                  url={selectedAudio.file_url}
                  title={selectedAudio.title}
                />
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT: Questionnaire section ─────────────────────────────────── */}
        <div>
          {renderQuestionnaireSection()}
        </div>
      </div>
    </div>
  )
}
