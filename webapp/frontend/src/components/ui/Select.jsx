import React from 'react'

const Select = React.forwardRef(({
  label,
  error,
  options = [],
  placeholder,
  className = '',
  id,
  ...rest
}, ref) => {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, '-')

  return (
    <div className={className}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-700 mb-1.5">
          {label}
        </label>
      )}
      <select
        ref={ref}
        id={selectId}
        className={[
          'block w-full rounded-lg border text-sm text-slate-900',
          'px-3 py-2.5 pr-8',
          'transition-all duration-200',
          'focus:outline-none focus:ring-2',
          'appearance-none cursor-pointer',
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-100 bg-red-50'
            : 'border-slate-200 focus:border-blue-500 focus:ring-blue-100 bg-white',
        ].join(' ')}
        style={{
          backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
          backgroundPosition: 'right 0.5rem center',
          backgroundRepeat: 'no-repeat',
          backgroundSize: '1.5em 1.5em',
        }}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map(opt => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {error && (
        <p className="mt-1.5 text-sm text-red-600 flex items-center gap-1">
          <span>⚠</span> {error}
        </p>
      )}
    </div>
  )
})

Select.displayName = 'Select'

export default Select
