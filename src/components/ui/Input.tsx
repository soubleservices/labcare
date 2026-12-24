import React, { useId } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  fullWidth?: boolean;
}

export function Input({
  label,
  error,
  hint,
  icon,
  iconRight,
  fullWidth = true,
  className = '',
  id,
  ...rest
}: InputProps) {
  const generatedId = useId();
  const inputId = id || generatedId;

  return (
    <div className={fullWidth ? 'w-full' : ''}>
      {label && (
        <label htmlFor={inputId} className="block text-sm font-medium text-[#1B1930] mb-1.5">
          {label}
          {rest.required && <span className="text-[#D84C5A] ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        {icon && (
          <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[#A4A1B2] pointer-events-none">
            {icon}
          </div>
        )}
        <input
          id={inputId}
          className={`
            h-[42px] border rounded-[9px] bg-white text-[#1B1930] text-sm placeholder:text-[#A4A1B2]
            transition-all duration-150
            focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30 focus:border-[#6B4EFF]
            disabled:bg-[#F6F7FB] disabled:cursor-not-allowed
            ${error ? 'border-[#D84C5A] focus:ring-[#D84C5A]/30 focus:border-[#D84C5A]' : 'border-[#E8E6F0]'}
            ${icon ? 'pl-10' : 'pl-3'}
            ${iconRight ? 'pr-10' : 'pr-3'}
            ${fullWidth ? 'w-full' : ''}
            ${className}
          `}
          {...rest}
        />
        {iconRight && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A4A1B2]">
            {iconRight}
          </div>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-[#D84C5A]">{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-[#A4A1B2]">{hint}</p>}
    </div>
  );
}
