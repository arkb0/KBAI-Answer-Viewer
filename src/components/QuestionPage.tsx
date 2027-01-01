import { useId } from 'react';
import type { ReactNode } from 'react';
import type { AgentKey, GradeRow, PanelKey, RawRecord } from '@/types';
import { AGENTS, GROUND_TRUTH } from '@/lib/agents';
import { STATUS_LABELS, getAgentsWithAnswers, getStatuses } from '@/lib/correctness';
import { EditableAnswerFields, ReadOnlyAnswerFields } from './AnswerFields';
import { ReadOnlyNotice, StatusBadge, StatusInline } from './Badges';
import { LockIcon } from './icons';
import { QuestionHeader } from './QuestionHeader';
import { RubricPanel } from './RubricPanel';
import { Tabs } from './Tabs';
import type { TabItem } from './Tabs';

interface QuestionPageProps {
  record: RawRecord;
  original: RawRecord;
  gradeRow: GradeRow;
  gradingMode: boolean;
  selectedAgent: AgentKey;
  onSelectAgent: (agent: AgentKey) => void;
  gradingPanel: PanelKey;
  onSelectGradingPanel: (panel: PanelKey) => void;
  onEditField: (field: string, value: string) => void;
  onSetScore: (agent: AgentKey, criterionId: string, score: number | undefined) => void;
  onToggleTag: (agent: AgentKey, tagId: string) => void;
  onSetComment: (agent: AgentKey, comment: string) => void;
}

/** Two-line tab face: name above, correctness (or reference note) below. */
function TabFace({ name, children }: { name: string; children: ReactNode }) {
  return (
    <span className='flex flex-col gap-1'>
      <span className='truncate text-[13px] font-semibold leading-tight sm:text-sm'>
        {name}
      </span>
      <span className='flex min-h-[1rem] items-center'>{children}</span>
    </span>
  );
}

function ReferenceNote() {
  return (
    <span className='inline-flex items-center gap-1.5 text-xs font-medium leading-none text-ink-soft'>
      <LockIcon className='h-3.5 w-3.5 shrink-0' />
      <span>Reference</span>
    </span>
  );
}

/** Tab grid layouts keyed by the number of visible tabs. */
const TAB_GRID_CLASSES: Record<number, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-2 sm:grid-cols-4',
  5: 'grid-cols-2 sm:grid-cols-3',
};

/**
 * One question in either of its two layouts:
 *
 * - Normal mode: expert-vetted ground truth persists at the top; the agent tabs
 *   below it have editable answers and explanations.
 * - Grading mode: the question and the answer tabs sit on the left while the
 *   rubric fills the right-hand column on wide screens, so grading does not
 *   scroll past the answer being scored. Every answer is read-only, and the
 *   ground-truth tab shows a reference rubric without score controls.
 *
 * Agents with no answer at all (as opposed to a wrong answer) are left out of
 * both tab rows, because there is nothing to review or grade for them.
 */
