import QuestionCard from './QuestionCard'

/**
 * QuestionnairePanel
 * Renders the full list of questions for the selected audio's questionnaire.
 * Manages the submit action and displays loading/success/error states.
 */
export default function QuestionnairePanel({
  questionnaire,
  questions,
  answers,
  errors,
  onAnswerChange,
  onSubmit,
  submitting,
  submitSuccess,
  alreadySubmitted,
}) {
  if (!questionnaire || !questions) return null

  return (
    <div className="space-y-5">
      {/* Questionnaire header */}
      <div className="card p-5">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-lg bg-accent-primary/15 border border-accent-primary/20 flex items-center justify-center flex-shrink-0">
            <svg className="w-4 h-4 text-accent-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">{questionnaire.name}</h3>
            {questionnaire.description && (
              <p className="text-xs text-gray-500 mt-0.5">{questionnaire.description}</p>
            )}
          </div>
        </div>
        <p className="text-xs text-gray-500 mt-2">
          {questions.length} question{questions.length !== 1 ? 's' : ''}
          {' · '}Questions marked <span className="text-red-400">*</span> are required
        </p>
      </div>

      {/* Already submitted banner */}
      {alreadySubmitted && (
        <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
          <svg className="w-5 h-5 text-green-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-green-400 font-medium">
            You have already submitted a response for this audio.
          </p>
        </div>
      )}

      {/* Success banner */}
      {submitSuccess && (
        <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-xl fade-in">
          <svg className="w-5 h-5 text-green-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm text-green-400 font-medium">
            ✓ Questionnaire submitted successfully!
          </p>
        </div>
      )}

      {/* Questions */}
      {!submitSuccess && (
        <>
          {questions.map((question) => (
            <QuestionCard
              key={question.question_id}
              question={question}
              answer={answers[question.question_id]}
              onAnswerChange={onAnswerChange}
              error={errors[question.question_id]}
            />
          ))}

          {/* Submit button */}
          {!alreadySubmitted && (
            <div>
              <button
                onClick={onSubmit}
                disabled={submitting}
                className="btn-primary w-full py-3 flex items-center justify-center gap-2 text-base"
                aria-busy={submitting}
                aria-label={submitting ? 'Submitting questionnaire...' : 'Submit questionnaire'}
              >
                {submitting ? (
                  <>
                    <svg
                      className="w-4 h-4 animate-spin"
                      fill="none" viewBox="0 0 24 24"
                    >
                      <circle className="opacity-25" cx="12" cy="12" r="10"
                        stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Submitting...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Submit Questionnaire
                  </>
                )}
              </button>

              {/* Global validation error */}
              {errors.__global && (
                <p className="mt-2 text-center text-sm text-red-400" role="alert">
                  {errors.__global}
                </p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
