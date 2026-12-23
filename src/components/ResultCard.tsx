import { memo, useState, useCallback } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  History,
  IndianRupee,
  MapPin,
} from 'lucide-react';
import type { SearchResult } from '../types/company';
import {
  formatCapitalCompact,
  formatDate,
  getCompanyAgeYears,
  getEntityTypeShort,
  getIdentifierLabel,
  getStateAbbreviation,
} from '../lib/formatters';
import { copyText } from '../lib/clipboard';
import { StatusBadge } from './StatusBadge';
import { HighlightText } from './HighlightText';

interface ResultCardProps {
  result: SearchResult;
  onSelect: (result: SearchResult) => void;
  showFuzzyTag?: boolean;
}

export const ResultCard = memo(function ResultCard({
  result,
  onSelect,
  showFuzzyTag = false,
}: ResultCardProps) {
  const {
    company,
    matchSource,
    tier,
    highlightTokens,
    duplicateGroupSize,
    oldNameCollidesWithCurrent,
  } = result;

  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  const handleCopyCin = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      setCopyState(await copyText(company.cin) ? 'copied' : 'failed');
      window.setTimeout(() => setCopyState('idle'), 2000);
    },
    [company.cin],
  );

  const highlightName =
    matchSource === 'name' || matchSource === 'both';
  const highlightOldName =
    matchSource === 'old_name' || matchSource === 'both';
  const highlightCin = matchSource === 'cin';
  const isFuzzy = tier === 'fuzzy_name' || tier === 'fuzzy_old_name';
  const stateCode = getStateAbbreviation(company.cin, company.state);
  const idLabel = getIdentifierLabel(company.cin);
  const ageYears = getCompanyAgeYears(company.incorporated);

  return (
    <article
      className="group relative rounded-xl border border-slate-200/90 bg-white p-4 [overflow-wrap:anywhere] transition-all duration-150 hover:border-blue-300/90 hover:shadow-[0_2px_10px_-2px_rgba(15,23,42,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 sm:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        {/* Left: Name, match tags, former name, CIN */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 max-w-full text-[15px] leading-snug font-semibold text-[#0B1220] group-hover:text-blue-700 sm:text-base">
              {highlightName ? (
                <HighlightText text={company.name} tokens={highlightTokens} />
              ) : (
                company.name
              )}
            </h3>

            {/* Disambiguation pill when multiple companies share the exact same name */}
            {duplicateGroupSize > 1 && (
              <span
                className="font-tabular inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600"
                title={`${duplicateGroupSize} companies in the registry share this exact name`}
              >
                {stateCode} · {company.incorporatedYear}
              </span>
            )}

            {tier === 'exact_cin' && (
              <span className="inline-flex items-center rounded-md bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                Exact CIN
              </span>
            )}

            {showFuzzyTag && isFuzzy && (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                Close spelling match
              </span>
            )}
          </div>

          {/* Former / old company name line */}
          {company.oldName && (
            <div
              className={`flex flex-wrap items-center gap-1.5 text-xs ${
                highlightOldName ? 'text-amber-900' : 'text-slate-500'
              }`}
            >
              <History
                className={`h-3.5 w-3.5 shrink-0 ${
                  highlightOldName ? 'text-amber-600' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <span className="font-medium">Formerly:</span>
              <span className={`min-w-0 max-w-full ${highlightOldName ? 'font-medium' : ''}`}>
                {highlightOldName ? (
                  <HighlightText
                    text={company.oldName}
                    tokens={highlightTokens}
                    variant="old"
                  />
                ) : (
                  company.oldName
                )}
              </span>
              {highlightOldName && (
                <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800">
                  Matched former name
                </span>
              )}
              {highlightOldName && oldNameCollidesWithCurrent && (
                <span
                  className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-700"
                  title="Another company currently operates under this exact name"
                >
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  shared name
                </span>
              )}
            </div>
          )}

          {/* CIN with inline one-click copy */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <div className="inline-flex max-w-full items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50/80 px-2 py-0.5">
              <span className="min-w-0 break-all font-mono text-[12px] font-medium tracking-tight text-slate-700">
                {highlightCin ? (
                  <HighlightText text={company.cin} tokens={highlightTokens} />
                ) : (
                  company.cin
                )}
              </span>
              <button
                type="button"
                onClick={handleCopyCin}
                aria-label={`Copy ${idLabel} ${company.cin}`}
                title={`Copy ${idLabel}`}
                className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-[#0B1220] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {copyState === 'copied' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
            </div>
            {copyState !== 'idle' && (
              <span role="status" className={`animate-fade-in text-[11px] font-medium ${copyState === 'failed' ? 'text-rose-700' : 'text-emerald-700'}`}>
                {copyState === 'copied' ? idLabel + ' copied' : 'Copy failed'}
              </span>
            )}
          </div>
        </div>

        {/* Right: Status badge & subtle chevron */}
        <div className="flex items-center justify-between gap-2 sm:flex-col sm:items-end">
          <StatusBadge status={company.status} />
          <button type="button" onClick={() => onSelect(result)}
            aria-label={`View details for ${company.name}, ${company.cin}, ${company.state}`}
            className="inline-flex items-center gap-0.5 rounded text-xs font-semibold text-blue-700 hover:underline">
            View details <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Bottom structured metadata grid */}
      <div className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs sm:flex sm:flex-wrap sm:items-center sm:gap-x-6">
        <div className="flex items-center gap-1.5 text-slate-600">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="min-w-0 break-words font-medium text-slate-700">{company.state}</span>
        </div>

        <div className="flex items-center gap-1.5 text-slate-600">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span>{getEntityTypeShort(company.entityType)}</span>
        </div>

        <div className="flex items-center gap-1.5 text-slate-600">
          <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="font-tabular">
            {formatDate(company.incorporated)}
            <span className="ml-1 text-slate-400">({ageYears}y)</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-slate-600">
          <IndianRupee className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <span className="font-tabular font-medium text-slate-700">
            {formatCapitalCompact(company.paidUpCapitalInr)}
          </span>
          <span className="hidden text-slate-400 lg:inline">paid-up</span>
        </div>
      </div>
    </article>
  );
});
