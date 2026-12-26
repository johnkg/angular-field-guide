(function () {
  /* One component instance, from creation to removal. Times are illustrative; only the order matters. */
  const B = (k, label, start, end, kind, note) => ({ k, label, start, end, kind, note });
  const H = (n) => [{ label: 'hook calls', value: n }];

  const ajs = {
    ctor: B('ctor', 'controller()', 0, 50, 'js', 'bindings not set'),
    ch0: B('ch0', '$onChanges', 60, 100, 'defer', 'isFirstChange()'),
    init: B('init', '$onInit', 100, 150, 'render', 'bindings ready'),
    post: B('post', '$postLink', 160, 210, 'hydrate', 'children linked'),
    ch1: B('ch1', '$onChanges', 500, 540, 'defer', 'new order'),
    mut: B('mut', 'lines.push()', 640, 650, 'idle', 'no hook'),
    dest: B('dest', '$onDestroy', 700, 740, 'bad', 'clean up')
  };
  const ng = {
    ctor: B('ctor', 'constructor', 0, 50, 'js', 'inject()'),
    ch0: B('ch0', 'ngOnChanges', 60, 100, 'defer', 'first change'),
    init: B('init', 'ngOnInit', 100, 150, 'render', 'inputs ready'),
    post: B('post', 'view ready', 160, 210, 'hydrate', 'afterNextRender'),
    ch1: B('ch1', 'ngOnChanges', 500, 540, 'defer', 'computed reruns'),
    mut: B('mut', 'lines.push()', 640, 650, 'idle', 'not noticed'),
    dest: B('dest', 'ngOnDestroy', 700, 740, 'bad', 'DestroyRef')
  };
  const steps = (b) => [
    { total: 1000, cursor: 50, meters: H(0), bars: [b.ctor] },
    { cursor: 150, meters: H(2), bars: [b.ctor, b.ch0, b.init] },
    { cursor: 210, meters: H(3), bars: [b.ctor, b.ch0, b.init, b.post] },
    { cursor: 660, meters: H(4), bars: [b.ctor, b.ch0, b.init, b.post, b.ch1, b.mut] },
    { cursor: 740, meters: H(5), bars: [b.ctor, b.ch0, b.init, b.post, b.ch1, b.mut, b.dest] }
  ];

  AFG.lesson({
    id: 'ajs-component',
    lead: 'Since 1.5, <code>.component()</code> is the short way to write a directive with a template: it always gets an isolate scope, <code>$ctrl</code> as its name in the template, and a set of lifecycle hooks (<code>$onInit</code>, plus <code>$onChanges</code>, <code>$postLink</code> and <code>$onDestroy</code> from 1.5.3) that line up almost one-to-one with Angular\'s.',
    why: 'Code in the wrong hook breaks in ways that look random. Read a binding in the constructor and it is <code>undefined</code>. Expect <code>$onChanges</code> to catch an edited object and it never fires. Forget <code>$onDestroy</code> and every timer and listener keeps running, and keeps the component in memory, after <code>ng-if</code> has removed it from the page.',

    visual: {
      captions: [
        'The component is created and its controller (or constructor) runs first, before any binding or input has a value, so nothing in here can read <code>$ctrl.order</code> yet (times are illustrative).',
        'The bindings are assigned, the first <code>$onChanges</code> / <code>ngOnChanges</code> reports them with <code>isFirstChange()</code> true, and then <code>$onInit</code> / <code>ngOnInit</code> runs with every value in place.',
        'Once the element and its children are linked, <code>$postLink</code> runs, which is the place for DOM work; in Angular use <code>afterNextRender</code> (or <code>ngAfterViewInit</code>).',
        'The parent passes a <b>new</b> order object and the change hook fires on both sides, but pushing into the existing <code>order.lines</code> does not call it, because only the reference is compared.',
        'When <code>ng-if</code> / <code>@if</code> removes the component, <code>$onDestroy</code> / <code>ngOnDestroy</code> runs, which is your one chance to cancel timers and remove listeners.'
      ],
      lanes: [
        { label: 'AngularJS .component()', type: 'timeline', steps: steps(ajs) },
        { label: 'Angular v22', type: 'timeline', steps: steps(ng) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').component('orderPanel', {
  bindings: { order: '<', onClose: '&' },
  templateUrl: 'order-panel.html',
  controller: ['$element', '$interval', function ($element, $interval) {
    var $ctrl = this, timer;
    // $ctrl.order is still undefined here: bindings arrive after the constructor

    $ctrl.$onChanges = function (changes) {
      // only for '<' and '@', and only when the reference changes
      if (changes.order && !changes.order.isFirstChange()) {
        $ctrl.total = sum(changes.order.currentValue);
      }
    };

    $ctrl.$onInit = function () {
      $ctrl.total = sum($ctrl.order);
      timer = $interval(refresh, 30000);
    };

    $ctrl.$postLink = function () {
      $element.find('input')[0].focus();
    };

    $ctrl.$onDestroy = function () {
      $interval.cancel(timer);   // otherwise it runs forever after removal
    };

    function sum(order) {
      return order.lines.reduce(function (s, l) { return s + l.qty * l.price; }, 0);
    }
    function refresh() { /* … */ }
  }]
});` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, DestroyRef, ElementRef, afterNextRender,
         computed, inject, input, output } from '@angular/core';

interface Line { qty: number; price: number; }
interface Order { id: number; lines: Line[]; }

@Component({
  selector: 'order-panel',
  templateUrl: './order-panel.html'
})
export class OrderPanel {
  order = input.required<Order>();
  close = output<void>();

  // replaces most $onChanges code: reruns when order() is a new object
  total = computed(() =>
    this.order().lines.reduce((s, l) => s + l.qty * l.price, 0));

  constructor() {
    const el = inject(ElementRef);
    const timer = setInterval(() => this.refresh(), 30_000);

    // like $onDestroy
    inject(DestroyRef).onDestroy(() => clearInterval(timer));

    // like $postLink: runs once the DOM is rendered (browser only, not SSR)
    afterNextRender(() => el.nativeElement.querySelector('input')?.focus());
  }

  refresh() { /* … */ }
}` }
    ],

    tips: [
      'Put startup code in <code>$onInit</code>, not in the controller function body. <b>Why:</b> since 1.6 bindings are assigned after the controller is constructed (1.7 removed the switch to change that), so the body sees <code>undefined</code> and code that worked on 1.5 breaks after an upgrade.',
      'Cancel every <code>$interval</code>, <code>$timeout</code>, <code>$rootScope.$on</code> listener and <code>window</code> or <code>document</code> listener in <code>$onDestroy</code>. <b>Why:</b> none of them belong to the component\'s scope, so they still fire after removal and keep the controller, and everything it references, in memory.',
      'Use <code>$doCheck</code> only when you must notice in-place edits, and keep it tiny. <b>Why:</b> it runs on every digest, so anything slow in it slows every keystroke on the page. Passing a new object is cheaper.',
      'Write new UI as <code>.component()</code> rather than <code>.directive()</code>. <b>Why:</b> the isolate scope and <code>$ctrl</code> remove the scope-inheritance bugs, and each component maps to one Angular component when you migrate.'
    ],

    gotcha: '<code>$postLink</code> does <b>not</b> mean the whole subtree is ready. Children that use <code>templateUrl</code> may still be waiting for their template, so <code>$element.find()</code> can come back empty. Query only your own template\'s elements there, or let the child report when it is ready through an <code>&amp;</code> callback.',

    quiz: [
      { q: 'On AngularJS 1.8, a component\'s controller function body reads <code>$ctrl.order</code>. What does it get?', options: ['The bound order object', '<code>undefined</code>, because bindings are assigned after the constructor; read them in $onInit', 'An empty object', 'A promise of the order'], answer: 1, why: 'Since 1.6 bindings are not pre-assigned, and 1.7 removed the option to turn that back on. $onInit is the first point at which every binding has its value.' },
      { q: 'The parent runs <code>vm.order.lines.push(line)</code>. The child binds <code>order: \'&lt;\'</code>. Which child hook runs?', options: ['$onChanges', '$onInit, again', '$postLink', 'None: $onChanges only fires when the reference changes'], answer: 3, why: 'One-way bindings compare by identity. The order object is the same, so no change is reported. Pass a new object, or detect it yourself in $doCheck.' },
      { q: 'A component starts an <code>$interval</code> in <code>$onInit</code> and sits inside an <code>ng-if</code>. The ng-if turns false. What happens to the interval?', options: ['It keeps running unless $onDestroy cancels it', 'AngularJS cancels it with the scope', 'It pauses until the component is shown again', 'It throws an error on its next tick'], answer: 0, why: '$interval is a service, not part of the component\'s scope, so removing the component does not stop it. Its callback keeps running and keeps the controller alive until you call $interval.cancel.' }
    ]
  });
})();
