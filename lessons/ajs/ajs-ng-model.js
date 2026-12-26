(function () {
  const base = {
    key: { k: 'key', x: 80, y: 60, w: 110, h: 54, label: 'keystroke', shape: 'pill' },
    ngm: { k: 'ngm', x: 290, y: 60, w: 160, label: '$setViewValue' },
    scope: { k: 'scope', x: 505, y: 60, w: 150, h: 54, label: '$scope.name' },
    dig: { k: 'dig', x: 290, y: 185, w: 140, h: 64, label: '$digest', shape: 'round' },
    w1: { k: 'w1', x: 95, y: 185, w: 150, h: 54, label: 'ngModel watch' },
    w2: { k: 'w2', x: 505, y: 185, w: 150, h: 54, label: '{{ name }}', lang: 'html' },
    dom: { k: 'dom', x: 505, y: 300, w: 150, h: 54, label: '<p> text', lang: 'html', shape: 'pill' }
  };
  const n = (o) => Object.keys(base).map((k) => Object.assign({}, base[k], o[k]));
  const edges = (o) => [
    { from: 'key', to: 'ngm', label: 'input', s: o.kn },
    { from: 'ngm', to: 'scope', s: o.ns },
    { from: 'ngm', to: 'dig', label: '$apply', s: o.nd },
    { from: 'dig', to: 'w1', s: o.d1 },
    { from: 'dig', to: 'w2', s: o.d2 },
    { from: 'w2', to: 'dom', s: o.wd }
  ];
  const M = (digests, passes, checks, tone) => [
    { label: 'digests', value: digests },
    { label: 'passes', value: passes },
    { label: 'watchers checked', value: checks, tone }
  ];

  AFG.lesson({
    id: 'ajs-ng-model',
    lead: '<code>ng-model</code> binds an input to a scope property in both directions. Every keystroke writes the model and then starts a <b>digest</b>: AngularJS re-checks every watcher in the app until nothing changes.',
    why: 'The digest does not know which binding a keystroke affects, so it checks all of them, and loops again whenever one was dirty. With a few thousand watchers on the page, typing starts to lag. And a value changed outside AngularJS (a <code>setTimeout</code>, a jQuery handler) never starts a digest at all, so the screen stays stale.',

    visual: {
      steps: [
        { h: 340, caption: '<code>&lt;input ng-model="name"&gt;</code> and <code>&lt;p&gt;Hello {{ name }}&lt;/p&gt;</code> register two watchers on the scope. Nothing has been typed yet.',
          meters: M(0, 0, 0), nodes: n({ scope: { val: "''" }, dig: { s: 'dim' }, w1: { s: 'dim' }, w2: { s: 'dim' }, dom: { val: 'Hello ' } }),
          edges: edges({ nd: 'dim', d1: 'dim', d2: 'dim', wd: 'dim' }) },
        { caption: 'The user types <code>A</code>. The input event calls <code>$setViewValue(\'A\')</code>, which runs parsers and validators, then writes <code>$scope.name = \'A\'</code>.',
          nodes: n({ key: { val: "'A'", s: 'hot' }, ngm: { s: 'hot' }, scope: { val: "'A'", s: 'hot' }, dig: { s: 'dim' }, w1: { s: 'dim' }, w2: { s: 'dim' }, dom: { val: 'Hello ' } }),
          edges: edges({ kn: 'pulse', ns: 'pulse', nd: 'dim', d1: 'dim', d2: 'dim', wd: 'dim' }) },
        { caption: 'That write happens inside <code>$apply</code>, which runs <code>$rootScope.$digest()</code>. Pass 1 checks every watcher: <code>{{ name }}</code> is dirty and updates its text node; the ngModel watcher sees the input already shows <code>A</code> and skips re-rendering it.',
          meters: M(1, 1, 2), nodes: n({ key: { val: "'A'" }, scope: { val: "'A'" }, dig: { val: 'pass 1', s: 'hot' }, w1: { val: 'no re-render' }, w2: { val: 'dirty', s: 'bad' }, dom: { val: 'Hello A', s: 'ok' } }),
          edges: edges({ nd: 'pulse', d1: 'pulse', d2: 'pulse', wd: 'pulse' }) },
        { caption: 'A watcher was dirty, so the loop runs again. Pass 2 finds nothing changed, the model is stable, and the digest stops.',
          meters: M(1, 2, 4), nodes: n({ key: { val: "'A'" }, scope: { val: "'A'" }, dig: { val: 'pass 2', s: 'ok' }, w1: { val: 'clean', s: 'ok' }, w2: { val: 'clean', s: 'ok' }, dom: { val: 'Hello A' } }),
          edges: edges({ d1: 'pulse', d2: 'pulse', wd: 'dim' }) },
        { caption: 'The next key repeats all of it. Two watchers is cheap; 3,000 watchers means up to 3,000 checks per pass, and usually more than one pass, per keystroke. That is why <code>ng-model-options</code> debounce and fewer watchers matter.',
          meters: M(2, 4, 8, 'bad'), nodes: n({ key: { val: "'b'", s: 'hot' }, ngm: { s: 'hot' }, scope: { val: "'Ab'", s: 'hot' }, dig: { val: 'again', s: 'hot' }, w1: { val: 'no re-render' }, w2: { val: 'dirty', s: 'bad' }, dom: { val: 'Hello Ab', s: 'ok' } }),
          edges: edges({ kn: 'pulse', ns: 'pulse', nd: 'pulse', d1: 'pulse', d2: 'pulse', wd: 'pulse' }) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<div ng-controller="SearchCtrl as vm">
  <!-- every keystroke: write vm.query, then a full digest -->
  <input ng-model="vm.query">

  <!-- debounce: one write + one digest after 300 ms of quiet;
       leaving the field commits at once -->
  <input ng-model="vm.query"
         ng-model-options="{
           updateOn: 'default blur',
           debounce: { 'default': 300, 'blur': 0 }
         }">

  <p>Searching for {{ vm.query }}</p>
</div>

<script>
  angular.module('app').controller('SearchCtrl',
    ['$timeout', function ($timeout) {
      var vm = this;

      // outside AngularJS: no digest runs, the view stays stale
      setTimeout(function () { vm.query = 'late'; }, 1000);

      // fix: $timeout calls $apply for you
      $timeout(function () { vm.query = 'late'; }, 1000);
    }]);
</script>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-search',
  imports: [FormsModule],
  template: \`
    <!-- two-way binding straight to a writable signal -->
    <input [(ngModel)]="query">
    <p>Searching for {{ query() }}</p>
  \`
})
export class Search {
  // no digest loop: the signal knows which views read it
  query = signal('');
}` }
    ],

    tips: [
      'Add <code>ng-model-options="{ debounce: 300 }"</code> to search boxes. <b>Why:</b> the model is written, and a digest runs, once after the user pauses instead of on every key.',
      'Use <code>ng-model-options="{ updateOn: \'blur\' }"</code> for fields that only matter when the user leaves them. <b>Why:</b> no digest runs while they type, so a heavy form stays responsive.',
      'Change scope data from outside AngularJS (third-party callbacks, <code>addEventListener</code>) inside <code>$scope.$apply(fn)</code>, and use <code>$timeout</code> and <code>$interval</code> instead of their browser versions. <b>Why:</b> only <code>$apply</code> starts a digest; without it the model changes but the screen does not.',
      'Count your watchers before tuning anything, for example with a small snippet in the DevTools console that walks the scopes and adds up <code>$$watchers</code>. <b>Why:</b> digest cost grows with the number of watchers, so that number tells you whether typing lag is a binding problem.'
    ],

    gotcha: 'A watcher that changes the value it watches (or a function in the template that returns a new object every time) keeps the digest dirty. After 10 re-runs AngularJS gives up and throws <code>10 $digest() iterations reached. Aborting!</code> Template expressions must return the same value when nothing has changed.',

    quiz: [
      { q: 'The user types one character into an ng-model input. Which watchers does the digest check?', options: ['Only the watcher bound to that input', 'Only watchers in the same controller', 'Every watcher in the app, at least once', 'None; ng-model updates the DOM directly'], answer: 2, why: 'ng-model calls $apply, which runs $rootScope.$digest(). That walks every scope from the root and checks every watcher, then repeats until nothing is dirty.' },
      { q: 'Why does a digest usually run at least two passes?', options: ['One pass for the view, one for the model', 'Any dirty watcher triggers another pass to make sure nothing else changed as a result', 'AngularJS always runs exactly two', 'The second pass is for one-time bindings'], answer: 1, why: 'A watcher\'s listener can change other values. AngularJS keeps looping until nothing is dirty, and gives up after 10 re-runs.' },
      { q: 'A jQuery click handler sets vm.count = 5, but {{ vm.count }} still shows the old value. What is the fix?', options: ['Add track by', 'Use ng-show instead', 'Call $scope.$watch', 'Wrap the change in $scope.$apply()'], answer: 3, why: 'The handler runs outside AngularJS, so no digest starts. $apply runs the change and then a digest, which updates the bindings.' }
    ]
  });
})();
