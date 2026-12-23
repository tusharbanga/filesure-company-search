import { AlertCircle, FilterX, SearchX, Sparkles } from 'lucide-react';
import type { QueryAnalysis } from '../types/company';

interface EmptyStateProps {
  queryAnalysis: QueryAnalysis;
  unfilteredMatchCount: number;
  hasFacetFilters: boolean;
  suggestions: string[];
  onApplySuggestion: (suggestion: string) => void;
  onClearFacets: () => void;
  onClearAll: () => void;
}

export function EmptyState({
  queryAnalysis,
  unfilteredMatchCount,
  hasFacetFilters,
  suggestions,
  onApplySuggestion,
  onClearFacets,
  onClearAll,
}: EmptyStateProps) {
  // Case 1: Matches exist, just hidden by active state/status/entity filter
  if (unfilteredMatchCount > 0 && hasFacetFilters) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
          <FilterX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold text-[#0B1220]">
          No matches within the selected filters
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          <span className="font-tabular font-semibold text-slate-700">
            {unfilteredMatchCount}
          </span>{' '}
          {unfilteredMatchCount === 1 ? 'company matches' : 'companies match'}{' '}
          your search in other states, statuses, or entity classes.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onClearFacets}
            className="inline-flex h-10 items-center rounded-lg bg-[#0B1220] px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Clear filters &amp; show {unfilteredMatchCount}
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Reset search
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Invalid or non-matching CIN
  const isCinIssue =
    queryAnalysis.kind === 'cin_invalid' ||
    queryAnalysis.kind === 'cin_exact_shape';

  if (isCinIssue) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="text-base font-semibold text-[#0B1220]">
          {queryAnalysis.kind === 'cin_exact_shape'
            ? 'CIN not found in registry'
            : 'Invalid CIN format'}
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
          {queryAnalysis.kind === 'cin_exact_shape'
            ? 'This CIN has a valid 21-character structure, but does not match any of the 600 indexed companies.'
            : 'Double-check for typos or missing characters. Indian CINs follow the pattern U/L + 5 digits + 2-letter state + 4-digit year + PTC/PLC + 6 digits.'}
        </p>

        {suggestions.length > 0 && (
          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-slate-400">
              Try a valid sample CIN:
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onApplySuggestion(s)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClearAll}
          className="mt-5 inline-flex h-9 items-center rounded-lg px-3 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-[#0B1220]"
        >
          Clear search and browse all companies
        </button>
      </div>
    );
  }

  // Case 3: Gibberish / extremely long / no matching company name
  return (
    <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-xs">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500">
        <SearchX className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3 className="text-base font-semibold text-[#0B1220]">
        No matching companies found
      </h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
        {queryAnalysis.wasTruncated
          ? 'Your search query was unusually long. Try entering just the core company name, a former name, or the CIN.'
          : queryAnalysis.isGibberishCandidate
            ? 'That query does not resemble a registered company name or CIN. Check the spelling or try searching by brand name.'
            : 'We searched registered names, previous names, and CINs across all 600 records with typo tolerance, and found no close match.'}
      </p>

      {suggestions.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Sparkles className="h-3.5 w-3.5 text-blue-500" aria-hidden="true" />
            Try searching for:
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onApplySuggestion(s)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
        <span>Tips: Try a shorter keyword</span>
        <span>·</span>
        <span>Search a former name</span>
        <span>·</span>
        <button
          type="button"
          onClick={onClearAll}
          className="font-semibold text-blue-600 hover:text-blue-800 hover:underline"
        >
          Clear search &amp; filters
        </button>
      </div>
    </div>
  );
}
