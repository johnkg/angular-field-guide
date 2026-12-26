/* Visual Lab demos: one per primitive, placeholder data. Also used as the "preview" on planned lessons.
   These are engine samples, not lessons — copy a spec into a lesson file as a starting point. */
(function () {
  const W = (n) => ({ label: 'watchers', value: n });

  AFG.labDemos = [
    {
      type: 'tree', name: 'DOM / component tree',
      blurb: 'Keyed rows animate in, out, hide and pulse. Two lanes step together for A-vs-B comparisons. Meters bump when a number changes.',
      spec: {
        captions: [
          'Both start with the panel visible.',
          '<code>show = false</code>: ng-if removes the subtree and its watchers; ng-show only adds <code>display:none</code>.',
          '<code>show = true</code> again: ng-if rebuilds the subtree (new scope, state lost); ng-show just un-hides it.'
        ],
        lanes: [
          { label: 'ng-if', type: 'tree', steps: [
            { meters: [W(3)], nodes: [{ k: 'a', d: 0, label: '<div ng-controller="Ctrl">' }, { k: 'b', d: 1, label: '<section ng-if="show">' }, { k: 'c', d: 2, label: '<input ng-model="draft">' }, { k: 'd', d: 2, label: '<p>{{ draft }}</p>' }] },
            { meters: [W(1)], nodes: [{ k: 'a', d: 0, label: '<div ng-controller="Ctrl">' }, { k: 'n', d: 1, label: '<!-- ngIf: show -->', s: 'dim' }] },
            { meters: [W(3)], nodes: [{ k: 'a', d: 0, label: '<div ng-controller="Ctrl">' }, { k: 'b2', d: 1, label: '<section ng-if="show">', s: 'new', badge: 'new scope' }, { k: 'c2', d: 2, label: '<input ng-model="draft">', s: 'new' }, { k: 'd2', d: 2, label: '<p>{{ draft }}</p>', s: 'new' }] }
          ] },
          { label: 'ng-show', type: 'tree', steps: [
            { meters: [W(4)], nodes: [{ k: 'a', d: 0, label: '<div ng-controller="Ctrl">' }, { k: 'b', d: 1, label: '<section ng-show="show">' }, { k: 'c', d: 2, label: '<input ng-model="draft">' }, { k: 'd', d: 2, label: '<p>{{ draft }}</p>' }] },
            { nodes: [{ k: 'a', d: 0, label: '<div ng-controller="Ctrl">' }, { k: 'b', d: 1, label: '<section ng-show="show">', s: 'hide', badge: 'display:none' }, { k: 'c', d: 2, label: '<input ng-model="draft">', s: 'hide' }, { k: 'd', d: 2, label: '<p>{{ draft }}</p>', s: 'hide' }] },
            { nodes: [{ k: 'a', d: 0, label: '<div ng-controller="Ctrl">' }, { k: 'b', d: 1, label: '<section ng-show="show">', s: 'focus', badge: 'same node' }, { k: 'c', d: 2, label: '<input ng-model="draft">' }, { k: 'd', d: 2, label: '<p>{{ draft }}</p>' }] }
          ] }
        ]
      }
    },
    {
      type: 'terminal', name: 'Terminal playback',
      blurb: 'Commands type themselves out, output follows, and the file panel marks what was created, updated or deleted. Diff lines are green and red.',
      spec: {
        interval: 2200,
        steps: [
          { caption: 'Generate a component with the CLI.', title: 'my-app', files: ['src/app/app.ts', 'src/app/app.html'], add: [{ t: 'cmd', text: 'ng generate component user-card' }] },
          { caption: 'Four files, nothing registered by hand: standalone components import what they use.', add: [
            { t: 'ok', text: 'CREATE src/app/user-card/user-card.ts (215 bytes)' }, { t: 'ok', text: 'CREATE src/app/user-card/user-card.html (25 bytes)' },
            { t: 'ok', text: 'CREATE src/app/user-card/user-card.css (0 bytes)' }, { t: 'ok', text: 'CREATE src/app/user-card/user-card.spec.ts (560 bytes)' }],
            files: ['src/app/app.ts', 'src/app/app.html', '+ src/app/user-card/user-card.ts', '+ src/app/user-card/user-card.html', '+ src/app/user-card/user-card.css', '+ src/app/user-card/user-card.spec.ts'] },
          { caption: '<code>--dry-run</code> shows what would happen without writing anything.', add: [{ t: 'cmd', text: 'ng g c user-list --dry-run' }, { t: 'dim', text: 'CREATE src/app/user-list/user-list.ts (215 bytes)' }, { t: 'warn', text: 'NOTE: The "--dry-run" option means no changes were made.' }] },
          { caption: 'A diff, and files that were updated (<code>~</code>) or deleted (<code>-</code>).', filesLabel: 'my-app/', add: [{ t: 'dim', text: 'src/app/app.html' }, { t: 'del', text: '<h1>Hello</h1>' }, { t: 'add', text: '<app-user-card />' }],
            files: ['src/app/app.ts', '~ src/app/app.html', 'src/app/user-card/user-card.ts', 'src/app/user-card/user-card.html', '- src/app/user-card/user-card.css', 'src/app/user-card/user-card.spec.ts'] }
        ]
      }
    },
    {
      type: 'marbles', name: 'Marble diagram',
      blurb: 'Playhead sweeps time; marbles appear as they are emitted. Operator boxes sit between lanes; cancelled values are struck out. Also: subscribe marks, waiting spans, and stacks for values in the same instant.',
      spec: {
        interval: 900,
        steps: [
          { caption: 'Source emits 1, 2, 3. Each starts an inner request that takes a while.', t: 0, streams: [
            { label: 'clicks', items: [{ t: 2, k: 's' }, { t: 10, v: 1 }, { t: 30, v: 2 }, { t: 70, v: 3 }] },
            { label: 'switch', op: 'switchMap(id => load(id))', items: [{ t: 25, v: 'a1', k: 'x' }, { t: 50, v: 'b2' }, { t: 90, v: 'c3' }] },
            { label: 'merge', op: 'mergeMap(id => load(id))', items: [{ t: 25, v: 'a1' }, { t: 50, v: 'b2' }, { t: 90, v: 'c3' }] }] },
          { t: 20, caption: 'Click 1 starts load(1).' },
          { t: 40, caption: 'Click 2 arrives before load(1) finished: switchMap cancels it, mergeMap keeps both.' },
          { t: 60 }, { t: 80, caption: 'Use switchMap when only the latest answer matters (search, route params).' },
          { t: 100, caption: 'mergeMap keeps every result, in whatever order they finish.' }
        ]
      }
    },
    {
      type: 'flow', name: 'Flow & dependency graph',
      blurb: 'Boxes and arrows on a fixed canvas. Pulses travel along edges; values flash when they change. Covers binding direction, digest loops, signal graphs, injectors.',
      spec: {
        steps: [
          { caption: 'Two signals feed a computed; a template reads it.', h: 300,
            nodes: [{ k: 'p', x: 110, y: 70, label: 'price', val: 10 }, { k: 'q', x: 110, y: 230, label: 'qty', val: 2 }, { k: 't', x: 320, y: 150, label: 'total = computed()', w: 170, val: 20 }, { k: 'v', x: 515, y: 150, label: '{{ total() }}', lang: 'html', val: 20, shape: 'pill' }],
            edges: [{ from: 'p', to: 't' }, { from: 'q', to: 't' }, { from: 't', to: 'v' }] },
          { caption: '<code>qty.set(3)</code> marks only its dependents dirty.', nodes: [{ k: 'p', x: 110, y: 70, label: 'price', val: 10, s: 'dim' }, { k: 'q', x: 110, y: 230, label: 'qty', val: 3, s: 'hot' }, { k: 't', x: 320, y: 150, label: 'total = computed()', w: 170, val: 20, s: 'bad' }, { k: 'v', x: 515, y: 150, label: '{{ total() }}', lang: 'html', val: 20, shape: 'pill' }],
            edges: [{ from: 'p', to: 't', s: 'dim' }, { from: 'q', to: 't', s: 'pulse' }, { from: 't', to: 'v' }] },
          { caption: 'Next render reads total(), which recomputes once. price was never touched.', nodes: [{ k: 'p', x: 110, y: 70, label: 'price', val: 10, s: 'dim' }, { k: 'q', x: 110, y: 230, label: 'qty', val: 3 }, { k: 't', x: 320, y: 150, label: 'total = computed()', w: 170, val: 30, s: 'ok' }, { k: 'v', x: 515, y: 150, label: '{{ total() }}', lang: 'html', val: 30, shape: 'pill', s: 'ok' }],
            edges: [{ from: 'p', to: 't', s: 'dim' }, { from: 'q', to: 't' }, { from: 't', to: 'v', s: 'pulse' }] }
        ]
      }
    },
    {
      type: 'timeline', name: 'Timeline / waterfall',
      blurb: 'Bars on a shared time axis with a moving cursor. Two lanes compare loading strategies; dashed lines mark a limit.',
      spec: {
        captions: ['Initial load: eager pulls every route up front; lazy loads only what the first page needs.', 'Page is usable sooner with lazy routes.', 'User opens /reports: the lazy chunk downloads now.'],
        lanes: [
          { label: 'Eager', type: 'timeline', steps: [
            { total: 1200, cursor: 0, limits: [{ at: 500, label: 'goal 500 ms', tone: 'warn' }], bars: [{ k: 'm', label: 'main.js', start: 0, end: 700, kind: 'js', note: '480 kB' }, { k: 'r', label: 'render', start: 700, end: 820, kind: 'render' }] },
            { cursor: 820 }, { cursor: 1150, bars: [{ k: 'm', label: 'main.js', start: 0, end: 700, kind: 'js', note: '480 kB' }, { k: 'r', label: 'render', start: 700, end: 820, kind: 'render' }, { k: 'n', label: '/reports', start: 1100, end: 1150, kind: 'render' }] }
          ] },
          { label: 'Lazy (loadComponent)', type: 'timeline', steps: [
            { total: 1200, cursor: 0, limits: [{ at: 500, label: 'goal 500 ms', tone: 'warn' }], bars: [{ k: 'm', label: 'main.js', start: 0, end: 300, kind: 'js', note: '190 kB' }, { k: 'r', label: 'render', start: 300, end: 400, kind: 'render' }] },
            { cursor: 400 }, { cursor: 1150, bars: [{ k: 'm', label: 'main.js', start: 0, end: 300, kind: 'js', note: '190 kB' }, { k: 'r', label: 'render', start: 300, end: 400, kind: 'render' }, { k: 'c', label: 'reports.js', start: 900, end: 1100, kind: 'net', note: 'on demand' }, { k: 'n', label: '/reports', start: 1100, end: 1150, kind: 'render' }] }
          ] }
        ]
      }
    }
  ];

  AFG.labDemos.forEach((d) => { if (!d.spec.lanes && !d.spec.type) d.spec.type = d.type; });

  AFG.labCode = [
    { label: 'AngularJS 1.x', lang: 'html', src: '<li ng-repeat="u in users track by u.id"\n    ng-if="u.active"\n    ng-click="select(u)">\n  {{ u.name }}\n</li>' },
    { label: 'Angular v22', lang: 'html', src: '@for (u of users(); track u.id) {\n  @if (u.active) {\n    <li (click)="select(u)">{{ u.name }}</li>\n  }\n} @empty {\n  <li>No users</li>\n}' },
    { label: 'Component', lang: 'ts', src: "import { Component, signal } from '@angular/core';\n\n@Component({\n  selector: 'app-users',\n  templateUrl: './users.html'\n})\nexport class Users {\n  users = signal<User[]>([]);\n  select(u: User) { /* ... */ }\n}" }
  ];
})();
