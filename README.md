# KBAI Answer Review

A single-page React + TypeScript tool for reviewing True/False answers from four agents
(GPT, Rubric-SP, Ivy, Ivy-JW) against an expert-vetted ground truth, and for grading
those answers with a YAML-defined rubric.

## Run

```bash
npm install
npm run dev      # development server
npm run build    # production bundle in dist/index.html (single file)
```

The only runtime dependency beyond React is `yaml`, used to read `src/rubric.yaml`.
`src/lib/ensure.ts` holds the small guard helper used for validation.

## Data shape

Upload a JSON array of question objects with the fields shown below. Missing fields are
allowed and are displayed as **Not present in dataset**. Extra fields are preserved in the
export.

```json
{
  "question": "…",
  "source": "…",
  "question_type": "exam-like-flattened",
  "ground_truth_answer": "True",
  "ground_truth_explanation": "…",
  "gpt_answer": "True",
  "gpt_explanation": "…",
  "rubric_sp_answer": "True",
  "rubric_sp_explanation": "…",
  "ivy_answer": "True",
  "ivy_explanation": "…",
  "ivy_jw_answer": "True",
  "ivy_jw_explanation": "…",
  "orchestrator_chosen_skill": "…"
}
```

The app opens with `src/data/sampleQuestions.json`. Use **Load JSON** to replace it.

## Review mode (grading mode off)

- The ground truth sits at the top of each question and is read-only.
- One tab per agent that supplied an answer; the selected agent's answer and explanation
  are editable and export verbatim. An agent with no answer at all (as opposed to a wrong
  answer) has no tab, because there is nothing to review.
- Each agent is marked **Correct** or **Incorrect** by comparing its answer with the ground
  truth, ignoring case and outer whitespace. Explanations never affect correctness.
  **No answer** and **Not comparable** cover missing agent answers and missing ground truth.
- The sidebar flags questions with missing answer or explanation fields.

## Grading mode

- All answers and explanations are read-only. One tab is shown per answer: Ground truth
  plus each agent that supplied an answer.
- On wide screens the question and the selected answer sit in the left column while the
  rubric fills the right column; on narrow screens the rubric stacks below the answer.
- On the Ground truth tab the rubric is a reference table; on each agent tab it is
  interactive and the agent's score is shown with the total.
- Click a score cell to set it; click the chosen cell again to clear it. The total is the
  sum of the criteria and stays **UNGRADED** until every criterion has a score
  (`require_all_criteria`). Tags are multi-select; tags restricted by `applies_to` are only
  offered to the listed agents.
- The sidebar shows which agents are still ungraded for each question.

## Rubric

`src/rubric.yaml` is the single source of truth for the rubric title, id, scale, criteria
and their level descriptors, qualitative tags, comments box and total. Changing the YAML
changes the UI and the export field names; no rubric text is duplicated in the components.
Criterion export keys come from the last segment of each criterion `id` (so
`course_grounding` becomes `score_grounding`), falling back to the full id if two criteria
share a last segment.

## Export

**Export JSON** writes a file named `<source>-export.json`.

- With no filter boxes ticked, every question is exported.
- Filters are grouped per agent (`Correct` / `Incorrect`). `Correct` and `Incorrect` for
  the same agent are mutually exclusive (tick one to switch); ticked conditions across
  agents combine with AND, and only questions satisfying all of them are included.
- Each exported question keeps its original fields and gains these grade fields for each
  agent prefix (`gpt`, `rubric_sp`, `ivy`, `ivy_jw`). An agent with no answer at all is
  never graded, so none of its grade fields are written:
  - `<prefix>_score_total`
  - `<prefix>_score_<criterion key>` (e.g. `gpt_score_grounding`)
  - `<prefix>_qualitative_tags` (comma-separated ids, empty when none)
  - `<prefix>_misc_comments` (empty when none)

Any score not assigned is exported as the string `"UNGRADED"`. Uploading a file that
already contains grade fields restores the valid ones; unknown tags and invalid scores are
discarded.

## Notes

- Edits and grades live in memory until exported. The browser asks for confirmation before
  a reload or tab close when there are unsaved changes, but loading another file replaces
  the current working copy.
- Light and dark themes follow the operating system preference. Colours are defined once in
  `src/index.css`: the Agrarian palette supplies the light accent, with a dark counterpart
  defined alongside it.
