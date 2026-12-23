import Fuse from 'fuse.js';
import type {
  Company,
  FilterState,
  MatchSource,
  MatchTier,
  QueryAnalysis,
  SearchResponse,
  SearchResult,
  SortOption,
} from '../types/company';
import { getStatusOrder, STATE_CODE_MAP } from './formatters';

/** Maximum query length evaluated directly; longer inputs are safely truncated & flagged */
export const MAX_QUERY_LENGTH = 120;

const VALID_CIN_REGEX = /^[UL]\d{5}[A-Z]{2}\d{4}(PTC|PLC|OPC|GOI|NPL|SGC|FLC|GAP|ULL|ULT)\d{6}$/i;
const VALID_CLASS_CODES = new Set(['PTC', 'PLC', 'OPC', 'GOI', 'NPL', 'SGC', 'FLC', 'GAP', 'ULL', 'ULT']);

/** Generic Indian corporate suffix / filler tokens that shouldn't drive fuzzy relevance alone */
const GENERIC_TOKENS = new Set([
  'private',
  'limited',
  'pvt',
  'ltd',
  'india',
  'indian',
  'co',
  'company',
  'and',
  'the',
  'of',
]);

/**
 * Normalizes company names and user queries:
 * - Lowercase, trim
 * - Strip punctuation / parentheses (e.g. "(India)" -> "india")
 * - Canonicalize common Indian legal abbreviations ("pvt" -> "private", "ltd" -> "limited")
 * - Collapse repeated whitespace
 */
export function normalizeText(input: string): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[()[\]{}.,;:'"`/\\|&+_!@#$%^*?~<>=-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  return cleaned
    .split(' ')
    .map((token) => {
      if (token === 'pvt') return 'private';
      if (token === 'ltd' || token === 'lmtd') return 'limited';
      if (token === 'co') return 'company';
      return token;
    })
    .join(' ');
}

/**
 * Strips generic corporate legal suffixes to isolate the distinctive brand & sector words.
 * E.g. "Quillon Agro India Private Limited" -> "quillon agro"
 */
export function extractCoreText(normalized: string): string {
  const coreTokens = normalized
    .split(' ')
    .filter((t) => t.length > 0 && !GENERIC_TOKENS.has(t));
  return coreTokens.join(' ');
}

/** Strips whitespace and hyphens for CIN comparison */
export function normalizeCin(input: string): string {
  return input.trim().toUpperCase().replace(/[\s\-_]+/g, '');
}

/**
 * Heuristic check to detect CIN-like inputs (valid, partial, or malformed/invalid CINs)
 * so we can give sharp domain-specific feedback instead of vague "no results".
 */
function classifyQuery(raw: string): QueryAnalysis {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {
      raw,
      trimmed: '',
      normalized: '',
      effectiveQuery: '',
      kind: 'empty',
      wasTruncated: false,
      isGibberishCandidate: false,
    };
  }

  const wasTruncated = trimmed.length > MAX_QUERY_LENGTH;
  const effectiveQuery = wasTruncated ? trimmed.slice(0, MAX_QUERY_LENGTH) : trimmed;
  const compact = normalizeCin(effectiveQuery);
  const normalized = normalizeText(effectiveQuery);

  // Detect CIN-like shapes (no spaces, starts with U/L followed by digits, or long alphanumeric token mixing letters & digits)
  const looksLikeCinStart = /^[UL]\d{2,}/i.test(compact);
  const hasMixedCinPattern =
    compact.length >= 12 &&
    compact.length <= 25 &&
    /^[A-Z0-9]+$/.test(compact) &&
    /\d{3,}/.test(compact) &&
    /[A-Z]{2,}/.test(compact);

  if (!wasTruncated) {
    if (VALID_CIN_REGEX.test(compact)) {
      return {
        raw,
        trimmed,
        normalized,
        effectiveQuery,
        kind: 'cin_exact_shape',
        wasTruncated: false,
        isGibberishCandidate: false,
      };
    }

    if (
      looksLikeCinStart &&
      compact.length >= 6 &&
      compact.length < 21 &&
      /^[UL]\d{5}([A-Z]{0,2}(\d{0,4}([A-Z]{0,3}(\d{0,6})?)?)?)?$/i.test(compact)
    ) {
      const statePart = compact.slice(6, 8);
      const classPart = compact.slice(12, 15);
      const hasValidState = statePart.length < 2 || statePart in STATE_CODE_MAP;
      const hasValidClass =
        classPart.length < 3 || VALID_CLASS_CODES.has(classPart);

      if (hasValidState && hasValidClass) {
        return {
          raw,
          trimmed,
          normalized,
          effectiveQuery,
          kind: 'cin_partial',
          wasTruncated: false,
          isGibberishCandidate: false,
        };
      }
    }

    if (looksLikeCinStart || hasMixedCinPattern) {
      return {
        raw,
        trimmed,
        normalized,
        effectiveQuery,
        kind: 'cin_invalid',
        wasTruncated: false,
        isGibberishCandidate: false,
      };
    }
  }

  const isGibberishCandidate = looksLikeGibberish(normalized);

  return {
    raw,
    trimmed,
    normalized,
    effectiveQuery,
    kind: wasTruncated ? 'too_long' : 'text',
    wasTruncated,
    isGibberishCandidate,
  };
}

