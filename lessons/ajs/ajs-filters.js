(function () {
  const base = {
    val: { k: 'val', x: 90, y: 80, w: 130, h: 56, label: 'vm.total' },
    cur: { k: 'cur', x: 300, y: 80, w: 170, h: 56, label: "currency:'€'" },
    out: { k: 'out', x: 505, y: 80, w: 150, h: 56, label: 'view', shape: 'pill' },
    items: { k: 'items', x: 75, y: 230, w: 110, h: 56, label: 'vm.items', val: '500' },
    flt: { k: 'flt', x: 215, y: 230, w: 120, h: 56, label: 'filter' },
    ord: { k: 'ord', x: 365, y: 230, w: 130, h: 56, label: 'orderBy' },
    rep: { k: 'rep', x: 520, y: 230, w: 110, h: 56, label: 'ng-repeat', shape: 'pill' }
  };
  const n = (o) => Object.keys(base).map((k) => Object.assign({}, base[k], o[k]));
  const edges = (top, bottom) => [
    { from: 'val', to: 'cur', s: top }, { from: 'cur', to: 'out', s: top },
    { from: 'items', to: 'flt', s: bottom }, { from: 'flt', to: 'ord', s: bottom }, { from: 'ord', to: 'rep', s: bottom }
  ];
  const M = (d, c, a, tone) => [
    { label: 'digests', value: d },
    { label: 'currency ran', value: c, tone: 'good' },
    { label: 'filter + orderBy ran', value: a, tone }
  ];
  const top = (total, out, s) => ({ val: { val: total, s }, cur: { s }, out: { val: out, s: s === 'hot' ? 'ok' : s } });

  AFG.lesson({
    id: 'ajs-filters',
    lead: 'A filter formats or reshapes a value in the template: <code>{{ vm.total | currency:\'€\' }}</code>. Filters chain left to right with <code>|</code> and take arguments after <code>:</code>.',
    why: 'Filters keep formatting out of controllers, but where they run matters. A filter on a plain value (a number, a string) is skipped when its input has not changed. A filter on an <b>array</b>, such as <code>filter</code> or <code>orderBy</code> in an <code>ng-repeat</code>, runs on every digest, so a big list re-filters and re-sorts on every keystroke anywhere on the page.',

    visual: {
      steps: [
        { h: 300, caption: 'First digest: <code>1234.5</code> becomes <code>€1,234.50</code>, and 500 items are filtered to 37, then sorted. Both chains run. The counters show in how many digests each chain ran.',
          meters: M(1, 1, 1), nodes: n(Object.assign(top(1234.5, '€1,234.50', 'hot'), { flt: { val: '37 left', s: 'hot' }, ord: { val: 'sorted', s: 'hot' }, rep: { val: '37 rows', s: 'ok' } })),
          edges: edges('pulse', 'pulse') },
        { caption: 'An unrelated digest (the user types in a notes field). <code>vm.total</code> did not change, so <code>currency</code> is skipped. The array chain runs again anyway, because checking a whole array for changes would cost more than re-running it.',
          meters: M(2, 1, 2, 'bad'), nodes: n(Object.assign(top(1234.5, '€1,234.50', 'dim'), { flt: { val: '37 left', s: 'bad' }, ord: { val: 'sorted', s: 'bad' }, rep: { val: '37 rows' } })),
          edges: edges('dim', 'pulse') },
        { caption: '<code>vm.total = 99</code>. Its input changed, so <code>currency</code> runs once. The array chain runs a third time, still for no reason.',
          meters: M(3, 2, 3, 'bad'), nodes: n(Object.assign(top(99, '€99.00', 'hot'), { flt: { val: '37 left', s: 'bad' }, ord: { val: 'sorted', s: 'bad' }, rep: { val: '37 rows' } })),
          edges: edges('pulse', 'pulse') },
        { caption: 'Fix: filter and sort in the controller with <code>$filter</code>, store the result in <code>vm.shown</code>, and repeat over that. Unrelated digests now cost nothing.',
          meters: M(4, 2, 3, 'good'), nodes: n(Object.assign(top(99, '€99.00', 'dim'), { flt: { val: 'in ctrl', s: 'dim' }, ord: { val: 'in ctrl', s: 'dim' }, rep: { label: 'vm.shown', val: '37 rows' } })),
          edges: edges('dim', 'dim') },
        { caption: 'The user changes the search text. <code>ng-change</code> calls the controller, which filters and sorts once, only because the input really changed.',
          meters: M(5, 2, 4, 'good'), nodes: n(Object.assign(top(99, '€99.00', 'dim'), { flt: { val: '12 left', s: 'hot' }, ord: { val: 'in ctrl', s: 'hot' }, rep: { label: 'vm.shown', val: '12 rows', s: 'ok' } })),
          edges: edges('dim', 'pulse') }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- value | filter:arg1:arg2, chained left to right -->
<p>{{ vm.total | currency:'€' }}</p>
<p>{{ vm.created | date:'dd/MM/yyyy' }}</p>
<p>{{ vm.name | uppercase | limitTo:10 }}</p>

<!-- array filters in the view run on every digest -->
<li ng-repeat="c in vm.items | filter:vm.q | orderBy:'name'
               track by c.id">…</li>

<!-- cheaper: filter in the controller when the input changes -->
<input ng-model="vm.q" ng-change="vm.refilter()">
<li ng-repeat="c in vm.shown track by c.id">
  {{ c.name | initials }}
</li>

<script>
  angular.module('app')
    // custom filter: a factory that returns a pure function
    .filter('initials', function () {
      return function (name) {
        return (name || '').split(' ')
          .map(function (w) { return w.charAt(0); })
          .join('');
      };
    })
    .controller('ListCtrl', ['$filter', function ($filter) {
      var vm = this;
      vm.refilter = function () {
        var found = $filter('filter')(vm.items, vm.q);
        vm.shown = $filter('orderBy')(found, 'name');
      };
    }]);
</script>` },
      { label: 'Angular v22', lang: 'ts', src: `import {
  Component, Pipe, PipeTransform, computed, signal
} from '@angular/core';
import { CurrencyPipe } from '@angular/common';

// filters are called pipes; pure by default,
// so they re-run only when the input changes
@Pipe({ name: 'initials' })
export class InitialsPipe implements PipeTransform {
  transform(name: string): string {
    return name.split(' ').map((w) => w[0]).join('');
  }
}

@Component({
  selector: 'app-list',
  imports: [CurrencyPipe, InitialsPipe],
  template: \`
    <p>{{ total() | currency:'EUR' }}</p>
    @for (c of shown(); track c.id) {
      <li>{{ c.name | initials }}</li>
    }
  \`
})
export class List {
  total = signal(1234.5);
  items = signal<Customer[]>([]);
  q = signal('');
  // no filter or orderBy pipe: derive the list with computed()
  shown = computed(() =>
    this.items()
      .filter((c) => c.name.toLowerCase()
        .includes(this.q().toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name)));
}` }
    ],

    tips: [
      'Write custom filters as pure functions: same input, same output, no services read inside. <b>Why:</b> AngularJS skips a filter whose inputs have not changed, so a filter that reads hidden state shows stale output.',
      'Filter and sort big lists in the controller (<code>$filter(\'filter\')</code>, or inject <code>filterFilter</code>) and repeat over the result. <b>Why:</b> array filters in the template run on every digest; in the controller they run only when the data or the search text changes.',
      'Combine a filter with one-time binding for values that never change: <code>{{ ::vm.created | date:\'medium\' }}</code>. <b>Why:</b> once the value is set the watcher is removed, so the filter never runs again.',
      'Use <code>limitTo</code> to cap long lists: <code>ng-repeat="c in vm.shown | limitTo:50"</code>. <b>Why:</b> only 50 rows are built and watched; a full 5,000-row list builds every row and makes every digest slower.'
    ],

    gotcha: 'A filter that reads state the template cannot see, such as a service holding the current currency, will not update when that state changes, because AngularJS only re-runs it when its <b>inputs</b> change. Pass the state in as an argument (<code>{{ vm.price | money:vm.currency }}</code>). Marking the filter <code>$stateful = true</code> also works, but then it runs on every digest.',

    quiz: [
      { q: 'The template has {{ vm.price | currency }}. A digest runs, but vm.price did not change. Does the currency filter run?', options: ['Yes, filters run on every digest', 'No; for a plain value input AngularJS skips it when the input is unchanged', 'Yes, once for each watcher on the page', 'Only during the first digest pass'], answer: 1, why: 'In templates, filters only run when their inputs change. Plain values are cheap to compare, so an unchanged input means the filter is skipped.' },
      { q: 'Which ng-repeat expression re-filters and re-sorts the list on every digest?', options: ['c in vm.items | filter:vm.q | orderBy:\'name\'', 'c in vm.shown track by c.id', 'c in ::vm.items', 'c in vm.shown | limitTo:0'], answer: 0, why: 'filter and orderBy take an array, and array inputs are not change-checked, so both run on every digest.' },
      { q: 'What is the Angular v22 replacement for AngularJS\'s filter and orderBy filters?', options: ['The built-in FilterPipe and OrderByPipe', 'A pipe marked pure: false', 'ng-repeat with track by', 'A computed() signal that derives the filtered, sorted list'], answer: 3, why: 'Angular has no built-in filter or orderBy pipe. A computed() recalculates only when the list or the search text changes, and the template just reads the result.' }
    ]
  });
})();
