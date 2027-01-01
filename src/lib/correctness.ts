import type { AgentDef, AgentStatus, RawRecord, StatusMap } from '@/types';
import { AGENTS, EDITABLE_FIELDS, GROUND_TRUTH } from './agents';
import { isMissingValue, normaliseAnswer, prettyText } from './text';

/** Short labels used in tabs, badges and tooltips. */
export const STATUS_LABELS: Record<AgentStatus, string> = {
  correct: 'Correct',
  incorrect: 'Incorrect',
  missing: 'No answer',
  unknown: 'Not comparable',
};

export const STATUS_DESCRIPTIONS: Record<AgentStatus, string> = {
  correct: 'The answer matches the ground truth, ignoring case and outer whitespace.',
  incorrect: 'The answer does not match the ground truth.',
  missing: 'The agent answer is not present in the dataset.',
  unknown: 'The ground truth answer is not present in the dataset, so correctness cannot be determined.',
};

/**
 * Compare one agent's answer with the ground truth. Explanations are deliberately
 * never consulted here: correctness is purely an answer-matching judgement.
 */
export function compareAnswers(agentAnswer: unknown, groundTruthAnswer: unknown): AgentStatus {
  if (isMissingValue(agentAnswer)) return 'missing';
  if (isMissingValue(groundTruthAnswer)) return 'unknown';
  return normaliseAnswer(agentAnswer) === normaliseAnswer(groundTruthAnswer)
    ? 'correct'
    : 'incorrect';
}

/** Correctness for all four agents on one question. */
export function getStatuses(record: RawRecord): StatusMap {
  const statuses = {} as StatusMap;
  const groundTruthAnswer = record[GROUND_TRUTH.answerField];
  for (const agent of AGENTS) {
    statuses[agent.key] = compareAnswers(record[agent.answerField], groundTruthAnswer);
  }
  return statuses;
}

/**
 * True when the agent actually supplied an answer for this question. This is
 * deliberately narrower than the correctness status: a blank or absent answer
 * is "no answer at all", while an answer that merely disagrees with the ground
 * truth is incorrect and is still reviewed.
 */
export function hasAgentAnswer(record: RawRecord, agent: AgentDef): boolean {
  return !isMissingValue(record[agent.answerField]);
}

/** The agents that supplied an answer for this question, in dataset order. */
export function getAgentsWithAnswers(record: RawRecord): AgentDef[] {
  return AGENTS.filter((agent) => hasAgentAnswer(record, agent));
}

export type MissingFieldName = 'answer' | 'explanation';

export interface MissingAgentInfo {
  agent: AgentDef;
  fields: MissingFieldName[];
}

export interface MissingInfo {
  groundTruthFields: MissingFieldName[];
  agents: MissingAgentInfo[];
}

/**
 * List missing answer/explanation fields for the reference answer and agents.
 * This drives the warning flags in the sidebar and includes explanation gaps,
 * even though explanation gaps never affect correctness.
 */
export function getMissingInfo(record: RawRecord): MissingInfo {
  const groundTruthFields: MissingFieldName[] = [];
  if (isMissingValue(record[GROUND_TRUTH.answerField])) groundTruthFields.push('answer');
  if (isMissingValue(record[GROUND_TRUTH.explanationField])) groundTruthFields.push('explanation');

  const agents: MissingAgentInfo[] = [];
  for (const agent of AGENTS) {
    const fields: MissingFieldName[] = [];
    if (isMissingValue(record[agent.answerField])) fields.push('answer');
    if (isMissingValue(record[agent.explanationField])) fields.push('explanation');
    if (fields.length > 0) agents.push({ agent, fields });
  }

  return { groundTruthFields, agents };
}

/** Whether any editable answer or explanation differs from the imported text. */
export function hasUserEdits(records: RawRecord[], originals: RawRecord[]): boolean {
  if (records.length !== originals.length) return true;
  return records.some((record, index) => {
    const original = originals[index];
    if (!original) return true;
    return EDITABLE_FIELDS.some(
      (field) => prettyText(record[field]) !== prettyText(original[field]),
    );
  });
}

export interface AgentStat {
  agent: AgentDef;
  total: number;
  correct: number;
  incorrect: number;
  missing: number;
  unknown: number;
}

/** Counts used by the summary chart. Only `correct` contributes to the bar height. */
export function getAgentStats(records: RawRecord[]): AgentStat[] {
  return AGENTS.map((agent) => {
    const stat: AgentStat = {
      agent,
      total: records.length,
      correct: 0,
      incorrect: 0,
      missing: 0,
      unknown: 0,
    };

    for (const record of records) {
      const status = compareAnswers(record[agent.answerField], record[GROUND_TRUTH.answerField]);
      stat[status] += 1;
    }

    return stat;
  });
}
