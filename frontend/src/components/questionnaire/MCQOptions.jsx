import clsx from 'clsx'

/**
 * MCQOptions
 * Renders a group of radio buttons for a single MCQ question.
 * Fully accessible: uses fieldset/legend, proper radio semantics, keyboard navigation.
 */
export default function MCQOptions({ question, selectedValue, onChange }) {
  return (
    <fieldset aria-labelledby={`question-legend-${question.question_id}`}>
      <legend className="sr-only" id={`question-legend-${question.question_id}`}>
        {question.question_text}
      </legend>
      <div className="space-y-2">
        {question.options.map((option) => {
          const isSelected = selectedValue === option.value
          return (
            <label
              key={option.value}
              htmlFor={`${question.question_id}-${option.value}`}
              className={clsx(
                'flex items-center gap-3 px-4 py-3 rounded-lg border cursor-pointer transition-all duration-150 select-none',
                isSelected
                  ? 'bg-accent-primary/15 border-accent-primary/50 text-white'
                  : 'bg-surface-700 border-surface-500 text-gray-300 hover:border-surface-400 hover:bg-surface-600'
              )}
            >
              {/* Custom radio circle */}
              <div className={clsx(
                'w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all duration-150',
                isSelected
                  ? 'border-accent-primary bg-accent-primary'
                  : 'border-gray-500'
              )}>
                {isSelected && (
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                )}
              </div>

              {/* Hidden native radio for accessibility */}
              <input
                type="radio"
                id={`${question.question_id}-${option.value}`}
                name={question.question_id}
                value={option.value}
                checked={isSelected}
                onChange={() => onChange(option)}
                className="sr-only"
                aria-checked={isSelected}
              />

              <span className="text-sm font-medium">{option.label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
