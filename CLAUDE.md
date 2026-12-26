# CLAUDE.md — Angular Field Guide

## Scope note

This is a **personal learning project**, kept in its own repository.

Any ticket-based conventions from a parent workspace **do not apply here**: no ticket-number markers in code, no ticket changelog lines, no spec files, and no asking for ticket numbers. Write normal comments.

## What it is

A static, visual site of Angular (v22) and AngularJS (1.8.3) tips, tricks, commands and techniques, from beginner to advanced. Every lesson has an animation you step through to see the difference. **`PLAN.md` is the source of truth** for decisions, phases, open questions and the workflow for writing lessons with subagents.

## Structure

| File | Holds |
|---|---|
| `index.html` | Shell, plus one `<script>` per written lesson under its track comment. `app.js` is loaded last. |
| `css/styles.css` | Tokens (light and both dark blocks), layout, player, one block per primitive |
| `js/core.js` | `window.AFG` registry: `plan`, `lesson`, `visual`. Also `h()` DOM builder, `highlight()` (ts/html/sh), `codeBlock()`, `store` (wraps localStorage in try/catch) |
| `js/player.js` | `AFG.Player(host, spec)`, `AFG.keyed()` (keyed enter/leave diff) and `AFG.onWidth()` (re-layout on width change) |
| `js/visuals/*.js` | Primitives: `tree`, `terminal`, `marbles`, `flow`, `timeline`. Each file's header comment documents its state shape. |
| `js/lab.js` | `AFG.labDemos` (one spec per primitive) and `AFG.labCode`. Used at `#/lab` and as the preview on planned lessons. |
| `js/glossary.js` | `AFG.glossary` terms and `AFG.gloss(roots, track)`: marks the first use of each term in lesson prose, builds the "Terms" list, runs the floating tooltip |
| `js/study.js` | `AFG.study`: review schedule and backup make/read/merge. No DOM, so `tools/study.test.js` can test it in Node. |
| `js/error-lookup.js` | `AFG.findErrors(text)`: matches pasted text to `AFG.errors` by code, then message, then words. No DOM, tested by `tools/error-lookup.test.js`. |
| `js/bugs.js` | `AFG.bugLines(b)`: splits a challenge into the broken code and the fix. No DOM, tested in `tools/study.test.js`. |
| `js/app.js` | Hash router, nav (level filter, full-text search with snippets), roadmap board with progress and reading time, lesson renderer, bookmarks, notes, code compare tabs, quiz with scores, error lookup (`#/errors`), bug challenges (`#/bugs`), interview practice (`#/practice`), review of missed questions (`#/review`), backup (`#/backup`), What's new (`#/new`), theme |
| `lessons/manifest.js` | Tracks and all planned lessons: `{ id, track, level b/i/a, title, since, visual, what, idea }`. Array order is reading order. |
| `lessons/changelog.js` | `AFG.changes`: the What's new entries, newest first `{ date: 'YYYY-MM-DD', title, items?, lessons? }`. `check.js` checks dates, order and lesson ids. |
| `lessons/errors.js` | `AFG.errors`: the error lookup entries. The header comment documents the fields. |
| `lessons/bugs.js` | `AFG.bugs`: the Spot the bug challenges. The header comment documents the fields and the line marks. |
| `lessons/_template.js` | Lesson content schema. Not loaded. |
| `tools/build-artifact.js` | Inlines everything into `dist/angular-field-guide.html` |
| `tools/selftest.html` + `selftest.js` | Engine self-test, browser only and not deployed. Plays every lesson visual, then jumps to each step from the last one and steps back, and compares the DOM. Open `http://localhost:8767/tools/selftest.html`; results also land in `window.selftest`. |
| `tools/study.test.js` | Tests for `js/study.js` and `js/bugs.js`, also run in CI: `node tools/study.test.js` |
| `tools/error-lookup.test.js` | Tests for the error matcher and every entry's sample message, also run in CI |
| `tools/check.js` | Pre-deploy check, also run in CI. Checks JS syntax, that script and link targets exist, and that lessons match the manifest (loaded, known visual, why, quiz answer index). Draft mode: `node tools/check.js lessons/<track>/<id>.js ...` also checks lesson files not yet in `index.html` (writers use this). |

There is no build step and there are no dependencies. The only external resource is Google Fonts, with system fallbacks.

## Engine rules

- **A visual is a list of states.**
  - The player reduces each step over the one before it. The default reduce is a shallow merge; `terminal` defines its own to append lines.
  - The primitive's `render(ctx, state, {dir, jump, animate})` must be **idempotent**. Rendering any state from any other state must look right, because stepping back and clicking a dot both jump.
  - Animate only through CSS transitions, keyframes or `el.animate()`. Respect `animate: false`, which is set when jumping or when reduced motion is on.
