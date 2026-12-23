import { memo, useMemo } from 'react';

interface HighlightTextProps {
  text: string;
  tokens: string[];
  variant?: 'primary' | 'old';
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlights matched search tokens using React nodes (no dangerouslySetInnerHTML).
 * Also maps canonicalized tokens back to common Indian abbreviations ("private" -> "pvt", "limited" -> "ltd").
 */
export const HighlightText = memo(function HighlightText({
  text,
  tokens,
  variant = 'primary',
}: HighlightTextProps) {
  const parts = useMemo(() => {
    if (!tokens.length || !text) return [{ value: text, matched: false }];

    const expanded = new Set<string>();
    for (const raw of tokens) {
      const t = raw.trim();
      if (!t || t.length < 2) continue;
      expanded.add(t);
      if (t.toLowerCase() === 'private') expanded.add('pvt');
      if (t.toLowerCase() === 'limited') expanded.add('ltd');
      if (t.toLowerCase() === 'pvt') expanded.add('private');
      if (t.toLowerCase() === 'ltd') expanded.add('limited');
    }

    const sorted = Array.from(expanded).sort((a, b) => b.length - a.length);
    if (sorted.length === 0) return [{ value: text, matched: false }];

    const pattern = new RegExp(`(${sorted.map(escapeRegex).join('|')})`, 'gi');
    const segments: { value: string; matched: boolean }[] = [];
    let lastIndex = 0;

    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      const value = match[0];
      if (start > lastIndex) {
        segments.push({ value: text.slice(lastIndex, start), matched: false });
      }
      segments.push({ value, matched: true });
      lastIndex = start + value.length;
    }

    if (lastIndex < text.length) {
      segments.push({ value: text.slice(lastIndex), matched: false });
    }

    return segments.length > 0 ? segments : [{ value: text, matched: false }];
  }, [text, tokens]);

  const markClass = variant === 'old' ? 'search-mark-old' : 'search-mark';

  return (
    <>
      {parts.map((part, idx) =>
        part.matched ? (
          <mark key={idx} className={markClass}>
            {part.value}
          </mark>
        ) : (
          <span key={idx}>{part.value}</span>
        ),
      )}
    </>
  );
});
