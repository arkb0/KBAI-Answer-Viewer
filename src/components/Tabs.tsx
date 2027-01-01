import type { KeyboardEvent, ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface TabItem<K extends string> {
  key: K;
  content: ReactNode;
  /** Optional explicit accessible name; without it the tab's content is used. */
  ariaLabel?: string;
}

interface TabsProps<K extends string> {
  items: ReadonlyArray<TabItem<K>>;
  value: K;
  onChange: (key: K) => void;
  ariaLabel: string;
  /** Shared with the surrounding page so tab and tabpanel ids can be linked. */
  idPrefix: string;
  className?: string;
}

/**
 * A small tabs implementation with roving tab index and arrow/Home/End keys.
 * The caller renders the single tabpanel below and links it using `idPrefix`.
 */
export function Tabs<K extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  idPrefix,
  className,
}: TabsProps<K>) {
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const navigationKeys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
    if (!navigationKeys.includes(event.key)) return;

    const tabs = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('button[role="tab"]'),
    );
    const current = tabs.indexOf(document.activeElement as HTMLButtonElement);
    if (current === -1) return;

    let next = current;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      next = (current + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      next = (current - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      next = 0;
    } else if (event.key === 'End') {
      next = tabs.length - 1;
    }

    event.preventDefault();
    const target = tabs[next];
    if (!target) return;
    target.focus();
    target.click();
  }

  return (
    <div
      role='tablist'
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        'grid gap-1 rounded-2xl border border-line bg-surface-2 p-1 sm:gap-1.5',
        className,
      )}
    >
      {items.map((item) => {
        const selected = item.key === value;
        return (
          <button
            key={item.key}
            type='button'
            role='tab'
            id={`${idPrefix}-tab-${item.key}`}
            aria-selected={selected}
            aria-controls={`${idPrefix}-panel-${item.key}`}
            aria-label={item.ariaLabel}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(item.key)}
            className={cn(
              'focus-ring min-w-0 rounded-xl px-2.5 py-2.5 text-left transition-colors sm:px-3',
              selected
                ? 'bg-tab-active text-ink shadow-sm ring-1 ring-line-strong'
                : 'text-ink-soft hover:bg-surface-3 hover:text-ink',
            )}
          >
            {item.content}
          </button>
        );
      })}
    </div>
  );
}
