import type { GradeTable, RawRecord, AppView } from '@/types';
import { AGENTS } from '@/lib/agents';
import { getMissingInfo } from '@/lib/correctness';
import { countCompleteQuestions, getUngradedAgents } from '@/lib/grades';
import { rubric } from '@/lib/rubric';
import { prettyText } from '@/lib/text';
import { cn } from '@/utils/cn';
import { Button } from './Button';
import { AlertTriangleIcon, ChartBarIcon, CloseIcon, ListChecksIcon } from './icons';

interface SidebarProps {
  records: RawRecord[];
  grades: GradeTable;
  gradingMode: boolean;
  view: AppView;
  selectedIndex: number;
  onSelectQuestion: (index: number) => void;
  onSelectSummary: () => void;
  /** Present only in the mobile drawer so the header can offer a close button. */
  onClose?: () => void;
}

function describeFields(fields: ReadonlyArray<'answer' | 'explanation'>): string {
  return fields.join(' and ');
}

/**
 * Question navigation shared by the fixed desktop rail and the mobile drawer.
 * Items flag missing answer/explanation fields; while grading, they also flag
 * agents that do not yet have a complete rubric grade.
 */
export function Sidebar({
  records,
  grades,
  gradingMode,
  view,
  selectedIndex,
  onSelectQuestion,
  onSelectSummary,
  onClose,
}: SidebarProps) {
  const gradedCount = countCompleteQuestions(rubric, grades);

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <div className='flex items-center gap-3 px-4 pb-1 pt-5'>
        <span
          aria-hidden='true'
          className='grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-solid text-accent-ink shadow-sm'
        >
          <ListChecksIcon className='h-5 w-5' />
        </span>
        <p className='min-w-0 flex-1 truncate font-serif text-[1.05rem] font-semibold leading-tight text-ink'>
          KBAI Answer Review
        </p>
        {onClose ? (
          <Button
            variant='ghost'
            aria-label='Close navigation'
            onClick={onClose}
            className='-mr-1 px-2 py-1.5'
          >
            <CloseIcon className='h-5 w-5' />
          </Button>
        ) : null}
      </div>

      <nav aria-label='Views' className='px-3 pt-3'>
        <button
          type='button'
          onClick={onSelectSummary}
          aria-current={view === 'summary' ? 'page' : undefined}
          className={cn(
            'focus-ring flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
            view === 'summary'
              ? 'bg-accent-soft text-accent'
              : 'text-ink-soft hover:bg-surface-2 hover:text-ink',
          )}
        >
          <ChartBarIcon className='h-4 w-4 shrink-0' />
          <span>Summary</span>
        </button>
      </nav>

      <div className='mt-4 flex items-center justify-between gap-2 px-4'>
        <p className='eyebrow'>Questions · {records.length}</p>
        {gradingMode && records.length > 0 ? (
          <p className='shrink-0 text-[11px] font-medium tabular-nums text-ink-soft'>
            {gradedCount} / {records.length} graded
          </p>
        ) : null}
      </div>

      <nav
        aria-label='Questions'
        className='mt-1.5 min-h-0 flex-1 overflow-y-auto px-2 pb-4'
      >
        {records.length === 0 ? (
          <p className='px-3 py-2 text-xs italic text-ink-faint'>No questions</p>
        ) : (
          <div className='flex flex-col gap-0.5'>
            {records.map((record, index) => {
              const selected = view === 'question' && selectedIndex === index;
              const questionText = prettyText(record.question).trim();
              const missing = getMissingInfo(record);

              // Build a compact visible list plus a fuller tooltip.
              const missingNames: string[] = [];
              const missingDetails: string[] = [];
              if (missing.groundTruthFields.length > 0) {
                missingNames.push('Ground truth');
                missingDetails.push(
                  `Ground truth: ${describeFields(missing.groundTruthFields)}`,
                );
              }
              for (const missingAgent of missing.agents) {
                missingNames.push(missingAgent.agent.name);
                missingDetails.push(
                  `${missingAgent.agent.name}: ${describeFields(missingAgent.fields)}`,
                );
              }

              const gradeRow = grades[index];
              const ungradedNames =
                gradingMode && gradeRow
                  ? getUngradedAgents(rubric, gradeRow).map((agent) => agent.name)
                  : [];
              const ungradedLabel =
                ungradedNames.length === 0
                  ? ''
                  : ungradedNames.length === AGENTS.length
                    ? 'Ungraded: all'
                    : `Ungraded: ${ungradedNames.join(', ')}`;

              return (
                <button
                  key={index}
                  type='button'
                  onClick={() => onSelectQuestion(index)}
                  aria-current={selected ? 'page' : undefined}
                  className={cn(
                    'focus-ring group relative flex w-full gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors',
                    selected ? 'bg-accent-soft' : 'hover:bg-surface-2',
                  )}
                >
                  {selected ? (
                    <span
                      aria-hidden='true'
                      className='absolute inset-y-2 left-0 w-[3px] rounded-full bg-accent'
                    />
                  ) : null}

                  <span
                    className={cn(
                      'w-5 shrink-0 pt-0.5 text-[11px] font-semibold tabular-nums',
                      selected ? 'text-accent' : 'text-ink-faint',
                    )}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className='min-w-0 flex-1'>
                    <span
                      className={cn(
                        'line-clamp-2 block text-[13px] leading-snug',
                        questionText ? 'font-medium text-ink' : 'italic text-ink-faint',
                      )}
                    >
                      {questionText || 'Question text not present'}
                    </span>

                    {missingNames.length > 0 ? (
                      <span
                        title={missingDetails.join('; ')}
                        className='mt-1.5 flex items-start gap-1 text-[11px] font-medium leading-tight text-warning'
                      >
                        <AlertTriangleIcon className='mt-px h-3 w-3 shrink-0' />
                        <span>Missing: {missingNames.join(', ')}</span>
                      </span>
                    ) : null}

                    {ungradedLabel ? (
                      <span className='mt-1.5 flex items-start gap-1.5 text-[11px] font-medium leading-tight text-ink-soft'>
                        <span
                          aria-hidden='true'
                          className='mt-[3px] h-2 w-2 shrink-0 rounded-full border border-ink-faint'
                        />
                        <span>{ungradedLabel}</span>
                      </span>
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </nav>
    </div>
  );
}
