import React from 'react'

const statusColorMap = {
  // Success / green
  ACTIVE: 'success',
  VALID: 'success',
  RESOLVED: 'success',
  CLAIMED: 'success',
  FOUND: 'success',
  ENABLED: 'success',
  PAID: 'success',
  COMPLETED: 'success',

  // Danger / red
  EXPIRED: 'danger',
  INVALID: 'danger',
  CRITICAL: 'danger',
  DISABLED: 'danger',
  BLOCKED: 'danger',
  CANCELLED: 'danger',
  REPLACED: 'danger',

  // Warning / amber
  INVESTIGATING: 'warning',
  MEDIUM: 'warning',
  HIGH: 'warning',
  PENDING: 'warning',
  EXPIRING: 'warning',
  LOW_STOCK: 'warning',

  // Info / blue
  REPORTED: 'info',
  LOST: 'info',
  INFO: 'info',
  REGISTERED: 'info',

  // Neutral / gray
  INACTIVE: 'neutral',
  UNKNOWN: 'neutral',

  // Purple
  ADMIN: 'purple',
  CONDUCTOR: 'purple',
  STUDENT: 'info',
}

const variantClasses = {
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  warning: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  info: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  neutral: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  purple: 'bg-purple-50 text-purple-700 ring-purple-600/20',
}

const Badge = ({ status, children, className = '' }) => {
  const content = children || status || ''
  const displayText = typeof content === 'string' ? content : String(content)

  const variant = statusColorMap[displayText?.toUpperCase()] || 'neutral'
  const classes = variantClasses[variant] || variantClasses.neutral

  return (
    <span
      className={[
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        classes,
        className,
      ].join(' ')}
    >
      {displayText}
    </span>
  )
}

export default Badge
