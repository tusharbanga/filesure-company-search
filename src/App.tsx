import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Download, Loader2, RefreshCw, X } from 'lucide-react';
import { downloadCompanies } from './lib/csv';
import { useCompanies } from './hooks/useCompanies';
import { useUrlFilters } from './hooks/useUrlFilters';
import type { Company, SearchResult } from './types/company';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { FilterBar } from './components/FilterBar';
import { ResultCard } from './components/ResultCard';
import { CompanyDrawer } from './components/CompanyDrawer';
import { EmptyState } from './components/EmptyState';
import { Pagination } from './components/Pagination';
import { Footer } from './components/Footer';

const PAGE_SIZE = 24;

export function App() {
  const { engine, totalCount, skippedRows, loading, error, retry } = useCompanies();
  const { filters, updateFilter, clearAll, clearFacetFilters } = useUrlFilters();

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [page, setPage] = useState(1);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const deferredQuery = useDeferredValue(filters.query);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedCompany || document.querySelector('[role="dialog"]')) return;
      const target = e.target as HTMLElement | null;
      const editing = target?.matches('input, textarea, select, [contenteditable="true"]');
      if ((e.key === '/' && !editing && !e.metaKey && !e.ctrlKey && !e.altKey) ||
          ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCompany]);

  // Reset pagination whenever query or filters change
  useEffect(() => {
    setPage(1);
  }, [deferredQuery, filters.state, filters.status, filters.entityType, filters.sort]);

  const effectiveFilters = useMemo(
    () => ({ ...filters, query: deferredQuery }),
    [filters, deferredQuery],
  );

  const searchResponse = useMemo(() => {
    if (!engine) return null;
    return engine.search(effectiveFilters);
  }, [engine, effectiveFilters]);

  const examples = useMemo(() => engine?.getPopularExamples() ?? [], [engine]);

  const hasFacetFilters =
    Boolean(filters.state) ||
    Boolean(filters.status) ||
    filters.entityType !== 'ALL';

  const hasActiveFilters =
    Boolean(filters.query.trim()) ||
    hasFacetFilters ||
    filters.sort !== 'relevance';

  const totalResults = searchResponse?.results.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalResults / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pageResults = useMemo(() => {
    if (!searchResponse) return [];
    const start = (safePage - 1) * PAGE_SIZE;
    return searchResponse.results.slice(start, start + PAGE_SIZE);
  }, [searchResponse, safePage]);

  const sameNamePeers = useMemo(() => {
    if (!engine || !selectedCompany) return [];
    return engine.getSameNamePeers(selectedCompany);
  }, [engine, selectedCompany]);

  const handleSelectResult = useCallback((result: SearchResult) => {
    setSelectedCompany(result.company);
  }, []);

  const handleSelectExample = useCallback(
    (example: string) => {
      clearFacetFilters();
      updateFilter('query', example);
      searchInputRef.current?.focus();
    },
    [updateFilter, clearFacetFilters],
  );

  const handlePageChange = useCallback((nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 140, behavior: 'smooth' });
  }, []);

  const isSearching = Boolean(deferredQuery.trim());
  const topDuplicateGroup =
    isSearching && searchResponse?.duplicateNamesInResults.length
      ? searchResponse.duplicateNamesInResults[0]
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header totalCount={totalCount} onReset={clearAll} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-12 sm:px-6 sm:pt-11 lg:px-8">
        {/* Focused Editorial Hero + Search */}
        <section className="mx-auto max-w-3xl text-center">
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#0B1220] sm:text-4xl">
            Search Indian Company Records
          </h1>
          <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-500 sm:text-[15px]">
            Verify registered entities by legal name, former name, or 21-character
            CIN — built for Chartered Accountants, Company Secretaries, and legal teams.
          </p>

          <div className="mt-6 text-left sm:mt-7">
            <SearchBar
              ref={searchInputRef}
              value={filters.query}
              onChange={(val) => updateFilter('query', val)}
              onClear={() => {
                updateFilter('query', '');
                searchInputRef.current?.focus();
              }}
              onSelectExample={handleSelectExample}
              examples={examples}
              onEscape={() => updateFilter('query', '')}
              queryAnalysis={searchResponse?.queryAnalysis ?? null}
            />
          </div>
        </section>

        {/* Loading state */}
        {loading && (
          <div className="mt-12 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-center shadow-xs">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              Loading and indexing company registry…
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Preparing typo-tolerant search across names, former names, and CINs.
            </p>
          </div>
        )}

        {/* CSV Parse / Network Error state */}
        {!loading && error && (
          <div className="mt-10 rounded-2xl border border-rose-200 bg-rose-50/70 px-6 py-10 text-center">
            <AlertTriangle className="mx-auto h-6 w-6 text-rose-600" aria-hidden="true" />
            <h2 className="mt-2.5 text-base font-semibold text-rose-950">
              Unable to load registry dataset
            </h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-rose-800">{error}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-[#0B1220] px-4 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry loading
            </button>
          </div>
        )}

        {/* Active Registry Workspace */}
        {!loading && !error && engine && searchResponse && (
          <div className="mt-7 space-y-5 sm:mt-8">
            {skippedRows > 0 && (
              <p role="alert" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                {skippedRows} invalid or duplicate records were skipped. Check the source CSV.
              </p>
            )}
            {skippedRows > 0 && <p role="alert" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{skippedRows} invalid or duplicate records were skipped.</p>}
            {/* Filters */}
            <section
              aria-label="Filter and sort controls"
              className="rounded-xl border border-slate-200/80 bg-white/80 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:p-4"
            >
              <FilterBar
                filters={filters}
                states={engine.states}
                stateCounts={searchResponse.facets.states}
                statusCounts={searchResponse.facets.statuses}
                entityTypeCounts={searchResponse.facets.entities}
                facetTotals={searchResponse.facets}
                hasActiveFilters={hasActiveFilters}
                onUpdate={updateFilter}
                onClearAll={clearAll}
              />

              {/* Removable active filter chips */}
              {hasFacetFilters && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
                  <span className="mr-1 text-[11px] font-medium text-slate-400">
                    Active:
                  </span>
                  {filters.state && (
                    <button
                      type="button"
                      onClick={() => updateFilter('state', '')}
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                    >
                      State: {filters.state}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {filters.status && (
                    <button
                      type="button"
                      onClick={() => updateFilter('status', '')}
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                    >
                      Status: {filters.status}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  {filters.entityType !== 'ALL' && (
                    <button
                      type="button"
                      onClick={() => updateFilter('entityType', 'ALL')}
                      className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-800 hover:bg-blue-100"
                    >
                      Type: {filters.entityType}
                      <X className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={clearFacetFilters}
                    className="ml-1 text-[11px] font-medium text-slate-500 underline-offset-2 hover:text-[#0B1220] hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </section>

            {/* Results summary line */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p role="status">
                  <span className="font-tabular font-semibold text-[#0B1220]">
                    {totalResults.toLocaleString('en-IN')}
                  </span>{' '}
                  {totalResults === 1 ? 'company' : 'companies'}
                  {isSearching ? ' matched' : ' in registry'}
                </p>

                {isSearching && totalResults > 0 && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2">
                      {searchResponse.matchStats.viaCin > 0 && (
                        <span className="text-blue-700">
                          {searchResponse.matchStats.viaCin} via CIN
                        </span>
                      )}
                      {searchResponse.matchStats.viaOldName > 0 && (
                        <span className="text-amber-700">
                          {searchResponse.matchStats.viaOldName} via former name
                        </span>
                      )}
                      {searchResponse.matchStats.viaBoth > 0 && (
                        <span className="text-amber-700">
                          {searchResponse.matchStats.viaBoth} current &amp; former name
                        </span>
                      )}
                      {searchResponse.matchStats.fuzzyCount > 0 && (
                        <span className="text-slate-500">
                          {searchResponse.matchStats.fuzzyCount} close spelling{' '}
                          {searchResponse.matchStats.fuzzyCount === 1
                            ? 'match'
                            : 'matches'}
                        </span>
                      )}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!totalResults}
                onClick={() => downloadCompanies(searchResponse.results.map(r => r.company), 'filesure-companies.csv')}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Download {hasFacetFilters || isSearching ? 'results' : 'all'} CSV
              </button>
              {(hasFacetFilters || isSearching) && (
                <button
                  type="button"
                  onClick={() => downloadCompanies(engine.companies, 'filesure-all-companies.csv')}
                  className="inline-flex min-h-10 items-center rounded-lg px-3 text-xs font-semibold text-blue-700 hover:bg-blue-50"
                >
                  Download all {totalCount}
                </button>
              )}
              </div>
            </div>

            {/* Duplicate name disambiguation banner */}
            {topDuplicateGroup && totalResults > 1 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3 text-xs text-amber-900">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                  aria-hidden="true"
                />
                <p>
                  <span className="font-semibold">
                    {topDuplicateGroup.count} entities share the exact name “
                    {topDuplicateGroup.name}”
                  </span>
                  {searchResponse.duplicateNamesInResults.length > 1 && (
                    <span>
                      {' '}
                      (plus {searchResponse.duplicateNamesInResults.length - 1}{' '}
                      other repeated{' '}
                      {searchResponse.duplicateNamesInResults.length - 1 === 1
                        ? 'name'
                        : 'names'}
                      )
                    </span>
                  )}
                  . Compare <span className="font-medium">State</span>,{' '}
                  <span className="font-medium">Incorporation Year</span>,{' '}
                  <span className="font-medium">Status</span>, and{' '}
                  <span className="font-medium">CIN</span> to verify the right entity.
                </p>
              </div>
            )}

            {/* Empty State or Results List */}
            {totalResults === 0 ? (
              <EmptyState
                queryAnalysis={searchResponse.queryAnalysis}
                unfilteredMatchCount={searchResponse.unfilteredMatchCount}
                hasFacetFilters={hasFacetFilters}
                suggestions={searchResponse.suggestions}
                onApplySuggestion={handleSelectExample}
                onClearFacets={clearFacetFilters}
                onClearAll={clearAll}
              />
            ) : (
              <>
                <div className="space-y-2.5" role="list" aria-label="Company search results">
                  {pageResults.map((result) => (
                    <div key={result.company.cin} role="listitem">
                      <ResultCard
                        result={result}
                        onSelect={handleSelectResult}
                        showFuzzyTag={isSearching}
                      />
                    </div>
                  ))}
                </div>

                <Pagination
                  currentPage={safePage}
                  totalPages={totalPages}
                  totalItems={totalResults}
                  pageSize={PAGE_SIZE}
                  onPageChange={handlePageChange}
                />
              </>
            )}
          </div>
        )}
      </main>

      <Footer />

      {/* Record Detail Slide-Over Drawer */}
      <CompanyDrawer
        company={selectedCompany}
        sameNamePeers={sameNamePeers}
        onClose={() => setSelectedCompany(null)}
        onSelectPeer={(peer) => setSelectedCompany(peer)}
      />
    </div>
  );
}

export default App;
