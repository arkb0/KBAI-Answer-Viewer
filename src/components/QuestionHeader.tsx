import type { RawRecord } from '@/types';
import { prettyText, toText } from '@/lib/text';
import { MissingNotice } from './Badges';

/**
 * The question itself plus the useful provenance fields. Unknown extra fields
 * are ignored here but preserved when the dataset is exported.
 */
export function QuestionHeader({ record }: { record: RawRecord }) {
  const questionText = prettyText(record.question);
  const hasQuestion = questionText.trim() !== '';

  const metadata = [
    { label: 'Source', value: toText(record.source).trim() },
    { label: 'Type', value: toText(record.question_type).trim() },
    { label: 'Skill', value: toText(record.orchestrator_chosen_skill).trim() },
  ].filter((item) => item.value !== '');

  return (
    <header>
      {metadata.length > 0 ? (
        <div className='flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ink-soft'>
          {metadata.map((item) => (
            <span key={item.label} className='flex min-w-0 items-baseline gap-1.5'>
              <span className='eyebrow shrink-0'>{item.label}</span>
              <span className='break-words leading-snug'>{item.value}</span>
            </span>
          ))}
        </div>
      ) : null}

      {hasQuestion ? (
        <h2 className='mt-3 whitespace-pre-wrap break-words font-serif text-[1.45rem] font-medium leading-snug tracking-[-0.01em] text-ink sm:text-[1.7rem]'>
          {questionText}
        </h2>
      ) : (
        <div className='mt-3 flex flex-wrap items-center gap-2'>
          <span className='font-serif text-lg italic text-ink-faint'>Question text</span>
          <MissingNotice />
        </div>
      )}
    </header>
  );
}
