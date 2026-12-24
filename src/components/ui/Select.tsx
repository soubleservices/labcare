import React, { useId } from 'react';
import { ChevronDown } from 'lucide-react';

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  fullWidth?: boolean;
}

export function Select({
  label,
  error,
  hint,
  options,
  placeholder,
  fullWidth = true,
  className = '',
  id,
  ...rest
}: SelectProps) {
  const generatedId = useId();
  const selectId = id || generatedId;

  return (
    <div className={fullWidth ? 'w-full' : ''}>
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-[#1B1930] mb-1.5">
          {label}
          {rest.required && <span className="text-[#D84C5A] ml-1">*</span>}
        </label>
      )}
      <div className="relative">
        <select
          id={selectId}
          className={`
            h-[42px] w-full border rounded-[9px] bg-white text-[#1B1930] text-sm
            pl-3 pr-10 appearance-none cursor-pointer
            transition-all duration-150
            focus:outline-none focus:ring-2 focus:ring-[#6B4EFF]/30 focus:border-[#6B4EFF]
            disabled:bg-[#F6F7FB] disabled:cursor-not-allowed
            ${error ? 'border-[#D84C5A]' : 'border-[#E8E6F0]'}
            ${className}
          `}
          {...rest}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
        <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A4A1B2] pointer-events-none" />
      </div>
      {error && <p className="mt-1 text-xs text-[#D84C5A]">{error}</p>}
      {hint && !error && <p className="mt-1 text-xs text-[#A4A1B2]">{hint}</p>}
    </div>
  );
}
