import { useId } from 'react';
import type { AgentDef, AgentGrade } from '@/types';
import { allowedTagsForAgent, summariseGrade } from '@/lib/grades';
import { rubric } from '@/lib/rubric';
import { cn } from '@/utils/cn';
import { AutoTextarea } from './AutoTextarea';
import { CheckCircleIcon } from './icons';

interface RubricPanelProps {
  /** Reference mode is used under the ground-truth tab: no score controls. */
  readOnly?: boolean;
  /**
   * Draw the top divider used when the panel continues an answer card. Turn it
   * off when the panel fills a card of its own, as in the side-by-side layout.
   */
  bordered?: boolean;
  agent?: AgentDef;
  grade?: AgentGrade;
  onSetScore?: (criterionId: string, score: number | undefined) => void;
  onToggleTag?: (tagId: string) => void;
  onSetComment?: (comment: string) => void;
}

/**
 * Renders the rubric entirely from `rubric.yaml`: scale columns, criterion rows,
 * qualitative tag options, the optional comments field, and the automatic total.
 * No rubric wording is duplicated in JSX, so editing the YAML updates the UI.
 */
export function RubricPanel({
  readOnly = false,
  bordered = true,
  agent,
  grade,
  onSetScore,
  onToggleTag,
  onSetComment,
}: RubricPanelProps) {
  const commentId = useId();
  const interactive = !readOnly && agent !== undefined && grade !== undefined;
  const summary = interactive && grade ? summariseGrade(rubric, grade) : null;
  const allowedTags = interactive && agent ? allowedTagsForAgent(rubric, agent.name) : [];
  const showTotal = rubric.total !== null && rubric.total.display;
  const tagsRequired = rubric.tags?.required === true;
  const commentsRequired =
    rubric.comments !== null &&
    (rubric.comments.required || !rubric.grading.commentsOptional);

  // The first column holds criterion names; the remaining columns share the
  // rest equally. Inline widths are used because the scale is data-driven.
  const firstColumnWidth = 22;
  const optionColumnWidth = (100 - firstColumnWidth) / rubric.scale.length;

  return (
    <section
      aria-label={interactive && agent ? `Rubric for ${agent.name}` : 'Rubric reference'}
      className={cn('px-5 py-5 sm:px-6', bordered && 'border-t border-line')}
    >
      <div className='flex flex-wrap items-start justify-between gap-x-6 gap-y-3'>
        <div className='min-w-0'>
          <p className='eyebrow'>Rubric</p>
          <h4 className='mt-1 font-serif text-lg font-semibold leading-snug text-ink'>
            {rubric.title}
          </h4>
          <p className='mt-0.5 text-[11px] leading-snug text-ink-faint'>{rubric.id}</p>
        </div>

        {summary && showTotal ? (
          <div className='shrink-0 sm:text-right'>
            <p className='eyebrow'>{rubric.total?.label ?? 'Total'}</p>
            <div className='mt-1 flex items-baseline gap-1 sm:justify-end'>
              {summary.total !== null ? (
                <>
                  <span className='text-2xl font-semibold leading-none tabular-nums text-ink'>
                    {summary.total}
                  </span>
                  <span className='text-sm text-ink-faint'>/ {summary.maximum}</span>
                </>
              ) : (
                <span className='inline-flex items-center rounded-md bg-warning-soft px-2 py-1 text-xs font-semibold leading-none tracking-wide text-warning'>
                  UNGRADED
                </span>
              )}
            </div>
            {summary.total === null ? (
              <p className='mt-1 text-[11px] leading-none text-ink-faint'>
                {summary.scoredCount} of {summary.criterionCount} criteria scored
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {interactive ? (
        <p className='mt-3 text-xs leading-relaxed text-ink-faint'>
          Select one score per criterion. Select the chosen score again to clear it.
        </p>
      ) : null}

      {/* The descriptor table needs a minimum width, so narrow screens scroll it. */}
      <p className='mt-3 text-xs leading-relaxed text-ink-faint md:hidden'>
        Scroll sideways to see all score options.
      </p>

      <div
        role='group'
        aria-label='Rubric table'
        tabIndex={0}
        className='focus-ring mt-4 overflow-x-auto rounded-xl border border-line'
      >
        <table className='w-full min-w-[38rem] table-fixed border-collapse text-left align-top'>
          <colgroup>
            <col style={{ width: `${firstColumnWidth}%` }} />
            {rubric.scale.map((level) => (
              <col key={level.score} style={{ width: `${optionColumnWidth}%` }} />
            ))}
          </colgroup>

          <thead>
            <tr className='bg-surface-2'>
              <th
                scope='col'
                className='px-3.5 py-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint'
              >
                Criterion
              </th>
              {rubric.scale.map((level) => (
                <th
                  key={level.score}
                  scope='col'
                  className='border-l border-line px-3.5 py-3'
                >
                  <span className='flex items-center gap-2 text-sm font-semibold leading-tight text-ink'>
                    <span className='inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-surface px-1 text-[11px] font-semibold leading-none tabular-nums text-ink-soft ring-1 ring-line'>
                      {level.score}
                    </span>
                    <span className='break-words'>{level.label}</span>
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {rubric.criteria.map((criterion) => (
              <tr key={criterion.id} className='border-t border-line'>
                <th scope='row' className='bg-surface px-3.5 py-3.5 align-top font-normal'>
                  <span className='block break-words text-sm font-semibold leading-snug text-ink'>
                    {criterion.name}
                  </span>
                </th>

                {rubric.scale.map((level) => {
                  const descriptor = criterion.levels[String(level.score)] ?? '';
                  const renderedDescriptor = descriptor || 'No descriptor.';
                  const selected = interactive && grade?.criteria[criterion.id] === level.score;

                  if (!interactive) {
                    return (
                      <td
                        key={level.score}
                        className='border-l border-line px-3.5 py-3.5 align-top'
                      >
                        <p className='break-words text-xs leading-relaxed text-ink-soft'>
                          {renderedDescriptor}
                        </p>
                      </td>
                    );
                  }

                  return (
                    <td
                      key={level.score}
                      className={cn(
                        'border-l border-line p-0 align-top transition-colors',
                        selected ? 'bg-accent-soft' : 'hover:bg-surface-2',
                      )}
                    >
                      <button
                        type='button'
                        aria-pressed={selected}
                        aria-label={`${criterion.name}, ${level.score} ${level.label}: ${renderedDescriptor}`}
                        onClick={() =>
                          onSetScore?.(criterion.id, selected ? undefined : level.score)
                        }
                        className='focus-ring flex h-full w-full flex-col gap-2 px-3.5 py-3.5 text-left align-top'
                      >
                        <span className='flex items-center justify-between gap-2'>
                          <span
                            className={cn(
                              'text-[11px] font-semibold uppercase tracking-[0.1em] leading-tight',
                              selected ? 'text-accent' : 'text-ink-faint',
                            )}
                          >
                            {level.score} · {level.label}
                          </span>
                          {selected ? (
                            <CheckCircleIcon className='h-4 w-4 shrink-0 text-accent' />
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            'break-words text-xs leading-relaxed',
                            selected ? 'text-ink' : 'text-ink-soft',
                          )}
                        >
                          {renderedDescriptor}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {interactive && grade && allowedTags.length > 0 ? (
        <fieldset className='mt-5'>
          <legend className='text-sm font-semibold text-ink'>
            Qualitative tags
            {tagsRequired ? (
              <span className='ml-2 text-[11px] font-normal text-ink-faint'>Required</span>
            ) : null}
          </legend>
          <div className='mt-1.5 grid gap-x-4 gap-y-0.5 sm:grid-cols-2'>
            {allowedTags.map((option) => {
              const checked = grade.tags.includes(option.id);
              return (
                <label
                  key={option.id}
                  className='flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm leading-snug text-ink transition-colors hover:bg-surface-2'
                >
                  <input
                    type='checkbox'
                    checked={checked}
                    onChange={() => onToggleTag?.(option.id)}
                    className='mt-0.5 h-4 w-4 shrink-0'
                  />
                  <span>{option.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : null}

      {interactive && grade && rubric.comments ? (
        <div className='mt-5'>
          <div className='flex flex-wrap items-baseline justify-between gap-2'>
            <label htmlFor={commentId} className='text-sm font-semibold text-ink'>
              {rubric.comments.label}
            </label>
            <span className='text-[11px] text-ink-faint'>
              {commentsRequired ? 'Required' : 'Optional'}
            </span>
          </div>
          <AutoTextarea
            id={commentId}
            value={grade.comment}
            onChange={(event) => onSetComment?.(event.target.value)}
            minHeightClass='min-h-[5.5rem]'
            className='mt-2'
          />
        </div>
      ) : null}
    </section>
  );
}
