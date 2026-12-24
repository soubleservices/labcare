import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor?: string;
  iconBg?: string;
  trend?: { value: number; label: string };
  loading?: boolean;
}

export function StatCard({ title, value, icon: Icon, iconColor = '#6B4EFF', iconBg = '#EDE9FF', trend, loading = false }: StatCardProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-[14px] border border-[#E8E6F0] p-5 h-[116px] animate-pulse">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="h-3 bg-[#E8E6F0] rounded w-24 mb-3" />
            <div className="h-8 bg-[#E8E6F0] rounded w-16" />
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#E8E6F0]" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[14px] border border-[#E8E6F0] p-5 h-[116px] flex flex-col justify-between hover:shadow-sm transition-shadow duration-200">
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-[#77758B] uppercase tracking-wide">{title}</p>
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: iconBg }}>
          <Icon size={18} style={{ color: iconColor }} />
        </div>
      </div>
      <div>
        <p className="text-[28px] font-bold text-[#1B1930] leading-none">{value}</p>
        {trend && (
          <p className="text-xs text-[#A4A1B2] mt-1">{trend.label}</p>
        )}
      </div>
    </div>
  );
}
