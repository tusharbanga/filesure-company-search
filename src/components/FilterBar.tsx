import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Filter,
  MapPin,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useModal } from '../hooks/useModal';
import type {
  CompanyStatus,
  EntityFilter,
  FilterState,
  SortOption,
} from '../types/company';
import { DropdownSelect, type DropdownOption } from './DropdownSelect';

interface FilterBarProps {
  filters: FilterState;
  states: string[];
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  entityTypeCounts: Record<string, number>;
  facetTotals: { allStates: number; allStatuses: number; allEntities: number };
  hasActiveFilters: boolean;
  onUpdate: <K extends keyof FilterState>(key: K, value: FilterState[K]) => void;
  onClearAll: () => void;
}

const ALL_STATUSES: CompanyStatus[] = [
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
];

const SORT_OPTIONS: DropdownOption[] = [
  { value: 'relevance', label: 'Best match' },
  { value: 'name_asc', label: 'Name (A–Z)' },
  { value: 'newest', label: 'Newest incorporated' },
  { value: 'oldest', label: 'Oldest incorporated' },
  { value: 'capital_desc', label: 'Highest capital' },
];

export const FilterBar = memo(function FilterBar({
  filters,
  states,
  stateCounts,
  statusCounts,
  entityTypeCounts,
  facetTotals,
  hasActiveFilters,
  onUpdate,
  onClearAll,
}: FilterBarProps) {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  useModal(mobileSheetOpen, sheetRef, () => setMobileSheetOpen(false));
  useEffect(() => {
    const media = window.matchMedia('(min-width: 768px)');
    const onChange = () => { if (media.matches) setMobileSheetOpen(false); };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  const stateOptions = useMemo<DropdownOption[]>(
    () => [
      { value: '', label: 'All states', count: facetTotals.allStates },
      ...states.map((st) => ({
        value: st,
        label: st,
        count: stateCounts[st] ?? 0,
      })),
    ],
    [states, stateCounts, facetTotals.allStates],
  );

  const entityOptions = useMemo<DropdownOption[]>(
    () => [
      { value: 'ALL', label: 'All types', count: facetTotals.allEntities },
      { value: 'PTC', label: 'Private (PTC)', count: entityTypeCounts.PTC ?? 0 },
      { value: 'PLC', label: 'Public (PLC)', count: entityTypeCounts.PLC ?? 0 },
    ],
    [entityTypeCounts, facetTotals.allEntities],
  );

  const activeFacetCount =
    (filters.state ? 1 : 0) +
    (filters.status ? 1 : 0) +
    (filters.entityType !== 'ALL' ? 1 : 0);

  return (
    <>
      {/* Desktop & tablet inline filter controls */}
      <div className="hidden flex-col gap-3 md:flex">
        {/* Status pills row */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by company status"
        >
          <button
            type="button"
            aria-pressed={filters.status === ''}
                    onClick={() => onUpdate('status', '')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
              filters.status === ''
                ? 'border-[#0B1220] bg-[#0B1220] text-white shadow-sm'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0B1220]'
            }`}
          >
            <span>All statuses</span>
            <span
              className={`font-tabular rounded px-1 text-[10px] ${
                filters.status === ''
                  ? 'bg-white/15 text-slate-200'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {facetTotals.allStatuses}
            </span>
          </button>

          {ALL_STATUSES.map((status) => {
            const active = filters.status === status;
            const dotColor =
              status === 'Active'
                ? 'bg-emerald-500'
                : status === 'Amalgamated'
                  ? 'bg-indigo-500'
                  : status === 'Under Liquidation'
                    ? 'bg-amber-500'
                    : 'bg-rose-500';
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => onUpdate('status', active ? '' : status)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-800 shadow-[0_0_0_1px_rgba(37,99,235,0.2)]'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-[#0B1220]'
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} aria-hidden="true" />
                <span>{status}</span>
                <span
                  className={`font-tabular rounded px-1 text-[10px] ${
                    active ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {statusCounts[status] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {/* State + Entity type + Sort row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <DropdownSelect
              value={filters.state}
              options={stateOptions}
              onChange={(val) => onUpdate('state', val)}
              ariaLabel="Filter by Indian state"
              icon={<MapPin className="h-3.5 w-3.5" aria-hidden="true" />}
              highlighted={Boolean(filters.state)}
            />

            <DropdownSelect
              value={filters.entityType}
              options={entityOptions}
              onChange={(val) => onUpdate('entityType', val as EntityFilter)}
              ariaLabel="Filter by entity class"
              icon={<Filter className="h-3.5 w-3.5" aria-hidden="true" />}
              highlighted={filters.entityType !== 'ALL'}
            />

            {hasActiveFilters && (
              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0B1220]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset all
              </button>
            )}
          </div>

          <DropdownSelect
            value={filters.sort}
            options={SORT_OPTIONS}
            onChange={(val) => onUpdate('sort', val as SortOption)}
            ariaLabel="Sort results"
            prefix="Sort:"
            icon={<ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />}
            align="right"
          />
        </div>
      </div>

      {/* Intentional Mobile Filter Toolbar */}
      <div className="flex items-center gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className={`inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border px-3 text-sm font-medium transition-colors ${
            activeFacetCount > 0
              ? 'border-blue-500 bg-blue-50 text-blue-800'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
          {activeFacetCount > 0 && (
            <span className="font-tabular flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[11px] font-semibold text-white">
              {activeFacetCount}
            </span>
          )}
        </button>

        <div className="flex-1">
          <DropdownSelect
            value={filters.sort}
            options={SORT_OPTIONS}
            onChange={(val) => onUpdate('sort', val as SortOption)}
            ariaLabel="Sort results"
            fullWidth
            size="md"
            align="right"
          />
        </div>
      </div>

      {/* Mobile Bottom Sheet Filter Drawer */}
      {mobileSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter companies"
        >
          <div
            className="animate-fade-in fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={() => setMobileSheetOpen(false)}
          />
          <div ref={sheetRef} className="animate-sheet-in relative z-10 max-h-[82vh] w-full overflow-y-auto rounded-t-2xl border-t border-slate-200 bg-white px-5 pt-4 pb-6 shadow-2xl">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200" aria-hidden="true" />
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#0B1220]">Filter companies</h2>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label="Close filters"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5">
              <div>
                <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Company Status
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={filters.status === ''}
                    onClick={() => onUpdate('status', '')}
                    className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium ${
                      filters.status === ''
                        ? 'border-[#0B1220] bg-[#0B1220] text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    All ({facetTotals.allStatuses})
                  </button>
                  {ALL_STATUSES.map((status) => {
                    const active = filters.status === status;
                    return (
                      <button
                        key={status}
                        type="button"
                        aria-pressed={active}
                onClick={() => onUpdate('status', active ? '' : status)}
                        className={`rounded-lg border px-3 py-2.5 text-left text-xs font-medium ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {status} ({statusCounts[status] ?? 0})
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Registered State
                </p>
                <DropdownSelect
                  value={filters.state}
                  options={stateOptions}
                  onChange={(val) => onUpdate('state', val)}
                  ariaLabel="Filter by registered state"
                  icon={<MapPin className="h-4 w-4" aria-hidden="true" />}
                  highlighted={Boolean(filters.state)}
                  fullWidth
                  size="md"
                />
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Entity Class
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {entityOptions.map((opt) => {
                    const active = filters.entityType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdate('entityType', opt.value as EntityFilter)}
                        className={`rounded-lg border px-2 py-2.5 text-center text-xs font-medium ${
                          active
                            ? 'border-blue-600 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                      >
                        {opt.value === 'ALL' ? 'All' : opt.value} ({opt.count})
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  // Filters only: keep what the person typed.
                  onUpdate('state', '');
                  onUpdate('status', '');
                  onUpdate('entityType', 'ALL');
                }}
                className="h-11 flex-1 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700"
              >
                Clear filters
              </button>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="h-11 flex-1 rounded-lg bg-[#0B1220] text-sm font-semibold text-white"
              >
                Show results
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
});
