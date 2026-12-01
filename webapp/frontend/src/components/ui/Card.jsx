import React from 'react'

const paddingClasses = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-7',
}

const Card = ({
  children,
  className = '',
  padding = 'md',
  title,
  action,
}) => {
  const hasHeader = title || action

  return (
    <div
      className={[
        'bg-white rounded-xl shadow-sm border border-slate-100',
        className,
      ].join(' ')}
    >
      {hasHeader && (
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          {title && (
            <h3 className="font-semibold text-slate-800 text-base">{title}</h3>
          )}
          {action && <div className="ml-auto">{action}</div>}
        </div>
      )}
      <div className={paddingClasses[padding] || paddingClasses.md}>
        {children}
      </div>
    </div>
  )
}

export default Card
