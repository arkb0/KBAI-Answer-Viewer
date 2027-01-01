import type { RawRecord } from '@/types';

/** True for a plain JSON object (and false for arrays and null). */
export function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Convert any dataset value to readable text without losing content.
 * Booleans use the dataset's "True"/"False" convention.
 */
export function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'number' || typeof value === 'bigint') return String(value);
  if (Array.isArray(value)) return value.map((entry) => toText(entry)).join('\n');
  if (isRecord(value)) {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/**
 * Pretty-print text verbatim, expanding literal escape sequences such as `\n`
 * that sometimes survive double-encoding in exported JSON files.
 */
export function prettyText(value: unknown): string {
  return toText(value)
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\\r\\n/g, '\n')
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\\t/g, '\t');
}

/** A field counts as missing when it is absent, null, or contains only whitespace. */
export function isMissingValue(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  return prettyText(value).trim() === '';
}

/** Correctness compares the answer text only, ignoring case and outer whitespace. */
export function normaliseAnswer(value: unknown): string {
  return toText(value).trim().toLowerCase();
}

/** Turn an unknown thrown value into a message that is safe to show in the UI. */
export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected error occurred.';
}
