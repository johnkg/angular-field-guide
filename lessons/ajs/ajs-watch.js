(function () {
  /* One array, three watchers on it. Compare counts are an illustrative model:
     ref = 1 (===), collection = length + one per item, deep = array + objects + 3 fields each. */
  const base = {
    chg: { k: 'chg', x: 300, y: 40, w: 380, h: 50, shape: 'pill' },
    dig: { k: 'dig', x: 85, y: 210, w: 130, h: 72, label: '$digest', shape: 'round' },
    wr: { k: 'wr', x: 315, y: 120, w: 210, h: 56, label: '$watch' },
    wc: { k: 'wc', x: 315, y: 210, w: 210, h: 56, label: '$watchCollection' },
    wd: { k: 'wd', x: 315, y: 300, w: 210, h: 56, label: '$watch(…, true)' },
    lr: { k: 'lr', x: 525, y: 120, w: 130, h: 50, label: 'listener', shape: 'pill' },
    lc: { k: 'lc', x: 525, y: 210, w: 130, h: 50, label: 'listener', shape: 'pill' },
    ld: { k: 'ld', x: 525, y: 300, w: 130, h: 50, label: 'listener', shape: 'pill' }
  };
  const n = (o) => Object.keys(base).map((k) => Object.assign({}, base[k], o[k]));
  /* fire: which listeners run this step, e.g. 'cd' */
  const edges = (fire, dim) => [
    { from: 'chg', to: 'dig', s: dim ? 'dim' : 'pulse' },
    { from: 'dig', to: 'wr', s: dim ? 'dim' : 'pulse' },
    { from: 'dig', to: 'wc', s: dim ? 'dim' : 'pulse' },
    { from: 'dig', to: 'wd', s: dim ? 'dim' : 'pulse' },
    { from: 'wr', to: 'lr', s: fire.includes('r') ? 'pulse' : 'dim' },
    { from: 'wc', to: 'lc', s: fire.includes('c') ? 'pulse' : 'dim' },
    { from: 'wd', to: 'ld', s: fire.includes('d') ? 'pulse' : 'dim' }
  ];
  const M = (r, c, d, tone) => [
    { label: 'ref compares', value: r },
    { label: 'collection compares', value: c, tone: tone && 'warn' },
    { label: 'deep compares', value: d, tone }
  ];
  const run = { val: 'runs', s: 'ok' }, skip = { val: 'skipped', s: 'dim' };

  AFG.lesson({
    id: 'ajs-watch',
    lead: 'AngularJS has three ways to watch a value. <code>$watch</code> compares by <b>reference</b>, <code>$watchCollection</code> compares the <b>items</b> one level down, and <code>$watch(fn, listener, true)</code> compares the <b>whole object tree</b>. All three run on every digest, but they see different changes and cost very different amounts.',
    why: 'Pick too weak a watch and your listener never fires when someone calls <code>push()</code>, so the screen goes stale. Pick a deep watch on a big list and every digest walks and compares every field, and keeps a full copy of the list in memory, so typing and scrolling slow down across the whole page.',

    visual: {
      steps: [
        { h: 360, caption: 'Three watchers sit on the same <code>vm.items</code> (3 orders, 3 fields each), and every digest asks all three "did it change?" even when nothing did (the meters use an illustrative compare count).',
          meters: M(1, 4, 13), nodes: n({ chg: { label: 'vm.items = [o1, o2, o3]' }, dig: { s: 'dim' }, wr: { val: 'by reference' }, wc: { val: 'items, 1 level' }, wd: { val: 'every field' }, lr: { val: 'idle' }, lc: { val: 'idle' }, ld: { val: 'idle' } }),
          edges: edges('', true) },
        { caption: '<code>vm.items[1].qty = 5</code> changes a field inside an item, but the array and its item references stay the same, so only the deep watch notices.',
          nodes: n({ chg: { label: 'vm.items[1].qty = 5', s: 'hot' }, dig: { s: 'hot' }, wr: { val: 'same array' }, wc: { val: 'same items' }, wd: { val: 'qty differs', s: 'hot' }, lr: skip, lc: skip, ld: run }),
          edges: edges('d') },
        { caption: '<code>vm.items.push(o4)</code> grows the <b>same</b> array, so the reference watch stays silent (the classic "my watch never fires" bug) while the collection and deep watches run and now have more to compare.',
          meters: M(1, 5, 17), nodes: n({ chg: { label: 'vm.items.push(o4)', s: 'hot' }, dig: { s: 'hot' }, wr: { val: 'same array', s: 'bad' }, wc: { val: 'length 3 → 4', s: 'hot' }, wd: { val: 'tree differs', s: 'hot' }, lr: { val: 'missed', s: 'bad' }, lc: run, ld: run }),
          edges: edges('cd') },
        { caption: '<code>vm.items = vm.items.concat(o5)</code> assigns a <b>new</b> array, so even the one-compare reference watch fires: replace instead of mutate and the cheapest watch is enough.',
          meters: M(1, 6, 21), nodes: n({ chg: { label: 'vm.items = vm.items.concat(o5)', s: 'hot' }, dig: { s: 'hot' }, wr: { val: 'new array', s: 'hot' }, wc: { val: 'length 4 → 5', s: 'hot' }, wd: { val: 'tree differs', s: 'hot' }, lr: run, lc: run, ld: run }),
          edges: edges('rcd') },
        { caption: 'At 1,000 orders the reference watch still does 1 compare per digest, the collection watch about 1,000, and the deep watch about 4,000 plus a full copy on every change (counts are an illustrative model).',
          meters: M(1, 1001, 4001, 'bad'), nodes: n({ chg: { label: 'vm.items.length = 1000' }, dig: { val: 'every digest', s: 'hot' }, wr: { val: '1 ===', s: 'ok' }, wc: { val: '~1,000 ===', s: '' }, wd: { val: 'equals + copy', s: 'bad' }, lr: { val: 'idle' }, lc: { val: 'idle' }, ld: { val: 'idle' } }),
          edges: edges('', false) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').controller('OrdersCtrl',
  ['$scope', function ($scope) {
    var vm = this;
    vm.items = [];

    // 1. by reference: fires only when vm.items is a new array
    $scope.$watch(function () { return vm.items; }, function (now, before) {
      if (now === before) return;          // first call is the init call
      vm.count = now.length;
    });

    // 2. shallow: fires on push, splice, reorder, item replaced
    $scope.$watchCollection(function () { return vm.items; }, function (now) {
      vm.count = now.length;
    });

    // 3. deep: angular.equals + angular.copy on every change. Avoid on big data
    $scope.$watch(function () { return vm.items; }, recalcTotals, true);

    // better: watch only the value you need, by reference
    $scope.$watch(function () { return vm.order && vm.order.status; }, onStatus);

    // several values, one listener
    $scope.$watchGroup([
      function () { return vm.from; },
      function () { return vm.to; }
    ], reload);

    function recalcTotals() { /* … */ }
    function onStatus() { /* … */ }
    function reload() { /* … */ }
  }]);` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, computed, effect, signal } from '@angular/core';

interface Order { id: number; qty: number; price: number; }

@Component({
  selector: 'app-orders',
  template: \`<p>Total: {{ total() }}</p>\`
})
export class Orders {
  items = signal<Order[]>([]);

  // no polling: total() recomputes only when items() is set to a new value
  total = computed(() =>
    this.items().reduce((sum, o) => sum + o.qty * o.price, 0));

  constructor() {
    // the closest thing to $watch + listener; runs after items() changes
    effect(() => console.log('orders:', this.items().length));
  }

  setQty(id: number, qty: number) {
    // new array and new object: the signal sees the change (like a ref watch)
    this.items.update(list => list.map(o => (o.id === id ? { ...o, qty } : o)));
  }

  // this.items().push(order) mutates in place: nothing is notified
}` }
    ],

    tips: [
      'Default to a reference <code>$watch</code> and replace arrays and objects instead of mutating them (<code>vm.items = vm.items.concat(x)</code>). <b>Why:</b> one <code>===</code> per digest is the cheapest check there is, and it never misses a change you made by assignment.',
      'Use <code>$watchCollection</code> when other code pushes into or splices your list. <b>Why:</b> it catches add, remove and reorder without walking or copying the objects inside, so a 1,000-row list costs about 1,000 compares instead of thousands plus a copy.',
      'Instead of a deep watch on a whole object, watch the one field you care about: <code>$scope.$watch(() =&gt; vm.order.status, fn)</code>. <b>Why:</b> a deep watch runs <code>angular.equals</code> over the full tree every digest and stores an <code>angular.copy</code> of it, which costs memory and time on every keystroke.',
      'Keep the function that <code>$watch</code> returns and call it when you no longer need the watch, especially for watches on <code>$rootScope</code>. <b>Why:</b> watchers on a component\'s own scope die with it, but a <code>$rootScope</code> watcher lives until the page reloads, keeps your controller in memory, and keeps running on every digest.'
    ],

    gotcha: 'A watch expression must return the <b>same</b> value when nothing changed. <code>$scope.$watch(() =&gt; vm.items.filter(isOpen), fn)</code> builds a new array on every call, so a reference watch sees a change on every pass, the digest never settles, and after 10 re-runs AngularJS throws <code>10 $digest() iterations reached</code>. Use <code>$watchCollection</code> for computed lists, or watch the source array and filter inside the listener.',

    quiz: [
      { q: 'You register <code>$scope.$watch(\'vm.items\', fn)</code> and later call <code>vm.items.push(x)</code>. Does <code>fn</code> run?', options: ['Yes, on the next digest', 'No: the watch compares by reference and the array is the same object', 'Only if the list uses track by', 'Only if you call $scope.$digest() yourself'], answer: 1, why: 'A plain $watch compares old and new values with ===. push() changes the contents but not the reference, so the watch sees no change. Use $watchCollection, or assign a new array.' },
      { q: 'Which watch costs the most per digest on a 1,000-row array of objects?', options: ['$watch by reference', '$watchCollection', '$watch(fn, listener, true)', 'They all cost the same, because they all run every digest'], answer: 2, why: 'A deep watch compares the whole tree with angular.equals on every digest and copies it with angular.copy whenever it changes. A reference watch is a single === and a collection watch compares one level of items.' },
      { q: 'A listener runs right after you register the watch, with <code>newVal === oldVal</code>. What is going on?', options: ['That is the initialization call; skip it with <code>if (newVal === oldVal) return;</code>', 'The watch is broken and must be deep', 'A digest is already in progress', 'The listener runs twice per digest'], answer: 0, why: 'AngularJS calls every new listener once so it can set up initial state. The docs say that in that call both arguments are identical, which is how you tell it apart from a real change.' }
    ]
  });
})();
