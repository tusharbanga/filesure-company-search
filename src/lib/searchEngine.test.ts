import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCompaniesCsv } from './csv';
import { createCompanySearchEngine, normalizeText } from './searchEngine';
import { decodeCin, formatCapitalCompact, formatDate, getCompanyAgeYears } from './formatters';
import type { FilterState } from '../types/company';

const csvPath = resolve(process.cwd(), 'public/data/companies.csv');
const csvText = readFileSync(csvPath, 'utf8');
const { companies, skippedRows } = parseCompaniesCsv(csvText);
const engine = createCompanySearchEngine(companies);

const baseFilters: FilterState = {
  query: '',
  state: '',
  status: '',
  entityType: 'ALL',
  sort: 'relevance',
};

describe('Dataset integrity & formatters', () => {
  it('parses all 600 companies with zero skipped rows', () => {
    expect(companies).toHaveLength(600);
    expect(skippedRows).toBe(0);
    expect(engine.states).toHaveLength(10);
  });

  it('normalizes punctuation, whitespace, and Pvt/Ltd abbreviations', () => {
    expect(normalizeText('  Girnar Infra (India) Ltd. ')).toBe('girnar infra india limited');
    expect(normalizeText('Everline Foods Pvt Ltd')).toBe('everline foods private limited');
  });

  it('decodes CIN structure deterministically', () => {
    const decoded = decodeCin('U91543WB1991PTC100411');
    expect(decoded.isValidFormat).toBe(true);
    expect(decoded.listingCode).toBe('U');
    expect(decoded.industryCode).toBe('91543');
    expect(decoded.stateCode).toBe('WB');
    expect(decoded.incorporationYear).toBe('1991');
    expect(decoded.companyClassCode).toBe('PTC');
    expect(decoded.registrationNumber).toBe('100411');
  });

  it('formats capital in Indian Crore/Lakh system and dates accurately', () => {
    expect(formatCapitalCompact(14200000)).toBe('₹1.42 Cr');
    expect(formatCapitalCompact(600000)).toBe('₹6.00 L');
    expect(formatDate('2023-07-22')).toContain('2023');
  });

  it('calculates completed incorporation years, not calendar-year difference', () => {
    const referenceDate = new Date(2026, 11, 25);
    expect(getCompanyAgeYears('2020-12-26', referenceDate)).toBe(5);
    expect(getCompanyAgeYears('2020-12-25', referenceDate)).toBe(6);
    expect(getCompanyAgeYears('2027-01-01', referenceDate)).toBe(0);
  });
});

