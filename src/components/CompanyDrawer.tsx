import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  Copy,
  FileText,
  History,
  IndianRupee,
  MapPin,
  X,
} from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { useModal } from '../hooks/useModal';
import type { Company } from '../types/company';
import {
  decodeCin,
  formatCapitalCompact,
  formatCapitalExact,
  formatDate,
  getCompanyAgeYears,
  getEntityTypeLabel,
  getIdentifierLabel,
} from '../lib/formatters';
import { StatusBadge } from './StatusBadge';

interface CompanyDrawerProps {
  company: Company | null;
  sameNamePeers: Company[];
  onClose: () => void;
  onSelectPeer: (company: Company) => void;
}

export function CompanyDrawer({
  company,
  sameNamePeers,
  onClose,
  onSelectPeer,
}: CompanyDrawerProps) {
  const [copiedCin, setCopiedCin] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    setCopiedCin(false);
    setCopiedSummary(false);
    setCopyError(false);
  }, [company?.cin]);

  const panelRef = useRef<HTMLElement>(null);
  useModal(Boolean(company), panelRef, onClose);

  // Picking a same-name company swaps the record in place: start it from the top.
  useEffect(() => {
    panelRef.current?.querySelector('.subtle-scroll')?.scrollTo(0, 0);
    panelRef.current?.querySelector<HTMLElement>('button')?.focus();
  }, [company?.cin]);

  const handleCopyCin = useCallback(() => {
    if (!company) return;
    void copyText(company.cin).then(ok => { setCopiedCin(ok); setCopyError(!ok); });
    window.setTimeout(() => setCopiedCin(false), 1800);
  }, [company]);

  const handleCopySummary = useCallback(() => {
    if (!company) return;
    const lines = [
      `Company: ${company.name}`,
      ...(company.oldName ? [`Formerly: ${company.oldName}`] : []),
      `CIN: ${company.cin}`,
      `Status: ${company.status}`,
      `State: ${company.state}`,
      `Entity Class: ${getEntityTypeLabel(company.entityType)}`,
      `Incorporated: ${formatDate(company.incorporated)} (${company.incorporated})`,
      `Paid-up Capital: ${formatCapitalExact(company.paidUpCapitalInr)} (${formatCapitalCompact(company.paidUpCapitalInr)})`,
    ];
    void copyText(lines.join('\n')).then(ok => { setCopiedSummary(ok); setCopyError(!ok); });
    window.setTimeout(() => setCopiedSummary(false), 2000);
  }, [company]);

  if (!company) return null;

  const idLabel = getIdentifierLabel(company.cin);
  const breakdown = decodeCin(company.cin);
  const ageYears = getCompanyAgeYears(company.incorporated);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-company-title"
    >
      {/* Backdrop */}
      <div
        className="animate-fade-in fixed inset-0 bg-slate-900/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Slide-over panel */}
      <aside ref={panelRef} className="animate-drawer-in relative z-10 flex h-full w-full max-w-lg flex-col [overflow-wrap:anywhere] border-l border-slate-200 bg-white shadow-2xl">
        {/* Sticky Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={company.status} />
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {getEntityTypeLabel(company.entityType)}
              </span>
            </div>
            <h2
              id="drawer-company-title"
              className="text-lg leading-snug font-bold tracking-tight text-[#0B1220]"
            >
              {company.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close company details"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#0B1220] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="subtle-scroll flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
          {/* CIN Copy Block */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                  {idLabel === 'CIN' ? 'Corporate Identification Number (CIN)' : 'LLP Identification Number (LLPIN)'}
                </p>
                <p className="mt-1 break-all font-mono text-[15px] font-semibold text-[#0B1220]">
                  {company.cin}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyCin}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:text-[#0B1220]"
              >
                {copiedCin ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Former name notice */}
          {company.oldName && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3.5 text-xs">
              <History className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-amber-900">Previous Registered Name</p>
                <p className="mt-0.5 text-sm font-medium text-amber-950">
                  {company.oldName}
                </p>
              </div>
            </div>
          )}

          {/* Key Facts Grid */}
          <section aria-labelledby="key-facts-heading">
            <h3
              id="key-facts-heading"
              className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              Registry Record
            </h3>
            <dl className="grid grid-cols-1 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white sm:grid-cols-2 sm:divide-y-0">
              <div className="flex items-start gap-2.5 p-3.5 sm:border-r sm:border-b sm:border-slate-100">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Registered State</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#0B1220]">
                    {company.state}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 sm:border-b sm:border-slate-100">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Entity Class</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-[#0B1220]">
                    {getEntityTypeLabel(company.entityType)}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5 sm:border-r sm:border-slate-100">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Date of Incorporation</dt>
                  <dd className="font-tabular mt-0.5 text-sm font-semibold text-[#0B1220]">
                    {formatDate(company.incorporated)}
                  </dd>
                  <p className="text-[11px] text-slate-500">{ageYears} years since incorporation</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3.5">
                <IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                <div>
                  <dt className="text-[11px] font-medium text-slate-500">Paid-up Capital</dt>
                  <dd className="font-tabular mt-0.5 text-sm font-semibold text-[#0B1220]">
                    {formatCapitalCompact(company.paidUpCapitalInr)}
                  </dd>
                  <p className="font-tabular text-[11px] text-slate-500">
                    {formatCapitalExact(company.paidUpCapitalInr)}
                  </p>
                </div>
              </div>
            </dl>
          </section>

          {/* CIN Structural Decoder — strictly derived from CIN string */}
          {breakdown.isValidFormat && (
            <section aria-labelledby="cin-breakdown-heading">
              <div className="mb-3 flex items-center justify-between">
                <h3
                  id="cin-breakdown-heading"
                  className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
                >
                  CIN Structural Breakdown
                </h3>
                <span className="text-[11px] text-slate-400">Derived from CIN</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex flex-wrap items-center gap-1 border-b border-slate-100 bg-slate-50/70 px-3.5 py-2.5 font-mono text-xs font-semibold">
                  <span className="rounded bg-blue-100 px-1.5 py-0.5 text-blue-800">
                    {breakdown.listingCode}
                  </span>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-800">
                    {breakdown.industryCode}
                  </span>
                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-indigo-800">
                    {breakdown.stateCode}
                  </span>
                  <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-emerald-800">
                    {breakdown.incorporationYear}
                  </span>
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">
                    {breakdown.companyClassCode}
                  </span>
                  <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-slate-800">
                    {breakdown.registrationNumber}
                  </span>
                </div>
                <dl className="divide-y divide-slate-100 text-xs">
                  <div className="flex justify-between gap-4 px-3.5 py-2.5">
                    <dt className="text-slate-500">Listing status ({breakdown.listingCode})</dt>
                    <dd className="text-right font-medium text-[#0B1220]">
                      {breakdown.listingStatus}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-3.5 py-2.5">
                    <dt className="text-slate-500">Industry code</dt>
                    <dd className="font-mono font-medium text-[#0B1220]">
                      {breakdown.industryCode}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-3.5 py-2.5">
                    <dt className="text-slate-500">RoC state code</dt>
                    <dd className="font-mono font-medium text-[#0B1220]">
                      {breakdown.stateCode} ({company.state})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-3.5 py-2.5">
                    <dt className="text-slate-500">Incorporation year</dt>
                    <dd className="font-mono font-medium text-[#0B1220]">
                      {breakdown.incorporationYear}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-3.5 py-2.5">
                    <dt className="text-slate-500">Company class ({breakdown.companyClassCode})</dt>
                    <dd className="text-right font-medium text-[#0B1220]">
                      {breakdown.companyClassLabel}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4 px-3.5 py-2.5">
                    <dt className="text-slate-500">Registration sequence</dt>
                    <dd className="font-mono font-medium text-[#0B1220]">
                      {breakdown.registrationNumber}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          )}

          {/* Disambiguation: Other entities with the exact same name */}
          {sameNamePeers.length > 0 && (
            <section aria-labelledby="peers-heading">
              <div className="mb-2.5 flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <h3
                  id="peers-heading"
                  className="text-xs font-semibold tracking-wider text-slate-600 uppercase"
                >
                  {sameNamePeers.length} other{' '}
                  {sameNamePeers.length === 1 ? 'entity' : 'entities'} with this exact name
                </h3>
              </div>
              <div className="space-y-2">
                {sameNamePeers.map((peer) => (
                  <button
                    key={peer.cin}
                    type="button"
                    onClick={() => onSelectPeer(peer)}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0B1220]">
                        {peer.state} · Inc. {peer.incorporatedYear}
                      </p>
                      <p className="mt-0.5 break-all font-mono text-[11px] text-slate-500">
                        {peer.cin}
                      </p>
                    </div>
                    <StatusBadge status={peer.status} compact />
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Sticky Footer Actions */}
        {copyError && <p role="alert" className="px-5 py-2 text-sm text-rose-800">Clipboard access was denied. Select and copy the number manually.</p>}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B1220] px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            {copiedSummary ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Summary copied
              </>
            ) : (
              <>
                <FileText className="h-3.5 w-3.5" />
                Copy record summary
              </>
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-100"
          >
            Close
          </button>
        </div>
      </aside>
    </div>
  );
}
