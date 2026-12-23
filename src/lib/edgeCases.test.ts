import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCompaniesCsv, parseCsv, serializeCompanies } from './csv';
import { createCompanySearchEngine } from './searchEngine';
import type { FilterState } from '../types/company';

const { companies } = parseCompaniesCsv(readFileSync('public/data/companies.csv', 'utf8'));
const engine = createCompanySearchEngine(companies);
const base: FilterState = { query: '', state: '', status: '', entityType: 'ALL', sort: 'relevance' };

describe('Search and data edge cases', () => {
  it('finds every identifier and handles separated, transposed and missing characters', () => {
    for (const company of companies) {
      expect(engine.search({ ...base, query: company.cin }).results[0]?.company.cin).toBe(company.cin);
    }
    const cin = companies[0].cin;
    const transposed = cin.slice(0, 16) + cin[17] + cin[16] + cin.slice(18);
    for (const query of [cin.slice(0, 10), cin.slice(0, 8) + '-' + cin.slice(8), transposed, cin.slice(0, 17) + cin.slice(18)]) {
      expect(engine.search({ ...base, query }).results.some(r => r.company.cin === cin)).toBe(true);
    }
  });

  it('supports LLP identifiers in the same index', () => {
    const llp = { ...companies[0], cin: 'ABC-1234', entityType: 'OTHER' as const };
    const index = createCompanySearchEngine([llp]);
    for (const query of ['ABC-1234', 'ABC1234', 'ABC-12', 'ABC-1243']) {
      expect(index.search({ ...base, query }).results[0]?.company).toEqual(llp);
    }
  });

  it('counts facets after applying the query and the other filters', () => {
    const response = engine.search({ ...base, query: 'Manthan Logistics', state: 'Maharashtra', status: 'Active' });
    expect(response.facets.allStatuses).toBe(engine.search({ ...base, query: 'Manthan Logistics', state: 'Maharashtra' }).results.length);
    expect(response.facets.allStates).toBe(engine.search({ ...base, query: 'Manthan Logistics', status: 'Active' }).results.length);
    expect(response.facets.statuses.Active ?? 0).toBe(response.results.length);
  });

  it('handles whitespace, very long input, punctuation and combined empty filters', () => {
    expect(engine.search({ ...base, query: '  \n ' }).results).toHaveLength(600);
    for (const query of ['x'.repeat(5000), 'Manthan '.repeat(500), '?!@#$']) {
      expect(engine.search({ ...base, query }).results).toHaveLength(0);
    }
    const none = engine.search({ ...base, query: 'Manthan Logistics', state: 'not a state' });
    expect(none.results).toHaveLength(0);
    expect(none.unfilteredMatchCount).toBeGreaterThan(0);
  });

  it('exports RFC CSV with quotes, commas, CRLF and multiline fields', () => {
    const record = { ...companies[0], name: 'A, "B"\r\nC', oldName: 'Previous, Ltd' };
    const csv = serializeCompanies([record]);
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(2);
    expect(rows[1][1]).toBe(record.name);
    expect(rows[1][2]).toBe(record.oldName);
    expect(parseCompaniesCsv(csv).companies[0].name).toBe(record.name);
    expect(() => parseCsv('"unclosed')).toThrow();
    expect(parseCsv(serializeCompanies([{ ...record, name: '=1+1' }]))[1][1]).toBe("'=1+1");
  });

  it('rejects invalid records and duplicate identifiers without inventing status', () => {
    const rows = serializeCompanies([companies[0], companies[0]]).trimEnd().split('\r\n');
    const parsed = parseCompaniesCsv(rows.join('\r\n'));
    expect(parsed.companies).toHaveLength(1);
    expect(parsed.skippedRows).toBe(1);
    expect(() => parseCompaniesCsv(rows.slice(0, 2).join('\r\n').replace(',' + companies[0].status + ',', ',Unknown,'))).toThrow();
  });
});

import { readFileSync } from 'node:fs';
import { parseCompaniesCsv as parseAll } from './csv';
import { createCompanySearchEngine as makeEngine } from './searchEngine';

describe('typos in the first word and run-together names', () => {
  const engine = makeEngine(parseAll(readFileSync('public/data/companies.csv', 'utf8')).companies);
  it.each([
    ['Vausndhra Packaging', 'Vasundhra Packaging'],
    ['Zepphyrus Logistics', 'Zephyrus Logistics'],
    ['Habourly Trading', 'Harbourly Trading'],
    ['QuillonAgro', 'Quillon Agro'],
  ])('%s finds %s', (query, expected) => {
    const { results } = engine.search({ query, state: '', status: '', entityType: 'ALL', sort: 'relevance' });
    expect(results.some((r) => r.company.name.startsWith(expected))).toBe(true);
  });
});
