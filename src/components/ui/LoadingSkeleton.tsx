
export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`bg-[#E8E6F0] rounded animate-pulse ${className}`} />;
}

export function TableSkeleton({ rows = 5, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="space-y-0">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4 border-b border-[#E8E6F0]">
          {Array.from({ length: cols }).map((_, j) => (
            <div key={j} className={`h-4 bg-[#E8E6F0] rounded animate-pulse ${j === 0 ? 'w-48' : 'flex-1'}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="bg-white rounded-[14px] border border-[#E8E6F0] p-5 animate-pulse space-y-3">
      <div className="h-4 bg-[#E8E6F0] rounded w-32" />
      <div className="h-8 bg-[#E8E6F0] rounded w-20" />
      <div className="h-3 bg-[#E8E6F0] rounded w-24" />
    </div>
  );
}