export function QuestionPage({
  record,
  original,
  gradeRow,
  gradingMode,
  selectedAgent,
  onSelectAgent,
  gradingPanel,
  onSelectGradingPanel,
  onEditField,
  onSetScore,
  onToggleTag,
  onSetComment,
}: QuestionPageProps) {
  const statuses = getStatuses(record);
  const normalTabsId = useId();
  const gradingTabsId = useId();

  const answeredAgents = getAgentsWithAnswers(record);
  const answeredKeys = new Set(answeredAgents.map((agent) => agent.key));

  // The sidebar clamps the selected index; keep the same guard here as a fallback.
  const activeAgent =
    answeredAgents.find((agent) => agent.key === selectedAgent) ?? answeredAgents[0];

  // A hidden agent can linger in state (for example after moving to another
  // question), so fall back to the first answered agent, or to the ground truth
  // when no agent answered at all.
  const gradingPanelKey: PanelKey =
    gradingPanel === 'ground_truth'
      ? gradingPanel
      : answeredKeys.has(gradingPanel)
        ? gradingPanel
        : (answeredAgents[0]?.key ?? 'ground_truth');
  const gradingAgent =
    gradingPanelKey === 'ground_truth'
      ? null
      : (AGENTS.find((agent) => agent.key === gradingPanelKey) ?? null);

  const normalItems: TabItem<AgentKey>[] = answeredAgents.map((agent) => ({
    key: agent.key,
    ariaLabel: `${agent.name}: ${STATUS_LABELS[statuses[agent.key]]}`,
    content: (
      <TabFace name={agent.name}>
        <StatusInline status={statuses[agent.key]} />
      </TabFace>
    ),
  }));

  const gradingItems: TabItem<PanelKey>[] = [
    {
      key: 'ground_truth',
      ariaLabel: 'Ground truth: reference, not scored',
      content: (
        <TabFace name={GROUND_TRUTH.name}>
          <ReferenceNote />
        </TabFace>
      ),
    },
    ...answeredAgents.map(
      (agent): TabItem<PanelKey> => ({
        key: agent.key,
        ariaLabel: `${agent.name}: ${STATUS_LABELS[statuses[agent.key]]}`,
        content: (
          <TabFace name={agent.name}>
            <StatusInline status={statuses[agent.key]} />
          </TabFace>
        ),
      }),
    ),
  ];

  const normalTabsClass = TAB_GRID_CLASSES[Math.max(answeredAgents.length, 1)];
  const gradingTabsClass =
    gradingItems.length === 1 ? TAB_GRID_CLASSES[1] : TAB_GRID_CLASSES[2];

  const answerCard =
    gradingPanelKey === 'ground_truth' ? (
      <section className='rounded-2xl border border-line bg-surface shadow-sm'>
        <div className='flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5 sm:px-6'>
          <h3 className='font-serif text-lg font-semibold leading-tight text-ink'>
            {GROUND_TRUTH.name}
          </h3>
          <ReadOnlyNotice />
        </div>
        <div className='px-5 pb-5 sm:px-6 sm:pb-6'>
          <ReadOnlyAnswerFields
            record={record}
            original={original}
            answerField={GROUND_TRUTH.answerField}
            explanationField={GROUND_TRUTH.explanationField}
          />
        </div>
      </section>
    ) : gradingAgent ? (
      <section className='rounded-2xl border border-line bg-surface shadow-sm'>
        <div className='flex flex-wrap items-center justify-between gap-2 px-5 pb-4 pt-5 sm:px-6'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <h3 className='font-serif text-lg font-semibold leading-tight text-ink'>
              {gradingAgent.name}
            </h3>
            <StatusBadge status={statuses[gradingAgent.key]} />
          </div>
          <ReadOnlyNotice />
        </div>

        <div className='px-5 pb-5 sm:px-6 sm:pb-6'>
          <ReadOnlyAnswerFields
            record={record}
            original={original}
            answerField={gradingAgent.answerField}
            explanationField={gradingAgent.explanationField}
          />
        </div>
      </section>
    ) : null;

  const rubricPanel =
    gradingPanelKey === 'ground_truth' ? (
      <RubricPanel readOnly />
    ) : gradingAgent ? (
      <RubricPanel
        bordered={false}
        agent={gradingAgent}
        grade={gradeRow[gradingAgent.key]}
        onSetScore={(criterionId, score) => onSetScore(gradingAgent.key, criterionId, score)}
        onToggleTag={(tagId) => onToggleTag(gradingAgent.key, tagId)}
        onSetComment={(comment) => onSetComment(gradingAgent.key, comment)}
      />
    ) : null;

  if (gradingMode) {
    return (
      <article className='grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]'>
        {/* Left: the question, the answer tabs and the selected answer. */}
        <div className='min-w-0'>
          <QuestionHeader record={record} />

          <Tabs<PanelKey>
            items={gradingItems}
            value={gradingPanelKey}
            onChange={onSelectGradingPanel}
            ariaLabel='Answers to grade'
            idPrefix={gradingTabsId}
            className={`mt-7 ${gradingTabsClass}`}
          />

          <div
            role='tabpanel'
            id={`${gradingTabsId}-panel-${gradingPanelKey}`}
            aria-labelledby={`${gradingTabsId}-tab-${gradingPanelKey}`}
            className='mt-4'
          >
            {answerCard}
          </div>
        </div>

        {/* Right: the rubric, tags and comments for the selected answer. */}
        <div className='min-w-0'>
          <section className='rounded-2xl border border-line bg-surface shadow-sm'>
            {rubricPanel}
          </section>
        </div>
      </article>
    );
  }

  return (
    <article>
      <QuestionHeader record={record} />

      {/* The ground truth is persistent and read-only, as it is expert-vetted. */}
      <section
        aria-label='Ground truth'
        className='mt-6 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6'
      >
        <div className='flex flex-wrap items-center justify-between gap-2'>
          <h3 className='font-serif text-lg font-semibold leading-tight text-ink'>
            {GROUND_TRUTH.name}
          </h3>
          <ReadOnlyNotice />
        </div>
        <div className='mt-4'>
          <ReadOnlyAnswerFields
            record={record}
            answerField={GROUND_TRUTH.answerField}
            explanationField={GROUND_TRUTH.explanationField}
          />
        </div>
      </section>

      <section aria-label='Agent answers' className='mt-7'>
        {activeAgent ? (
          <Tabs<AgentKey>
            items={normalItems}
            value={activeAgent.key}
            onChange={onSelectAgent}
            ariaLabel='Agent answers'
            idPrefix={normalTabsId}
            className={normalTabsClass}
          />
        ) : null}

        {activeAgent ? (
          <div
            role='tabpanel'
            id={`${normalTabsId}-panel-${activeAgent.key}`}
            aria-labelledby={`${normalTabsId}-tab-${activeAgent.key}`}
            className='mt-4'
          >
            <section className='rounded-2xl border border-line bg-surface shadow-sm'>
              <div className='flex flex-wrap items-center gap-2.5 px-5 pb-4 pt-5 sm:px-6'>
                <h3 className='font-serif text-lg font-semibold leading-tight text-ink'>
                  {activeAgent.name}
                </h3>
                <StatusBadge status={statuses[activeAgent.key]} />
              </div>

              <div className='px-5 pb-5 sm:px-6 sm:pb-6'>
                <EditableAnswerFields
                  record={record}
                  original={original}
                  answerField={activeAgent.answerField}
                  explanationField={activeAgent.explanationField}
                  onChange={onEditField}
                />
              </div>
            </section>
          </div>
        ) : (
          <section className='mt-4 rounded-2xl border border-line bg-surface p-5 shadow-sm sm:p-6'>
            <h3 className='font-serif text-lg font-semibold leading-tight text-ink'>
              Agent answers
            </h3>
            <p className='mt-2 text-sm leading-relaxed text-ink-soft'>
              No agent has an answer for this question.
            </p>
          </section>
        )}
      </section>
    </article>
  );
}
