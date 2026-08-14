import clsx from 'clsx'

const configs = {
  draft:          { label: 'Draft',          classes: 'bg-gray-500/15 text-gray-400 border-gray-500/20' },
  submitted:      { label: 'Submitted',      classes: 'bg-blue-500/15 text-blue-400 border-blue-500/20' },
  under_review:   { label: 'Under Review',   classes: 'bg-violet-500/15 text-violet-400 border-violet-500/20' },
  approved:       { label: 'Approved',       classes: 'bg-green-500/15 text-green-400 border-green-500/20' },
  rejected:       { label: 'Rejected',       classes: 'bg-red-500/15 text-red-400 border-red-500/20' },
  revision_required: { label: 'Revision Required', classes: 'bg-orange-500/15 text-orange-400 border-orange-500/20' },
  pending:        { label: 'Pending',        classes: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/20' },
  admin:          { label: 'Admin',          classes: 'bg-accent-primary/15 text-accent-primary border-accent-primary/20' },
  reviewer:       { label: 'Reviewer',       classes: 'bg-violet-500/15 text-violet-400 border-violet-500/20' },
  annotator:      { label: 'Annotator',      classes: 'bg-blue-500/15 text-blue-400 border-blue-500/20' },
}

export default function StatusBadge({ status, className }) {
  const cfg = configs[status] || { label: status, classes: 'bg-gray-500/15 text-gray-400 border-gray-500/20' }
  return (
    <span className={clsx(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize',
      cfg.classes,
      className
    )}>
      {cfg.label}
    </span>
  )
}
