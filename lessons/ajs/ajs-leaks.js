(function () {
  /* A <ticker-panel> inside ng-if registers four things. The $watch lives on its own scope and dies with it;
     the other three are held by longer-lived objects ($rootScope, the $interval timer, window).
     Counts are an illustrative model: one panel = 4 listeners while open. */
  const root = { k: 'root', d: 0, label: '$rootScope · $interval · window' };
  const panel = (o) => Object.assign({ k: 'p', d: 1, label: '<ticker-panel ng-if="vm.open">', badge: 'scope + controller' }, o);
  const live = (o) => [
    Object.assign({ k: 'w', d: 2, label: "$scope.$watch('$ctrl.sym')", note: 'on its own scope' }, o.w),
    Object.assign({ k: 'on', d: 2, label: "$rootScope.$on('price')" }, o.on),
    Object.assign({ k: 'iv', d: 2, label: '$interval(poll, 5000)' }, o.iv),
    Object.assign({ k: 'rs', d: 2, label: "window 'resize' listener" }, o.rs)
  ];
  const stale = (n, extra) => [
    Object.assign({ k: 'son', d: 1, label: "$rootScope.$on('price')", s: 'dirty', badge: n + ' dead', note: 'still calls a destroyed controller' }, extra),
    Object.assign({ k: 'siv', d: 1, label: '$interval(poll, 5000)', s: 'dirty', badge: n + ' dead', note: 'still polls the server' }, extra),
    Object.assign({ k: 'srs', d: 1, label: "window 'resize' listener", s: 'dirty', badge: n + ' dead', note: 'keeps the panel in memory' }, extra)
  ];
  const M = (listeners, panels, calls, tone) => [
    { label: 'listeners', value: listeners, tone },
    { label: 'panels in memory', value: panels, tone },
    { label: 'handlers per price', value: calls, tone }
  ];

  AFG.lesson({
    id: 'ajs-leaks',
    lead: 'When <code>ng-if</code>, <code>ng-view</code> or <code>ng-repeat</code> removes a component, AngularJS destroys its scope, and watchers on that scope go with it. Anything registered on a longer-lived object does not: <code>$rootScope.$on</code>, <code>$interval</code>, and listeners on <code>window</code> or <code>document</code> keep running until you remove them in <code>$onDestroy</code>.',
    why: 'Each forgotten listener keeps the whole destroyed controller, its scope and often its detached DOM in memory, and keeps running its code. Open and close a panel ten times and you have ten copies reacting to every event and ten timers polling the server, so the app gets slower and uses more memory the longer it stays open, until the tab is reloaded.',

    visual: {
      captions: [
        'The panel is open and has registered 4 things: a scope <code>$watch</code>, a <code>$rootScope.$on</code> handler, an <code>$interval</code> timer and a <code>window</code> resize listener (the counts are an illustrative model).',
        '<code>vm.open = false</code>: <code>ng-if</code> destroys the panel\'s scope, which removes its <code>$watch</code>; on the left the other three stay registered and hold the dead controller, while on the right <code>$onDestroy</code> removes them.',
        'The user opens and closes the panel 5 more times: the left side now has 6 dead copies of each listener, while the right side is back to zero every time.',
        'The panel is open again and one price arrives: on the left 7 handlers run (6 for panels nobody can see), on the right exactly 1.'
      ],
      lanes: [
        { label: 'No cleanup', type: 'tree', steps: [
          { meters: M(4, 1, 1), nodes: [root, panel({})].concat(live({})) },
          { meters: M(3, 1, 1, 'bad'), nodes: [root].concat(stale(1)) },
          { meters: M(18, 6, 6, 'bad'), nodes: [root].concat(stale(6)) },
          { meters: M(22, 7, 7, 'bad'), nodes: [root].concat(stale(6, { s: 'check' }), [panel({ s: 'new' })], live({ on: { s: 'check', note: 'runs, plus 6 dead ones' } })) }
        ] },
        { label: '$onDestroy cleanup', type: 'tree', steps: [
          { meters: M(4, 1, 1), nodes: [root, panel({})].concat(live({})) },
          { meters: M(0, 0, 0, 'good'), nodes: [root, { k: 'cm', d: 1, label: '<!-- ngIf: vm.open -->', s: 'dim', note: '$onDestroy: off(), cancel(), removeEventListener()' }] },
          { meters: M(0, 0, 0, 'good'), nodes: [root, { k: 'cm', d: 1, label: '<!-- ngIf: vm.open -->', s: 'dim', note: 'opened and closed 5 times: nothing left behind' }] },
          { meters: M(4, 1, 1, 'good'), nodes: [root, panel({ s: 'new' })].concat(live({ on: { s: 'check', note: 'runs once' } })) }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').component('tickerPanel', {
  bindings: { sym: '<' },
  template: '<b>{{ $ctrl.price }}</b>',
  controller: ['$scope', '$rootScope', '$interval', '$window', 'prices',
    function ($scope, $rootScope, $interval, $window, prices) {
      var ctrl = this;
      var offPrice, timer;

      function onResize() {
        $scope.$applyAsync(function () { ctrl.wide = $window.innerWidth > 800; });
      }

      ctrl.$onInit = function () {
        // on this component's own scope: removed with it
        $scope.$watch('$ctrl.sym', function () { ctrl.price = null; });

        // held by longer-lived objects: remove them yourself
        offPrice = $rootScope.$on('price', function (e, p) {
          if (p.sym === ctrl.sym) ctrl.price = p.value;
        });
        timer = $interval(function () { prices.poll(ctrl.sym); }, 5000);
        $window.addEventListener('resize', onResize);
      };

      ctrl.$onDestroy = function () {
        offPrice();                     // $on returns its deregistration function
        $interval.cancel(timer);        // not cancelled with the scope
        $window.removeEventListener('resize', onResize);
      };
    }]
});

// in an old-style directive link function, the same cleanup goes in:
//   scope.$on('$destroy', function () { ... });` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, DestroyRef, Injectable, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, fromEvent } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class PriceFeed {
  readonly prices$ = new Subject<{ sym: string; value: number }>();
  poll(sym: string) { /* … */ }
}

@Component({
  selector: 'app-ticker-panel',
  template: \`<b>{{ price() }}</b>\`
})
export class TickerPanel {
  sym = input.required<string>();
  price = signal<number | null>(null);
  wide = signal(window.innerWidth > 800);

  constructor() {
    const feed = inject(PriceFeed);

    // unsubscribes when this component is destroyed
    feed.prices$.pipe(takeUntilDestroyed()).subscribe(p => {
      if (p.sym === this.sym()) this.price.set(p.value);
    });
    fromEvent(window, 'resize').pipe(takeUntilDestroyed())
      .subscribe(() => this.wide.set(window.innerWidth > 800));

    // plain timers know nothing about the component: clear them
    const timer = setInterval(() => feed.poll(this.sym()), 5000);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}` }
    ],

    tips: [
      'Keep the function that <code>$rootScope.$on</code> returns and call it in <code>$onDestroy</code>. Prefer <code>$scope.$on</code> when the event is broadcast down to you. <b>Why:</b> a <code>$scope.$on</code> handler is removed with the scope; a <code>$rootScope.$on</code> handler lives until the page reloads and keeps the controller it closes over alive.',
      'Always <code>$interval.cancel(timer)</code> in <code>$onDestroy</code>. <b>Why:</b> the docs say intervals are not destroyed with the controller\'s scope, so a polling timer keeps hitting the server, and starting a digest, for a panel nobody can see.',
      'Remove listeners you add to <code>window</code>, <code>document</code> or <code>body</code>. <b>Why:</b> jqLite cleans up handlers on elements AngularJS removes, but <code>window</code> is never removed, so its listener holds your controller and runs on every resize or scroll.',
      'Watchers you add to your <b>own</b> scope need no cleanup; watchers you add to <code>$rootScope</code> or a parent scope do. <b>Why:</b> destroying a scope removes its watchers, but a <code>$rootScope.$watch</code> survives and is checked on every digest for the rest of the session.'
    ],

    gotcha: 'Leaks hide in services, because a service is a singleton that never dies. A component that calls <code>socketService.onMessage(handler)</code> or pushes a callback into a service array has registered on something that outlives it, exactly like <code>$rootScope.$on</code>. Give such service methods an "unsubscribe" return value, and call it in <code>$onDestroy</code>.',

    quiz: [
      { q: 'A component inside <code>ng-if</code> registers four things. Which one is removed automatically when the <code>ng-if</code> turns false?', options: ['<code>$rootScope.$on(\'login\', fn)</code>', '<code>$interval(poll, 5000)</code>', '<code>$scope.$watch(\'$ctrl.id\', fn)</code>', '<code>window.addEventListener(\'scroll\', fn)</code>'], answer: 2, why: 'ng-if destroys the component\'s scope, and a scope\'s own watchers go with it. The other three are held by $rootScope, the $interval service and window, which all outlive the component.' },
      { q: 'How do you remove a <code>$rootScope.$on</code> handler?', options: ['Call the deregistration function that <code>$on</code> returned', 'Call <code>$rootScope.$off(\'event\')</code>', 'Destroy the component\'s scope', 'Set the handler to <code>null</code>'], answer: 0, why: '$on (like $watch) returns a function that removes exactly that listener. There is no $off in AngularJS, and destroying a child scope does not touch listeners registered on $rootScope.' },
      { q: 'Users report the app gets slower the longer the tab stays open, and the server sees duplicate polling requests. What is the likely cause?', options: ['Too many one-time bindings', '<code>$interval</code> timers started by components that are never cancelled', 'Using <code>controllerAs</code>', 'Turning off debug info'], answer: 1, why: 'Each time the component is created it starts a new timer, and nothing cancels the old ones. They keep polling and starting digests, and each holds its destroyed controller in memory.' }
    ]
  });
})();
