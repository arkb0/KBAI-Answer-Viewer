import type {
  AgentGrade,
  ExportFilter,
  GradeRow,
  GradeTable,
  RawRecord,
  Rubric,
} from '@/types';
import { AGENTS, GROUND_TRUTH } from './agents';
import { compareAnswers, hasAgentAnswer } from './correctness';
import {
  UNGRADED,
  commentsFieldName,
  createEmptyGrade,
  criterionFieldName,
  gradeFieldNames,
  isValidScore,
  summariseGrade,
  tagsFieldName,
  totalFieldName,
} from './grades';

/**
 * Export filters combine with logical AND: every ticked condition must hold.
 * Conditions for the same agent cannot conflict because the UI allows only one
 * of Correct/Incorrect per agent.
 */
export function matchesFilter(record: RawRecord, filter: ExportFilter): boolean {
  const groundTruthAnswer = record[GROUND_TRUTH.answerField];

  for (const agent of AGENTS) {
    const wanted = filter[agent.key];
    if (!wanted) continue;
    const actual = compareAnswers(record[agent.answerField], groundTruthAnswer);
    if (actual !== wanted) return false;
  }

  return true;
}

export function countMatchingQuestions(records: RawRecord[], filter: ExportFilter): number {
  return records.reduce(
    (count, record) => count + (matchesFilter(record, filter) ? 1 : 0),
    0,
  );
}

/**
 * Flatten one agent's grade into the exported field names:
 *   {prefix}_score_total
 *   {prefix}_score_<criterion key>
 *   {prefix}_qualitative_tags
 *   {prefix}_misc_comments
 * Scores that have not been assigned are written as UNGRADED.
 */
function gradeFieldsForAgent(
  agentKey: (typeof AGENTS)[number]['key'],
  grade: AgentGrade,
  rubric: Rubric,
): RawRecord {
  const summary = summariseGrade(rubric, grade);
  const fields: RawRecord = {};

  fields[totalFieldName(agentKey)] = summary.total === null ? UNGRADED : summary.total;

  for (const criterion of rubric.criteria) {
    const value = grade.criteria[criterion.id];
    fields[criterionFieldName(agentKey, rubric, criterion.id)] = isValidScore(rubric, value)
      ? value
      : UNGRADED;
  }

  fields[tagsFieldName(agentKey)] = grade.tags.join(', ');
  fields[commentsFieldName(agentKey)] = grade.comment;
  return fields;
}

/**
 * Build the JSON output. The full dataset is exported by default (`filter` is
 * empty); otherwise only questions matching the filter are kept. Original
 * fields, including unknown extra fields, are preserved and grade fields are
 * overwritten with the current grading state.
 */
export function buildExport(
  records: RawRecord[],
  grades: GradeTable,
  rubric: Rubric,
  filter: ExportFilter = {},
): RawRecord[] {
  const output: RawRecord[] = [];

  records.forEach((record, index) => {
    if (!matchesFilter(record, filter)) return;

    const exported: RawRecord = { ...record };
    const row: GradeRow | undefined = grades[index];

    for (const agent of AGENTS) {
      // An agent with no answer at all is never graded, so none of its grade
      // fields are written — including any carried over from an imported file.
      if (!hasAgentAnswer(record, agent)) {
        for (const field of gradeFieldNames(agent.key, rubric)) delete exported[field];
        continue;
      }

      const grade = row?.[agent.key] ?? createEmptyGrade();
      Object.assign(exported, gradeFieldsForAgent(agent.key, grade, rubric));
    }

    output.push(exported);
  });

  return output;
}

/** e.g. `exam-questions.json` -> `exam-questions-export.json`. */
export function buildExportFileName(sourceName: string): string {
  const base = sourceName.replace(/\.json$/i, '').trim() || 'questions';
  return `${base}-export.json`;
}

/** Trigger a browser download for the supplied JSON-serialisable value. */
export function downloadJsonFile(data: unknown, fileName: string): void {
  const content = `${JSON.stringify(data, null, 2) ?? 'null'}\n`;
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();

  // Give the browser a moment to start the download before releasing the URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
