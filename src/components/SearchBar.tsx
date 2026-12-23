import { forwardRef, useEffect, useState } from 'react';
import { AlertCircle, Hash, Search, X } from 'lucide-react';
import type { QueryAnalysis } from '../types/company';
import { MAX_QUERY_LENGTH } from '../lib/searchEngine';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onClear: () => void;
  onEscape: () => void;
  onSelectExample: (example: string) => void;
  examples: string[];
  queryAnalysis: QueryAnalysis | null;
}

export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(
  function SearchBar(
    { value, onChange, onClear, onEscape, onSelectExample, examples, queryAnalysis },
    ref,
  ) {
    const showCinBadge =
      queryAnalysis?.kind === 'cin_exact_shape' ||
      queryAnalysis?.kind === 'cin_partial';
    const showInvalidCinNote = queryAnalysis?.kind === 'cin_invalid';
    const showTooLongNote = queryAnalysis?.kind === 'too_long';

    const [isCompact, setIsCompact] = useState(
      () => typeof window !== 'undefined' && window.innerWidth < 640,
    );
    useEffect(() => {
      const mq = window.matchMedia('(max-width: 639px)');
      const update = () => setIsCompact(mq.matches);
      update();
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }, []);

    return (
      <div className="w-full">
        <div
          className={`group relative flex items-center rounded-xl border bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.10)] transition-all duration-150 focus-within:ring-4 ${
            showInvalidCinNote
              ? 'border-amber-300 focus-within:border-amber-500 focus-within:ring-amber-100'
              : 'border-slate-300/90 hover:border-slate-400/90 focus-within:border-blue-600 focus-within:ring-blue-100'
          }`}
        >
          <Search
            className="pointer-events-none ml-4 h-5 w-5 shrink-0 text-slate-400 transition-colors group-focus-within:text-blue-600 sm:ml-5"
            aria-hidden="true"
          />
          <input
            ref={ref}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value.slice(0, 2048))}
            onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onEscape(); } }}
            placeholder={
              isCompact
                ? 'Search name, old name, or CIN...'
                : 'Search company name, former name, or 21-char CIN...'
            }
            aria-label="Search companies by registered name, previous name, or CIN"
            aria-describedby="search-help"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-14 min-w-0 w-full bg-transparent px-3.5 text-base text-[#0B1220] placeholder:text-slate-400 focus:outline-none sm:h-[58px] sm:text-base"
          />

          <div className="mr-3 flex shrink-0 items-center gap-2 sm:mr-3.5">
            {showCinBadge && (
              <span className="hidden items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 sm:inline-flex">
                <Hash className="h-3 w-3" aria-hidden="true" />
                {queryAnalysis.kind === 'cin_exact_shape' ? 'CIN lookup' : 'CIN prefix'}
              </span>
            )}
            {showInvalidCinNote && (
              <span className="hidden items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 sm:inline-flex">
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
                Check CIN format
              </span>
            )}
            {value && (
              <button
                type="button"
                onClick={onClear}
                aria-label="Clear search query"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <p id="search-help" className="sr-only">Search by name, former name or company number. Press Escape to clear.</p>
        {/* Inline query diagnostics for edge cases */}
        {showTooLongNote && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 break-words text-xs text-amber-700">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Query exceeds {MAX_QUERY_LENGTH} characters — only the first{' '}
            {MAX_QUERY_LENGTH} characters are evaluated. Try entering just the core company name or CIN.
          </p>
        )}
        {showInvalidCinNote && (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 break-words text-xs text-amber-700">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            Indian CINs are 21 characters: e.g.{' '}
            <code className="rounded bg-amber-50 px-1 py-0.5 font-mono text-[11px] text-amber-900">
              U63241UP2023PTC100000
            </code>{' '}
            (U/L + 5 digits + 2-letter state + 4-digit year + PTC/PLC + 6 digits).
          </p>
        )}

        {/* Quick example queries */}
        {!value && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            <span className="mr-1 font-medium text-slate-400">Try:</span>
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => onSelectExample(ex)}
                className="rounded-md border border-slate-200 bg-white px-2 py-1 font-medium text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {ex === 'Blupeak' ? (
                  <span>
                    Blupeak <span className="font-normal text-slate-400">(typo)</span>
                  </span>
                ) : /^U\d/.test(ex) ? (
                  <span className="font-mono text-[11px]">{ex}</span>
                ) : (
                  ex
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  },
);
