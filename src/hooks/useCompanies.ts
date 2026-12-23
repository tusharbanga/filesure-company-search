import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchCompaniesCsv } from '../lib/csv';
import { createCompanySearchEngine, type SearchEngine } from '../lib/searchEngine';

interface UseCompaniesResult {
  engine: SearchEngine | null;
  totalCount: number;
  skippedRows: number;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export function useCompanies(): UseCompaniesResult {
  const [reloadToken, setReloadToken] = useState(0);
  const [data, setData] = useState<{
    engine: SearchEngine;
    totalCount: number;
    skippedRows: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchCompaniesCsv(undefined, controller.signal)
      .then(({ companies, skippedRows }) => {
        const engine = createCompanySearchEngine(companies);
        setData({ engine, totalCount: companies.length, skippedRows });
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load the company dataset. Please try again.';
        setError(message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [reloadToken]);

  const retry = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  return useMemo(
    () => ({
      engine: data?.engine ?? null,
      totalCount: data?.totalCount ?? 0,
      skippedRows: data?.skippedRows ?? 0,
      loading,
      error,
      retry,
    }),
    [data, loading, error, retry],
  );
}
