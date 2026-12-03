# CLAUDE.md — Angular Field Guide

## Scope note

This is a **personal learning project**. It is not related to `los-web` or `los-db`.

The conventions in `Claude/Code/CLAUDE.md` are for the work codebase and **do not apply here**. That covers:

- ticket numbers like `[7139]`
- the `JKG DD/MM/YYYY - AFG-xxxx` changelog format
- "always ask for the Jira ticket number"

No Jira ticket sits behind these changes, so there is no spec file in `specs/`. Write normal comments and don't ask for ticket numbers in this folder.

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
| `js/app.js` | Hash router, nav (level filter, search), roadmap board, lesson renderer, code compare, quiz, theme |
| `lessons/manifest.js` | Tracks and all planned lessons: `{ id, track, level b/i/a, title, since, visual, what, idea }`. Array order is reading order. |
| `lessons/_template.js` | Lesson content schema. Not loaded. |
| `tools/build-artifact.js` | Inlines everything into `dist/angular-field-guide.html` |
| `tools/check.js` | Pre-deploy check, also run in CI. Checks JS syntax, that script and link targets exist, and that lessons match the manifest (loaded, known visual, why, quiz answer index). |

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

### Before starting work here

- Read this `CLAUDE.md` and `PLAN.md` first.
- In `memory.md`, read the `##` headers only. If the area you're working on already has a header, read its bullets. If it doesn't, don't read further.