- **Lanes** (`spec.lanes`) step in sync. Use them for every A-vs-B difference.
- **`state.meters`** gives counters on any lane: `[{label, value, tone}]`.
- **New primitive:**
  - add `js/visuals/<name>.js` and its script tag
  - add a CSS block
  - add a demo in `lab.js`
  - list it in `PLAN.md` §5
  - build one only if `tree`, `flow`, `timeline`, `marbles`, `terminal` or `compare` can't tell the lesson
- **Single-lane specs** without a `type` take one automatically:
  - lab specs take the demo's `type`
  - lesson specs take the manifest's `visual`
- **Lanes** must always set `type`.
- **`AFG.h()` flattens nested child arrays,** so `map(() => [dt, dd])` is fine.
- **Highlighter languages:** `ts`/`js`, `html`, `sh`, `json`.
- **Meter tones:** `good`, `bad`, `warn`.
- **Quiz fields are HTML:** quiz `q`, `options` and `why` are all HTML, so escape `<` as `&lt;`.
- **Grid overflow:** lesson grids use `minmax(0,1fr)` with `min-width:0` children. Without that, a long code line widens the page at phone width. Inline `<code>` (outside `<pre>`) and quiz options wrap anywhere for the same reason.
- **`compare` is not a playable visual.** A lesson whose manifest says `compare` must give every lane a `type`; better, set the manifest `visual` to the primitive the lesson uses.
- **Pick the feature, don't fake it.** Each primitive's header comment has the details:
  - timeline: `limits` (fixed dashed lines), `segs` (stacked bar), `axis` (text under the axis). Notes place themselves so they stay in the lane.
  - marbles: `k: 's'` / `'u'` (subscribe / unsubscribe), `spans` (waiting), and items with the same `t` stack.
  - terminal: `t: 'add'` / `'del'` diff lines, `filesLabel`, and file prefixes `+ ` created, `~ ` updated, `- ` deleted. Use `~ ` for a file that already existed.
  - tree: `owner: 'ajs' | 'ng'` for hybrid trees. Rows that change order slide by themselves. Keep `onpush` for real OnPush components.
  - flow: the canvas grows taller and labels shrink to fit small lanes. Short labels still read best.
- **Lane layout:** flow and timeline lanes go under each other when each would get less than 380px. Three timelines always do.
- **Width-dependent layout** goes through `AFG.onWidth(el, fn)`, because the first render can happen before the player is on the page.

## Site features (phase 5 and later)

- **Search** covers each lesson's title, manifest text, prose, step captions, quiz and code. The index is built on the first search. All words must match. A hit outside the title shows a snippet.
- **Progress and quiz scores** live in localStorage (`afg.learned`, `afg.quiz`), per browser. The roadmap shows a bar per track; "Reset progress" clears both, and the review list.
- **Bookmarks and notes** live in `afg.stars` (array of ids) and `afg.notes` (`{id: text}`). Notes are searchable and show in "My list" on the roadmap. "Reset progress" leaves them alone.
- **Review** (`#/review`) lives in `afg.review`: `{'<lesson id>#<question index>': {step, due}}`, or `'bug#<bug id>'` for a bug challenge.
  - A wrong answer in a lesson quiz or in review sets step 0, due the next morning. Right answers move it through 1, 3, 7 and 14 days, then remove it. An early right answer changes nothing.
  - The key uses the question's position, so **don't reorder or insert quiz questions** in a finished lesson: replace one in place or add at the end. Otherwise readers get asked a question they never missed.
  - Review shuffles the answers, so an option must not refer to another by position ("both of the above").
- **Backup** (`#/backup`) exports all six study keys to JSON. Import checks every entry, then only adds: this browser's scores stay, and two different notes are joined. A new study key must be added to `make`, `read`, `merge` and `viewBackup`. If the file format changes in a way old copies can't read, raise `VERSION`.
- **Error lookup** (`#/errors[/<code>]`) shows entries from `lessons/errors.js`.
  - Check cause and fix against the official page (angular.dev/errors, docs.angularjs.org/error) before adding an entry, and take `msg` from what the framework really prints. Set `doc` only when that page exists: NG0103, NG0908, NG01352, NG01914 and NG04002 have none. An unknown code still answers 200 with the home page, so check the page title.
  - Every entry needs a `match` regex. People often paste the message without the code.
  - `$injector:modulerr` only wraps another error, so the matcher puts the inner error first.
