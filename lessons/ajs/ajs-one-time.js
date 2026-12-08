(function () {
  /* Same order page twice: normal {{ }} vs one-time {{:: }}. Watcher counts are an illustrative model
     (1 per interpolation, 1 for the ng-repeat collection). $ctrl.note starts as '' in $onInit. */
  const W = (n, tone) => [{ label: 'watchers', value: n, tone }];
  const root = { k: 'root', d: 0, label: '<order-detail>' };

  const plain = (o) => [root,
    Object.assign({ k: 'h', d: 1, label: '<h2>{{ $ctrl.order.id }}</h2>' }, o.h),
    Object.assign({ k: 'c', d: 1, label: '<p>{{ $ctrl.order.customer }}</p>' }, o.c),
    Object.assign({ k: 'n', d: 1, label: '<em>{{ $ctrl.note }}</em>' }, o.n),
    Object.assign({ k: 'r', d: 1, label: '<li ng-repeat="line in $ctrl.order.lines">' }, o.r)]
    .concat(o.lines ? [
      Object.assign({ k: 'l1', d: 2, label: '{{ line.sku }} × {{ line.qty }}' }, o.lines),
      Object.assign({ k: 'l2', d: 2, label: '{{ line.sku }} × {{ line.qty }}' }, o.lines)] : [])
    .concat([Object.assign({ k: 's', d: 1, label: '<span>{{ $ctrl.status }}</span>' }, o.s)]);

  const once = (o) => [root,
    Object.assign({ k: 'h', d: 1, label: '<h2>{{ ::$ctrl.order.id }}</h2>' }, o.h),
    Object.assign({ k: 'c', d: 1, label: '<p>{{ ::$ctrl.order.customer }}</p>' }, o.c),
    Object.assign({ k: 'n', d: 1, label: '<em>{{ ::$ctrl.note }}</em>' }, o.n),
    Object.assign({ k: 'r', d: 1, label: '<li ng-repeat="line in ::$ctrl.order.lines">' }, o.r)]
    .concat(o.lines ? [
      Object.assign({ k: 'l1', d: 2, label: '{{ ::line.sku }} × {{ ::line.qty }}' }, o.lines),
      Object.assign({ k: 'l2', d: 2, label: '{{ ::line.sku }} × {{ ::line.qty }}' }, o.lines)] : [])
    .concat([Object.assign({ k: 's', d: 1, label: '<span>{{ $ctrl.status }}</span>', note: 'no :: (this value changes)' }, o.s)]);

  const wait = { note: 'undefined: still watching' };
  const off = { s: 'skip', badge: 'unwatched' };

  AFG.lesson({
    id: 'ajs-one-time',
    lead: 'Prefix an expression with <code>::</code> and AngularJS watches it only until it gets a value. At the end of the first digest where the value is not <code>undefined</code>, the watcher removes itself and the binding is frozen. Use it for data that is loaded once and then never changes.',
    why: 'Every normal binding is checked on every digest for as long as the page is open, even when the value can never change again. A list of 200 rows with 5 bindings each costs 1,000 checks per keystroke anywhere on the page. One-time bindings drop those checks after the data arrives, so typing and scrolling stay fast.',

    visual: {
      captions: [
        'Digest 1 after compile: <code>$http</code> is still pending, so <code>$ctrl.order</code> is <code>undefined</code> and every binding is watched (the watcher counts are illustrative). <code>$ctrl.note</code> starts as <code>\'\'</code>, which is already defined, so <code>{{ ::$ctrl.note }}</code> unwatches right away.',
        'The response arrives and a digest runs: the two lines render and every value is now defined. One-time watchers are marked stable and queued for removal at the end of this digest, but <code>{{ ::$ctrl.note }}</code> stays blank because it froze on <code>\'\'</code> in digest 1.',
        'The digest ends: on the right, every <code>::</code> watcher deregisters and only <code>$ctrl.status</code> is left. On the left, all 9 watchers stay for the life of the page.',
        'Later <code>$ctrl.status</code> changes to <code>paid</code>: the next digest checks 9 watchers on the left and 1 on the right, and the status still updates on both sides because it has no <code>::</code>.'
      ],
      lanes: [
        { label: 'Normal {{ }}', type: 'tree', steps: [
          { meters: W(5), nodes: plain({ h: wait, c: wait, n: { note: "'' (empty for now)" }, r: wait, s: { note: "'new'" } }) },
          { meters: W(9), nodes: plain({ h: { s: 'check', note: '#42' }, c: { s: 'check', note: 'Ana' }, n: { s: 'check', note: "'Gift wrap'" }, r: { s: 'check' }, lines: { s: 'new' }, s: { s: 'check', note: "'new'" } }) },
          { meters: W(9, 'warn'), nodes: plain({ h: { note: 'watched forever' }, c: { note: 'watched forever' }, n: { note: "'Gift wrap'" }, r: {}, lines: {}, s: {} }) },
          { meters: W(9, 'bad'), nodes: plain({ h: { s: 'check' }, c: { s: 'check' }, n: { s: 'check' }, r: { s: 'check' }, lines: { s: 'check' }, s: { s: 'check', note: "'paid'" } }) }
        ] },
        { label: 'One-time {{:: }}', type: 'tree', steps: [
          { meters: W(4), nodes: once({ h: wait, c: wait, n: Object.assign({ note: "'' is defined: frozen" }, off), r: wait, s: { note: "'new'" } }) },
          { meters: W(8), nodes: once({ h: { s: 'check', note: '#42: unwatch after digest' }, c: { s: 'check', note: 'Ana: unwatch after digest' }, n: { s: 'dirty', badge: 'unwatched', note: "still '' (API sent 'Gift wrap')" }, r: { s: 'check', note: 'unwatch after digest' }, lines: { s: 'new' }, s: { s: 'check', note: "'new'" } }) },
          { meters: W(1, 'good'), nodes: once({ h: off, c: off, n: { s: 'dirty', badge: 'unwatched', note: "frozen on ''" }, r: off, lines: off, s: {} }) },
          { meters: W(1, 'good'), nodes: once({ h: off, c: off, n: { s: 'dirty', badge: 'unwatched', note: "frozen on ''" }, r: off, lines: off, s: { s: 'check', note: "'paid'" } }) }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').component('orderDetail', {
  bindings: { orderId: '@' },
  template:
    '<h2>{{ ::$ctrl.order.id }}</h2>' +
    '<p>{{ ::$ctrl.order.customer }}</p>' +
    // one-time list: later push() calls are NOT shown
    '<li ng-repeat="line in ::$ctrl.order.lines track by line.sku">' +
    '  {{ ::line.sku }} × {{ ::line.qty }}' +
    '</li>' +
    // literal object: watched until EVERY value is defined
    '<div ng-class="::{ vip: $ctrl.order.vip }"></div>' +
    // changes later: keep it a normal binding
    '<span>{{ $ctrl.status }}</span>',
  controller: ['$http', function ($http) {
    var ctrl = this;
    ctrl.$onInit = function () {
      // leave ctrl.order undefined until the data is here:
      // '' or null would count as "defined" and freeze the binding
      $http.get('/api/orders/' + ctrl.orderId).then(function (res) {
        ctrl.order = res.data;
        ctrl.status = res.data.status;
      });
    };
  }]
});

// also works for = and < bindings: <order-card order="::$ctrl.order">` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, input, signal } from '@angular/core';

interface Order {
  id: string;
  customer: string;
  lines: { sku: string; qty: number }[];
}

// No :: in Angular. Bindings compile to update code that runs only when
// this view is refreshed (OnPush is the default): an input or a signal
// it reads changed, or an event fired inside it. A value that never
// changes costs no polling.
@Component({
  selector: 'app-order-detail',
  template: \`
    <h2>{{ order().id }}</h2>
    <p>{{ order().customer }}</p>
    <ul>
      @for (line of order().lines; track line.sku) {
        <li>{{ line.sku }} × {{ line.qty }}</li>
      }
    </ul>
    <span>{{ status() }}</span>
  \`
})
export class OrderDetail {
  order = input.required<Order>();
  status = signal('new');
}` }
    ],

    tips: [
      'Leave a one-time value <code>undefined</code> until the real data arrives; do not initialise it to <code>\'\'</code>, <code>null</code> or <code>0</code>. <b>Why:</b> only <code>undefined</code> keeps the watch alive. <code>null</code> counts as a value, so the binding freezes on it and the screen stays blank after the data loads.',
      'Use <code>::</code> on the <code>ng-repeat</code> collection (<code>line in ::$ctrl.order.lines</code>) and on the bindings inside each row. <b>Why:</b> rows multiply watchers; a 200-row table with 5 bindings per row drops from about 1,000 watchers to 0 once it has rendered.',
      'Object and array literals such as <code>ng-class="::{ vip: $ctrl.order.vip }"</code> stay watched until <b>every</b> value inside is defined. <b>Why:</b> if the API never sends <code>vip</code>, the watcher never goes away and you pay for it on every digest without noticing.',
      'Do not use <code>::</code> on anything that can change while the page is open: status, totals, filters, selections. <b>Why:</b> once unwatched, the view never updates again, and nothing warns you.'
    ],

    gotcha: '<code>::</code> freezes on the first defined value, not on the "real" one. A controller that sets <code>ctrl.title = \'\'</code> as a placeholder, then loads the title, shows an empty heading forever. The same happens when the record is replaced while the page is open (a "next order" button that assigns a new <code>ctrl.order</code>): one-time bindings keep showing the first record. Use normal bindings where the data can be replaced.',

    quiz: [
      { q: 'When does <code>{{ ::vm.user.name }}</code> stop being watched?', options: ['After the first digest, whatever the value', 'At the end of the first digest in which the value is not <code>undefined</code>', 'When the scope is destroyed', 'When <code>vm.user</code> is assigned for the second time'], answer: 1, why: 'The docs\' value stabilisation rule: the watch is deregistered when the digest ends and the expression still evaluates to something other than undefined. While vm.user is undefined, vm.user.name is undefined too, so it keeps waiting.' },
      { q: 'A controller sets <code>vm.title = null</code>, then fills it in from <code>$http</code>. The template uses <code>{{ ::vm.title }}</code>. What does the user see?', options: ['The loaded title', 'The loaded title after a second digest', 'The string "null"', 'Nothing: the binding froze on <code>null</code> in the first digest'], answer: 3, why: 'null is not undefined, so the one-time watch counts it as stable and removes itself after the first digest. The interpolation renders null as an empty string, and the later assignment is never seen.' },
      { q: 'Which binding is a good fit for <code>::</code>?', options: ['The customer name on a read-only invoice page', 'A cart total', 'A search box result count', 'A "saving…" spinner flag'], answer: 0, why: 'The invoice name is set once and never changes while the page is open. The other three change during the session, so a one-time binding would freeze them on their first value.' }
    ]
  });
})();
