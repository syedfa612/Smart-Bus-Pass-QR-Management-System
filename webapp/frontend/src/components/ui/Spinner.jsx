import React from 'react'

export default function Spinner({ size = 'md', color = 'primary', className = '' }) {
  const sizeClasses = {
    sm: 'w-4 h-4 border-2',
    md: 'w-8 h-8 border-3',
    lg: 'w-12 h-12 border-4',
  }[size] || 'w-8 h-8 border-3'

  const colorClasses = {
    primary: 'border-blue-600 border-t-transparent',
    white: 'border-white border-t-transparent',
    amber: 'border-amber-500 border-t-transparent',
    gray: 'border-slate-400 border-t-transparent',
  }[color] || 'border-blue-600 border-t-transparent'

  return (
    <div
      className={`inline-block rounded-full animate-spin ${sizeClasses} ${colorClasses} ${className}`}
      role="status"
      aria-label="Loading"
    />
  )
}
