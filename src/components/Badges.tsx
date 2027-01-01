import type { AgentStatus } from '@/types';
import { STATUS_DESCRIPTIONS, STATUS_LABELS } from '@/lib/correctness';
import { cn } from '@/utils/cn';
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  CircleHelpIcon,
  CircleMinusIcon,
  CrossCircleIcon,
  LockIcon,
} from './icons';

type Tone = 'success' | 'danger' | 'warning' | 'neutral';

const STATUS_TONES: Record<AgentStatus, Tone> = {
  correct: 'success',
  incorrect: 'danger',
  missing: 'warning',
  unknown: 'neutral',
};

const STATUS_ICONS = {
  correct: CheckCircleIcon,
  incorrect: CrossCircleIcon,
  missing: CircleMinusIcon,
  unknown: CircleHelpIcon,
} as const;

const TOKEN_TEXT: Record<Tone, string> = {
  success: 'text-success',
  danger: 'text-danger',
  warning: 'text-warning',
  neutral: 'text-ink-soft',
};

const TONE_BADGE: Record<Tone, string> = {
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
  neutral: 'bg-surface-2 text-ink-soft',
};

/** Icon + label used inside tabs and other tight spots. */
export function StatusInline({
  status,
  className,
}: {
  status: AgentStatus;
  className?: string;
}) {
  const Icon = STATUS_ICONS[status];
  return (
    <span
      title={STATUS_DESCRIPTIONS[status]}
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium leading-none',
        TOKEN_TEXT[STATUS_TONES[status]],
        className,
      )}
    >
      <Icon className='h-3.5 w-3.5 shrink-0' />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

/** A fuller pill used beside an agent's name in the answer panel. */
export function StatusBadge({ status }: { status: AgentStatus }) {
  const Icon = STATUS_ICONS[status];
  return (
    <span
      title={STATUS_DESCRIPTIONS[status]}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold leading-none',
        TONE_BADGE[STATUS_TONES[status]],
      )}
    >
      <Icon className='h-3.5 w-3.5 shrink-0' />
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}

/** Unambiguous marker that a field is absent (or blank) in the source dataset. */
export function MissingNotice({ className }: { className?: string }) {
  return (
    <span
      title='This field is absent or blank in the dataset.'
      className={cn(
        'inline-flex items-center gap-1 rounded-md bg-warning-soft px-1.5 py-0.5 text-[11px] font-medium leading-tight text-warning',
        className,
      )}
    >
      <AlertTriangleIcon className='h-3 w-3 shrink-0' />
      <span>Not present in dataset</span>
    </span>
  );
}

/** Marker for a value that differs from the imported dataset. */
export function EditedNotice() {
  return (
    <span className='inline-flex items-center rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium leading-tight text-accent'>
      Edited
    </span>
  );
}

/** Read-only marker for the ground truth and for every field in grading mode. */
export function ReadOnlyNotice({
  label = 'Read-only',
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-medium leading-tight text-ink-soft',
        className,
      )}
    >
      <LockIcon className='h-3 w-3 shrink-0' />
      <span>{label}</span>
    </span>
  );
}
