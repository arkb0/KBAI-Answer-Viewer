import type { RawRecord } from '@/types';
import { ensure } from './ensure';
import { isRecord } from './text';

/** Validate that the top-level value is an array of question objects. */
export function validateDataset(value: unknown): RawRecord[] {
  ensure(Array.isArray(value), 'Expected a JSON array of questions.');
  return (value as unknown[]).map((item, index) => {
    ensure(isRecord(item), `Question ${index + 1} is not a JSON object.`);
    return item as RawRecord;
  });
}

/** Parse a JSON string, tolerating a UTF-8 byte-order mark at the start. */
export function parseDataset(text: string): RawRecord[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('The file is not valid JSON.');
  }
  return validateDataset(parsed);
}
