(function () {
  /* Two lanes, same event each step: left is the call people reach for first, right is the one that works.
     Three big nodes per lane so the flow stays readable when the lanes sit side by side. */
  const node = (k, o) => Object.assign({}, {
    src: { k: 'src', x: 300, y: 48, w: 540, h: 66, shape: 'pill' },
    dig: { k: 'dig', x: 150, y: 200, w: 230, h: 96, label: '$digest', shape: 'round' },
    view: { k: 'view', x: 455, y: 200, w: 230, h: 86, label: '{{ vm.status }}', lang: 'html' }
  }[k], o);
  const lane = (src, dig, view, s) => ({
    nodes: [node('src', src), node('dig', dig), node('view', view)],
    edges: [{ from: 'src', to: 'dig', s: s[0] }, { from: 'dig', to: 'view', s: s[1] }]
  });
  const M = (digests, view, dTone, vTone) => [
    { label: 'digests started', value: digests, tone: dTone },
    { label: 'view', value: view, tone: vTone }
  ];

  const wrong = [
    Object.assign({ h: 300, meters: M(0, 'stale', null, 'bad') }, lane(
      { label: "setTimeout(() => vm.status = 'saved')", s: 'hot' },
      { val: 'never starts', s: 'dim' }, { val: 'saving…', s: 'bad' }, ['dim', 'dim'])),
    Object.assign({ meters: M(0, 'error', null, 'bad') }, lane(
      { label: 'inside a $watch listener: $scope.$apply(fn)', s: 'hot' },
      { val: '$rootScope:inprog', s: 'bad' }, { val: 'saving…', s: 'dim' }, ['bad', 'dim'])),
    Object.assign({ meters: M(3, 'fresh', 'bad', 'good') }, lane(
      { label: '3 socket messages → $scope.$apply(fn) ×3', s: 'hot' },
      { val: 'pass… pass… pass…', s: 'bad' }, { val: 'price 3', s: 'ok' }, ['pulse', 'pulse'])),
    Object.assign({ meters: M(3, 'fresh', 'bad', 'good') }, lane(
      { label: '3 socket messages → $scope.$apply(fn) ×3' },
      { val: '3 full digests', s: 'bad' }, { val: 'price 3' }, ['', '']))
  ];
  const right = [
    Object.assign({ h: 300, meters: M(1, 'fresh', 'good', 'good') }, lane(
      { label: "$timeout(() => vm.status = 'saved')", s: 'hot' },
      { val: 'runs via $apply', s: 'ok' }, { val: 'saved', s: 'ok' }, ['pulse', 'pulse'])),
    Object.assign({ meters: M(0, 'fresh', 'good', 'good') }, lane(
      { label: 'inside a $watch listener: $scope.$evalAsync(fn)', s: 'hot' },
      { val: 'same digest', s: 'ok' }, { val: 'saved', s: 'ok' }, ['pulse', 'pulse'])),
    Object.assign({ meters: M(0, 'waiting', null, 'warn') }, lane(
      { label: '3 socket messages → $scope.$applyAsync(fn) ×3', s: 'hot' },
      { val: 'queued: 3', s: 'dim' }, { val: 'price 0', s: 'dim' }, ['flow', 'dim'])),
    Object.assign({ meters: M(1, 'fresh', 'good', 'good') }, lane(
      { label: '3 socket messages → $scope.$applyAsync(fn) ×3' },
      { val: '1 digest, all 3', s: 'ok' }, { val: 'price 3', s: 'ok' }, ['pulse', 'pulse']))
  ];

  AFG.lesson({
    id: 'ajs-apply',
    lead: 'AngularJS only updates the screen when a <b>digest</b> runs, and only its own APIs start one. Code that runs outside them (a <code>setTimeout</code>, a socket, a jQuery plugin) must hand its change over with <code>$apply</code>, <code>$evalAsync</code> or <code>$applyAsync</code>, and each one fits a different situation.',
    why: 'Without a digest the model changes but the page keeps showing the old value, which looks like a random "sometimes it does not refresh" bug. Call <code>$apply</code> while a digest is already running and AngularJS throws <code>$rootScope:inprog</code>. Call it for every message in a busy stream and each message re-checks every watcher in the app, so the UI stutters.',

    visual: {
      captions: [
        'A browser <code>setTimeout</code> changes <code>vm.status</code> but starts no digest, so the view stays stale, while <code>$timeout</code> wraps the same change in <code>$apply</code> and the view updates.',
        'Code that is already running inside a digest throws <code>$rootScope:inprog</code> if it calls <code>$apply</code>, while <code>$evalAsync</code> queues the work to run later in that same digest.',
        'Three socket messages arrive a few milliseconds apart: <code>$apply</code> runs a full digest for each one, while <code>$applyAsync</code> only queues them.',
        'After a short delay (the docs say typically around 10 ms) <code>$applyAsync</code> flushes the whole queue in one digest, so three messages cost one pass over the watchers instead of three.'
      ],
      lanes: [
        { label: 'Call people reach for', type: 'flow', steps: wrong },
        { label: 'Call that fits', type: 'flow', steps: right }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').controller('StatusCtrl',
  ['$scope', '$timeout', 'socket', function ($scope, $timeout, socket) {
    var vm = this;

    // BAD: runs outside AngularJS, no digest, the view stays stale
    setTimeout(function () { vm.status = 'saved'; }, 500);

    // GOOD: $timeout runs the callback inside $apply for you
    $timeout(function () { vm.status = 'saved'; }, 500);

    // third-party callback: pass the change TO $apply
    // (errors go to $exceptionHandler and the digest still runs)
    $('#map').on('pick', function (e, point) {
      $scope.$apply(function () { vm.point = point; });
    });

    // a burst of events: queue them, one digest for the lot
    vm.prices = {};
    socket.on('price', function (p) {
      $scope.$applyAsync(function () { vm.prices[p.id] = p.value; });
    });

    // may be called from inside OR outside a digest: never throws inprog
    vm.touch = function () {
      $scope.$evalAsync(function () { vm.updated = Date.now(); });
    };
  }]);

// let $http responses that arrive close together share one digest
angular.module('app').config(['$httpProvider', function ($httpProvider) {
  $httpProvider.useApplyAsync(true);
}]);` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-status',
  template: \`<p>{{ status() }}</p> <p>{{ label }}</p>\`
})
export class Status {
  status = signal('saving…');
  label = 'saving…';

  constructor() {
    // zoneless (the default for new apps since v21): there is no $apply.
    // Setting a signal tells Angular which view to refresh, from any callback.
    setTimeout(() => this.status.set('saved'), 500);

    // A plain field write from a callback notifies nothing in a zoneless app,
    // so the second <p> keeps showing 'saving…' until something else
    // refreshes this view (at 500 ms the signal above would have done it).
    setTimeout(() => (this.label = 'saved'), 1000);
  }
}` }
    ],

    tips: [
      'Use <code>$timeout</code>, <code>$interval</code>, <code>$http</code> and <code>$q</code> instead of <code>setTimeout</code>, <code>setInterval</code>, <code>fetch</code> and native promises. <b>Why:</b> the AngularJS versions start a digest when they finish; the browser versions do not, so the view goes stale.',
      'For a third-party callback, put the change <b>inside</b> <code>$scope.$apply(fn)</code> rather than calling <code>$apply()</code> afterwards. <b>Why:</b> an exception in <code>fn</code> is passed to <code>$exceptionHandler</code> and the digest still runs, so the page is not left half-updated.',
      'Use <code>$scope.$evalAsync(fn)</code> in helpers that may be called from inside or outside a digest. <b>Why:</b> inside a digest it runs later in that same digest; outside, it schedules a new one. Either way it never throws <code>$rootScope:inprog</code>.',
      'For noisy sources (sockets, scroll, many parallel requests) use <code>$applyAsync</code>, and turn on <code>$httpProvider.useApplyAsync(true)</code>. <b>Why:</b> updates that land within roughly 10 ms share one digest, so 20 responses at startup cost one pass over the watchers instead of 20.'
    ],

    gotcha: 'The classic "fix" for <code>$rootScope:inprog</code> is <code>if (!$scope.$$phase) $scope.$apply();</code>. It hides the problem: <code>$$phase</code> is private, and the same function now updates the view in one call path and silently does nothing in another. Use <code>$evalAsync</code> (or <code>$timeout</code>) so the change is always picked up.',

    quiz: [
      { q: 'A <code>setTimeout</code> callback sets <code>vm.total = 42</code>, but <code>{{ vm.total }}</code> still shows the old number. Why?', options: ['The callback runs outside AngularJS, so no digest starts', 'Primitives cannot be bound', 'The watch on vm.total needs to be deep', 'The template is missing ng-model'], answer: 0, why: 'Only AngularJS APIs ($apply and the services that call it) start a digest. The model did change, but no watcher ran, so the DOM was never updated.' },
      { q: 'A helper calls <code>$scope.$apply()</code> and sometimes throws <code>$rootScope:inprog</code>. What is the cleanest fix?', options: ['Check $scope.$$phase before calling $apply', 'Use $scope.$evalAsync(fn) instead', 'Call $scope.$digest() instead', 'Wrap the call in try/catch'], answer: 1, why: '$evalAsync runs fn later in the current digest when there is one, and schedules a digest when there is not, so it works from both call paths without touching private state.' },
      { q: 'A socket sends 50 price updates within 20 ms, and each one currently calls <code>$apply</code>. What does switching to <code>$applyAsync</code> change?', options: ['Each digest checks fewer watchers', 'Updates are applied outside AngularJS', 'Updates arriving close together are processed in a single digest instead of one each', 'Prices update before the socket message arrives'], answer: 2, why: '$applyAsync queues the work and applies it on a short timer, so many calls in a burst share one digest. Each digest still checks every watcher; there are just far fewer of them.' }
    ]
  });
})();
