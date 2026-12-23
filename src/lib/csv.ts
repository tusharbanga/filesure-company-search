import type { Company, CompanyStatus, EntityTypeCode } from '../types/company';

const EXPECTED_HEADERS = [
  'company_number',
  'name',
  'old_name',
  'state',
  'incorporated',
  'status',
  'paid_up_capital_inr',
] as const;

const VALID_STATUSES = new Set<CompanyStatus>([
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
]);

/** Parse quoted fields, including embedded newlines and escaped quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else { quoted = false; closed = true; }
      } else field += ch;
    } else if (ch === ',') {
      row.push(field); field = ''; closed = false;
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = ''; closed = false;
    } else if (ch === '"' && field === '' && !closed) {
      quoted = true;
    } else {
      if (closed || ch === '"') throw new Error('Malformed CSV quoting.');
      field += ch;
    }
  }
  if (quoted) throw new Error('Unclosed quoted CSV field.');
  if (row.length || field || closed) { row.push(field); rows.push(row); }
  return rows;
}

export function serializeCompanies(companies: readonly Company[]): string {
  const escape = (value: string | number | null) => {
    let cell = String(value ?? '');
    // Prevent spreadsheet applications from interpreting text as formulas.
    if (/^[\s]*[=+@-]/.test(cell)) cell = "'" + cell;
    return /[",\r\n]/.test(cell) ? '"' + cell.replace(/"/g, '""') + '"' : cell;
  };
  const rows: (string | number | null)[][] = [
    [...EXPECTED_HEADERS],
    ...companies.map(c => [c.cin, c.name, c.oldName, c.state, c.incorporated, c.status, c.paidUpCapitalInr]),
  ];
  return rows.map(row => row.map(escape).join(',')).join('\r\n') + '\r\n';
}

export function downloadCompanies(companies: readonly Company[], filename: string): void {
  const url = URL.createObjectURL(new Blob([serializeCompanies(companies)], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export interface ParsedDatasetResult {
  companies: Company[];
  skippedRows: number;
}

/**
 * Parses and validates the official FileSure companies CSV string into typed Company objects.
 * Throws a descriptive error if the CSV header is missing or malformed.
 */
export function parseCompaniesCsv(csvText: string): ParsedDatasetResult {
  const cleaned = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    throw new Error('The company dataset CSV is empty.');
  }

  const lines = parseCsv(cleaned);
  if (lines.length < 2) {
    throw new Error('The company dataset CSV contains no data rows.');
  }

  const headers = lines[0].map((h) => h.trim().toLowerCase());
  const missingHeaders = EXPECTED_HEADERS.filter((h) => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(
      `Dataset schema mismatch. Missing required columns: ${missingHeaders.join(', ')}.`,
    );
  }

  const idx = {
    cin: headers.indexOf('company_number'),
    name: headers.indexOf('name'),
    oldName: headers.indexOf('old_name'),
    state: headers.indexOf('state'),
    incorporated: headers.indexOf('incorporated'),
    status: headers.indexOf('status'),
    capital: headers.indexOf('paid_up_capital_inr'),
  };

  const companies: Company[] = [];
  let skippedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i];
    if (cols.every(cell => !cell.trim())) continue;
    const cin = (cols[idx.cin] ?? '').trim().toUpperCase();
    const name = (cols[idx.name] ?? '').trim();
    const oldNameRaw = (cols[idx.oldName] ?? '').trim();
    const state = (cols[idx.state] ?? '').trim();
    const incorporated = (cols[idx.incorporated] ?? '').trim();
    const rawStatus = (cols[idx.status] ?? '').trim() as CompanyStatus;
    const capitalText = (cols[idx.capital] ?? '').trim();
    const paidUpCapitalInr = Number(capitalText);

    if (!(/^[UL]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(cin) || /^[A-Z]{3}-?\d{4}$/.test(cin)) || !name || !state || !VALID_STATUSES.has(rawStatus) || !isValidDate(incorporated) || !/^\d+(?:\.\d+)?$/.test(capitalText) || !Number.isFinite(paidUpCapitalInr) || paidUpCapitalInr < 0 || companies.some(c => c.cin === cin)) {
      skippedRows++;
      continue;
    }

    const typeSlice = cin.slice(12, 15);
    const entityType: EntityTypeCode =
      typeSlice === 'PTC' ? 'PTC' : typeSlice === 'PLC' ? 'PLC' : 'OTHER';

    const incorporatedYear = Number(incorporated.slice(0, 4));
    const status: CompanyStatus = VALID_STATUSES.has(rawStatus)
      ? rawStatus
      : 'Active';

    companies.push({
      cin,
      name,
      oldName: oldNameRaw.length > 0 ? oldNameRaw : null,
      state,
      incorporated,
      incorporatedYear: Number.isFinite(incorporatedYear) ? incorporatedYear : 0,
      status,
      paidUpCapitalInr: Number.isFinite(paidUpCapitalInr) ? paidUpCapitalInr : 0,
      entityType,
    });
  }

  if (companies.length === 0) {
    throw new Error('No valid company records could be parsed from the CSV.');
  }

  return { companies, skippedRows };
}

export async function fetchCompaniesCsv(
  url = `${import.meta.env.BASE_URL}data/companies.csv`,
  signal?: AbortSignal,
): Promise<ParsedDatasetResult> {
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(
      `Failed to load company registry dataset (HTTP ${response.status}).`,
    );
  }
  const text = await response.text();
  return parseCompaniesCsv(text);
}
