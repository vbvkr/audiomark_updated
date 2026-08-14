/**
 * ConditionalTagInput
 * Renders a text input for the free-text "tag" associated with an MCQ option.
 * The input is only shown when tag_allowed = true for the selected option.
 * The required indicator (*) is shown when tag_required = true.
 */
export default function ConditionalTagInput({ questionId, tag, onChange, required, error }) {
  if (!tag !== undefined && tag !== null) {
    // always render — visibility is controlled by parent
  }

  return (
    <div className="mt-3 space-y-1 fade-in">
      <label
        htmlFor={`tag-${questionId}`}
        className="block text-sm font-medium text-gray-400"
      >
        Tag
        {required ? (
          <span className="text-red-400 ml-1" aria-label="required">*</span>
        ) : (
          <span className="text-gray-600 ml-1 text-xs">(Optional)</span>
        )}
      </label>
      <input
        id={`tag-${questionId}`}
        type="text"
        className={`input ${error ? 'border-red-500 focus:border-red-400 focus:ring-red-400/30' : ''}`}
        placeholder={required ? 'Please specify...' : 'Specify (optional)...'}
        value={tag}
        onChange={(e) => onChange(e.target.value)}
        aria-required={required}
        aria-describedby={error ? `tag-error-${questionId}` : undefined}
        aria-invalid={!!error}
      />
      {error && (
        <p
          id={`tag-error-${questionId}`}
          className="flex items-center gap-1.5 text-sm text-red-400 mt-1"
          role="alert"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  )
}
