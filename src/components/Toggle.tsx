import { cn } from '@/utils/cn';

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

/** A labelled switch. The whole label + track is a single button. */
export function Toggle({ label, checked, onChange }: ToggleProps) {
  return (
    <button
      type='button'
      role='switch'
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'focus-ring inline-flex shrink-0 items-center gap-2 rounded-lg px-1.5 py-1.5 text-sm font-medium transition-colors',
        checked ? 'text-ink' : 'text-ink-soft hover:text-ink',
      )}
    >
      <span>{label}</span>
      <span
        aria-hidden='true'
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors',
          checked ? 'border-accent-solid bg-accent-solid' : 'border-line-strong bg-surface-2',
        )}
      >
        <span
          className={cn(
            'absolute left-0.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full bg-white shadow-sm transition-transform',
            checked ? 'translate-x-[16px]' : 'translate-x-0',
          )}
        />
      </span>
    </button>
  );
}
