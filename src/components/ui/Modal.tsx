import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
}

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-[560px]',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ open, onClose, title, subtitle, children, size = 'md', footer }: ModalProps) {
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div
        className={`relative bg-white rounded-[16px] shadow-2xl w-full ${sizes[size]} max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95 duration-200`}
      >
        {(title || subtitle) && (
          <div className="flex items-start justify-between p-6 pb-4 border-b border-[#E8E6F0] flex-shrink-0">
            <div>
              {title && <h2 className="text-[15px] font-semibold text-[#1B1930]">{title}</h2>}
              {subtitle && <p className="text-xs text-[#77758B] mt-0.5">{subtitle}</p>}
            </div>
            <button
              onClick={onClose}
              className="ml-4 p-1 rounded-lg text-[#A4A1B2] hover:text-[#1B1930] hover:bg-[#F6F7FB] transition-colors"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="overflow-y-auto flex-1 p-6">
          {children}
        </div>
        {footer && (
          <div className="border-t border-[#E8E6F0] p-4 flex-shrink-0 flex items-center justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
