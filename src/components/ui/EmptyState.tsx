import type { LucideIcon } from 'lucide-react';
import { Button } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon: Icon, title, description, action, secondaryAction }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#EDE9FF] flex items-center justify-center mb-4">
        <Icon size={28} className="text-[#6B4EFF]" />
      </div>
      <h3 className="text-[15px] font-semibold text-[#1B1930] mb-2">{title}</h3>
      <p className="text-sm text-[#77758B] max-w-xs leading-relaxed">{description}</p>
      {(action || secondaryAction) && (
        <div className="flex gap-3 mt-6">
          {secondaryAction && (
            <Button variant="secondary" onClick={secondaryAction.onClick}>{secondaryAction.label}</Button>
          )}
          {action && (
            <Button variant="primary" onClick={action.onClick}>{action.label}</Button>
          )}
        </div>
      )}
    </div>
  );
}
