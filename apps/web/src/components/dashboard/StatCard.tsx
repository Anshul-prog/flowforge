import type { LucideIcon } from 'lucide-react';
import { Skeleton } from '../ui/Skeleton';

interface StatCardProps {
  label: string;
  icon: LucideIcon;
  iconColor: string;
  value: string | number;
  sub?: string;
  subColor?: string;
  loading?: boolean;
}

export function StatCard({ label, icon: Icon, iconColor, value, sub, subColor, loading }: StatCardProps) {
  return (
    <div className="rounded-lg border border-line bg-card p-[18px]">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-medium text-muted">{label}</span>
        <Icon size={16} style={{ color: iconColor }} />
      </div>
      {loading ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <div className="text-[28px] font-semibold leading-none tracking-[-0.02em]">{value}</div>
      )}
      {sub && !loading && (
        <div className="mt-2 text-xs" style={{ color: subColor ?? '#94A3B8' }}>
          {sub}
        </div>
      )}
    </div>
  );
}
