import { memo } from 'react';
import type { CompanyStatus } from '../types/company';

interface StatusBadgeProps {
  status: CompanyStatus;
  compact?: boolean;
}

const STATUS_STYLES: Record<
  CompanyStatus,
  { bg: string; text: string; dot: string; border: string }
> = {
  Active: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200/80',
  },
  Amalgamated: {
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    dot: 'bg-indigo-500',
    border: 'border-indigo-200/80',
  },
  'Under Liquidation': {
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200/80',
  },
  'Strike Off': {
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    dot: 'bg-rose-500',
    border: 'border-rose-200/80',
  },
};

export const StatusBadge = memo(function StatusBadge({
  status,
  compact = false,
}: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${style.bg} ${style.text} ${style.border} ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      {status}
    </span>
  );
});
