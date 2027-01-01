import { parse } from 'yaml';
import type {
  RawRecord,
  Rubric,
  RubricCommentSection,
  RubricCriterion,
  RubricGradingRules,
  RubricScaleLevel,
  RubricTagOption,
  RubricTagSection,
  RubricTotalSection,
  TagAppliesTo,
} from '@/types';
import rubricYaml from '../rubric.yaml?raw';
import { ensure } from './ensure';
import { isRecord, toText } from './text';

/**
 * Require a YAML mapping and return it as a plain record. Keeping the cast in
 * one place lets the parser below read unknown YAML safely.
 */
function requireRecord(value: unknown, message: string): RawRecord {
  ensure(isRecord(value), message);
  return value as RawRecord;
}

function parseScale(value: unknown): RubricScaleLevel[] {
  ensure(Array.isArray(value) && value.length > 0, 'The rubric scale must be a non-empty list.');
  const levels = (value as unknown[]).map((entry, index): RubricScaleLevel => {
    const item = requireRecord(entry, `Rubric scale item ${index + 1} must be a mapping.`);
    const score = Number(item.score);
    ensure(Number.isFinite(score), `Rubric scale item ${index + 1} needs a numeric score.`);
    return { score, label: toText(item.label).trim() || String(score) };
  });
  return levels.sort((a, b) => a.score - b.score);
}

function parseLevels(value: unknown, criterionId: string): Record<string, string> {
  const source = requireRecord(value, `Rubric criterion "${criterionId}" needs a levels mapping.`);
  const levels: Record<string, string> = {};
  for (const [score, descriptor] of Object.entries(source)) {
    levels[score] = toText(descriptor);
  }
  return levels;
}

function parseCriteria(value: unknown): RubricCriterion[] {
  ensure(Array.isArray(value) && value.length > 0, 'The rubric needs at least one criterion.');
  const seen = new Set<string>();
  return (value as unknown[]).map((entry, index): RubricCriterion => {
    const item = requireRecord(entry, `Rubric criterion ${index + 1} must be a mapping.`);
    const id = toText(item.id).trim();
    ensure(id !== '', `Rubric criterion ${index + 1} needs an id.`);
    ensure(!seen.has(id), `Rubric criterion id "${id}" is duplicated.`);
    seen.add(id);
    return {
      id,
      name: toText(item.name).trim() || id,
      levels: parseLevels(item.levels, id),
    };
  });
}

/** `applies_to: all` stays broad; a single name is treated as a one-item list. */
function parseAppliesTo(value: unknown): TagAppliesTo {
  if (value === undefined || value === null) return 'all';
  if (Array.isArray(value)) {
    const names = value.map((entry) => toText(entry).trim()).filter(Boolean);
    return names.length === 0 ? 'all' : names;
  }
  const text = toText(value).trim();
  if (text === '' || text === 'all') return 'all';
  return [text];
}

function parseTags(value: unknown): RubricTagSection | null {
  if (value === undefined || value === null) return null;
  if (!isRecord(value) || !Array.isArray(value.options)) return null;

  const seen = new Set<string>();
  const options: RubricTagOption[] = [];
  (value.options as unknown[]).forEach((entry, index) => {
    const item = requireRecord(entry, `Qualitative tag ${index + 1} must be a mapping.`);
    const id = toText(item.id).trim();
    ensure(id !== '', `Qualitative tag ${index + 1} needs an id.`);
    ensure(!seen.has(id), `Qualitative tag id "${id}" is duplicated.`);
    seen.add(id);
    options.push({
      id,
      label: toText(item.label).trim() || id,
      appliesTo: parseAppliesTo(item.applies_to),
    });
  });

  if (options.length === 0) return null;
  return {
    selection: value.selection === 'single' ? 'single' : 'multiple',
    required: value.required === true,
    options,
  };
}

function parseComments(value: unknown): RubricCommentSection | null {
  if (!isRecord(value)) return null;
  return {
    id: toText(value.id).trim() || 'miscellaneous_comments',
    label: toText(value.label).trim() || 'Comments',
    type: toText(value.type).trim() || 'textarea',
    required: value.required === true,
  };
}

function parseTotal(
  value: unknown,
  criteria: RubricCriterion[],
  scale: RubricScaleLevel[],
): RubricTotalSection | null {
  if (!isRecord(value)) return null;

  const highestScaleScore = Math.max(...scale.map((level) => level.score), 0);
  const fallbackMaximum = criteria.length * highestScaleScore;
  const configuredMaximum = Number(value.maximum);
  const maximum =
    Number.isFinite(configuredMaximum) && configuredMaximum > 0
      ? configuredMaximum
      : fallbackMaximum;

  return {
    label: toText(value.label).trim() || 'Total',
    calculation: 'sum',
    source: toText(value.source).trim() || 'criteria',
    maximum,
    automatic: value.automatic !== false,
    display: value.display !== false,
  };
}

function parseGrading(value: unknown): RubricGradingRules {
  const rules = isRecord(value) ? value : {};
  return {
    requireAllCriteria: rules.require_all_criteria !== false,
    allowMultipleTags: rules.allow_multiple_tags !== false,
    commentsOptional: rules.comments_optional !== false,
    tagsAffectTotal: rules.tags_affect_total === true,
  };
}

/**
 * Derive short export keys from criterion ids so the exported fields follow the
 * suggested naming (`score_grounding`, `score_soundness`, ...). The last
 * underscore-separated segment is used when unique; otherwise the full id is
 * used, with a suffix if even that collides after sanitisation.
 */
function buildCriterionKeys(criteria: RubricCriterion[]): Record<string, string> {
  const sanitise = (value: string): string =>
    value.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'criterion';

  const shortKeys = criteria.map((criterion) => {
    const segments = sanitise(criterion.id).split('_').filter(Boolean);
    return segments[segments.length - 1] ?? 'criterion';
  });

  const frequency = new Map<string, number>();
  for (const key of shortKeys) {
    frequency.set(key, (frequency.get(key) ?? 0) + 1);
  }

  const keys: Record<string, string> = {};
  const used = new Set<string>();
  criteria.forEach((criterion, index) => {
    const short = shortKeys[index];
    const base = (frequency.get(short) ?? 0) === 1 ? short : sanitise(criterion.id);
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}_${suffix}`;
      suffix += 1;
    }
    used.add(candidate);
    keys[criterion.id] = candidate;
  });

  return keys;
}

/** Parse and validate the bundled rubric. Every rubric-driven part of the UI reads this object. */
export function parseRubric(source: string): Rubric {
  const parsed: unknown = parse(source);
  const root = requireRecord(parsed, 'The rubric YAML must contain a mapping at the top level.');

  const id = toText(root.rubric_id).trim();
  const title = toText(root.title).trim();
  ensure(id !== '', 'The rubric needs a rubric_id.');
  ensure(title !== '', 'The rubric needs a title.');

  const scale = parseScale(root.scale);
  const criteria = parseCriteria(root.criteria);
  const agents = Array.isArray(root.agents)
    ? (root.agents as unknown[]).map((entry) => toText(entry).trim()).filter(Boolean)
    : [];

  return {
    id,
    title,
    agents,
    scale,
    criteria,
    criterionKeys: buildCriterionKeys(criteria),
    tags: parseTags(root.qualitative_tags),
    comments: parseComments(root.comments),
    total: parseTotal(root.total, criteria, scale),
    grading: parseGrading(root.grading),
  };
}

/** Parse once when the bundle loads. */
export const rubric: Rubric = parseRubric(rubricYaml);
