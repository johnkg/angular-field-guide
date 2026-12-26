# Angular Field Guide: Plan

_Status 25/12/2026: added 4 lessons (`ajs-require`, `ng-ngmodel`, `ng-custom-control`, `ng-safe-urls`), 99 in all, and error and bug links on lesson pages._ 
_Status 25/12/2026: added Spot the bug (20 challenges, linked to Review)._ 
_Status 25/12/2026: added Error lookup (49 common errors, checked against the official pages and the published 22.3.4 packages)._ 
_Status 24/12/2026: added Review (missed quiz questions come back after 1, 3, 7 and 14 days) and Backup (export and import of all study data)._ 
_Status 23/12/2026: phases 0–5 are done, plus notes, bookmarks, reading time, interview practice, a What's new page, an engine self-test and the engine upgrades the lesson writers asked for (limits, stacked bars, subscribe marks, waiting spans, diff lines, owner edges, labels that fit)._ 
_Status 19/12/2026: phases 0–5 are done. All 95 lessons are written, fact-checked and live. Phase 5 added full-text search, quiz scores, per-track progress, glossary tooltips, an accessibility pass and a checked single-file build. A Lighthouse run is still to do (no Lighthouse here; a manual audit was used instead)._

_Checked again 26/12/2026: all 99 lessons were compared with official docs and package source, and about 200 passages were corrected or made clearer. Not run for real: the CLI output samples (no Angular workspace here), and what `ng build` prints when an eager import swallows a lazy route._

## 1. Goal

A static, visual guide to Angular and AngularJS tips, tricks, commands and techniques, running from beginner to advanced.

- **Every lesson shows the difference.** An animation you can step through compares the before and after, or A vs B. Below it is the code for both frameworks.
- **It must be light and easy to deploy.** That means plain files and no build.

## 2. Decisions

| Decision | Choice | Why |
|---|---|---|
| Stack | Vanilla HTML, CSS and JS. No framework, no npm, no build step | Open `index.html` and it works. Any static host can serve it. Nothing to keep upgrading. |
| Animations | Each step is a **state**. CSS transitions animate between states. | Stepping back is free: re-render the earlier state. It honours `prefers-reduced-motion`. No animation library is needed. |
| Lesson loading | One `<script>` per lesson file that calls `AFG.lesson({...})` | Works from `file://`. `fetch()` of JSON doesn't work there. |
| Curriculum | One `lessons/manifest.js` holds every lesson's metadata | The roadmap, nav, search and level filter all exist before any content is written. |
| Routing | Hash routes: `#/`, `#/lesson/<id>`, `#/lab` | No server rewrites, so it works on GitHub Pages, IIS or a file share. |
| Target versions | Angular **v22** (current; v21 is LTS). AngularJS **1.8.3** (support ended Jan 2022). | Each lesson is tagged with the version its feature arrived in or became stable. |
| Look | Light and dark tokens, Sora, Instrument Sans and JetBrains Mono, magenta→violet accent | Kept separate from the .NET and SQL guides, but built the same way. |

## 3. Folder layout

```
angular-field-guide/
  index.html              shell + script tags (one per written lesson)
  css/styles.css          tokens, layout, player, one block per primitive
  js/core.js              AFG registry, DOM helper, highlighter (ts/html/sh), storage
  js/player.js            step player (play/pause/step/back/speed, lanes, meters) + keyed diff helper
  js/visuals/*.js         animation primitives: tree, terminal, marbles, flow, timeline
  js/lab.js               one demo per primitive (Visual Lab + preview on planned lessons)
  js/study.js             review schedule + backup make/read/merge (no DOM)
  js/error-lookup.js      finds entries for a pasted error (no DOM)
  js/bugs.js              splits a bug challenge into broken code and fix (no DOM)
  js/app.js               router, nav, roadmap, lesson renderer, code compare, quiz, theme
  lessons/manifest.js     curriculum: tracks + 99 planned lessons
  lessons/changelog.js    What's new entries (#/new)
  lessons/errors.js       error lookup entries (#/errors)
  lessons/bugs.js         Spot the bug challenges (#/bugs)
  lessons/_template.js    lesson schema (copy this)
  lessons/<track>/*.js    written lessons (ajs, ng, cli, rx, mig)
  tools/build-artifact.js inline everything into one HTML file
  tools/check.js          pre-deploy check (syntax, script tags, lessons vs manifest, changelog); CI runs it
  tools/study.test.js     tests for js/study.js; CI runs it
  tools/error-lookup.test.js  tests for the error lookup; CI runs it
  tools/selftest.html     engine self-test in the browser: every visual by step, jump and back (not deployed)
  .github/workflows/deploy.yml  check → stage site files → GitHub Pages
  .gitignore .gitattributes .nojekyll
```

## 4. How the animation engine works

```
lesson.visual = { lanes: [ {label:'ng-if', type:'tree', steps:[...]}, {label:'ng-show', type:'tree', steps:[...]} ], captions:[...] }
                          │
AFG.Player ── reduces each lane's steps into full states (each step only lists what changed)
           ── renders state N with primitive.render(ctx, state, {dir, animate})
           ── controls: restart · back · play/pause · next · step dots · speed · ← → Space
```

- **Lanes:** two or more lanes step together, which is how every "A vs B" difference is shown.
- **Meters:** these are counters such as `watchers 3` or `requests 2`. They bump when the value changes and work in any primitive.
- **Keyed rows:** a row keeps its key between steps, so it moves or changes instead of blinking. A row that disappears animates out.

## 5. Visual primitives

