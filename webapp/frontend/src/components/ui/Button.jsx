import React from 'react'
import Spinner from './Spinner'

const variantClasses = {
  primary: 'bg-[#1e3a5f] hover:bg-[#162d4a] active:bg-[#0f1f33] text-white border border-transparent focus:ring-[#1e3a5f]',
  secondary: 'bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 border border-slate-200 focus:ring-slate-300',
  danger: 'bg-red-500 hover:bg-red-600 active:bg-red-700 text-white border border-transparent focus:ring-red-400',
  ghost: 'bg-transparent hover:bg-slate-100 active:bg-slate-200 text-slate-700 border border-transparent focus:ring-slate-300',
  success: 'bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-white border border-transparent focus:ring-emerald-400',
}

const sizeClasses = {
  sm: 'px-3 py-1.5 text-sm gap-1.5',
  md: 'px-4 py-2 text-sm gap-2',
  lg: 'px-6 py-3 text-base gap-2.5',
}

const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  disabled = false,
  onClick,
  type = 'button',
  className = '',
  children,
  ...props
}) => {
  const isDisabled = disabled || loading

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={[
        'inline-flex items-center justify-center font-medium rounded-lg',
        'transition-all duration-200 ease-in-out',
        'focus:outline-none focus:ring-2 focus:ring-offset-2',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant] || variantClasses.primary,
        sizeClasses[size] || sizeClasses.md,
        className,
      ].join(' ')}
      {...props}
    >
      {loading ? (
        <Spinner size="sm" color={variant === 'secondary' || variant === 'ghost' ? 'blue' : 'white'} />
      ) : (
        Icon && <Icon className={size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} />
      )}
      {children}
    </button>
  )
}

export default Button
