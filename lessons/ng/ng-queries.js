(function () {
  /* A <tab-group> used by a page. Its tabs are projected content (a content query); its search box is
     in its own template inside @if (a view query). */
  const T = (extra) => [
    { k: 'pg', d: 0, label: '<app-page>' },
    { k: 'tg', d: 1, label: '<tab-group>' },
    { k: 't1', d: 2, label: '<tab> Overview', badge: 'content' },
    { k: 't2', d: 2, label: '<tab> Specs', badge: 'content' }
  ].concat(extra || []);
  const t3 = (s, badge) => ({ k: 't3', d: 2, label: '<tab> Reviews', s, badge });
  const ifRow = { k: 'if', d: 2, label: '@if (searching())', s: 'dim', badge: 'view' };
  const box = (s, badge) => ({ k: 'bx', d: 3, label: '<input #search>', s, badge });
  const M = (tabs, search, tone1, tone2) => [{ label: 'tab count shown', value: tabs, tone: tone1 }, { label: 'search box', value: search, tone: tone2 }];

  const deco = [
    { meters: M(2, 'undefined'), nodes: T([ifRow]) },
    { meters: M(2, 'undefined', 'bad'), nodes: T([t3('new', 'QueryList updated'), ifRow]).map((n) => n.k === 'tg' ? Object.assign({}, n, { s: 'dirty', badge: 'count copied in ngAfterContentInit' }) : n) },
    { meters: M(2, 'ElementRef', 'bad', 'bad'), nodes: T([t3(''), Object.assign({}, ifRow, { s: '' }), box('new', 'not focused')]) },
    { meters: M(2, 'undefined', 'bad'), nodes: T([t3(''), ifRow]).map((n) => n.k === 'tg' ? Object.assign({}, n, { badge: 'focus code never re-ran' }) : n) }
  ];
  const sig = [
    { meters: M(2, 'undefined'), nodes: T([ifRow]) },
    { meters: M(3, 'undefined', 'good'), nodes: T([t3('new', 'tabs() changed'), ifRow]).map((n) => n.k === 'tg' ? Object.assign({}, n, { s: 'check', badge: 'computed count = 3' }) : n) },
    { meters: M(3, 'ElementRef', 'good', 'good'), nodes: T([t3(''), Object.assign({}, ifRow, { s: '' }), box('focus', 'afterRenderEffect: focus()')]) },
    { meters: M(3, 'undefined', 'good'), nodes: T([t3(''), ifRow]).map((n) => n.k === 'tg' ? Object.assign({}, n, { badge: 'search() → undefined' }) : n) }
  ];

  AFG.lesson({
    id: 'ng-queries',
    lead: '<code>viewChild()</code>, <code>viewChildren()</code>, <code>contentChild()</code> and <code>contentChildren()</code> return <b>signals</b> that always hold the current match. When an <code>@if</code> or <code>@for</code> adds or removes the element, the signal changes, and every <code>computed</code> and effect that reads it updates.',
    why: 'Decorator queries (<code>@ViewChild</code>, <code>@ContentChildren</code>) are plain fields filled in during change detection. Code that reads them once in <code>ngAfterViewInit</code> sees <code>undefined</code> for anything behind an <code>@if</code>, and a count copied from a <code>QueryList</code> goes stale when items are added. With signal queries, derived values and focus logic re-run on their own, so the UI cannot drift from the DOM.',

    visual: {
      captions: [
        'A <code>&lt;tab-group&gt;</code> queries its projected tabs (content) and a search box inside <code>@if</code> in its own template (view). Left: decorators. Right: signal queries.',
        'The page adds a third tab. The <code>QueryList</code> updates, but the count copied in <code>ngAfterContentInit</code> still says 2. The <code>tabs()</code> signal changes, so a <code>computed</code> count shows 3.',
        'The user opens search and the input appears. The decorator field now holds it, but nothing runs, so it is not focused. On the right, <code>afterRenderEffect</code> reads <code>search()</code> and focuses it.',
        'Search closes. Both queries are <code>undefined</code> again; only the signal version told its readers, so no code is left holding a removed element.'
      ],
      lanes: [
        { label: '@ViewChild / @ContentChildren', type: 'tree', steps: deco },
        { label: 'viewChild() / contentChildren()', type: 'tree', steps: sig }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// Content "query": each child registers itself with the parent controller.
app.component('tabGroup', {
  transclude: true,
  template: '<nav>{{ $ctrl.tabs.length }} tabs</nav><ng-transclude></ng-transclude>',
  controller: function () {
    this.tabs = [];
    this.add = (tab) => this.tabs.push(tab);
    this.remove = (tab) => this.tabs.splice(this.tabs.indexOf(tab), 1);
  }
});
app.component('tab', {
  require: { group: '^^tabGroup' },          // find the parent controller
  bindings: { label: '@' },
  controller: function () {
    this.$onInit = () => this.group.add(this);
    this.$onDestroy = () => this.group.remove(this);
  }
});
// View "query": $element.find(...) in $postLink, which only sees what exists right then.` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, ElementRef, afterRenderEffect, computed,
         contentChildren, input, signal, viewChild } from '@angular/core';

@Component({ selector: 'tab', template: \`<ng-content />\` })
export class Tab {
  label = input.required<string>();
}

@Component({
  selector: 'tab-group',
  template: \`
    <nav>
      @for (t of tabs(); track t) { <button>{{ t.label() }}</button> }
      <span>{{ count() }} tabs</span>
      <button (click)="searching.set(!searching())">Search</button>
    </nav>
    @if (searching()) { <input #search placeholder="Find in tabs" /> }
    <ng-content />
  \`
})
export class TabGroup {
  tabs = contentChildren(Tab);                          // Signal<readonly Tab[]>
  search = viewChild<ElementRef<HTMLInputElement>>('search'); // undefined while @if is false
  count = computed(() => this.tabs().length);
  searching = signal(false);

  constructor() {
    // re-runs whenever search() changes; focuses the box each time it appears
    afterRenderEffect(() => this.search()?.nativeElement.focus());
  }
}` },
      { label: 'Required & read', lang: 'ts', src: `import { Component, ElementRef, TemplateRef, input, viewChild, viewChildren } from '@angular/core';

@Component({
  selector: 'data-table',
  template: \`
    <table #table><tbody>
      @for (r of rows(); track r.id) { <tr #row>…</tr> }
    </tbody></table>
    <ng-template #empty>No rows</ng-template>
  \`
})
export class DataTable {
  rows = input<{ id: number }[]>([]);
  // Always present: no undefined in the type. Reading it before the view
  // exists throws NG0951.
  table = viewChild.required<ElementRef<HTMLTableElement>>('table');
  empty = viewChild.required('empty', { read: TemplateRef });
  rowEls = viewChildren<ElementRef<HTMLTableRowElement>>('row');
}` }
    ],

    commands: [
      { cmd: 'ng generate @angular/core:signal-queries-migration', why: 'Rewrites <code>@ViewChild</code>, <code>@ViewChildren</code>, <code>@ContentChild</code> and <code>@ContentChildren</code> to the signal functions and updates the reads to calls. <b>Why:</b> by default it skips queries it cannot convert safely instead of breaking the build (<code>--insert-todos</code> marks them), so you can run it on a large codebase.' }
    ],

    tips: [
      'Derive from a query with <code>computed()</code>; never copy its value into a field. <b>Why:</b> a copied value is frozen at the moment you copied it, so it goes stale the first time an <code>@if</code> or <code>@for</code> changes.',
      'Do DOM work on query results (focus, measure, scroll) in <code>afterRenderEffect</code>. <b>Why:</b> it runs after the DOM is updated, and again each time the query changes.',
      'Use <code>.required</code> only for elements that are not inside <code>@if</code>, <code>@for</code> or <code>@defer</code>. <b>Why:</b> a required query with no match throws NG0951 when read, instead of giving you <code>undefined</code> to handle.',
      'Pass <code>{ descendants: true }</code> to <code>contentChildren()</code> when the items may be wrapped in other elements. <b>Why:</b> <code>contentChildren</code> only matches direct children by default (unlike <code>contentChild</code>), so wrapped tabs are silently missed.'
    ],

    gotcha: 'A query for something inside a child component always comes back empty. <b>Why:</b> queries never cross component boundaries: a view query sees only this component\'s own template, and a content query sees only what the parent projected. Query the child component itself, then ask it through its own query or API.',

    quiz: [
      { q: '<code>search = viewChild(\'search\')</code>, and the input is inside <code>@if (open())</code>. What is <code>search()</code> while <code>open()</code> is false?', options: ['An error is thrown', 'A detached ElementRef', 'undefined', 'The last element it matched'], answer: 2, why: 'Signal queries track what is rendered. With the @if false there is no match, so the signal holds undefined.' },
      { q: 'A tab group shows "2 tabs" after a third tab is projected in. Which code has the bug?', options: ['count copied from a QueryList in ngAfterContentInit', 'count = computed(() => this.tabs().length)', 'tabs = contentChildren(Tab)', 'A @for over tabs()'], answer: 0, why: 'ngAfterContentInit runs once, so the copied number never changes. A computed reading tabs() updates whenever the query result changes.' },
      { q: 'Which locator can a query <b>not</b> use?', options: ['A component class', 'A template reference name like \'search\'', 'An InjectionToken', 'A CSS selector like \'.row\''], answer: 3, why: 'Queries match by component or directive type, template reference name or provider token. CSS selectors are not supported.' }
    ]
  });
})();
