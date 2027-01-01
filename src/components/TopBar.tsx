import type { AppView } from '@/types';
import { cn } from '@/utils/cn';
import { Button } from './Button';
import { Toggle } from './Toggle';
import { DownloadIcon, MenuIcon, UploadIcon } from './icons';

interface TopBarProps {
  view: AppView;
  hasRecords: boolean;
  selectedNumber: number;
  fileName: string;
  gradingMode: boolean;
  onToggleGrading: (next: boolean) => void;
  onLoadClick: () => void;
  onExportClick: () => void;
  onOpenSidebar: () => void;
}

/** Sticky header with the page title, grading-mode switch and dataset actions. */
export function TopBar({
  view,
  hasRecords,
  selectedNumber,
  fileName,
  gradingMode,
  onToggleGrading,
  onLoadClick,
  onExportClick,
  onOpenSidebar,
}: TopBarProps) {
  const title = !hasRecords
    ? 'No questions'
    : view === 'summary'
      ? 'Summary'
      : `Question ${String(selectedNumber).padStart(2, '0')}`;

  return (
    <header className='border-b border-line bg-surface'>
      <div
        className={cn(
          'mx-auto flex w-full flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3 sm:px-8',
          gradingMode && view === 'question' ? 'max-w-7xl' : 'max-w-3xl',
        )}
      >
        <div className='flex min-w-0 flex-1 basis-full items-center gap-2 sm:basis-0'>
          <Button
            variant='ghost'
            aria-label='Open question navigation'
            onClick={onOpenSidebar}
            className='-ml-2 px-2 py-1.5 lg:hidden'
          >
            <MenuIcon className='h-5 w-5' />
          </Button>
          <div className='min-w-0'>
            <h1 className='truncate text-[15px] font-semibold leading-tight text-ink'>
              {title}
            </h1>
            <p className='truncate text-[11px] leading-tight text-ink-faint'>{fileName}</p>
          </div>
        </div>

        <div className='flex flex-wrap items-center gap-x-1.5 gap-y-2 sm:ml-auto sm:gap-x-2'>
          <Toggle label='Grading mode' checked={gradingMode} onChange={onToggleGrading} />

          <Button onClick={onLoadClick} className='px-3 py-2'>
            <UploadIcon className='h-4 w-4' />
            <span className='sm:hidden'>Load</span>
            <span className='hidden sm:inline'>Load JSON</span>
          </Button>

          <Button
            variant='primary'
            disabled={!hasRecords}
            onClick={onExportClick}
            className='px-3 py-2'
          >
            <DownloadIcon className='h-4 w-4' />
            <span className='sm:hidden'>Export</span>
            <span className='hidden sm:inline'>Export JSON</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
