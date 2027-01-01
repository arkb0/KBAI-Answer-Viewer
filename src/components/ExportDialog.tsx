import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { AgentKey, ExportFilter, GradeChoice, RawRecord } from '@/types';
import { AGENTS } from '@/lib/agents';
import { countMatchingQuestions } from '@/lib/export';
import { cn } from '@/utils/cn';
import { Button } from './Button';
import { CloseIcon, DownloadIcon } from './icons';

interface ExportDialogProps {
  records: RawRecord[];
  onClose: () => void;
  onExport: (filter: ExportFilter) => void;
}

const FILTER_CHOICES: ReadonlyArray<{ value: GradeChoice; label: string }> = [
  { value: 'correct', label: 'Correct' },
  { value: 'incorrect', label: 'Incorrect' },
];

/**
 * Export options and correctness filters. Each agent may be constrained to
 * Correct or Incorrect (never both); constraints across agents combine with AND.
 * With no boxes ticked every question is exported.
 */
export function ExportDialog({ records, onClose, onExport }: ExportDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState<ExportFilter>({});
  const matchCount = useMemo(
    () => countMatchingQuestions(records, filter),
    [records, filter],
  );
  const totalCount = records.length;

  /*
   * Move focus into the dialog on open, keep Tab/Shift+Tab inside it, and put
   * focus back on the button that opened it once the dialog closes.
   */
  useEffect(() => {
    const panel = panelRef.current;
    const trigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panel?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Tab' || !panel) return;

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }

    panel?.addEventListener('keydown', handleKeyDown);
    return () => {
      panel?.removeEventListener('keydown', handleKeyDown);
      trigger?.focus();
    };
  }, []);

  function handleToggle(agentKey: AgentKey, choice: GradeChoice) {
    setFilter((previous) => ({
      ...previous,
      [agentKey]: previous[agentKey] === choice ? undefined : choice,
    }));
  }

  /** Keep only ticked conditions so the saved filter is a clean object. */
  function selectedFilter(): ExportFilter {
    const selected: ExportFilter = {};
    for (const agent of AGENTS) {
      const choice = filter[agent.key];
      if (choice) selected[agent.key] = choice;
    }
    return selected;
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4'
      onMouseDown={(event) => {
        // A click on the backdrop (rather than the panel) closes the dialog.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role='dialog'
        aria-modal='true'
        aria-labelledby={titleId}
        tabIndex={-1}
        className='flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl focus:outline-none'
      >
        <div className='flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6'>
          <h2
            id={titleId}
            className='font-serif text-xl font-semibold leading-tight text-ink'
          >
            Export JSON
          </h2>
          <Button
            variant='ghost'
            aria-label='Close export dialog'
            onClick={onClose}
            className='-mr-2 -mt-1 px-2 py-1.5'
          >
            <CloseIcon className='h-5 w-5' />
          </Button>
        </div>

        <div className='min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6'>
          <p className='text-sm leading-relaxed text-ink-soft'>
            No boxes ticked exports every question. Otherwise, a question is included only
            when it satisfies every ticked condition.
          </p>

          <div className='mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2'>
            {AGENTS.map((agent) => {
              const chosen = filter[agent.key];
              return (
                <fieldset
                  key={agent.key}
                  className='rounded-xl border border-line px-3.5 pb-3 pt-2'
                >
                  <legend className='px-1 text-sm font-semibold text-ink'>
                    {agent.name}
                  </legend>
                  <div className='mt-1 flex flex-wrap gap-x-5 gap-y-2'>
                    {FILTER_CHOICES.map((option) => {
                      const checked = chosen === option.value;
                      const blocked = chosen !== undefined && !checked;
                      return (
                        <label
                          key={option.value}
                          title={
                            blocked
                              ? 'Correct and Incorrect cannot both be ticked for the same agent.'
                              : undefined
                          }
                          className={cn(
                            'flex items-start gap-2 text-sm leading-snug',
                            blocked
                              ? 'cursor-not-allowed text-ink-faint'
                              : 'cursor-pointer text-ink',
                          )}
                        >
                          <input
                            type='checkbox'
                            checked={checked}
                            disabled={blocked}
                            onChange={() => handleToggle(agent.key, option.value)}
                            className='mt-0.5 h-4 w-4 shrink-0'
                          />
                          <span>{option.label}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>

          <p className='mt-4 text-sm font-medium leading-relaxed text-ink' aria-live='polite'>
            {matchCount === 0
              ? 'No questions match these filters.'
              : `${matchCount} of ${totalCount} ${
                  totalCount === 1 ? 'question' : 'questions'
                } will be exported.`}
          </p>
        </div>

        <div className='flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-4 sm:px-6'>
          <Button variant='ghost' onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant='primary'
            disabled={matchCount === 0}
            onClick={() => onExport(selectedFilter())}
          >
            <DownloadIcon className='h-4 w-4' />
            Export JSON
          </Button>
        </div>
      </div>
    </div>
  );
}
