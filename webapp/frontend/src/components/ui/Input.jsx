import React from 'react'

const Input = React.forwardRef(({
  label,
  error,
  hint,
  icon: Icon,
  type = 'text',
  className = '',
  id,
  ...rest
}, ref) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className={className}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <div className="relative">
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon className="h-4 w-4 text-slate-400" />
          </div>
        )}
        <input
          ref={ref}
          id={inputId}
          type={type}
          className={[
            'block w-full rounded-lg border text-sm text-slate-900',
            'placeholder:text-slate-400',
            'transition-all duration-200',
            'focus:outline-none focus:ring-2',
            Icon ? 'pl-9 pr-3 py-2.5' : 'px-3 py-2.5',
            error
              ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50'
              : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100 bg-white',
          ].join(' ')}
          {...rest}
        />
      </div>
      {error && (
        <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
          <span>⚠</span> {error}
        </p>
      )}
      {hint && !error && (
        <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  )
})

Input.displayName = 'Input'

export default Input
