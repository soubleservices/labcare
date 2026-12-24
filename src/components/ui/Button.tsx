import React from 'react';
import { Loader2 } from 'lucide-react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  children,
  disabled,
  className = '',
  ...rest
}: ButtonProps) {
  const base = 'inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer';

  const variants: Record<Variant, string> = {
    primary: 'bg-[#6B4EFF] text-white hover:bg-[#593CEB] focus:ring-[#6B4EFF] border border-transparent',
    secondary: 'bg-white text-[#1B1930] border border-[#E8E6F0] hover:bg-[#F6F7FB] focus:ring-[#6B4EFF]',
    danger: 'bg-white text-[#D84C5A] border border-[#D84C5A] hover:bg-[#FDECEF] focus:ring-[#D84C5A]',
    ghost: 'bg-transparent text-[#77758B] hover:bg-[#F6F7FB] border border-transparent focus:ring-[#6B4EFF]',
  };

  const sizes: Record<Size, string> = {
    sm: 'h-8 px-3 text-xs rounded-[7px] gap-1.5',
    md: 'h-10 px-4 text-sm rounded-[9px] gap-2',
    lg: 'h-11 px-5 text-sm rounded-[9px] gap-2',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <Loader2 size={16} className="animate-spin" />
      ) : (
        icon && iconPosition === 'left' && <span className="flex-shrink-0">{icon}</span>
      )}
      {children}
      {!loading && icon && iconPosition === 'right' && <span className="flex-shrink-0">{icon}</span>}
    </button>
  );
}