describe('All 15 required search edge cases', () => {
  it('1. Empty search returns all 600 companies', () => {
    const res = engine.search(baseFilters);
    expect(res.queryAnalysis.kind).toBe('empty');
    expect(res.results).toHaveLength(600);
  });

  it('2. Exact company name ranks exact matches first', () => {
    const res = engine.search({
      ...baseFilters,
      query: 'Chandika Textiles Private Limited',
    });
    expect(res.results.length).toBeGreaterThanOrEqual(3);
    expect(res.results[0].company.name).toBe('Chandika Textiles Private Limited');
    expect(res.results[0].tier).toBe('exact_name');
  });

  it('3. Misspelled company name matches via typo-tolerant fuzzy search', () => {
    const res1 = engine.search({ ...baseFilters, query: 'Blupeak' });
    expect(res1.results.length).toBeGreaterThan(0);
    expect(res1.results[0].company.name.toLowerCase()).toContain('bluepeak');

    const res2 = engine.search({ ...baseFilters, query: 'Vasundara Chemicals' });
    expect(res2.results.length).toBeGreaterThan(0);
    expect(res2.results[0].company.name.toLowerCase()).toContain('vasundhra');

    const res3 = engine.search({ ...baseFilters, query: 'Zefyrus' });
    expect(res3.results.length).toBeGreaterThan(0);
    expect(res3.results[0].company.name.toLowerCase()).toContain('zephyrus');
  });

  it('4. Partial company name matches accurately including (India) punctuation', () => {
    const res = engine.search({ ...baseFilters, query: 'Girnar Infra India' });
    expect(res.results.some((r) => r.company.name === 'Girnar Infra (India) Limited')).toBe(true);

    const partial = engine.search({ ...baseFilters, query: 'Kaveriya Trad' });
    expect(partial.results.length).toBeGreaterThan(0);
    expect(partial.results.every((r) => r.company.name.includes('Kaveriya') || (r.company.oldName?.includes('Kaveriya') ?? false))).toBe(true);
  });

  it('5. Old company name matches and tags matchSource as old_name', () => {
    const res = engine.search({ ...baseFilters, query: 'Everline Foods Pvt Ltd' });
    expect(res.results.some((r) => r.company.cin === 'U91543WB1991PTC100411')).toBe(true);
    const hit = res.results.find((r) => r.company.cin === 'U91543WB1991PTC100411');
    expect(hit?.matchSource).toBe('old_name');

    // Also matches when user types full "Private Limited" against abbreviated "Pvt Ltd"
    const resExpanded = engine.search({
      ...baseFilters,
      query: 'Everline Foods Private Limited',
    });
    expect(resExpanded.results.some((r) => r.company.cin === 'U91543WB1991PTC100411')).toBe(true);
  });

  it('6. Exact CIN match returns single top-ranked result (case-insensitive & whitespace-trimmed)', () => {
    const res = engine.search({
      ...baseFilters,
      query: '  u91543wb1991ptc100411  ',
    });
    expect(res.results).toHaveLength(1);
    expect(res.results[0].company.cin).toBe('U91543WB1991PTC100411');
    expect(res.results[0].tier).toBe('exact_cin');
    expect(res.results[0].score).toBe(1000);
  });

  it('7. Invalid CIN flags cin_invalid and returns zero noisy name matches with suggestions', () => {
    const badFormat = engine.search({ ...baseFilters, query: 'U12345ZZ2020XXX99' });
    expect(badFormat.queryAnalysis.kind).toBe('cin_invalid');
    expect(badFormat.results).toHaveLength(0);
    expect(badFormat.suggestions.length).toBeGreaterThan(0);

    const nonexistentValidShape = engine.search({
      ...baseFilters,
      query: 'U63241UP2023PTC999999',
    });
    expect(nonexistentValidShape.queryAnalysis.kind).toBe('cin_exact_shape');
    expect(nonexistentValidShape.results).toHaveLength(0);
  });

  it('8. Extremely long search query is safely truncated without crashing', () => {
    const longQuery = 'Manthan '.repeat(40);
    const res = engine.search({ ...baseFilters, query: longQuery });
    expect(res.queryAnalysis.wasTruncated).toBe(true);
    expect(res.results).toHaveLength(0);
  });

  it('9. Random gibberish returns zero results instead of noisy fuzzy hits', () => {
    for (const gibberish of ['xzqwjkl', 'asdfghjkl', '999999999', 'zzzzzz', 'qqqvvv']) {
      const res = engine.search({ ...baseFilters, query: gibberish });
      expect(res.results).toHaveLength(0);
      expect(res.suggestions.length).toBeGreaterThan(0);
    }
  });

  it('10. Similar / duplicate company names are flagged for disambiguation', () => {
    const res = engine.search({
      ...baseFilters,
      query: 'Manthan Logistics Private Limited',
    });
    expect(res.duplicateNamesInResults.length).toBeGreaterThan(0);
    const exactDup = res.duplicateNamesInResults.find(
      (g) => g.name === 'Manthan Logistics Private Limited',
    );
    expect(exactDup?.count).toBe(5);
    const exactMatches = res.results.filter(
      (r) => r.company.name === 'Manthan Logistics Private Limited',
    );
    expect(new Set(exactMatches.map((r) => r.company.cin)).size).toBe(5);
  });

  it('11. State filter only returns companies from that state', () => {
    const res = engine.search({ ...baseFilters, state: 'Karnataka' });
    expect(res.results).toHaveLength(62);
    expect(res.results.every((r) => r.company.state === 'Karnataka')).toBe(true);
  });

  it('12. Status filter only returns companies with that status', () => {
    const res = engine.search({ ...baseFilters, status: 'Under Liquidation' });
    expect(res.results).toHaveLength(85);
    expect(res.results.every((r) => r.company.status === 'Under Liquidation')).toBe(true);
  });

  it('13. Combined query + state + status + entityType filters narrow accurately', () => {
    const res = engine.search({
      query: 'Bluepeak',
      state: 'Maharashtra',
      status: 'Active',
      entityType: 'PTC',
      sort: 'relevance',
    });
    expect(res.results.length).toBeGreaterThan(0);
    expect(
      res.results.every(
        (r) =>
          r.company.state === 'Maharashtra' &&
          r.company.status === 'Active' &&
          r.company.entityType === 'PTC',
      ),
    ).toBe(true);
  });

  it('14. Filter mismatch reports unfilteredMatchCount for recovery UX', () => {
    const res = engine.search({
      query: 'U91543WB1991PTC100411',
      state: 'Karnataka', // actual state is West Bengal
      status: '',
      entityType: 'ALL',
      sort: 'relevance',
    });
    expect(res.results).toHaveLength(0);
    expect(res.unfilteredMatchCount).toBe(1);
  });

  it('15. Clearing search and filters restores all 600 records', () => {
    const narrowed = engine.search({
      ...baseFilters,
      query: 'Bluepeak',
      state: 'Kerala',
    });
    expect(narrowed.results.length).toBeLessThan(600);

    const cleared = engine.search(baseFilters);
    expect(cleared.results).toHaveLength(600);
  });
});

describe('Ranking integrity', () => {
  it('ranks current exact name above former-name match for colliding names', () => {
    const res = engine.search({ ...baseFilters, query: 'Udayan Healthcare Limited' });
    expect(res.results[0].company.name).toBe('Udayan Healthcare Limited');
    expect(res.results[0].matchSource).toBe('name');
    const formerHit = res.results.find(
      (r) => r.company.oldName === 'Udayan Healthcare Limited',
    );
    expect(formerHit).toBeDefined();
    expect(formerHit?.matchSource).toBe('old_name');
    expect(formerHit?.oldNameCollidesWithCurrent).toBe(true);
    expect(res.results.indexOf(formerHit!)).toBeGreaterThan(0);
  });
});
