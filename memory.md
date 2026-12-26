# Angular Field Guide — Change Memory

Running log of changes made in this project, grouped by page/area.

Format:
- Each page/area is a `##` header.
- Each change is a bullet: short summary (personal project, no ticket number).

---

<!-- New entries go below once a change is confirmed done. Example:

## Lessons: Modern Angular
- Wrote signal & computed lesson with flow graph.

-->

## Site features
- Added full-text search over all lesson content, with snippets and a match count.
- Added quiz scores, per-track progress bars and "Reset progress" (stored in localStorage).
- Added glossary tooltips (35 terms) and a per-lesson Terms list.
- Accessibility pass: tablist code tabs, quiz ✓/✗ text, closed drawer skipped by Tab, 24px step dots, AA contrast checked.
- Checked the single-file build (`dist/angular-field-guide.html`) with all 95 lessons.
- Added per-lesson notes (searchable), bookmarks with "My list", and reading time.
- Added interview practice (`#/practice`) and a What's new page (`#/new`, from `lessons/changelog.js`).
- Added a browser self-test for the animation engine (`tools/selftest.html`); fixed meter order after a jump.
- Added Review (`#/review`): missed quiz questions come back after 1, 3, 7 and 14 days.
- Added Backup (`#/backup`): export study data to a file; import only adds, never deletes.
- Added tests for review and backup (`tools/study.test.js`), also run in CI.
- Added Error lookup (`#/errors`): 49 common errors with cause, fix and related lesson; side search finds error codes too.
- Added error lookup tests (`tools/error-lookup.test.js`), also run in CI.
- Added Spot the bug (`#/bugs`): 20 challenges, click the broken line; a wrong first click goes to Review.
- Fixed wrong `$rootScope:infdig` example in Error lookup (`map()` to new objects, not `filter()`).
- Added "Errors and bugs on this topic" links on lesson pages, plus errors `NG01352` and `NG01914`.
- Fixed bold words in Why and Gotcha boxes jumping to their own line.

## Animation engine
- Timeline: added limit lines, stacked bars, axis text and notes that stay inside the lane.
- Marbles: added subscribe/unsubscribe marks, waiting spans and same-tick stacks.
- Terminal: added diff lines, a file panel label and created/updated/deleted file marks.
- Tree: added framework owner edges for hybrid trees; reordered rows slide.
- Flow: labels fit small lanes; flow and timeline lanes stack when narrow.
- Updated 16 lessons (cli, rx, mig) to use the new engine features.

## Lessons: AngularJS 1.x
- Wrote the 6 Advanced lessons.
- Added the `require` lesson (`ajs-require`).
- Rechecked all lessons against docs and source (26/12/2026); fixed 11, e.g. the `infdig` example now really loops.

## Lessons: Modern Angular
- Wrote the 8 Advanced lessons.
- Added 3 lessons: template-driven forms (`ng-ngmodel`), custom form controls, safe URLs.
- Rechecked all lessons against docs and source (26/12/2026); fixed 22, e.g. Signal Forms needs `novalidate`, NG0100 only in `Eager`.

## Lessons: CLI & tooling
- Wrote the 6 Advanced lessons.
- Rechecked all lessons against docs and source (26/12/2026); fixed 13, e.g. `ng new` in CI takes the defaults. Output samples checked in source, not run.

## Lessons: RxJS & async
- Wrote the 6 Advanced lessons.
- Rechecked all lessons against docs and source (26/12/2026); fixed 12, e.g. `windowTime` does not refresh a finished request.

## Lessons: Migration
- Wrote the 5 Advanced lessons.
- Rechecked all lessons against docs and source (26/12/2026); fixed 13, e.g. `downgradeModule` keystroke also runs an Angular tick.
