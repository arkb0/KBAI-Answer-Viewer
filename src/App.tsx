import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import sampleQuestions from '@/data/sampleQuestions.json';
import type {
  AgentKey,
  AppView,
  ExportFilter,
  GradeTable,
  PanelKey,
  RawRecord,
} from '@/types';
import { hasUserEdits } from '@/lib/correctness';
import { parseDataset, validateDataset } from '@/lib/dataset';
import { buildExport, buildExportFileName, downloadJsonFile } from '@/lib/export';
import {
  allowMultipleTagSelection,
  hasAnyGradeData,
  hydrateGrades,
  toggleGradeTag,
  updateAgentGrade,
} from '@/lib/grades';
import { rubric } from '@/lib/rubric';
import { errorMessage } from '@/lib/text';
import { cn } from '@/utils/cn';
import { Button } from '@/components/Button';
import { ExportDialog } from '@/components/ExportDialog';
import { AlertTriangleIcon, CloseIcon, UploadIcon } from '@/components/icons';
import { QuestionPage } from '@/components/QuestionPage';
import { Sidebar } from '@/components/Sidebar';
import { SummaryPage } from '@/components/SummaryPage';
import { TopBar } from '@/components/TopBar';

/*
 * The app opens with a worked sample dataset so every view is populated.
 * The sample is validated through the same path as an uploaded file, and any
 * grade fields found in an uploaded file are restored by `hydrateGrades`.
 */
const INITIAL_FILE_NAME = 'sample-questions.json';
const INITIAL_RECORDS = validateDataset(sampleQuestions);
const INITIAL_GRADES = hydrateGrades(INITIAL_RECORDS, rubric);

function ErrorNotice({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <div
      role='alert'
      className='mb-5 flex items-start gap-2.5 rounded-xl bg-danger-soft px-4 py-3 text-sm leading-relaxed text-danger'
    >
      <AlertTriangleIcon className='mt-0.5 h-4 w-4 shrink-0' />
      <p className='min-w-0 flex-1 break-words'>{message}</p>
      <button
        type='button'
        aria-label='Dismiss error'
        onClick={onDismiss}
        className='focus-ring -m-1 shrink-0 rounded-md p-1 text-danger transition-colors hover:bg-surface-2'
      >
        <CloseIcon className='h-4 w-4' />
      </button>
    </div>
  );
}

function EmptyState({ onLoadClick }: { onLoadClick: () => void }) {
  return (
    <section className='rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8'>
      <h2 className='font-serif text-xl font-semibold leading-tight text-ink'>
        No questions to display
      </h2>
      <p className='mt-1.5 max-w-xl text-sm leading-relaxed text-ink-soft'>
        Load a JSON array of questions to review or grade their answers.
      </p>
      <Button variant='primary' onClick={onLoadClick} className='mt-5'>
        <UploadIcon className='h-4 w-4' />
        Load JSON
      </Button>
    </section>
  );
}

