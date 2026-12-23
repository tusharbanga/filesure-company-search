import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

export interface DropdownOption {
  value: string;
  label: string;
  count?: number;
}

interface DropdownSelectProps {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  icon?: ReactNode;
  prefix?: string;
  highlighted?: boolean;
  fullWidth?: boolean;
  size?: 'sm' | 'md';
  align?: 'left' | 'right';
}

/** Native select provides platform keyboard and mobile picker behavior. */
export function DropdownSelect({ value, options, onChange, ariaLabel, icon, prefix, highlighted, fullWidth, size = 'sm' }: DropdownSelectProps) {
  return (
    <div className={`relative inline-flex min-w-0 items-center rounded-lg border ${fullWidth ? 'w-full' : ''} ${highlighted ? 'border-blue-400 bg-blue-50' : 'border-slate-200 bg-white'}`}>
      {icon && <span className="pointer-events-none absolute left-2.5 text-slate-500">{icon}</span>}
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={e => onChange(e.target.value)}
        className={`min-w-0 cursor-pointer appearance-none rounded-lg bg-transparent pr-8 font-medium text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${icon ? 'pl-8' : 'pl-3'} ${size === 'md' ? 'h-10 text-sm' : 'h-9 text-xs'} ${fullWidth ? 'w-full' : ''}`}
      >
        {options.map(option => (
          <option key={option.value || '__all__'} value={option.value}>
            {prefix ? prefix + ' ' : ''}{option.label}{typeof option.count === 'number' ? ` (${option.count})` : ''}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
    </div>
  );
}
