import { memo } from 'react';
import { Database } from 'lucide-react';

interface HeaderProps {
  totalCount: number;
  onReset: () => void;
}

export const Header = memo(function Header({ totalCount, onReset }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onReset}
          className="group flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          aria-label="FileSure Company Search Home"
        >
          {/* Crisp bespoke FileSure mark */}
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            className="shrink-0 transition-transform duration-150 group-hover:scale-[1.03]"
            aria-hidden="true"
          >
            <rect width="32" height="32" rx="8" fill="#0B1220" />
            <path
              d="M10 9.5C10 8.67157 10.6716 8 11.5 8H20.5C21.3284 8 22 8.67157 22 9.5V12H13.5V15H20V18.5H13.5V24H10V9.5Z"
              fill="#FFFFFF"
            />
            <circle cx="21" cy="21" r="3" fill="#3B82F6" />
          </svg>
          <div className="flex items-baseline gap-2">
            <span className="text-[17px] font-bold tracking-tight text-[#0B1220]">
              FileSure
            </span>
            <span className="hidden rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-slate-500 uppercase sm:inline-block">
              Registry
            </span>
          </div>
        </button>

        <div className="flex items-center gap-3">
          {totalCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
              <Database className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <span className="font-tabular">{totalCount.toLocaleString('en-IN')}</span>
              <span className="hidden sm:inline">companies indexed</span>
            </div>
          )}
          <div className="hidden items-center gap-1.5 text-xs text-slate-400 md:flex">
            <kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-500 shadow-[0_1px_0_#e2e8f0]">
              /
            </kbd>
            <span>to search</span>
          </div>
        </div>
      </div>
    </header>
  );
});
