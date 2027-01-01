import type {
  AgentDef,
  AgentGrade,
  AgentKey,
  GradeRow,
  GradeTable,
  RawRecord,
  Rubric,
  RubricTagOption,
} from '@/types';
import { AGENTS } from './agents';
import { toText } from './text';

/** The value written to every ungraded score field in the exported JSON. */
export const UNGRADED = 'UNGRADED';

/* -------------------------------------------------------------------------- */
/* Export field names                                                         */
/* -------------------------------------------------------------------------- */

export function totalFieldName(agentKey: AgentKey): string {
  return `${agentKey}_score_total`;
}

export function criterionFieldName(
  agentKey: AgentKey,
  rubric: Rubric,
  criterionId: string,
): string {
  return `${agentKey}_score_${rubric.criterionKeys[criterionId] ?? criterionId}`;
}

export function tagsFieldName(agentKey: AgentKey): string {
  return `${agentKey}_qualitative_tags`;
}

export function commentsFieldName(agentKey: AgentKey): string {
  return `${agentKey}_misc_comments`;
}

/** Every export field name written for one agent, in a stable order. */
export function gradeFieldNames(agentKey: AgentKey, rubric: Rubric): string[] {
  return [
    totalFieldName(agentKey),
    ...rubric.criteria.map((criterion) => criterionFieldName(agentKey, rubric, criterion.id)),
    tagsFieldName(agentKey),
    commentsFieldName(agentKey),
  ];
}

/* -------------------------------------------------------------------------- */
/* Empty state and rubric-driven scoring                                      */
/* -------------------------------------------------------------------------- */

export function createEmptyGrade(): AgentGrade {
  return { criteria: {}, tags: [], comment: '' };
}

export function createEmptyGradeRow(): GradeRow {
  return {
    gpt: createEmptyGrade(),
    rubric_sp: createEmptyGrade(),
    ivy: createEmptyGrade(),
    ivy_jw: createEmptyGrade(),
  };
}

/** A score is valid only when it is one of the scores listed in the YAML scale. */
export function isValidScore(rubric: Rubric, value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    rubric.scale.some((level) => level.score === value)
  );
}

export interface GradeSummary {
  /** Null means UNGRADED. */
  total: number | null;
  maximum: number;
  scoredCount: number;
  criterionCount: number;
  /** True when every criterion has a score. */
  complete: boolean;
}

/**
 * The total is always the sum of criterion scores. When the rubric requires all
 * criteria and at least one is missing, the total stays UNGRADED.
 */
export function summariseGrade(rubric: Rubric, grade: AgentGrade): GradeSummary {
  const criterionCount = rubric.criteria.length;
  let scoredCount = 0;
  let sum = 0;

  for (const criterion of rubric.criteria) {
    const value = grade.criteria[criterion.id];
    if (isValidScore(rubric, value)) {
      scoredCount += 1;
      sum += value;
    }
  }

  const complete = criterionCount > 0 && scoredCount === criterionCount;
  const canShowTotal = complete || (!rubric.grading.requireAllCriteria && scoredCount > 0);
  const highestScaleScore = Math.max(...rubric.scale.map((level) => level.score), 0);
  const fallbackMaximum = criterionCount * highestScaleScore;

  return {
    total: canShowTotal ? sum : null,
    maximum: rubric.total?.maximum ?? fallbackMaximum,
    scoredCount,
    criterionCount,
    complete,
  };
}

/** An agent's grade is complete as soon as the rubric gives it a numeric total. */
export function isGradeComplete(rubric: Rubric, grade: AgentGrade): boolean {
  return summariseGrade(rubric, grade).total !== null;
}

/* -------------------------------------------------------------------------- */
/* Qualitative tags                                                           */
/* -------------------------------------------------------------------------- */

export function allowMultipleTagSelection(rubric: Rubric): boolean {
  return rubric.tags?.selection !== 'single' && rubric.grading.allowMultipleTags;
}

export function tagAppliesToAgent(tag: RubricTagOption, agentName: string): boolean {
  return tag.appliesTo === 'all' || tag.appliesTo.includes(agentName);
}

export function allowedTagsForAgent(rubric: Rubric, agentName: string): RubricTagOption[] {
  return rubric.tags?.options.filter((tag) => tagAppliesToAgent(tag, agentName)) ?? [];
}

