import { useLayoutEffect, useRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

type AutoTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'rows'> & {
  /** Tailwind min-height utility, e.g. `min-h-11` for an answer or `min-h-36` for an explanation. */
  minHeightClass?: string;
};

/**
 * A textarea that grows to fit its complete content, so edited answers and
 * explanations are printed in full without an inner scrollbar.
 */
export function AutoTextarea({
  value,
  className,
  minHeightClass = 'min-h-24',
  onChange,
  ...props
}: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    const resize = () => {
      // Reset first so the box can shrink when text is removed.
      element.style.height = 'auto';
      // scrollHeight excludes borders; add the 1px top and bottom borders.
      element.style.height = `${element.scrollHeight + 2}px`;
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [value]);

  return (
    <textarea
      {...props}
      ref={ref}
      rows={1}
      value={value}
      onChange={onChange}
      className={cn(
        'focus-ring block w-full resize-none overflow-hidden rounded-xl border border-line bg-canvas px-3.5 py-3 text-sm leading-6 text-ink transition-colors placeholder:text-ink-faint focus:border-accent',
        minHeightClass,
        className,
      )}
    />
  );
}
