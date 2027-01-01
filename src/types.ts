/**
 * Shared types for the answer review tool. Agent keys and field prefixes match
 * the dataset fields, e.g. `ivy_jw` maps to `ivy_jw_answer` and
 * `ivy_jw_explanation`.
 */

export type AgentKey = 'gpt' | 'rubric_sp' | 'ivy' | 'ivy_jw';

/** Panels available in grading mode: the reference answer plus the four agents. */
export type PanelKey = 'ground_truth' | AgentKey;

export type AppView = 'question' | 'summary';

/** A question as it appears in the imported JSON. Unknown extra fields are kept. */
export type RawRecord = Record<string, unknown>;

/** Correctness of one agent's answer, using only the answer text. */
export type AgentStatus = 'correct' | 'incorrect' | 'missing' | 'unknown';

export type StatusMap = Record<AgentKey, AgentStatus>;

export interface AgentDef {
  key: AgentKey;
  name: string;
  answerField: string;
  explanationField: string;
}

export type GradeChoice = 'correct' | 'incorrect';

/** Export filter: every selected condition must hold. */
export type ExportFilter = Partial<Record<AgentKey, GradeChoice>>;

export interface AgentGrade {
  /** Criterion id -> chosen score. Missing keys are ungraded criteria. */
  criteria: Record<string, number | undefined>;
  /** Selected qualitative tag ids. */
  tags: string[];
  comment: string;
}

export type GradeRow = Record<AgentKey, AgentGrade>;
export type GradeTable = GradeRow[];

export type TagAppliesTo = 'all' | string[];

export interface RubricScaleLevel {
  score: number;
  label: string;
}

export interface RubricCriterion {
  id: string;
  name: string;
  /** Descriptor keyed by the string form of the score. */
  levels: Record<string, string>;
}

export interface RubricTagOption {
  id: string;
  label: string;
  appliesTo: TagAppliesTo;
}

export interface RubricTagSection {
  selection: 'multiple' | 'single';
  required: boolean;
  options: RubricTagOption[];
}

export interface RubricCommentSection {
  id: string;
  label: string;
  type: string;
  required: boolean;
}

export interface RubricTotalSection {
  label: string;
  calculation: 'sum';
  source: string;
  maximum: number;
  automatic: boolean;
  display: boolean;
}

export interface RubricGradingRules {
  requireAllCriteria: boolean;
  allowMultipleTags: boolean;
  commentsOptional: boolean;
  tagsAffectTotal: boolean;
}

/** Normalised rubric parsed from `src/rubric.yaml`. */
export interface Rubric {
  id: string;
  title: string;
  agents: string[];
  scale: RubricScaleLevel[];
  criteria: RubricCriterion[];
  /**
   * Criterion id -> short key used in exported grade fields. The last segment
   * of the id is used when it is unique, so `course_grounding` exports as
   * `score_grounding` while new criteria still work without code changes.
   */
  criterionKeys: Record<string, string>;
  tags: RubricTagSection | null;
  comments: RubricCommentSection | null;
  total: RubricTotalSection | null;
  grading: RubricGradingRules;
}