- **"Errors and bugs on this topic"** on a lesson page is built from the `lesson` field of `errors.js` and `bugs.js`. Point each entry at the lesson that explains it best.
- **Spot the bug** (`#/bugs[/<id>]`) shows challenges from `lessons/bugs.js`. Solved ids live in `afg.bugs`. A wrong first click, or showing the answer unsolved, adds it to Review.
  - The title and task describe what the user sees and never name the cause.
  - **Run the bug and the fix before adding one**, for example in a temporary page that loads the framework from a CDN. An example that looks broken can work fine: `ng-repeat` over `filter()` does not cause `infdig`, but `map()` to new objects does.
  - Every line that is a fair answer gets a `»`. Keep ids stable.
- **Reading time** is an estimate: prose words / 200 plus code lines / 25, at least 1 minute.
- **Interview practice** (`#/practice[/<track>]`) only reuses each lesson's `what`, `why` and `gotcha`. It adds no new facts, so it needs no separate fact-check.
- **What's new:** add an entry at the top of `lessons/changelog.js` when lessons or features land.
- **Glossary:** add a term as `[key, label, pattern, definition, flags, tracks]` in `js/glossary.js`. Patterns have no capture groups. Only prose is marked (`.lede`, `.why`, `.tips`, `.cmds dd`, `.gotcha`), never code, links or bold labels. After adding a term, sweep the lessons and read each match in context: a word like "guard" or "signal" often appears in its everyday sense. Limit those with a stricter pattern or a `tracks` list. Definitions must be accurate and plain.
- **Accessibility rules:**
  - Code tabs follow the tablist pattern: `aria-selected`, roving `tabindex`, arrow keys.
  - Quiz answers use `aria-disabled`, not `disabled`, so focus stays put. Right/wrong is shown as text and ✓/✗ marks, not colour alone.
  - The closed mobile drawer is `visibility:hidden`, so Tab skips it.
  - Use `.sr-only` for text only screen readers need. Don't put `aria-label` on plain `span`/`small` elements.
  - Keep new text tokens at 4.5:1 contrast or better in light and dark.

## Content rules (staple)

- **Every lesson, tip and command gets a plain-language "Why"** that names the concrete consequence.
- **Re-check versions.** Check `since` tags and API names against angular.dev, docs.angularjs.org and rxjs.dev when writing a lesson. The manifest tags came from a research pass.
- **Show AngularJS first,** then Angular v22, wherever both frameworks have the concept.
- **Run lesson code before shipping it.** Load the framework from a CDN in a temporary page. In the browser (JIT), signal `input()`, `model()` and `output()` fields need `@Input({isSignal: true, …})` / `@Output()` added by hand, because the Angular compiler normally does that.
- **Test claims with the v22 defaults.** OnPush, zoneless, strict templates and `fetch` are all on by default now, and they change the result. For example, NG0100 only appears in `Eager` components, and a stale-screen claim can be wrong because something else in the template redraws it.
- **Animations** have 3–6 steps, with one caption sentence per step.
- **Quizzes** have 3 questions, each with a `why`, and the correct index varies.
- **Escape `<` as `&lt;`** inside HTML string fields. Code `src` fields are raw, because the highlighter escapes them.

## Deploy (GitHub Pages)

- This folder is meant to be its own GitHub repo. `.github/workflows/deploy.yml`:
  - runs `node tools/check.js`, `node tools/study.test.js` and `node tools/error-lookup.test.js`
  - stages `index.html`, `css/`, `js/` and `lessons/` (without `_template.js`) into `_site/`
  - deploys `_site/` with Actions
- In the repo, Pages **Source must be set to "GitHub Actions"**.
- Never use root-absolute paths (`/css/...`). The site is served from `/<repo>/`.
- A new top-level folder the site needs (e.g. `img/`) must be added to the **Stage site** `cp` line in the workflow.
- Per the root rules, Claude runs no git commands here. Push steps are in `README.md` for the user to run.

## Verify after changes

- Run `node tools/check.js` and get exit code 0.
- After a change to `js/study.js`, `js/bugs.js` or `lessons/bugs.js`, run `node tools/study.test.js`.
- After a change to `lessons/errors.js` or `js/error-lookup.js`, run `node tools/error-lookup.test.js`.
- After an engine or primitive change, open `tools/selftest.html` and confirm every lesson visual passes.

The preview config is `angular-field-guide` in `Code/.claude/launch.json`, on port 8767. Check these:

- `#/lab` and each edited lesson have no `.err` elements and no console errors
- there is no horizontal scroll at 375px
- glossary tooltips stay inside the viewport at 375px

### Before starting work here

- Read this `CLAUDE.md` and `PLAN.md` first.
- In `memory.md`, read the `##` headers only. If the area you're working on already has a header, read its bullets. If it doesn't, don't read further.
