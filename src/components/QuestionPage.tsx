import { useId } from 'react';
import type { ReactNode } from 'react';
import type { AgentKey, GradeRow, PanelKey, RawRecord } from '@/types';
import { AGENTS, GROUND_TRUTH } from '@/lib/agents';
import { STATUS_LABELS, getStatuses } from '@/lib/correctness';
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

/**
 * One question in either of its two layouts:
 *
 * - Normal mode: expert-vetted ground truth persists at the top; four agent
 *   tabs below it have editable answers and explanations.
 * - Grading mode: one answer is shown at a time behind five tabs (Ground truth
 *   plus the four agents). Every answer is read-only, and the rubric sits
 *   directly below the active answer. The ground-truth tab shows a reference
 *   rubric without score controls.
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

  // The sidebar clamps the selected index; keep the same guard here as a fallback.
  const activeAgent = AGENTS.find((agent) => agent.key === selectedAgent) ?? AGENTS[0];
  const gradingAgent =
    gradingPanel === 'ground_truth'
      ? null
      : (AGENTS.find((agent) => agent.key === gradingPanel) ?? AGENTS[0]);

  const normalItems: TabItem<AgentKey>[] = AGENTS.map((agent) => ({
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
    ...AGENTS.map(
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

  return (
    <article>
      <QuestionHeader record={record} />

      {gradingMode ? (
        <>
          <Tabs<PanelKey>
            items={gradingItems}
            value={gradingPanel}
            onChange={onSelectGradingPanel}
            ariaLabel='Answers to grade'
            idPrefix={gradingTabsId}
            className='mt-7 grid-cols-2 sm:grid-cols-3 md:grid-cols-5'
          />

          <div
            role='tabpanel'
            id={`${gradingTabsId}-panel-${gradingPanel}`}
            aria-labelledby={`${gradingTabsId}-tab-${gradingPanel}`}
            className='mt-4'
          >
            {gradingPanel === 'ground_truth' ? (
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
                <RubricPanel readOnly />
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

                <RubricPanel
                  agent={gradingAgent}
                  grade={gradeRow[gradingAgent.key]}
                  onSetScore={(criterionId, score) =>
                    onSetScore(gradingAgent.key, criterionId, score)
                  }
                  onToggleTag={(tagId) => onToggleTag(gradingAgent.key, tagId)}
                  onSetComment={(comment) => onSetComment(gradingAgent.key, comment)}
                />
              </section>
            ) : null}
          </div>
        </>
      ) : (
        <>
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
            <Tabs<AgentKey>
              items={normalItems}
              value={selectedAgent}
              onChange={onSelectAgent}
              ariaLabel='Agent answers'
              idPrefix={normalTabsId}
              className='grid-cols-2 sm:grid-cols-4'
            />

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
          </section>
        </>
      )}
    </article>
  );
}