/** Light heuristic to flag random keyboard mash / numeric noise for clearer empty states */
function looksLikeGibberish(normalized: string): boolean {
  if (!normalized) return false;
  const compact = normalized.replace(/\s+/g, '');
  if (compact.length < 4) return false;
  // Pure digits (non-CIN)
  if (/^\d+$/.test(compact)) return true;
  // Repeated single character (e.g. "zzzzzz")
  if (/^(.)\1{3,}$/.test(compact)) return true;
  // Judge each word on its own: joining words creates false consonant runs, and
  // a single typo must not switch off typo tolerance.
  if (normalized.split(' ').some((t) => /[bcdfghjklmnpqrstvwxz]{6,}/.test(t) || (t.length >= 6 && !/[aeiouy]/.test(t)))) return true;
  return false;
}

/**
 * Optimal String Alignment (Damerau-Levenshtein) distance.
 * Treats adjacent character transpositions (e.g. "Blupeak" <-> "Bluepak") as distance 1.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost, // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1); // transposition
      }
    }
  }
  return dp[m][n];
}

function maxAllowedDistance(tokenLength: number): number {
  if (tokenLength <= 2) return 0;
  if (tokenLength <= 4) return 1;
  if (tokenLength <= 8) return 2;
  return Math.min(3, Math.floor(tokenLength * 0.3));
}

/** Soundex with common spelling variants folded before encoding. */
function phoneticKey(word: string): string {
  const folded = word.toLowerCase().replace(/ph/g, 'f').replace(/^(k|c)(?=[aeiou])/,'k').replace(/v/g, 'w');
  if (!/^[a-z]{4,}$/.test(folded)) return '';
  const codes: Record<string, string> = { b:'1', f:'1', p:'1', w:'1', c:'2', g:'2', j:'2', k:'2', q:'2', s:'2', x:'2', z:'2', d:'3', t:'3', l:'4', m:'5', n:'5', r:'6' };
  let result = folded[0];
  let previous = codes[folded[0]] ?? '';
  for (const char of folded.slice(1)) {
    const code = codes[char] ?? '';
    if (code && code !== previous) result += code;
    if (char !== 'h' && char !== 'w') previous = code;
  }
  return result.padEnd(4, '0').slice(0, 4);
}

function tokenSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  return 1 - damerauLevenshtein(a, b) / maxLen;
}

interface IndexedCompany {
  company: Company;
  cinNorm: string;
  nameNorm: string;
  nameCore: string;
  nameTokens: string[];
  oldNameNorm: string;
  oldNameCore: string;
  oldNameTokens: string[];
}

export interface SearchEngine {
  readonly companies: Company[];
  readonly states: string[];
  readonly stateCounts: Record<string, number>;
  readonly statusCounts: Record<string, number>;
  readonly entityTypeCounts: Record<string, number>;
  readonly duplicateCountsByName: Map<string, number>;
  readonly currentNameSet: Set<string>;
  search: (filters: FilterState) => SearchResponse;
  getSameNamePeers: (company: Company) => Company[];
  getPopularExamples: () => string[];
}

