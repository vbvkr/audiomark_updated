import MCQOptions from './MCQOptions'
import ConditionalTagInput from './ConditionalTagInput'

/**
 * QuestionCard
 * Renders a single question with its MCQ options and conditional tag input.
 * Handles selection logic and tag show/hide/clear behaviour.
 */
export default function QuestionCard({ question, answer, onAnswerChange, error }) {
  const selectedOption = answer?.selected_option
    ? question.options.find((o) => o.value === answer.selected_option)
    : null

  const showTagInput = selectedOption?.tag_allowed === true
  const tagRequired = selectedOption?.tag_required === true

  const handleOptionChange = (option) => {
    // When option changes, clear tag if new option doesn't allow it
    const newTag = option.tag_allowed ? (answer?.tag || '') : ''
    onAnswerChange(question.question_id, {
      selected_option: option.value,
      tag: newTag,
    })
  }

  const handleTagChange = (tagValue) => {
    onAnswerChange(question.question_id, {
      selected_option: selectedOption?.value || '',
      tag: tagValue,
    })
  }

  // Separate tag error from option error
  const tagError = error?.includes('tag') ? error : null
  const optionError = !error?.includes('tag') ? error : null

  return (
    <article
      className="card p-5 space-y-4"
      aria-labelledby={`qcard-title-${question.question_id}`}
    >
      {/* Question header */}
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 w-7 h-7 rounded-full bg-accent-primary/15 border border-accent-primary/20 flex items-center justify-center">
          <span className="text-xs font-bold text-accent-primary">
            {question.order}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <h4
            id={`qcard-title-${question.question_id}`}
            className="text-sm font-semibold text-gray-200 leading-snug"
          >
            {question.question_text}
            {question.required && (
              <span className="text-red-400 ml-1" aria-label="required">*</span>
            )}
          </h4>
        </div>
      </div>

      {/* MCQ Options */}
      <MCQOptions
        question={question}
        selectedValue={selectedOption?.value}
        onChange={handleOptionChange}
      />

      {/* Option-level error (e.g. "This question is required") */}
      {optionError && (
        <p className="flex items-center gap-1.5 text-sm text-red-400" role="alert">
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {optionError}
        </p>
      )}

      {/* Conditional tag input */}
      {showTagInput && (
        <ConditionalTagInput
          questionId={question.question_id}
          tag={answer?.tag || ''}
          onChange={handleTagChange}
          required={tagRequired}
          error={tagError}
        />
      )}
    </article>
  )
}
