import type { CinBreakdown, CompanyStatus, EntityTypeCode } from '../types/company';

const INDIAN_DATE_FMT = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

const INDIAN_INR_EXACT_FMT = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return isoDate;
  }
  const [y, m, d] = parts;
  return INDIAN_DATE_FMT.format(new Date(Date.UTC(y, m - 1, d)));
}

export function getCompanyAgeYears(isoDate: string, referenceDate = new Date()): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return 0;

  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() + 1 !== month ||
    date.getUTCDate() !== day
  ) {
    return 0;
  }

  const currentMonth = referenceDate.getMonth() + 1;
  const anniversaryHasPassed =
    currentMonth > month ||
    (currentMonth === month && referenceDate.getDate() >= day);
  const completedYears = referenceDate.getFullYear() - year - (anniversaryHasPassed ? 0 : 1);
  return Math.max(0, completedYears);
}

/**
 * Formats paid-up capital in Indian Crore / Lakh shorthand.
 * Example: 14200000 -> "₹1.42 Cr", 600000 -> "₹6.00 L"
 */
export function formatCapitalCompact(amountInr: number): string {
  if (!Number.isFinite(amountInr)) return '—';
  if (amountInr >= 10_000_000) {
    return `₹${(amountInr / 10_000_000).toFixed(2)} Cr`;
  }
  if (amountInr >= 100_000) {
    return `₹${(amountInr / 100_000).toFixed(2)} L`;
  }
  return INDIAN_INR_EXACT_FMT.format(amountInr);
}

export function formatCapitalExact(amountInr: number): string {
  if (!Number.isFinite(amountInr)) return '—';
  return INDIAN_INR_EXACT_FMT.format(amountInr);
}

export function getEntityTypeLabel(code: EntityTypeCode): string {
  if (code === 'PTC') return 'Private Limited';
  if (code === 'PLC') return 'Public Limited';
  return 'Other Entity';
}

export function getEntityTypeShort(code: EntityTypeCode): string {
  if (code === 'PTC') return 'Pvt Ltd (PTC)';
  if (code === 'PLC') return 'Public Ltd (PLC)';
  return 'Other';
}

export const STATE_CODE_MAP: Record<string, string> = {
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  CH: 'Chandigarh',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HR: 'Haryana',
  HP: 'Himachal Pradesh',
  JH: 'Jharkhand',
  JK: 'Jammu & Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  MH: 'Maharashtra',
  MP: 'Madhya Pradesh',
  OD: 'Odisha',
  PB: 'Punjab',
  RJ: 'Rajasthan',
  TG: 'Telangana',
  TN: 'Tamil Nadu',
  UP: 'Uttar Pradesh',
  UK: 'Uttarakhand',
  WB: 'West Bengal',
};

const CIN_REGEX = /^([UL])(\d{5})([A-Z]{2})(\d{4})([A-Z]{3})(\d{6})$/i;

/**
 * Decodes the standard 21-character MCA Corporate Identification Number (CIN).
 * Strictly derived from the CIN characters — zero fabricated data.
 */
export function decodeCin(rawCin: string): CinBreakdown {
  const cin = rawCin.trim().toUpperCase();
  const match = CIN_REGEX.exec(cin);

  if (!match) {
    return {
      raw: cin,
      isValidFormat: false,
      listingStatus: 'Unknown',
      listingCode: '—',
      industryCode: '—',
      stateCode: '—',
      incorporationYear: '—',
      companyClassCode: '—',
      companyClassLabel: '—',
      registrationNumber: '—',
    };
  }

  const [, listingCode, industryCode, stateCode, year, classCode, regNo] = match;

  const classLabels: Record<string, string> = {
    PTC: 'Private Company (PTC)',
    PLC: 'Public Company (PLC)',
    OPC: 'One Person Company (OPC)',
    GOI: 'Government of India Company',
    SGC: 'State Government Company',
    NPL: 'Not-for-Profit (Section 8)',
  };

  return {
    raw: cin,
    isValidFormat: true,
    listingCode,
    listingStatus: listingCode === 'L' ? 'Listed on Stock Exchange' : 'Unlisted Company',
    industryCode,
    stateCode,
    incorporationYear: year,
    companyClassCode: classCode,
    companyClassLabel: classLabels[classCode] ?? classCode,
    registrationNumber: regNo,
  };
}

export function getStatusOrder(status: CompanyStatus): number {
  switch (status) {
    case 'Active':
      return 0;
    case 'Amalgamated':
      return 1;
    case 'Under Liquidation':
      return 2;
    case 'Strike Off':
      return 3;
  }
}

/** Extracts concise state abbreviation for disambiguation pills */
export function getStateAbbreviation(cin: string, fallbackState: string): string {
  const match = CIN_REGEX.exec(cin.trim().toUpperCase());
  if (match) return match[3];
  return fallbackState.slice(0, 2).toUpperCase();
}

export function getIdentifierLabel(identifier: string): 'CIN' | 'LLPIN' {
  return /^[A-Z]{3}-?\d{4}$/i.test(identifier) ? 'LLPIN' : 'CIN';
}