/**
 * Builds a reusable, high-precision client-side search index over the 600-company dataset.
 * Completely pure (zero DOM dependencies) for deterministic unit testing and fast re-use.
 */
export function createCompanySearchEngine(companies: Company[]): SearchEngine {
  const indexed: IndexedCompany[] = companies.map((company) => {
    const nameNorm = normalizeText(company.name);
    const oldNameNorm = company.oldName ? normalizeText(company.oldName) : '';
    return {
      company,
      cinNorm: normalizeCin(company.cin),
      nameNorm,
      nameCore: extractCoreText(nameNorm),
      nameTokens: nameNorm.split(' ').filter(Boolean),
      oldNameNorm,
      oldNameCore: oldNameNorm ? extractCoreText(oldNameNorm) : '',
      oldNameTokens: oldNameNorm ? oldNameNorm.split(' ').filter(Boolean) : [],
    };
  });

  // Lookup maps for O(1) exact CIN & disambiguation stats
  const byCin = new Map<string, IndexedCompany>();
  const duplicateCountsByName = new Map<string, number>();
  const peersByNormName = new Map<string, Company[]>();
  const currentNameSet = new Set<string>();
  const stateCounts: Record<string, number> = {};
  const statusCounts: Record<string, number> = {};
  const entityTypeCounts: Record<string, number> = { ALL: companies.length, PTC: 0, PLC: 0 };

  // Build distinctive vocabulary for "Did you mean?" suggestions
  const vocabFreq = new Map<string, number>();

  for (const item of indexed) {
    const { company, cinNorm, nameNorm, nameTokens, oldNameTokens } = item;
    byCin.set(cinNorm, item);
    currentNameSet.add(nameNorm);
    duplicateCountsByName.set(nameNorm, (duplicateCountsByName.get(nameNorm) ?? 0) + 1);

    const peers = peersByNormName.get(nameNorm);
    if (peers) peers.push(company);
    else peersByNormName.set(nameNorm, [company]);

    stateCounts[company.state] = (stateCounts[company.state] ?? 0) + 1;
    statusCounts[company.status] = (statusCounts[company.status] ?? 0) + 1;
    if (company.entityType === 'PTC') entityTypeCounts.PTC++;
    if (company.entityType === 'PLC') entityTypeCounts.PLC++;

    for (const t of [...nameTokens, ...oldNameTokens]) {
      if (t.length >= 4 && !GENERIC_TOKENS.has(t)) {
        vocabFreq.set(t, (vocabFreq.get(t) ?? 0) + 1);
      }
    }
  }

  const states = Object.keys(stateCounts).sort((a, b) => a.localeCompare(b));
  const vocabulary = Array.from(vocabFreq.keys());

  // Calibrated Fuse.js index for typo-tolerant fallback discovery
  const fuse = new Fuse(indexed, {
    includeScore: true,
    ignoreLocation: true,
    findAllMatches: false,
    minMatchCharLength: 3,
    threshold: 0.36,
    keys: [
      { name: 'nameCore', weight: 0.55 },
      { name: 'nameNorm', weight: 0.2 },
      { name: 'oldNameCore', weight: 0.2 },
      { name: 'oldNameNorm', weight: 0.05 },
    ],
  });

  function evaluateTokens(
    queryTokens: string[],
    targetNorm: string,
    targetTokens: string[],
  ): {
    kind: 'exact' | 'phrase' | 'tokens' | 'fuzzy' | 'none';
    quality: number;
    matchedTerms: string[];
  } {
    if (!targetNorm || queryTokens.length === 0) {
      return { kind: 'none', quality: 0, matchedTerms: [] };
    }

    const queryNorm = queryTokens.join(' ');
    if (targetNorm === queryNorm) {
      return { kind: 'exact', quality: 1, matchedTerms: queryTokens };
    }

    if (targetNorm.includes(queryNorm) && queryNorm.length >= 3) {
      const startsWith = targetNorm.startsWith(queryNorm) ? 0.12 : 0;
      const wordBoundary =
        startsWith > 0 || new RegExp(`\\b${escapeRegex(queryNorm)}`).test(targetNorm)
          ? 0.08
          : 0;
      return {
        kind: 'phrase',
        quality: Math.min(1, 0.78 + startsWith + wordBoundary),
        matchedTerms: queryTokens,
      };
    }

    // Check every query token: first exact/prefix, then bounded Damerau-Levenshtein
    let exactHits = 0;
    let prefixHits = 0;
    let fuzzyHits = 0;
    let simSum = 0;
    const matchedTerms: string[] = [];

    for (const qt of queryTokens) {
      const isGeneric = GENERIC_TOKENS.has(qt);
      if (targetTokens.includes(qt)) {
        exactHits++;
        simSum += 1;
        matchedTerms.push(qt);
        continue;
      }

      const prefixMatch = targetTokens.find((tt) => tt.startsWith(qt) && qt.length >= 1);
      if (prefixMatch) {
        prefixHits++;
        simSum += 0.92;
        matchedTerms.push(qt);
        continue;
      }

      // Only allow substring inside a longer word if query token is at least 4 chars
      if (qt.length >= 4) {
        const subMatch = targetTokens.find((tt) => tt.includes(qt));
        if (subMatch) {
          prefixHits++;
          simSum += 0.85;
          matchedTerms.push(qt);
          continue;
        }
      }

      // Never fuzzy-match generic filler words like "pvt" or "ltd"
      if (isGeneric || qt.length < 3) {
        return { kind: 'none', quality: 0, matchedTerms: [] };
      }

      // Bounded edit-distance fuzzy match against non-generic target tokens
      const allowed = maxAllowedDistance(qt.length);
      let bestDist = Infinity;
      let bestToken = '';
      for (const tt of targetTokens) {
        if (Math.abs(tt.length - qt.length) > allowed) continue;
        // Require matching first letter for very short tokens (<=4 chars) to avoid noisy hits
        if (qt.length <= 4 && tt[0] !== qt[0]) continue;
        const dist = damerauLevenshtein(qt, tt);
        if (dist <= allowed && dist < bestDist) {
          bestDist = dist;
          bestToken = tt;
        }
      }

      if (bestToken) {
        const sim = tokenSimilarity(qt, bestToken);
        if (sim >= 0.65) {
          fuzzyHits++;
          simSum += sim * 0.82;
          matchedTerms.push(bestToken);
          continue;
        }
      }

      // Also check prefix-fuzzy (e.g. "kaveri" -> "kaveriya", "vasundh" -> "vasundhra")
      if (qt.length >= 4) {
        const bestPrefixFuzzy = targetTokens.find((tt) => {
          if (tt.length < qt.length) return false;
          const slice = tt.slice(0, qt.length);
          return damerauLevenshtein(qt, slice) <= 1;
        });
        if (bestPrefixFuzzy) {
          fuzzyHits++;
          simSum += 0.72;
          matchedTerms.push(bestPrefixFuzzy);
          continue;
        }
      }

      const key = phoneticKey(qt);
      const phoneticMatch = key && targetTokens.find(tt =>
        !GENERIC_TOKENS.has(tt) && phoneticKey(tt) === key && Math.abs(tt.length - qt.length) <= 3
      );
      if (phoneticMatch) {
        fuzzyHits++;
        simSum += 0.66;
        matchedTerms.push(phoneticMatch);
        continue;
      }

      // At least one non-generic token failed to match anywhere in this target
      return { kind: 'none', quality: 0, matchedTerms: [] };
    }

    const avgSim = simSum / queryTokens.length;
    if (fuzzyHits === 0 && (exactHits + prefixHits === queryTokens.length)) {
      return {
        kind: 'tokens',
        quality: Math.min(0.95, 0.75 + avgSim * 0.2),
        matchedTerms,
      };
    }

    return {
      kind: 'fuzzy',
      quality: avgSim,
      matchedTerms,
    };
  }

  function buildSuggestions(analysis: QueryAnalysis): string[] {
    if (analysis.kind === 'empty') return [];
    if (analysis.wasTruncated) return ['Manthan Logistics', 'Bluepeak'];

    if (analysis.kind === 'cin_invalid') {
      const compact = normalizeCin(analysis.effectiveQuery);
      const stateHit = compact.slice(6, 8);
      const prefixMatches = indexed
        .filter((i) => i.cinNorm.startsWith(compact.slice(0, 6)))
        .slice(0, 2)
        .map((i) => i.company.cin);
      if (prefixMatches.length > 0) return prefixMatches;

      const byState = indexed
        .filter((i) => i.cinNorm.slice(6, 8) === stateHit)
        .slice(0, 2)
        .map((i) => i.company.cin);
      if (byState.length > 0) return byState;

      return ['U63241UP2023PTC100000', 'U91543WB1991PTC100411'];
    }

    const qTokens = analysis.normalized
      .split(' ')
      .filter((t) => t.length >= 3 && !GENERIC_TOKENS.has(t));

    if (qTokens.length === 0) {
      return ['Bluepeak', 'Manthan Logistics', 'U91543WB1991PTC100411'];
    }

    // Score vocabulary terms by Damerau-Levenshtein similarity
    const scored = new Map<string, number>();
    for (const qt of qTokens) {
      for (const word of vocabulary) {
        if (Math.abs(word.length - qt.length) > 3) continue;
        const sim = tokenSimilarity(qt, word);
        if (sim >= 0.48) {
          const prev = scored.get(word) ?? 0;
          if (sim > prev) scored.set(word, sim);
        }
      }
    }

    const ranked = Array.from(scored.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([w]) => w.charAt(0).toUpperCase() + w.slice(1));

    if (ranked.length > 0) return ranked;
    return ['Manthan Logistics', 'Everline Foods', 'Kaveriya Trading'];
  }

  function makeResult(
    item: IndexedCompany,
    score: number,
    tier: MatchTier,
    matchSource: MatchSource,
    highlightTokens: string[],
  ): SearchResult {
    const duplicateGroupSize = duplicateCountsByName.get(item.nameNorm) ?? 1;
    const oldNameCollidesWithCurrent = Boolean(
      item.oldNameNorm && currentNameSet.has(item.oldNameNorm),
    );
    return {
      company: item.company,
      score,
      tier,
      matchSource,
      highlightTokens: Array.from(new Set(highlightTokens.filter(Boolean))),
      duplicateGroupSize,
      oldNameCollidesWithCurrent,
    };
  }

  function applyFilters(results: SearchResult[], filters: FilterState): SearchResult[] {
    return results.filter((r) => {
      if (filters.state && r.company.state !== filters.state) return false;
      if (filters.status && r.company.status !== filters.status) return false;
      if (filters.entityType !== 'ALL' && r.company.entityType !== filters.entityType) {
        return false;
      }
      return true;
    });
  }

  function sortResults(
    results: SearchResult[],
    sort: SortOption,
    hasQuery: boolean,
  ): SearchResult[] {
    const copy = [...results];
    copy.sort((a, b) => {
      if (sort === 'name_asc') {
        return (
          a.company.name.localeCompare(b.company.name) ||
          a.company.state.localeCompare(b.company.state) ||
          a.company.cin.localeCompare(b.company.cin)
        );
      }
      if (sort === 'newest') {
        return (
          b.company.incorporated.localeCompare(a.company.incorporated) ||
          a.company.name.localeCompare(b.company.name)
        );
      }
      if (sort === 'oldest') {
        return (
          a.company.incorporated.localeCompare(b.company.incorporated) ||
          a.company.name.localeCompare(b.company.name)
        );
      }
      if (sort === 'capital_desc') {
        return (
          b.company.paidUpCapitalInr - a.company.paidUpCapitalInr ||
          a.company.name.localeCompare(b.company.name)
        );
      }

      // Default relevance sort
      if (hasQuery) {
        const scoreDiff = b.score - a.score;
        if (Math.abs(scoreDiff) > 0.001) return scoreDiff;
      } else {
        const statusDiff = getStatusOrder(a.company.status) - getStatusOrder(b.company.status);
        if (statusDiff !== 0) return statusDiff;
      }
      return (
        a.company.name.localeCompare(b.company.name) ||
        a.company.state.localeCompare(b.company.state) ||
        a.company.cin.localeCompare(b.company.cin)
      );
    });
    return copy;
  }

  function computeStats(results: SearchResult[]) {
    let viaCin = 0;
    let viaName = 0;
    let viaOldName = 0;
    let viaBoth = 0;
    let fuzzyCount = 0;
    const nameMap = new Map<string, number>();

    for (const r of results) {
      if (r.matchSource === 'cin') viaCin++;
      else if (r.matchSource === 'name') viaName++;
      else if (r.matchSource === 'old_name') viaOldName++;
      else if (r.matchSource === 'both') viaBoth++;

      if (r.tier === 'fuzzy_name' || r.tier === 'fuzzy_old_name' || r.tier === 'fuzzy_cin') fuzzyCount++;
      nameMap.set(r.company.name, (nameMap.get(r.company.name) ?? 0) + 1);
    }

    const duplicateNamesInResults = Array.from(nameMap.entries())
      .filter(([, count]) => count > 1)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));

    return {
      matchStats: { viaCin, viaName, viaOldName, viaBoth, fuzzyCount },
      duplicateNamesInResults,
    };
  }

  function runRankedSearch(analysis: QueryAnalysis): SearchResult[] {
    if (analysis.kind === 'empty') {
      return indexed.map((item) => makeResult(item, 0, 'browse', 'name', []));
    }

    const cinCompact = normalizeCin(analysis.effectiveQuery);

    // Tier 1: Exact CIN match (always highest priority)
    const exactCinHit = byCin.get(cinCompact);
    if (exactCinHit) {
      return [makeResult(exactCinHit, 1000, 'exact_cin', 'cin', [exactCinHit.company.cin])];
    }

    // Match partial numbers and small typing errors against actual identifiers.
    // Only consider number-shaped input so ordinary names stay in the name search.
    const numberLike = /^[A-Z0-9]+$/.test(cinCompact) &&
      (/^[UL]\d{2,}/.test(cinCompact) || (cinCompact.length >= 17 &&
        /\d{4,}/.test(cinCompact) && /[A-Z]/.test(cinCompact)));
    const llpinLike = /^[A-Z]{3}\d{1,5}$/.test(cinCompact) || /^[A-Z]{2,3}-\d/i.test(analysis.effectiveQuery);
    if (numberLike || llpinLike || analysis.kind === 'cin_exact_shape' || analysis.kind === 'cin_invalid') {
      const hits: SearchResult[] = [];
      for (const item of indexed) {
        if (cinCompact.length >= 2 && item.cinNorm.startsWith(cinCompact)) {
          hits.push(makeResult(item, 900 + cinCompact.length, 'prefix_cin', 'cin', [cinCompact]));
        } else if (llpinLike && /^[A-Z]{3}\d{4}$/.test(item.cinNorm) &&
          cinCompact.length >= 6 && damerauLevenshtein(cinCompact, item.cinNorm) <= 1) {
          hits.push(makeResult(item, 798, 'fuzzy_cin', 'cin', []));
        } else if (cinCompact.length >= 17 && cinCompact.length <= 24 &&
          Math.abs(item.cinNorm.length - cinCompact.length) <= 2) {
          const distance = damerauLevenshtein(cinCompact, item.cinNorm);
          if (distance <= 2) hits.push(makeResult(item, 800 - distance, 'fuzzy_cin', 'cin', []));
        }
      }
      return hits;
    }

    if (analysis.wasTruncated) return [];

    // Text queries: reject pure numeric strings that don't match CINs
    if (/^\d+$/.test(analysis.normalized)) {
      if (analysis.normalized.length >= 4) {
        return indexed
          .filter((item) => item.cinNorm.includes(analysis.normalized))
          .map((item) =>
            makeResult(item, 680, 'prefix_cin', 'cin', [analysis.normalized]),
          );
      }
      return [];
    }

    const queryTokens = analysis.normalized.split(' ').filter(Boolean);
    if (queryTokens.length === 0) return [];

    const nonGenericTokens = queryTokens.filter((t) => !GENERIC_TOKENS.has(t));

    // Guard against obvious random gibberish returning unrelated fuzzy results
    const allowFuzzy = !analysis.isGibberishCandidate && queryTokens.every((t) => t.length <= 28);

    const matchedByCin = new Map<string, SearchResult>();

    // Pass A: Exact, phrase, token, and strict bounded Damerau-Levenshtein scoring across all 600 items
    for (const item of indexed) {
      const nameEval = evaluateTokens(queryTokens, item.nameNorm, item.nameTokens);
      const oldEval = item.oldNameNorm
        ? evaluateTokens(queryTokens, item.oldNameNorm, item.oldNameTokens)
        : { kind: 'none' as const, quality: 0, matchedTerms: [] };

      if (nameEval.kind === 'none' && oldEval.kind === 'none') continue;
      if (
        !allowFuzzy &&
        (nameEval.kind === 'fuzzy' || nameEval.kind === 'none') &&
        (oldEval.kind === 'fuzzy' || oldEval.kind === 'none')
      ) {
        continue;
      }

      const nameMatched =
        nameEval.kind !== 'none' && (allowFuzzy || nameEval.kind !== 'fuzzy');
      const oldMatched =
        oldEval.kind !== 'none' && (allowFuzzy || oldEval.kind !== 'fuzzy');

      if (!nameMatched && !oldMatched) continue;

      const scoreFor = (
        kind: 'exact' | 'phrase' | 'tokens' | 'fuzzy',
        quality: number,
        isCurrent: boolean,
      ): { score: number; tier: MatchTier } => {
        if (kind === 'exact') {
          return isCurrent
            ? { score: 860, tier: 'exact_name' }
            : { score: 780, tier: 'exact_old_name' };
        }
        if (kind === 'phrase') {
          return isCurrent
            ? { score: 700 + quality * 60, tier: 'phrase_name' }
            : { score: 620 + quality * 55, tier: 'phrase_old_name' };
        }
        if (kind === 'tokens') {
          return isCurrent
            ? { score: 600 + quality * 55, tier: 'tokens_name' }
            : { score: 520 + quality * 50, tier: 'tokens_old_name' };
        }
        return isCurrent
          ? { score: 340 + quality * 140, tier: 'fuzzy_name' }
          : { score: 260 + quality * 130, tier: 'fuzzy_old_name' };
      };

      const nameRank = nameMatched
        ? scoreFor(nameEval.kind as 'exact' | 'phrase' | 'tokens' | 'fuzzy', nameEval.quality, true)
        : null;
      const oldRank = oldMatched
        ? scoreFor(oldEval.kind as 'exact' | 'phrase' | 'tokens' | 'fuzzy', oldEval.quality, false)
        : null;

      let bestScore: number;
      let bestTier: MatchTier;
      let source: MatchSource;
      const highlights: string[] = [];

      if (nameRank && oldRank) {
        source = 'both';
        highlights.push(...nameEval.matchedTerms, ...oldEval.matchedTerms);
        if (nameRank.score >= oldRank.score) {
          bestScore = nameRank.score + 12; // subtle bonus for matching both
          bestTier = nameRank.tier;
        } else {
          bestScore = oldRank.score + 12;
          bestTier = oldRank.tier;
        }
      } else if (nameRank) {
        source = 'name';
        bestScore = nameRank.score;
        bestTier = nameRank.tier;
        highlights.push(...nameEval.matchedTerms);
      } else {
        source = 'old_name';
        bestScore = oldRank!.score;
        bestTier = oldRank!.tier;
        highlights.push(...oldEval.matchedTerms);
      }

      // Active companies get a tiny tie-breaker nudge when scores are otherwise identical
      const statusTieBreaker = item.company.status === 'Active' ? 0.5 : 0;

      // Also check if CIN contains the query fragment (e.g. searching "PTC" or "MH2019")
      matchedByCin.set(
        item.cinNorm,
        makeResult(item, bestScore + statusTieBreaker, bestTier, source, highlights),
      );
    }

    // Run-together or wrongly split words ("QuillonAgro", "Blue peak")
    const joined = queryTokens.join('');
    if (matchedByCin.size === 0 && joined.length >= 6) {
      for (const item of indexed) {
        const inName = item.nameNorm.replace(/ /g, '').includes(joined);
        if (!inName && !item.oldNameNorm.replace(/ /g, '').includes(joined)) continue;
        matchedByCin.set(item.cinNorm, makeResult(item, inName ? 650 : 560,
          inName ? 'phrase_name' : 'phrase_old_name', inName ? 'name' : 'old_name', []));
      }
    }

    // Pass B: Fuse.js fuzzy fallback ONLY if Pass A returned nothing and query isn't gibberish
    // Prevents noisy fuzzy tail results when exact/good matches already exist!
    if (matchedByCin.size === 0 && allowFuzzy && analysis.normalized.length >= 4 && nonGenericTokens.length > 0) {
      const fuseHits = fuse.search(nonGenericTokens.join(' '), { limit: 25 });
      for (const hit of fuseHits) {
        const fuseScore = hit.score ?? 1;
        // Strict cutoff so unrelated queries return 0 results
        if (fuseScore > 0.31) continue;

        const item = hit.item;
        const qJoined = nonGenericTokens.join(' ');
        const nameCoreSim = item.nameCore
          ? Math.max(
              ...item.nameCore.split(' ').map((w) => tokenSimilarity(qJoined, w)),
              tokenSimilarity(qJoined, item.nameCore),
            )
          : 0;
        const oldCoreSim = item.oldNameCore
          ? Math.max(
              ...item.oldNameCore.split(' ').map((w) => tokenSimilarity(qJoined, w)),
              tokenSimilarity(qJoined, item.oldNameCore),
            )
          : 0;

        if (Math.max(nameCoreSim, oldCoreSim) < 0.62) continue;

        const isName = nameCoreSim >= oldCoreSim;
        const sim = Math.max(nameCoreSim, oldCoreSim);
        const matchTokens = (isName ? item.nameCore : item.oldNameCore)
          .split(' ')
          .filter((w) => tokenSimilarity(qJoined, w) >= 0.62);

        matchedByCin.set(
          item.cinNorm,
          makeResult(
            item,
            200 + sim * 120,
            isName ? 'fuzzy_name' : 'fuzzy_old_name',
            isName ? 'name' : 'old_name',
            matchTokens,
          ),
        );
      }
    }

    return Array.from(matchedByCin.values());
  }

  return {
    companies,
    states,
    stateCounts,
    statusCounts,
    entityTypeCounts,
    duplicateCountsByName,
    currentNameSet,
    getSameNamePeers(company: Company): Company[] {
      const norm = normalizeText(company.name);
      return (peersByNormName.get(norm) ?? []).filter((c) => c.cin !== company.cin);
    },
    getPopularExamples() {
      return [
        'Manthan Logistics',
        'Harbourly Electricals',
        'U91543WB1991PTC100411',
        'Blupeak',
        'Girnar Infra India',
      ];
    },
    search(filters: FilterState): SearchResponse {
      const start = performance.now();
      const analysis = classifyQuery(filters.query);
      const hasQuery = analysis.kind !== 'empty';

      const allMatches = runRankedSearch(analysis);
      const facets: SearchResponse['facets'] = {
        states: {}, statuses: {}, entities: {}, allStates: 0, allStatuses: 0, allEntities: 0,
      };
      for (const { company } of allMatches) {
        const stateMatches = !filters.state || company.state === filters.state;
        const statusMatches = !filters.status || company.status === filters.status;
        const entityMatches = filters.entityType === 'ALL' || company.entityType === filters.entityType;
        if (statusMatches && entityMatches) {
          facets.states[company.state] = (facets.states[company.state] ?? 0) + 1;
          facets.allStates++;
        }
        if (stateMatches && entityMatches) {
          facets.statuses[company.status] = (facets.statuses[company.status] ?? 0) + 1;
          facets.allStatuses++;
        }
        if (stateMatches && statusMatches) {
          facets.entities[company.entityType] = (facets.entities[company.entityType] ?? 0) + 1;
          facets.allEntities++;
        }
      }
      const filtered = applyFilters(allMatches, filters);
      const sorted = sortResults(filtered, filters.sort, hasQuery);
      const { matchStats, duplicateNamesInResults } = computeStats(sorted);
      const suggestions = sorted.length === 0 ? buildSuggestions(analysis) : [];

      return {
        results: sorted,
        queryAnalysis: analysis,
        unfilteredMatchCount: allMatches.length,
        suggestions,
        matchStats,
        facets,
        duplicateNamesInResults,
        tookMs: Math.round((performance.now() - start) * 100) / 100,
      };
    },
  };
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
