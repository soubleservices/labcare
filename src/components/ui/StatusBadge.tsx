
type StatusType =
  | 'Available' | 'In Use' | 'Low Stock' | 'Under Maintenance' | 'Retired'
  | 'active' | 'returned' | 'overdue'
  | 'Scheduled' | 'In Progress' | 'Completed' | 'Overdue'
  | 'Out of Stock'
  | 'New' | 'Good' | 'Fair' | 'Needs Repair' | 'Unusable'
  | 'invited' | 'removed'
  | 'administrator' | 'lab_manager' | 'staff' | 'viewer'
  | 'DEMO';

const statusConfig: Record<string, { bg: string; text: string; label?: string }> = {
  'Available': { bg: 'bg-[#E7F6EF]', text: 'text-[#16866A]' },
  'In Use': { bg: 'bg-[#EAF3FF]', text: 'text-[#4387D8]' },
  'Low Stock': { bg: 'bg-[#FFF5E4]', text: 'text-[#D88A1D]' },
  'Under Maintenance': { bg: 'bg-[#FDECEF]', text: 'text-[#D84C5A]' },
  'Retired': { bg: 'bg-[#F6F7FB]', text: 'text-[#A4A1B2]' },
  'active': { bg: 'bg-[#E7F6EF]', text: 'text-[#16866A]', label: 'Active' },
  'returned': { bg: 'bg-[#F6F7FB]', text: 'text-[#77758B]', label: 'Returned' },
  'overdue': { bg: 'bg-[#FDECEF]', text: 'text-[#D84C5A]', label: 'Overdue' },
  'Scheduled': { bg: 'bg-[#EAF3FF]', text: 'text-[#4387D8]' },
  'In Progress': { bg: 'bg-[#FFF5E4]', text: 'text-[#D88A1D]' },
  'Completed': { bg: 'bg-[#E7F6EF]', text: 'text-[#16866A]' },
  'Overdue': { bg: 'bg-[#FDECEF]', text: 'text-[#D84C5A]' },
  'Out of Stock': { bg: 'bg-[#FDECEF]', text: 'text-[#D84C5A]' },
  'New': { bg: 'bg-[#E7F6EF]', text: 'text-[#16866A]' },
  'Good': { bg: 'bg-[#E7F6EF]', text: 'text-[#16866A]' },
  'Fair': { bg: 'bg-[#FFF5E4]', text: 'text-[#D88A1D]' },
  'Needs Repair': { bg: 'bg-[#FDECEF]', text: 'text-[#D84C5A]' },
  'Unusable': { bg: 'bg-[#F6F7FB]', text: 'text-[#A4A1B2]' },
  'invited': { bg: 'bg-[#FFF5E4]', text: 'text-[#D88A1D]', label: 'Invited' },
  'removed': { bg: 'bg-[#FDECEF]', text: 'text-[#D84C5A]', label: 'Removed' },
  'administrator': { bg: 'bg-[#EDE9FF]', text: 'text-[#6B4EFF]', label: 'Administrator' },
  'lab_manager': { bg: 'bg-[#EAF3FF]', text: 'text-[#4387D8]', label: 'Lab Manager' },
  'staff': { bg: 'bg-[#E7F6EF]', text: 'text-[#16866A]', label: 'Staff' },
  'viewer': { bg: 'bg-[#F6F7FB]', text: 'text-[#77758B]', label: 'Viewer' },
  'DEMO': { bg: 'bg-[#D88A1D]', text: 'text-white', label: 'DEMO' },
};

interface StatusBadgeProps {
  status: StatusType | string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const config = statusConfig[status] || { bg: 'bg-[#F6F7FB]', text: 'text-[#77758B]' };
  const label = config.label || status;

  return (
    <span className={`
      inline-flex items-center font-medium rounded-full
      ${config.bg} ${config.text}
      ${size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1'}
    `}>
      {label}
    </span>
  );
}
