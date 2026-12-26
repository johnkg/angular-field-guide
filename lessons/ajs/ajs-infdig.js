(function () {
  /* One digest, one watcher, two lanes. Left: the watched value is rebuilt on every call, so the digest
     never settles. Right: the value is built once, so the second pass is clean.
     TTL model from angular.js 1.8.3: the first pass plus 10 re-runs; if re-run 10 is still dirty it throws. */
  const node = (k, o) => Object.assign({}, {
    dig: { k: 'dig', x: 140, y: 150, w: 220, h: 100, label: '$digest', shape: 'round' },
    w: { k: 'w', x: 445, y: 62, w: 270, h: 70 },
    c: { k: 'c', x: 445, y: 238, w: 270, h: 70, label: 'same as last?' }
  }[k], o);
  const lane = (dig, w, c, s) => ({
    nodes: [node('dig', dig), node('w', w), node('c', c)],
    edges: [
      { from: 'dig', to: 'w', s: s[0] },
      { from: 'w', to: 'c', s: s[1] },
      { from: 'c', to: 'dig', s: s[2], label: s[2] === 'dim' ? '' : 'dirty: again' }
    ]
  });
  const M = (re, tone, ttl) => [{ label: 're-runs', value: re, tone }, { label: 'TTL', value: ttl || 10 }];

  const badW = { label: 'u in vm.active()', lang: 'html' };
  const goodW = { label: 'u in vm.activeUsers', lang: 'html' };

  const bad = [
    Object.assign({ h: 300, meters: M(0) }, lane({ val: 'pass 1', s: 'hot' }, Object.assign({ val: 'new objects' }, badW), { val: 'no: dirty', s: 'bad' }, ['pulse', 'pulse', 'bad'])),
    Object.assign({ meters: M(1) }, lane({ val: 're-run 1', s: 'hot' }, Object.assign({ val: 'new objects again' }, badW), { val: 'no: dirty', s: 'bad' }, ['pulse', 'pulse', 'bad'])),
    Object.assign({ meters: M(5, 'warn') }, lane({ val: 're-run 5', s: 'hot' }, Object.assign({ val: 'new objects again' }, badW), { val: 'no: dirty', s: 'bad' }, ['pulse', 'pulse', 'bad'])),
    Object.assign({ meters: M(10, 'bad') }, lane({ val: '$rootScope:infdig', s: 'bad' }, Object.assign({ val: 'still new', s: 'bad' }, badW), { val: 'TTL used up', s: 'bad' }, ['dim', 'dim', 'bad'])),
    Object.assign({ meters: M(20, 'bad', 20) }, lane({ val: 'infdig at 20', s: 'bad' }, Object.assign({ val: 'still new', s: 'bad' }, badW), { val: 'TTL used up', s: 'bad' }, ['dim', 'dim', 'bad']))
  ];
  const good = [
    Object.assign({ h: 300, meters: M(0) }, lane({ val: 'pass 1', s: 'hot' }, Object.assign({ val: 'first value' }, goodW), { val: 'no: dirty', s: 'hot' }, ['pulse', 'pulse', 'pulse'])),
    Object.assign({ meters: M(1, 'good') }, lane({ val: 'settled', s: 'ok' }, Object.assign({ val: 'same array', s: 'ok' }, goodW), { val: 'yes: clean', s: 'ok' }, ['pulse', 'pulse', 'dim'])),
    Object.assign({ meters: M(1, 'good') }, lane({ val: 'idle', s: 'dim' }, Object.assign({ val: 'same array' }, goodW), { val: 'yes: clean' }, ['dim', 'dim', 'dim'])),
    {},
    {}
  ];

  AFG.lesson({
    id: 'ajs-infdig',
    lead: 'A digest re-runs every watcher until a full pass finds nothing new. If some watched value is different <b>every</b> time it is read, the loop can never finish, so AngularJS gives up after 10 re-runs and throws <code>$rootScope:infdig</code>: "10 $digest() iterations reached. Aborting!"',
    why: 'When this error fires, the digest is aborted with an exception: work queued for the end of the digest (such as removing one-time watchers) is skipped until a later digest completes, and the same error usually comes back on the next click. Before it throws, each of those passes checked every watcher in the app, so the page also freezes briefly. Raising the limit only makes the freeze longer.',

    visual: {
      captions: [
        'Pass 1 of a digest: both watchers see a first value, which counts as a change, so the digest goes round again (the re-run counts follow the 1.8.3 source; the lists are illustrative).',
        'Re-run 1: on the right <code>vm.activeUsers</code> is the same array as last time, so the pass is clean and the digest ends; on the left <code>vm.active()</code> built new objects again, so it is dirty again.',
        'The left loop keeps going: every re-run checks every watcher in the app, finds the same "change", and goes round once more.',
        'Re-run 10 is still dirty, so AngularJS stops and throws <code>$rootScope:infdig</code>; the message lists the watchers that fired in the last 5 iterations, which tells you which expression is unstable.',
        'Raising the limit with <code>$rootScopeProvider.digestTtl(20)</code> does not fix it: the same error comes back after twice as many wasted passes.'
      ],
      lanes: [
        { label: 'Unstable: new objects each call', type: 'flow', steps: bad },
        { label: 'Stable: built once', type: 'flow', steps: good }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').controller('UsersCtrl',
  ['$scope', function ($scope) {
    var vm = this;
    vm.users = [];

    // BAD: <li ng-repeat="u in vm.active()">
    // map() returns NEW objects on every call, so ng-repeat's
    // $watchCollection sees changed items on every pass: infdig
    vm.active = function () {
      return vm.users.filter(isActive).map(function (u) {
        return angular.extend({}, u, { label: u.first + ' ' + u.last });
      });
    };

    // BAD: a listener that changes the value it watches
    vm.count = 0;
    $scope.$watch('vm.count', function () { vm.count = vm.count + 1; });

    // GOOD: <li ng-repeat="u in vm.activeUsers track by u.id">
    // rebuild the list only when the source list changes
    $scope.$watchCollection('vm.users', function (users) {
      vm.activeUsers = users.filter(isActive);
    });

    function isActive(u) { return u.active; }
  }]);

// only with a measured reason; it never fixes an unstable value
angular.module('app').config(['$rootScopeProvider', function ($rootScopeProvider) {
  $rootScopeProvider.digestTtl(15);
}]);` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, computed, signal } from '@angular/core';

interface User { id: number; name: string; active: boolean; }

@Component({
  selector: 'app-users',
  template: \`
    <ul>
      @for (u of active(); track u.id) {
        <li>{{ u.name }}</li>
      }
    </ul>
  \`
})
export class Users {
  users = signal<User[]>([]);

  // computed caches its result: the same array until users() changes
  active = computed(() => this.users().filter(u => u.active));

  // A template method that returns a different value on every call,
  // such as {{ roll() }} returning Math.random(), throws NG0100
  // (ExpressionChangedAfterItHasBeenCheckedError) in dev mode if the
  // component is Eager. OnPush (the default) skips that second check,
  // so the same bug shows no error.
  // Views that keep marking each other dirty stop with NG0103
  // (infinite change detection) instead of looping forever.
}` }
    ],

    tips: [
      'Read the error message: after the TTL text it lists "Watchers fired in the last 5 iterations" with each expression and its old and new value. <b>Why:</b> the expression that appears in every iteration is your unstable one, so you do not have to guess.',
      'Never bind <code>ng-repeat</code> or a <code>$watch</code> to a function that builds new objects (<code>map</code>, <code>angular.copy</code>, <code>{...}</code>). Compute the list into a property when its source changes. <b>Why:</b> a new object is never <code>===</code> the last one, so every pass looks dirty. Note that <code>filter()</code> keeps the same item objects, which <code>$watchCollection</code> accepts, but a plain <code>$watch</code> still sees a new array.',
      'A watch listener must not change the value its own watch reads, and two listeners must not feed each other. <b>Why:</b> each write makes the next pass dirty again, which is the ping-pong the TTL exists to stop.',
      'Leave <code>$rootScopeProvider.digestTtl</code> at 10. <b>Why:</b> a correct model settles in 2 or 3 passes; needing more means something keeps changing, and a higher limit only lets each broken digest check every watcher more times before it fails.'
    ],

    gotcha: 'Filters that build new arrays of new objects cause the same error, because they run inside the watch expression: <code>ng-repeat="u in vm.users | withLabels"</code> where <code>withLabels</code> maps to new objects never settles. Do the mapping once in the controller (or when the data arrives), and keep filters for formatting and for choosing which existing items to show.',

    quiz: [
      { q: 'What does <code>$rootScope:infdig</code> actually mean?', options: ['A watcher threw an exception', 'The digest was still finding changes after its re-run limit (TTL, default 10)', 'There are more than 10 watchers on one scope', '$apply was called while a digest was running'], answer: 1, why: 'The digest repeats until a pass is clean. If it is still dirty when the TTL (10 by default, set with $rootScopeProvider.digestTtl) runs out, AngularJS assumes the model is unstable and throws. Calling $apply during a digest is a different error, $rootScope:inprog.' },
      { q: 'Which binding can cause the infinite digest error?', options: ['<code>ng-repeat="u in vm.users track by u.id"</code>', '<code>{{ vm.user.name | uppercase }}</code>', '<code>ng-if="vm.users.length"</code>', '<code>ng-repeat="u in vm.withLabels()"</code> where <code>withLabels</code> returns <code>users.map(u =&gt; ({...u}))</code>'], answer: 3, why: 'withLabels() returns new objects every time it is called, so ng-repeat\'s collection watch sees changed items on every pass. The other three read existing values, which stay the same between passes.' },
      { q: 'A teammate fixes infdig by calling <code>$rootScopeProvider.digestTtl(50)</code>. What happens?', options: ['The unstable watcher still never settles, so the same error comes back after 50 re-runs, each checking every watcher', 'The error goes away for good', 'Digests become faster', 'AngularJS ignores values above 10'], answer: 0, why: 'The TTL only decides when AngularJS gives up. A value that changes on every read never settles, so the higher limit just means more wasted passes and a longer freeze before the same error.' }
    ]
  });
})();
