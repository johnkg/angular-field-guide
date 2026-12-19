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
| `js/player.js` | `AFG.Player(host, spec)` and `AFG.keyed()` (keyed enter/leave diff) |
| `js/visuals/*.js` | Primitives: `tree`, `terminal`, `marbles`, `flow`, `timeline`. Each file's header comment documents its state shape. |
| `js/lab.js` | `AFG.labDemos` (one spec per primitive) and `AFG.labCode`. Used at `#/lab` and as the preview on planned lessons. |
| `js/glossary.js` | `AFG.glossary` terms and `AFG.gloss(roots, track)`: marks the first use of each term in lesson prose, builds the "Terms" list, runs the floating tooltip |
| `js/app.js` | Hash router, nav (level filter, full-text search with snippets), roadmap board with progress, lesson renderer, code compare tabs, quiz with scores, theme |
| `lessons/manifest.js` | Tracks and all planned lessons: `{ id, track, level b/i/a, title, since, visual, what, idea }`. Array order is reading order. |
| `lessons/_template.js` | Lesson content schema. Not loaded. |
| `tools/build-artifact.js` | Inlines everything into `dist/angular-field-guide.html` |
| `tools/check.js` | Pre-deploy check, also run in CI. Checks JS syntax, that script and link targets exist, and that lessons match the manifest (loaded, known visual, why, quiz answer index). Draft mode: `node tools/check.js lessons/<track>/<id>.js ...` also checks lesson files not yet in `index.html` (writers use this). |

There is no build step and there are no dependencies. The only external resource is Google Fonts, with system fallbacks.

## Engine rules

- **A visual is a list of states.**
  - The player reduces each step over the one before it. The default reduce is a shallow merge; `terminal` defines its own to append lines.
  - The primitive's `render(ctx, state, {dir, jump, animate})` must be **idempotent**. Rendering any state from any other state must look right, because stepping back and clicking a dot both jump.
  - Animate only through CSS transitions or keyframes. Respect `animate: false`, which is set when jumping or when reduced motion is on.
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
- **Engine wishes from the writers** (not built yet):
  - marbles: subscribe/unsubscribe markers on a lane, and stacked same-tick marbles (for `of()`, replay)
  - terminal: a diff view (+/- lines) and a label on the file panel
  - timeline: a bar note placed inside the bar, and a fixed vertical "limit" marker separate from the cursor (budgets)
  - marbles: a marked wait/delay span on a lane (retry backoff)
  - flow: a smaller font or auto-fit when two flow lanes sit side by side (labels are cut to ~15 chars; tiny on phones)
  - tree: a FLIP move animation for keyed rows that change position (projection), and an owner colour per row (AngularJS vs Angular in hybrid trees; `onpush` violet is reused today)
  - timeline: a per-step axis subtitle, notes that don't collide with the next bar, and a stacked/segmented bar (several costs in one bar with a total; faked today with bars laid end to end)
  - timeline: stack lanes vertically when three sit side by side (narrow at ~900–1000px)
  - terminal: a "deleted file" marker in the file panel (today a DELETE just makes the file vanish)

## Site features (phase 5)

- **Search** covers each lesson's title, manifest text, prose, step captions, quiz and code. The index is built on the first search. All words must match. A hit outside the title shows a snippet.
- **Progress and quiz scores** live in localStorage (`afg.learned`, `afg.quiz`), per browser. The roadmap shows a bar per track; "Reset progress" clears both.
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
- **Animations** have 3–6 steps, with one caption sentence per step.
- **Quizzes** have 3 questions, each with a `why`, and the correct index varies.
- **Escape `<` as `&lt;`** inside HTML string fields. Code `src` fields are raw, because the highlighter escapes them.

## Deploy (GitHub Pages)

- This folder is meant to be its own GitHub repo. `.github/workflows/deploy.yml`:
  - runs `node tools/check.js`
  - stages `index.html`, `css/`, `js/` and `lessons/` (without `_template.js`) into `_site/`
  - deploys `_site/` with Actions
- In the repo, Pages **Source must be set to "GitHub Actions"**.
- Never use root-absolute paths (`/css/...`). The site is served from `/<repo>/`.
- A new top-level folder the site needs (e.g. `img/`) must be added to the **Stage site** `cp` line in the workflow.
- Per the root rules, Claude runs no git commands here. Push steps are in `README.md` for the user to run.

## Verify after changes

- Run `node tools/check.js` and get exit code 0.

The preview config is `angular-field-guide` in `Code/.claude/launch.json`, on port 8767. Check these:

- `#/lab` and each edited lesson have no `.err` elements and no console errors
- there is no horizontal scroll at 375px
- glossary tooltips stay inside the viewport at 375px

### Before starting work here

- Read this `CLAUDE.md` and `PLAN.md` first.
- In `memory.md`, read the `##` headers only. If the area you're working on already has a header, read its bullets. If it doesn't, don't read further.
