export type CompanyStatus =
  | 'Active'
  | 'Amalgamated'
  | 'Strike Off'
  | 'Under Liquidation';

export type EntityTypeCode = 'PTC' | 'PLC' | 'OTHER';

export interface Company {
  /** Corporate Identification Number (CIN) or LLP Identification Number (LLPIN). */
  cin: string;
  /** Registered legal name */
  name: string;
  /** Previous registered name, if renamed; null when absent */
  oldName: string | null;
  /** Registered Indian state/UT */
  state: string;
  /** ISO incorporation date (YYYY-MM-DD) */
  incorporated: string;
  /** Incorporation year extracted from date */
  incorporatedYear: number;
  /** Current MCA status */
  status: CompanyStatus;
  /** Paid-up capital in INR */
  paidUpCapitalInr: number;
  /** Entity classification derived deterministically from CIN */
  entityType: EntityTypeCode;
}

export type MatchSource = 'cin' | 'name' | 'old_name' | 'both';

export type MatchTier =
  | 'exact_cin'
  | 'prefix_cin'
  | 'fuzzy_cin'
  | 'exact_name'
  | 'exact_old_name'
  | 'phrase_name'
  | 'phrase_old_name'
  | 'tokens_name'
  | 'tokens_old_name'
  | 'fuzzy_name'
  | 'fuzzy_old_name'
  | 'browse';

export interface HighlightRange {
  start: number;
  end: number;
}

export interface SearchResult {
  company: Company;
  score: number;
  tier: MatchTier;
  matchSource: MatchSource;
  /** Exact substrings/tokens to highlight in the rendered fields */
  highlightTokens: string[];
  /** Number of companies in the full dataset sharing this exact normalized name */
  duplicateGroupSize: number;
  /** True when the matched former name also exists as another company's current name */
  oldNameCollidesWithCurrent: boolean;
}

export type SortOption =
  | 'relevance'
  | 'name_asc'
  | 'newest'
  | 'oldest'
  | 'capital_desc';

export type EntityFilter = 'ALL' | 'PTC' | 'PLC';

export interface FilterState {
  query: string;
  state: string; // '' means all states
  status: CompanyStatus | ''; // '' means all statuses
  entityType: EntityFilter;
  sort: SortOption;
}

export type QueryKind =
  | 'empty'
  | 'cin_exact_shape'
  | 'cin_partial'
  | 'cin_invalid'
  | 'too_long'
  | 'text';

export interface QueryAnalysis {
  raw: string;
  trimmed: string;
  normalized: string;
  effectiveQuery: string;
  kind: QueryKind;
  wasTruncated: boolean;
  isGibberishCandidate: boolean;
}

export interface SearchResponse {
  results: SearchResult[];
  queryAnalysis: QueryAnalysis;
  /** Matches ignoring active state/status/entityType filters (for empty-state recovery) */
  unfilteredMatchCount: number;
  /** Suggested queries when results are empty or weak */
  suggestions: string[];
  /** Counts for each facet, respecting the query and all other facets. */
  facets: {
    states: Record<string, number>;
    statuses: Record<string, number>;
    entities: Record<string, number>;
    allStates: number;
    allStatuses: number;
    allEntities: number;
  };
  /** Breakdown counts for summary line */
  matchStats: {
    viaCin: number;
    viaName: number;
    viaOldName: number;
    viaBoth: number;
    fuzzyCount: number;
  };
  /** Groups where multiple results share the exact same name */
  duplicateNamesInResults: {
    name: string;
    count: number;
  }[];
  /** Execution duration in milliseconds */
  tookMs: number;
}

export interface CinBreakdown {
  raw: string;
  isValidFormat: boolean;
  listingStatus: string;
  listingCode: string;
  industryCode: string;
  stateCode: string;
  incorporationYear: string;
  companyClassCode: string;
  companyClassLabel: string;
  registrationNumber: string;
}
