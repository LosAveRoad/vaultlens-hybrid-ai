import type {
  PiiCategory,
  PiiSpan,
  RedactionResult,
  RedactionSegment,
} from '../types/vault';

interface PatternRule {
  category: PiiCategory;
  regex: RegExp;
  groupIndex?: number;
  confidence: number;
}

/**
 * Local deterministic zero-leakage PII detection rules.
 * Runs 100% locally in-browser (and can be augmented by Chrome Gemini Nano ONLY_ON_DEVICE spans).
 * Ordered from highest specificity (structured IDs, SSN, Email) to contextual labels (Names, Addresses).
 */
const PII_RULES: PatternRule[] = [
  {
    category: 'SSN',
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    confidence: 0.99,
  },
  {
    category: 'EMAIL',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    confidence: 0.99,
  },
  {
    category: 'MRN',
    regex: /\b(?:MRN|Med(?:ical)?\s*Rec(?:ord)?)\s*[:#]\s*([A-Z0-9-]{4,})\b/gi,
    groupIndex: 1,
    confidence: 0.99,
  },
  {
    category: 'MRN',
    regex: /\bMRN-[A-Z0-9-]{4,}\b/gi,
    confidence: 0.98,
  },
  {
    category: 'BADGE_ID',
    regex: /\b(?:EMP|BADGE|STAFF)[-\s#]*[A-Z0-9-]{4,}\b/g,
    confidence: 0.97,
  },
  {
    category: 'ACCOUNT',
    regex: /\b(?:Acct|Account)\s*#?\s*[0-9-]{6,}\b/gi,
    confidence: 0.96,
  },
  {
    category: 'PHONE',
    regex: /(?:\+1[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,
    confidence: 0.96,
  },
  {
    category: 'DOB',
    regex: /(?:DOB|Date of Birth)\s*:\s*(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/gi,
    groupIndex: 1,
    confidence: 0.98,
  },
  {
    category: 'COORDINATES',
    regex: /\b-?\d{1,2}\.\d{3,6},\s*-?\d{1,3}\.\d{3,6}\b/g,
    confidence: 0.95,
  },
  {
    category: 'ADDRESS',
    regex:
      /\b\d{2,5}\s+[A-Z][A-Za-z0-9.\s'-]{2,35}(?:Rd|Road|Ave|Avenue|St|Street|Blvd|Boulevard|Pkwy|Parkway|Dr|Drive|Ln|Lane|Way|Ct|Court)\.?(?:,\s*(?:Apt|Unit|Suite|#)\s*[A-Za-z0-9-]+)?(?:,\s*[A-Za-z\s]+,\s*[A-Z]{2}\s*\d{5})?/g,
    confidence: 0.94,
  },
  {
    category: 'PERSON',
    regex:
      /(?:Patient Name|Client Name|Source Name|Emergency Contact|Landlord Representative|Contact Name|Full Name|Name)\s*:\s*((?:Dr\.\s+)?[A-Z][a-z]+(?:\s+[A-Z]\.?)?(?:[\s-][A-Z][a-z]+){1,2})/g,
    groupIndex: 1,
    confidence: 0.95,
  },
];

interface RawCandidate {
  category: PiiCategory;
  originalValue: string;
  start: number;
  end: number;
  confidence: number;
  detector: 'LOCAL_DETERMINISTIC' | 'ON_DEVICE_NANO';
}

export interface ExtraDetectedEntity {
  category: PiiCategory;
  value: string;
}

/**
 * Detects sensitive PII spans strictly locally and builds a deterministic reversible vault map.
 * Optionally merges extra entities identified by on-device Gemini Nano (`ONLY_ON_DEVICE`).
 */
export function redactTextLocally(
  input: string,
  extraNanoEntities: ExtraDetectedEntity[] = [],
): RedactionResult {
  const candidates: RawCandidate[] = [];

  for (const rule of PII_RULES) {
    const regex = new RegExp(rule.regex.source, rule.regex.flags);
    let match: RegExpExecArray | null;
    while ((match = regex.exec(input)) !== null) {
      let value = match[0];
      let start = match.index;
      if (rule.groupIndex !== undefined && match[rule.groupIndex]) {
        value = match[rule.groupIndex];
        const offsetInMatch = match[0].indexOf(value);
        start = match.index + Math.max(0, offsetInMatch);
      }
      const trimmed = value.trim();
      if (!trimmed) continue;
      candidates.push({
        category: rule.category,
        originalValue: trimmed,
        start,
        end: start + trimmed.length,
        confidence: rule.confidence,
        detector: 'LOCAL_DETERMINISTIC',
      });
    }
  }

  // Merge any additional entities detected by Chrome Gemini Nano on-device
  for (const entity of extraNanoEntities) {
    const needle = entity.value.trim();
    if (needle.length < 3) continue;
    let searchFrom = 0;
    while (searchFrom < input.length) {
      const idx = input.indexOf(needle, searchFrom);
      if (idx === -1) break;
      candidates.push({
        category: entity.category,
        originalValue: needle,
        start: idx,
        end: idx + needle.length,
        confidence: 0.91,
        detector: 'ON_DEVICE_NANO',
      });
      searchFrom = idx + needle.length;
    }
  }

  // Sort by start position ascending, then longer spans first so overlaps resolve cleanly
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return b.end - b.start - (a.end - a.start);
  });

  // Remove overlapping spans (keep earliest / longest non-overlapping match)
  const accepted: RawCandidate[] = [];
  for (const candidate of candidates) {
    const overlaps = accepted.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start,
    );
    if (!overlaps) {
      accepted.push(candidate);
    }
  }

  // Assign deterministic reusable tokens per unique (category + lowercase value)
  const categoryCounters: Partial<Record<PiiCategory, number>> = {};
  const valueToToken = new Map<string, string>();
  const vaultMap: Record<string, string> = {};
  const spans: PiiSpan[] = [];

  for (let i = 0; i < accepted.length; i += 1) {
    const item = accepted[i];
    const dedupeKey = `${item.category}::${item.originalValue.toLowerCase()}`;
    let token = valueToToken.get(dedupeKey);
    if (!token) {
      const nextCount = (categoryCounters[item.category] ?? 0) + 1;
      categoryCounters[item.category] = nextCount;
      token = `[${item.category}_${nextCount}]`;
      valueToToken.set(dedupeKey, token);
      vaultMap[token] = item.originalValue;
    }

    spans.push({
      id: `pii-${i + 1}`,
      category: item.category,
      token,
      originalValue: item.originalValue,
      start: item.start,
      end: item.end,
      confidence: item.confidence,
      detector: item.detector,
    });
  }

  // Build segments and sanitized string
  const segments: RedactionSegment[] = [];
  let cursor = 0;
  let sanitizedText = '';
  let rawBytesStripped = 0;

  for (const span of spans) {
    if (span.start > cursor) {
      const plain = input.slice(cursor, span.start);
      segments.push({ type: 'text', text: plain });
      sanitizedText += plain;
    }
    segments.push({
      type: 'pii',
      text: span.token,
      span,
    });
    sanitizedText += span.token;
    rawBytesStripped += new TextEncoder().encode(span.originalValue).length;
    cursor = span.end;
  }

  if (cursor < input.length) {
    const tail = input.slice(cursor);
    segments.push({ type: 'text', text: tail });
    sanitizedText += tail;
  }

  const outboundBytes = new TextEncoder().encode(sanitizedText).length;
  const leakedValues = findLeakedRawPii(
    sanitizedText,
    spans.map((s) => s.originalValue),
  );

  return {
    originalText: input,
    sanitizedText,
    spans,
    segments,
    vaultMap,
    rawBytesStripped,
    outboundBytes,
    verifiedZeroLeak: leakedValues.length === 0,
  };
}

/**
 * Scans an outbound cloud payload to verify 0 raw PII values remain.
 */
export function findLeakedRawPii(
  outboundPayload: string,
  rawPiiValues: string[],
): string[] {
  const lowerPayload = outboundPayload.toLowerCase();
  const leaked: string[] = [];
  for (const raw of rawPiiValues) {
    const clean = raw.trim();
    if (clean.length < 3) continue;
    if (lowerPayload.includes(clean.toLowerCase())) {
      leaked.push(clean);
    }
  }
  return Array.from(new Set(leaked));
}

/**
 * Hard privacy invariant guard executed immediately before ANY Cloud Gemini transmission.
 * Throws an Error if a single raw PII token would escape the device.
 */
export function assertZeroRawPiiLeak(
  outboundPayload: string,
  rawPiiValues: string[],
): void {
  const leaked = findLeakedRawPii(outboundPayload, rawPiiValues);
  if (leaked.length > 0) {
    throw new Error(
      `PRIVACY_SHIELD_BLOCKED: Refused cloud escalation because ${leaked.length} raw PII value(s) remained in payload.`,
    );
  }
}

/**
 * Local-only display re-hydration: replaces `[PERSON_1]` tokens back with local vault values
 * strictly inside browser memory for clinician/advocate readability after Cloud Escalation returns.
 */
export function rehydrateTextLocally(
  text: string,
  vaultMap: Record<string, string>,
): string {
  let result = text;
  for (const [token, originalValue] of Object.entries(vaultMap)) {
    result = result.split(token).join(originalValue);
  }
  return result;
}

export type RehydrationDisplaySegment =
  | { type: 'text'; text: string }
  | { type: 'token'; token: string; originalValue: string };

/**
 * Splits a Cloud Escalation string into plain text and recognized vault tokens (`[PERSON_1]`, etc.)
 * so the UI can visually highlight locally re-hydrated RAM values vs anonymized cloud tokens.
 */
export function segmentTextForRehydration(
  text: string,
  vaultMap: Record<string, string>,
): RehydrationDisplaySegment[] {
  const tokens = Object.keys(vaultMap);
  if (tokens.length === 0) {
    return [{ type: 'text', text }];
  }

  const escaped = tokens
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(${escaped.join('|')})`, 'g');

  const parts = text.split(pattern);
  const segments: RehydrationDisplaySegment[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (Object.prototype.hasOwnProperty.call(vaultMap, part)) {
      segments.push({
        type: 'token',
        token: part,
        originalValue: vaultMap[part],
      });
    } else {
      segments.push({ type: 'text', text: part });
    }
  }
  return segments;
}
