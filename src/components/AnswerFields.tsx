import { useId } from 'react';
import type { RawRecord } from '@/types';
import { isMissingValue, prettyText } from '@/lib/text';
import { cn } from '@/utils/cn';
import { AutoTextarea } from './AutoTextarea';
import { EditedNotice, MissingNotice } from './Badges';

/* -------------------------------------------------------------------------- */
/* Read-only printing (ground truth and grading mode)                         */
/* -------------------------------------------------------------------------- */

interface ReadOnlyAnswerFieldsProps {
  record: RawRecord;
  answerField: string;
  explanationField: string;
  /** When supplied, fields that differ from the imported text get an "Edited" marker. */
  original?: RawRecord;
}

function ReadOnlyField({
  label,
  value,
  edited,
  emphasize = false,
}: {
  label: string;
  value: unknown;
  edited: boolean;
  emphasize?: boolean;
}) {
  const missing = isMissingValue(value);
  const text = prettyText(value);

  return (
    <div>
      <div className='flex flex-wrap items-center gap-2'>
        <span className='eyebrow'>{label}</span>
        {edited ? <EditedNotice /> : null}
      </div>
      <div className='mt-1.5'>
        {missing ? (
          <MissingNotice />
        ) : (
          <p
            className={cn(
              'whitespace-pre-wrap break-words text-ink',
              emphasize ? 'text-base font-medium leading-7' : 'text-[15px] leading-7',
            )}
          >
            {text}
          </p>
        )}
      </div>
    </div>
  );
}

/** Non-editable answer + explanation. Used for the ground truth and every grading-mode tab. */
export function ReadOnlyAnswerFields({
  record,
  answerField,
  explanationField,
  original,
}: ReadOnlyAnswerFieldsProps) {
  return (
    <div className='space-y-5'>
      <ReadOnlyField
        label='Answer'
        value={record[answerField]}
        edited={
          original ? prettyText(record[answerField]) !== prettyText(original[answerField]) : false
        }
        emphasize
      />
      <ReadOnlyField
        label='Explanation'
        value={record[explanationField]}
        edited={
          original
            ? prettyText(record[explanationField]) !== prettyText(original[explanationField])
            : false
        }
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Editable printing (normal mode, agents only)                               */
/* -------------------------------------------------------------------------- */

interface EditableAnswerFieldsProps {
  record: RawRecord;
  original: RawRecord;
  answerField: string;
  explanationField: string;
  onChange: (field: string, value: string) => void;
}

function EditableField({
  label,
  field,
  record,
  original,
  onChange,
  minHeightClass,
}: {
  label: string;
  field: string;
  record: RawRecord;
  original: RawRecord;
  onChange: (field: string, value: string) => void;
  minHeightClass: string;
}) {
  const id = useId();
  const current = record[field];
  const missing = isMissingValue(current);
  const edited = prettyText(current) !== prettyText(original[field]);

  return (
    <div>
      <div className='flex flex-wrap items-center justify-between gap-x-2 gap-y-1'>
        <label htmlFor={id} className='text-sm font-semibold text-ink'>
          {label}
        </label>
        <div className='flex flex-wrap items-center gap-1.5'>
          {missing ? <MissingNotice /> : null}
          {edited ? <EditedNotice /> : null}
        </div>
      </div>

      <AutoTextarea
        id={id}
        value={prettyText(current)}
        onChange={(event) => onChange(field, event.target.value)}
        minHeightClass={minHeightClass}
        className='mt-2'
      />
    </div>
  );
}

/**
 * Editable answer + explanation for the active agent. The ground truth never
 * uses this component, and grading mode replaces it with ReadOnlyAnswerFields.
 */
export function EditableAnswerFields({
  record,
  original,
  answerField,
  explanationField,
  onChange,
}: EditableAnswerFieldsProps) {
  return (
    <div className='space-y-5'>
      <EditableField
        label='Answer'
        field={answerField}
        record={record}
        original={original}
        onChange={onChange}
        minHeightClass='min-h-[3.25rem]'
      />
      <EditableField
        label='Explanation'
        field={explanationField}
        record={record}
        original={original}
        onChange={onChange}
        minHeightClass='min-h-[10rem]'
      />
    </div>
  );
}