| Primitive | Status | Shows | Planned lessons |
|---|---|---|---|
| `flow` | built | Boxes and arrows: binding direction, digest loop, signal graph, injector tree, proxy | 25 |
| `timeline` | built | Waterfall or stacked bars, limit lines, a cursor: lazy loading, @defer, hydration, interceptors, build time | 20 |
| `tree` | built | DOM or component tree: ng-if vs ng-show, track, change-detection pulse, projection, forms badges | 23 |
| `marbles` | built | RxJS lanes plus a playhead; cancelled values struck out; subscribe marks, waiting spans, same-tick stacks | 14 |
| `terminal` | built | Typed CLI playback, diff lines, and a panel of created, updated and deleted files | 13 |
| `compare` | built (static) | Code tabs or side by side, for AngularJS vs Angular maps | 0 (code tabs only; no lesson plays it) |

Research suggested some extra primitives. Each is folded into one that already exists:

| Suggested primitive | Built as |
|---|---|
| digest loop | `flow` with a cycle |
| watcher counter | player **meters** |
| form-state tree | `tree` with badges |
| change-detection pulse | `tree` with the `s:'check'` and `s:'skip'` states |

Build a new primitive only if a lesson can't be told with these six.

## 6. Curriculum (full list in `lessons/manifest.js`, rendered at `#/`)

| Track | Beginner | Intermediate | Advanced | Total |
|---|---|---|---|---|
| AngularJS 1.x | 6 | 7 | 6 | 19 |
| Modern Angular | 7 | 9 | 10 | 26 |
| CLI & tooling | 6 | 6 | 6 | 18 |
| RxJS & async | 6 | 7 | 6 | 19 |
| Migration | 6 | 6 | 5 | 17 |
| **Total** | **31** | **35** | **33** | **99** |

High-value "gotcha" lessons for mixed and legacy codebases:

- the dot rule
- changes made outside the digest
- hybrid digest↔zone sync
- OnPush as the v22 default
- zoneless and setTimeout
- minification breaking implicit DI
- `track $index`
- cold HttpClient
- signal mutation without `set`
- the v22 upgrade traps

## 7. Content rules

- **Every lesson, tip and command gets a plain-language "Why".** Explain the concrete consequence: what re-renders, leaks, slows down or breaks.
- **Tag versions** with `since` in the manifest, for example `v17 · stable v18`. Check each one on angular.dev when writing the lesson. The planned tags came from the research pass and are not final.
- **Show both frameworks** wherever the concept exists in both: AngularJS first, then Angular v22.
- **Use 3–6 steps per animation, each with a one-sentence caption.** The caption says what changed and why it matters.
- **Write 3 quiz questions per lesson,** each with a `why`, and vary the index of the correct answer.
- **Keep output and timings illustrative.** Terminal output and timings are samples and are labelled as such.

## 8. Phases

| Phase | Scope | Done when |
|---|---|---|
| 0 ✅ | Scaffold, engine, 5 primitives, roadmap, Visual Lab | Page runs from `file://` and on a static server. No console errors. Works at phone width. |
| 1 ✅ | **Pilot: 5 lessons, one per track.** `ajs-if-show`, `ng-signals`, `cli-generate`, `rx-flattening`, `mig-templates` | You review them; schema and look are locked |
| 2 ✅ | All Beginner lessons (31) | Each has a Why, an animation, code, a quiz and a fact-check |
| 3 ✅ | All Intermediate lessons (33) | Same |
| 4 ✅ | All Advanced lessons (31) | Same |
| 5 ✅ | Polish: full-text search over lesson content, glossary tooltips, quiz score, progress per track, accessibility pass, single-file artifact | Lighthouse a11y ≥ 95 (not run yet: contrast, names, ids, headings and ARIA references checked by hand) |

## 9. Writing lessons with subagents (from phase 2)

Writing is done per track, so agents never edit the same files:

1. **Writer agent, one per track, running in parallel.** Each gets `PLAN.md`, `lessons/_template.js`, `js/lab.js` and its manifest slice. It writes `lessons/<track>/<id>.js` for its batch. It only adds script tags under its own track comment.
2. **Fact-check agent, with fresh eyes.** It checks version tags, API names and code samples against angular.dev, docs.angularjs.org and rxjs.dev, and lists the claims it couldn't verify.
3. **Me (main session).** I wire up the script tags, run the browser check (no `.err` blocks, no console errors, phone width), then review with you.

## 10. Deploy (any of these)

| Option | How |
|---|---|
| Local | Open `index.html`, or `python -m http.server 8767` |
| GitHub Pages | Push the folder to its own repo and set Pages Source to "GitHub Actions". `.github/workflows/deploy.yml` checks, stages and publishes only the site files (steps in `README.md`). |
| IIS or a file share | Copy the folder as is. No rewrites needed. |
| One file | `node tools/build-artifact.js` writes `dist/angular-field-guide.html` (~95 KB) for a claude.ai artifact or email |

## 11. Open questions

1. ~~**Hybrid and zoneless:** confirm that ngUpgrade apps still need zone.js in v22.~~ **Answered:** yes. Since v21, `UpgradeModule` and `downgradeModule(NgModule)` add zone change detection themselves (`@angular/upgrade@22` source), so zone.js must stay loaded. An undocumented `NoopNgZone` path exists; cover it in `mig-zoneless`.
2. **Code style:** should Angular samples always use the newest style (signals, `@if`, `inject()`), or also show the older decorator style where teams still use it?
3. **Pilot lessons:** are the five pilots in phase 1 the right ones?
4. **Hosting:** a GitHub Pages repo, IIS, or a claude.ai artifact like the .NET guide?
