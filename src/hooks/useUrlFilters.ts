import { useCallback, useEffect, useState } from 'react';
import type {
  CompanyStatus,
  EntityFilter,
  FilterState,
  SortOption,
} from '../types/company';

const VALID_STATUSES = new Set<CompanyStatus>([
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
]);

const VALID_ENTITIES = new Set<EntityFilter>(['ALL', 'PTC', 'PLC']);

const VALID_SORTS = new Set<SortOption>([
  'relevance',
  'name_asc',
  'newest',
  'oldest',
  'capital_desc',
]);

export const DEFAULT_FILTERS: FilterState = {
  query: '',
  state: '',
  status: '',
  entityType: 'ALL',
  sort: 'relevance',
};

function readInitialFilters(): FilterState {
  if (typeof window === 'undefined') return DEFAULT_FILTERS;
  const params = new URLSearchParams(window.location.search);

  const query = (params.get('q') ?? '').slice(0, 2048);
  const state = params.get('state') ?? '';
  const rawStatus = params.get('status') ?? '';
  const status = VALID_STATUSES.has(rawStatus as CompanyStatus)
    ? (rawStatus as CompanyStatus)
    : '';
  const rawEntity = (params.get('type') ?? 'ALL').toUpperCase();
  const entityType = VALID_ENTITIES.has(rawEntity as EntityFilter)
    ? (rawEntity as EntityFilter)
    : 'ALL';
  const rawSort = params.get('sort') ?? 'relevance';
  const sort = VALID_SORTS.has(rawSort as SortOption)
    ? (rawSort as SortOption)
    : 'relevance';

  return { query, state, status, entityType, sort };
}

/**
 * Persists search and filter state to the URL query string so refreshes
 * and shared links preserve the exact view without reloading.
 */
export function useUrlFilters() {
  const [filters, setFilters] = useState<FilterState>(readInitialFilters);

  useEffect(() => {
    const onPopState = () => setFilters(readInitialFilters());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (filters.query.trim() && filters.query.length <= 120) params.set('q', filters.query);
    if (filters.state) params.set('state', filters.state);
    if (filters.status) params.set('status', filters.status);
    if (filters.entityType !== 'ALL') params.set('type', filters.entityType);
    if (filters.sort !== 'relevance') params.set('sort', filters.sort);

    const qs = params.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}${window.location.hash}` : `${window.location.pathname}${window.location.hash}`;
    if (nextUrl !== `${window.location.pathname}${window.location.search}${window.location.hash}`) {
      window.history.replaceState(null, '', nextUrl);
    }
  }, [filters]);

  const updateFilter = useCallback(
    <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
      setFilters((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const clearAll = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const clearFacetFilters = useCallback(() => {
    setFilters((prev) => ({
      ...prev,
      state: '',
      status: '',
      entityType: 'ALL',
    }));
  }, []);

  return {
    filters,
    setFilters,
    updateFilter,
    clearAll,
    clearFacetFilters,
  };
}