/* -------------------------------------------------------------------------- */
/* State updates                                                               */
/* -------------------------------------------------------------------------- */

/** Immutably update one agent's grade on one question. */
export function updateAgentGrade(
  grades: GradeTable,
  index: number,
  agentKey: AgentKey,
  updater: (grade: AgentGrade) => AgentGrade,
): GradeTable {
  return grades.map((row, rowIndex) => {
    if (rowIndex !== index) return row;
    const nextRow: GradeRow = { ...row };
    nextRow[agentKey] = updater(row[agentKey]);
    return nextRow;
  });
}

/** Toggle a tag, respecting the rubric's single-select option when configured. */
export function toggleGradeTag(
  grade: AgentGrade,
  tagId: string,
  allowMultiple: boolean,
): AgentGrade {
  const exists = grade.tags.includes(tagId);
  if (allowMultiple) {
    return {
      ...grade,
      tags: exists ? grade.tags.filter((tag) => tag !== tagId) : [...grade.tags, tagId],
    };
  }
  return { ...grade, tags: exists ? [] : [tagId] };
}

/** True when at least one grade field has user-entered content. */
export function hasAnyGradeData(grades: GradeTable): boolean {
  return grades.some((row) =>
    AGENTS.some((agent) => {
      const grade = row[agent.key];
      const hasScore = Object.values(grade.criteria).some((value) => value !== undefined);
      return hasScore || grade.tags.length > 0 || grade.comment.trim() !== '';
    }),
  );
}

/* -------------------------------------------------------------------------- */
/* Derived helpers                                                             */
/* -------------------------------------------------------------------------- */

export function getUngradedAgents(rubric: Rubric, row: GradeRow): AgentDef[] {
  return AGENTS.filter((agent) => !isGradeComplete(rubric, row[agent.key]));
}

export function countCompleteQuestions(rubric: Rubric, grades: GradeTable): number {
  return grades.reduce(
    (count, row) =>
      count + (AGENTS.every((agent) => isGradeComplete(rubric, row[agent.key])) ? 1 : 0),
    0,
  );
}

/* -------------------------------------------------------------------------- */
/* Importing previously exported grades                                       */
/* -------------------------------------------------------------------------- */

function parseImportedScore(rubric: Rubric, value: unknown): number | undefined {
  if (isValidScore(rubric, value)) return value;
  if (typeof value === 'string') {
    const text = value.trim();
    if (text === '' || text.toUpperCase() === UNGRADED) return undefined;
    const parsed = Number(text);
    if (isValidScore(rubric, parsed)) return parsed;
  }
  return undefined;
}

/**
 * Read grade fields from an uploaded file when they are present. This lets a
 * previously exported file be reopened for further grading; missing or invalid
 * fields simply start UNGRADED. Unknown tags (e.g. after a rubric edit) are
 * dropped so stale values cannot be re-exported invisibly.
 */
export function hydrateGrades(records: RawRecord[], rubric: Rubric): GradeTable {
  const allowMultiple = allowMultipleTagSelection(rubric);

  return records.map((record) => {
    const row = createEmptyGradeRow();

    for (const agent of AGENTS) {
      const grade = row[agent.key];

      for (const criterion of rubric.criteria) {
        const score = parseImportedScore(
          rubric,
          record[criterionFieldName(agent.key, rubric, criterion.id)],
        );
        if (score !== undefined) grade.criteria[criterion.id] = score;
      }

      const permitted = new Set(allowedTagsForAgent(rubric, agent.name).map((tag) => tag.id));
      const rawTags = record[tagsFieldName(agent.key)];
      const incomingTags = Array.isArray(rawTags)
        ? rawTags.map((tag) => toText(tag))
        : typeof rawTags === 'string'
          ? rawTags.split(',')
          : [];
      const cleanedTags = incomingTags
        .map((tag) => tag.trim())
        .filter((tag) => tag !== '' && permitted.has(tag));
      grade.tags = allowMultiple ? Array.from(new Set(cleanedTags)) : cleanedTags.slice(0, 1);

      const rawComment = record[commentsFieldName(agent.key)];
      grade.comment = typeof rawComment === 'string' ? rawComment : '';
    }

    return row;
  });
}