export default function App() {
  const [records, setRecords] = useState<RawRecord[]>(INITIAL_RECORDS);
  const [originals, setOriginals] = useState<RawRecord[]>(INITIAL_RECORDS);
  const [grades, setGrades] = useState<GradeTable>(INITIAL_GRADES);
  const [datasetFileName, setDatasetFileName] = useState(INITIAL_FILE_NAME);

  const [view, setView] = useState<AppView>('question');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedAgent, setSelectedAgent] = useState<AgentKey>('gpt');
  const [gradingPanel, setGradingPanel] = useState<PanelKey>('gpt');
  const [gradingMode, setGradingMode] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clamp the index defensively so an empty or replaced dataset can never break a lookup.
  const activeIndex = records.length === 0 ? 0 : Math.min(selectedIndex, records.length - 1);
  const record = records[activeIndex];
  const original = originals[activeIndex];
  const gradeRow = grades[activeIndex];

  const userHasChanges = hasUserEdits(records, originals) || hasAnyGradeData(grades);

  /* ---------------------------------------------------------------------- */
  /* Editing answers and explanations (normal mode only)                    */
  /* ---------------------------------------------------------------------- */

  const handleEditField = useCallback(
    (field: string, value: string) => {
      setRecords((current) =>
        current.map((item, index): RawRecord =>
          index === activeIndex ? { ...item, [field]: value } : item,
        ),
      );
    },
    [activeIndex],
  );

  /* ---------------------------------------------------------------------- */
  /* Grading state                                                          */
  /* ---------------------------------------------------------------------- */

  const handleSetScore = useCallback(
    (agentKey: AgentKey, criterionId: string, score: number | undefined) => {
      setGrades((current) =>
        updateAgentGrade(current, activeIndex, agentKey, (grade) => {
          const criteria = { ...grade.criteria };
          if (score === undefined) {
            delete criteria[criterionId];
          } else {
            criteria[criterionId] = score;
          }
          return { ...grade, criteria };
        }),
      );
    },
    [activeIndex],
  );

  const handleToggleTag = useCallback(
    (agentKey: AgentKey, tagId: string) => {
      const allowMultiple = allowMultipleTagSelection(rubric);
      setGrades((current) =>
        updateAgentGrade(current, activeIndex, agentKey, (grade) =>
          toggleGradeTag(grade, tagId, allowMultiple),
        ),
      );
    },
    [activeIndex],
  );

  const handleSetComment = useCallback(
    (agentKey: AgentKey, comment: string) => {
      setGrades((current) =>
        updateAgentGrade(current, activeIndex, agentKey, (grade) => ({
          ...grade,
          comment,
        })),
      );
    },
    [activeIndex],
  );

  /**
   * Grading mode hides every editing control for answers and explanations.
   * The active agent carries over in both directions so the reviewer does not
   * lose their place; the ground-truth tab falls back to the first agent when
   * leaving grading mode.
   */
  function handleToggleGrading(next: boolean) {
    setGradingMode(next);
    if (next) {
      setGradingPanel(selectedAgent);
    } else {
      setSelectedAgent(gradingPanel === 'ground_truth' ? 'gpt' : gradingPanel);
    }
  }

  /* ---------------------------------------------------------------------- */
  /* Navigation and dataset actions                                         */
  /* ---------------------------------------------------------------------- */

  function openQuestion(index: number) {
    setSelectedIndex(index);
    setView('question');
    setSidebarOpen(false);
  }

  function openSummary() {
    setView('summary');
    setSidebarOpen(false);
  }

  function requestLoad() {
    fileInputRef.current?.click();
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Reset immediately so selecting the same file again still fires onChange.
    event.target.value = '';
    if (!file) return;

    try {
      const loadedRecords = parseDataset(await file.text());
      const loadedGrades = hydrateGrades(loadedRecords, rubric);

      // A new file replaces the current working copy; export first to keep edits or grades.
      setRecords(loadedRecords);
      setOriginals(loadedRecords);
      setGrades(loadedGrades);
      setDatasetFileName(file.name || 'questions.json');
      setSelectedIndex(0);
      setSelectedAgent('gpt');
      setGradingPanel('gpt');
      setView('question');
      setLoadError(null);
      setSidebarOpen(false);
      setExportOpen(false);
    } catch (error) {
      setLoadError(`Could not load ${file.name || 'the file'}: ${errorMessage(error)}`);
    }
  }

  function handleExport(filter: ExportFilter) {
    const data = buildExport(records, grades, rubric, filter);
    downloadJsonFile(data, buildExportFileName(datasetFileName));
    setExportOpen(false);
  }

  /* ---------------------------------------------------------------------- */
  /* Keyboard handling and accidental-leave guard                           */
  /* ---------------------------------------------------------------------- */

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setSidebarOpen(false);
      setExportOpen(false);
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Edits and grades exist only in memory until they are exported, so ask the
  // browser to confirm before a reload or tab close would discard them.
  useEffect(() => {
    if (!userHasChanges) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = '';
    }

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [userHasChanges]);

  /* ---------------------------------------------------------------------- */
  /* Render                                                                 */
  /* ---------------------------------------------------------------------- */

  return (
    <div className='flex h-dvh overflow-hidden bg-canvas text-ink'>
      {/* Fixed desktop navigation rail. */}
      <aside className='hidden w-72 shrink-0 border-r border-line bg-surface lg:flex xl:w-80'>
        <Sidebar
          records={records}
          grades={grades}
          gradingMode={gradingMode}
          view={view}
          selectedIndex={activeIndex}
          onSelectQuestion={openQuestion}
          onSelectSummary={openSummary}
        />
      </aside>

      <div className='flex min-w-0 flex-1 flex-col'>
        <TopBar
          view={view}
          hasRecords={records.length > 0}
          selectedNumber={activeIndex + 1}
          fileName={datasetFileName}
          gradingMode={gradingMode}
          onToggleGrading={handleToggleGrading}
          onLoadClick={requestLoad}
          onExportClick={() => setExportOpen(true)}
          onOpenSidebar={() => setSidebarOpen(true)}
        />

        <main className='min-h-0 flex-1 overflow-y-auto'>
          {/*
            Grading mode shows the answer and the rubric side by side, so its
            container is wider than the single-column reading layout.
          */}
          <div
            className={cn(
              'mx-auto w-full px-5 py-6 sm:px-8 sm:py-8',
              gradingMode && view === 'question' ? 'max-w-7xl' : 'max-w-3xl',
            )}
          >
            {loadError ? (
              <ErrorNotice message={loadError} onDismiss={() => setLoadError(null)} />
            ) : null}

            {records.length === 0 ? (
              <EmptyState onLoadClick={requestLoad} />
            ) : view === 'summary' ? (
              <SummaryPage records={records} />
            ) : record && original && gradeRow ? (
              <QuestionPage
                record={record}
                original={original}
                gradeRow={gradeRow}
                gradingMode={gradingMode}
                selectedAgent={selectedAgent}
                onSelectAgent={setSelectedAgent}
                gradingPanel={gradingPanel}
                onSelectGradingPanel={setGradingPanel}
                onEditField={handleEditField}
                onSetScore={handleSetScore}
                onToggleTag={handleToggleTag}
                onSetComment={handleSetComment}
              />
            ) : null}
          </div>
        </main>
      </div>

      {/* Mobile navigation drawer. The desktop rail above is hidden below lg. */}
      {sidebarOpen ? (
        <div className='fixed inset-0 z-40 lg:hidden'>
          <button
            type='button'
            aria-label='Close navigation'
            tabIndex={-1}
            onClick={() => setSidebarOpen(false)}
            className='absolute inset-0 h-full w-full cursor-default bg-black/45'
          />
          <aside
            aria-label='Question navigation'
            className='absolute inset-y-0 left-0 flex w-72 max-w-[86vw] flex-col border-r border-line bg-surface shadow-xl'
          >
            <Sidebar
              records={records}
              grades={grades}
              gradingMode={gradingMode}
              view={view}
              selectedIndex={activeIndex}
              onSelectQuestion={openQuestion}
              onSelectSummary={openSummary}
              onClose={() => setSidebarOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      {exportOpen ? (
        <ExportDialog
          records={records}
          onClose={() => setExportOpen(false)}
          onExport={handleExport}
        />
      ) : null}

      {/* Kept outside the conditional views so the same file input can be reused. */}
      <input
        ref={fileInputRef}
        type='file'
        accept='.json,application/json'
        className='hidden'
        onChange={handleFileChange}
      />
    </div>
  );
}
