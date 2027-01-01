import type { AgentDef } from '@/types';

/**
 * Fixed dataset mappings for the four agents. The display names mirror the
 * `agents:` list in `rubric.yaml`; the keys are also the grade-field prefixes.
 */
export const AGENTS = [
  {
    key: 'gpt',
    name: 'GPT',
    answerField: 'gpt_answer',
    explanationField: 'gpt_explanation',
  },
  {
    key: 'rubric_sp',
    name: 'Rubric-SP',
    answerField: 'rubric_sp_answer',
    explanationField: 'rubric_sp_explanation',
  },
  {
    key: 'ivy',
    name: 'Ivy',
    answerField: 'ivy_answer',
    explanationField: 'ivy_explanation',
  },
  {
    key: 'ivy_jw',
    name: 'Ivy-JW',
    answerField: 'ivy_jw_answer',
    explanationField: 'ivy_jw_explanation',
  },
] as const satisfies readonly AgentDef[];

/** The expert-vetted reference answer. It is never editable or scored. */
export const GROUND_TRUTH = {
  key: 'ground_truth',
  name: 'Ground truth',
  answerField: 'ground_truth_answer',
  explanationField: 'ground_truth_explanation',
} as const;

/** Answer and explanation fields that an end user may edit in normal mode. */
export const EDITABLE_FIELDS: readonly string[] = AGENTS.flatMap((agent) => [
  agent.answerField,
  agent.explanationField,
]);
