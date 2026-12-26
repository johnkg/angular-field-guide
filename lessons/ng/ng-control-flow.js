(function () {
  /* Same list, same operations, two track expressions. Row keys model DOM nodes:
     track $index keys rows by position (r0, r1...), track u.id keys rows by id. */
  const ul = { k: 'ul', d: 0, label: '<ul>' };
  const row = (k, name, o) => Object.assign({ k, d: 1, label: '<li>' + name + '</li>' }, o);
  const M = (created, rebound, tone) => [{ label: 'rows created', value: created }, { label: 'rows rebound', value: rebound, tone }];

  AFG.lesson({
    id: 'ng-control-flow',
    lead: '<code>@if</code>, <code>@for</code> and <code>@switch</code> are built into the template language. <code>@for</code> requires a <code>track</code> expression, which tells Angular which DOM row belongs to which item.',
    why: 'When a list changes, Angular uses <code>track</code> to decide which rows to keep, move, create or destroy. Track by position (<code>$index</code>) and inserting one item rebinds every row below it, and anything the row remembers, like an open panel or typed text, stays at the old position and ends up on the wrong item.',

    visual: {
      captions: [
        'Both lists render Ana, Ben and Cy. The user opens Ben\'s row.',
        'Zed is added at the top. <code>track $index</code> keeps rows by position, so rows 0–2 get new data and the open state now sits on Ana. <code>track u.id</code> creates one row for Zed and leaves the others untouched.',
        'Zed is removed again. By position, every row rebinds back and the last row is destroyed. By id, only Zed\'s row goes.',
        'The list is reloaded from the server: new objects, same ids. Both keep their rows, because the keys did not change. (<code>track u</code>, by object reference, would re-create all three.)',
        'Rule: track a stable unique id. Use <code>$index</code> only for static lists that never insert, remove or reorder.'
      ],
      lanes: [
        { label: '@for … track $index', type: 'tree', steps: [
          { meters: M(3, 0), nodes: [ul, row('r0', 'Ana'), row('r1', 'Ben', { s: 'focus', badge: 'open' }), row('r2', 'Cy')] },
          { meters: M(4, 3, 'bad'), nodes: [ul, row('r0', 'Zed', { s: 'dirty', note: 'was Ana' }), row('r1', 'Ana', { s: 'dirty', badge: 'open', note: 'was Ben: wrong row is open' }), row('r2', 'Ben', { s: 'dirty', note: 'was Cy' }), row('r3', 'Cy', { s: 'new' })] },
          { meters: M(4, 6, 'bad'), nodes: [ul, row('r0', 'Ana', { s: 'dirty' }), row('r1', 'Ben', { s: 'dirty', badge: 'open' }), row('r2', 'Cy', { s: 'dirty' })] },
          { meters: M(4, 6), nodes: [ul, row('r0', 'Ana'), row('r1', 'Ben', { badge: 'open' }), row('r2', 'Cy')] },
          {}
        ] },
        { label: '@for … track u.id', type: 'tree', steps: [
          { meters: M(3, 0), nodes: [ul, row('a', 'Ana'), row('b', 'Ben', { s: 'focus', badge: 'open' }), row('c', 'Cy')] },
          { meters: M(4, 0, 'good'), nodes: [ul, row('z', 'Zed', { s: 'new' }), row('a', 'Ana'), row('b', 'Ben', { s: 'focus', badge: 'open' }), row('c', 'Cy')] },
          { meters: M(4, 0, 'good'), nodes: [ul, row('a', 'Ana'), row('b', 'Ben', { s: 'focus', badge: 'open' }), row('c', 'Cy')] },
          { meters: M(4, 0, 'good'), nodes: [ul, row('a', 'Ana', { note: 'same id, row kept' }), row('b', 'Ben', { badge: 'open' }), row('c', 'Cy')] },
          {}
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<p ng-if="vm.loading">Loading…</p>

<!-- default tracking is by object ($$hashKey): a reload re-creates every row -->
<li ng-repeat="u in vm.users track by u.id">{{ u.name }}</li>
<li ng-if="!vm.users.length">No users</li>

<div ng-switch="vm.status">
  <span ng-switch-when="active">Active</span>
  <span ng-switch-when="banned">Banned</span>
  <span ng-switch-default>Unknown</span>
</div>` },
      { label: 'Angular v22', lang: 'html', src: `@if (loading()) {
  <p>Loading…</p>
} @else if (error()) {
  <p class="error">{{ error() }}</p>
} @else {
  <ul>
    @for (u of users(); track u.id; let i = $index, last = $last) {
      <li [class.last]="last">{{ i + 1 }}. {{ u.name }}</li>
    } @empty {
      <li>No users</li>
    }
  </ul>
}

@switch (status()) {
  @case ('active') { <span>Active</span> }
  @case ('banned') { <span>Banned</span> }
  @default { <span>Unknown</span> }
}` },
      { label: 'Migrate old syntax', lang: 'sh', src: `# rewrites *ngIf / *ngFor / [ngSwitch] to @if / @for / @switch
ng generate @angular/core:control-flow` }
    ],

    tips: [
      'Track a unique, stable id: <code>track u.id</code>. <b>Why:</b> rows keep their DOM and component state when the list is reordered, filtered or reloaded, so typed text and open panels stay with their item.',
      'Use <code>@empty</code> instead of a separate "no results" <code>@if</code>. <b>Why:</b> it sits next to the loop it belongs to, so the empty state cannot drift out of sync with the list.',
      'Name a value once with <code>@if (user(); as u)</code>. <b>Why:</b> the block reads <code>u</code> instead of calling <code>user()</code> again on every line, and TypeScript knows it is not null there.',
      '<code>@switch</code> compares with <code>===</code> and has no fallthrough. <b>Why:</b> there is no <code>break</code> to forget, and <code>\'1\'</code> will not match the number <code>1</code>.'
    ],

    gotcha: '<code>track $index</code> on a list that changes looks fine until a row holds state: an expanded panel, a checkbox or a half-typed input. Insert or delete one item and that state jumps to a neighbour. <b>Why:</b> the row belongs to a position, not to the item, so Angular hands the same row a different item.',

    quiz: [
      { q: 'You prepend one user to a 50-row list tracked by $index. How many rows get new data?', options: ['1', '0', 'All 50, plus one new row at the end', 'Only the first and last'], answer: 2, why: 'Tracking by position means every index now points at a different user. All 50 rows are rebound and a 51st row is created at the bottom.' },
      { q: 'The list reloads from the server with new objects but the same ids. Which track keeps every row?', options: ['track u.id', 'track u', 'track u.id + u.loadedAt', 'No track at all'], answer: 0, why: 'Ids did not change, so every key matches and rows are kept. track u compares object references, which are all new, and a load time in the key changes on every reload. And @for will not compile without a track expression.' },
      { q: 'How does @switch pick which block to render?', options: ['Renders every case that matches', 'Falls through until it finds a break', 'Compares with == so "1" matches 1', 'Renders the one case equal to the value with ===, else @default'], answer: 3, why: '@switch has no fallthrough and no break. It compares with strict equality (===) and renders one matching case, or @default when none match.' }
    ]
  });
})();
