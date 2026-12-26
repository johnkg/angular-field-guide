/* What's new: newest first. { date: 'YYYY-MM-DD', title, items?: [plain text], lessons?: [ids] }. Shown at #/new. */
AFG.changes = [
  { date: '2026-12-26', title: 'Every lesson checked again', items: [
    'All 99 lessons were compared with the official docs and the framework source, and about 200 passages were corrected or made clearer.',
    'Biggest fixes: Signal Forms needs novalidate, NG0100 only shows in Eager components, when a reactive form preview goes stale, and what downgradeModule really costs.',
    'Quiz questions with two right answers, or an outdated one, were reworded.',
    'Code samples that would not have worked as shown now do.'
  ], lessons: ['ng-forms', 'ajs-infdig', 'mig-upgrade-bootstrap', 'rx-vs-resource', 'cli-lint-e2e'] },
  { date: '2026-12-25', title: '4 new lessons, and errors on lesson pages', items: [
    'New: talking to a parent with require, template-driven forms, custom form controls, and safe URLs.',
    'Lessons now list the common errors and Spot the bug challenges on their topic.',
    'Two more errors in Error lookup: NG01352 and NG01914.',
    'Bold words inside Why and Gotcha boxes no longer jump to their own line.'
  ], lessons: ['ajs-require', 'ng-ngmodel', 'ng-custom-control', 'ng-safe-urls'] },
  { date: '2026-12-25', title: 'Spot the bug', items: [
    '20 challenges: read what the user sees, click the broken line, then see the fix and why it works.',
    'If your first click is wrong, the bug comes back in Review.',
    'Corrected the endless digest example in Error lookup: filter() in ng-repeat is fine, building new objects is not.'
  ] },
  { date: '2026-12-25', title: 'Error lookup', items: [
    'Paste an error from your console and get the cause, the fix and a related lesson. 49 common errors: AngularJS, Angular, RxJS and the CLI.',
    'The lesson search finds error codes too, such as NG0100.'
  ] },
  { date: '2026-12-24', title: 'Review and backup', items: [
    'Review: quiz questions you get wrong come back the next day, then after 3, 7 and 14 days while you keep getting them right.',
    'Backup: save your notes, saved lessons, learned marks, scores and review questions to a file, and load it on another computer.'
  ] },
  { date: '2026-12-23', title: 'Clearer animations', items: [
    'Labels in boxes and timelines are no longer cut off, on phones too.',
    'Timelines can show limits and stacked totals: see bundle budgets and removing AngularJS.',
    'Marble diagrams mark subscribe, unsubscribe and waiting time, and stack values that arrive together.',
    'The terminal shows diffs, and which files were created, updated or deleted.',
    'Hybrid trees show which framework owns each row, and moved rows slide to their new place.'
  ], lessons: ['ng-projection', 'cli-budgets', 'cli-update', 'cli-lint-e2e', 'cli-schematics', 'cli-vitest-migrate', 'rx-creation', 'rx-subjects', 'rx-errors', 'rx-take-until-destroyed', 'rx-share-replay', 'rx-hot-cold', 'rx-marble-tests', 'mig-downgrade', 'mig-elements', 'mig-zoneless', 'mig-remove'] },
  { date: '2026-12-22', title: 'Notes, bookmarks and interview practice', items: [
    'Personal notes on every lesson, saved in your browser and included in search.',
    'Save lessons to "My list", shown at the top of the roadmap.',
    'An estimated reading time on every lesson.',
    'Interview practice: explain a topic out loud, then check it against the lesson’s Why and Gotcha.',
    'This What’s new page.'
  ] },
  { date: '2026-12-19', title: 'Search, progress and glossary', items: [
    'Search looks through the full text of every lesson, with a snippet for each hit.',
    'Quiz scores and a progress bar per track, kept in your browser.',
    'Glossary tooltips for 35 terms, plus a Terms list on each lesson.',
    'Accessibility pass: keyboard-friendly code tabs, clearer quiz feedback, larger tap targets.'
  ] },
  { date: '2026-12-07', title: '31 Advanced lessons', items: ['Every track now runs from Beginner to Advanced: 95 lessons in all.'],
    lessons: ['ajs-one-time', 'ajs-infdig', 'ajs-dot-rule', 'ajs-perf', 'ajs-leaks', 'ajs-security', 'ng-ssr', 'ng-incremental-hydration', 'ng-queries', 'ng-host-directives', 'ng-debounced', 'ng-perf', 'ng-aria', 'ng-testing', 'cli-vitest-migrate', 'cli-mcp', 'cli-render-modes', 'cli-schematics', 'cli-libraries', 'cli-workspace', 'rx-hot-cold', 'rx-custom-ops', 'rx-schedulers', 'rx-marble-tests', 'rx-vs-resource', 'rx-inner-errors', 'mig-elements', 'mig-hybrid-perf', 'mig-zoneless', 'mig-testing', 'mig-remove'] },
  { date: '2026-12-04', title: '8 Beginner and 32 Intermediate lessons',
    lessons: ['ajs-watch', 'ajs-apply', 'ajs-bindings', 'ajs-component', 'ajs-di', 'ajs-http', 'ng-inject', 'ng-router-lazy', 'ng-onpush', 'ng-zoneless', 'ng-effect-linked', 'ng-resource', 'ng-defer', 'ng-forms', 'ng-guards', 'ng-projection', 'cli-new', 'cli-build', 'cli-test', 'cli-update', 'cli-migrations', 'cli-budgets', 'cli-config', 'cli-proxy', 'cli-lint-e2e', 'rx-async-pipe', 'rx-map-filter', 'rx-subjects', 'rx-combining', 'rx-typeahead', 'rx-errors', 'rx-take-until-destroyed', 'rx-share-replay', 'rx-to-signal', 'mig-prep', 'mig-upgrade-bootstrap', 'mig-downgrade', 'mig-services', 'mig-routing', 'mig-digest-zone'] },
  { date: '2026-12-03', title: 'First lessons and the animation engine', items: ['Five animation primitives, the Visual Lab and the roadmap.'],
    lessons: ['ajs-bootstrap', 'ajs-scope', 'ajs-ng-model', 'ajs-if-show', 'ajs-repeat-track', 'ajs-filters', 'ng-standalone', 'ng-binding', 'ng-control-flow', 'ng-signals', 'ng-io', 'cli-serve', 'cli-generate', 'cli-add', 'rx-vs-promise', 'rx-cold-http', 'rx-creation', 'rx-flattening', 'mig-concepts', 'mig-templates', 'mig-bindings', 'mig-mental-model', 'mig-http', 'mig-strategy'] }
];
