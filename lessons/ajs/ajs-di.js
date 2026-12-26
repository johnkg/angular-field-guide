(function () {
  /* Two lanes, same controller: left relies on parameter names, right spells the names out as strings.
     Big nodes so the graph stays readable when the lanes sit side by side. */
  const node = (k, o) => Object.assign({}, {
    ctrl: { k: 'ctrl', x: 300, y: 50, w: 540, h: 68, shape: 'pill' },
    inj: { k: 'inj', x: 300, y: 168, w: 290, h: 72, label: '$injector', shape: 'round' },
    http: { k: 'http', x: 145, y: 282, w: 230, h: 62, label: '$http' },
    users: { k: 'users', x: 455, y: 282, w: 230, h: 62, label: 'Users' }
  }[k], o);
  const lane = (ctrl, inj, http, users, s, meters) => ({
    meters,
    nodes: [node('ctrl', ctrl), node('inj', inj), node('http', http), node('users', users)],
    edges: [{ from: 'http', to: 'inj', s }, { from: 'users', to: 'inj', s }, { from: 'inj', to: 'ctrl', s }]
  });
  const M = (resolved, tone, inst) => [
    { label: 'dependencies resolved', value: resolved, tone },
    { label: 'Users instances', value: inst }
  ];

  const implicit = [
    Object.assign({ h: 320 }, lane({ label: 'function UserCtrl($http, Users) {…}' }, { val: 'reads param names' }, { val: 'found' }, { val: 'factory' }, 'pulse', M('2 / 2', 'good', 1))),
    lane({ label: 'function(a,b){…}', s: 'hot' }, { val: 'Unknown provider: aProvider', s: 'bad' }, { val: '?', s: 'dim' }, { val: '?', s: 'dim' }, 'bad', M('0 / 2', 'bad', 0)),
    lane({ label: 'function UserCtrl($http, Users) {…}', s: 'hot' }, { val: '$injector:strictdi', s: 'bad' }, { val: 'not asked', s: 'dim' }, { val: 'not asked', s: 'dim' }, 'dim', M('caught in dev', 'warn', 0)),
    lane({ label: "UserCtrl.$inject = ['$http', 'Users']", s: 'ok' }, { val: 'reads $inject', s: 'ok' }, { val: 'found' }, { val: 'same instance', s: 'ok' }, 'pulse', M('2 / 2', 'good', 1))
  ];
  const annotated = [
    Object.assign({ h: 320 }, lane({ label: "['$http', 'Users', function ($http, Users) {…}]" }, { val: 'reads the strings' }, { val: 'found' }, { val: 'factory' }, 'pulse', M('2 / 2', 'good', 1))),
    lane({ label: "['$http','Users',function(a,b){…}]", s: 'hot' }, { val: 'reads the strings', s: 'ok' }, { val: 'found', s: 'ok' }, { val: 'found', s: 'ok' }, 'pulse', M('2 / 2', 'good', 1)),
    lane({ label: "['$http', 'Users', function ($http, Users) {…}]", s: 'ok' }, { val: 'strict DI: passes', s: 'ok' }, { val: 'found' }, { val: 'found' }, 'pulse', M('2 / 2', 'good', 1)),
    lane({ label: "OrderCtrl: ['Users', function (Users) {…}]", s: 'hot' }, { val: 'cached', s: 'ok' }, { val: 'not needed', s: 'dim' }, { val: 'same instance', s: 'ok' }, 'pulse', M('1 / 1', 'good', 1))
  ];
  annotated[3].edges = [{ from: 'http', to: 'inj', s: 'dim' }, { from: 'users', to: 'inj', s: 'pulse' }, { from: 'inj', to: 'ctrl', s: 'pulse' }];

  AFG.lesson({
    id: 'ajs-di',
    lead: 'AngularJS has three main ways to register a shared object: <code>factory</code> (you return it), <code>service</code> (AngularJS calls your function with <code>new</code>) and <code>provider</code> (configurable before the app runs). All three are found by <b>name</b>, and if the injector reads those names from your parameter list, a minifier quietly breaks it.',
    why: 'Minifiers rename <code>function ($http, Users)</code> to <code>function (a, b)</code>. An app that relies on parameter names works in development and then fails in production with <code>Unknown provider: aProvider &lt;- a</code>, often on a screen nobody tested in the minified build. Writing the names as strings survives minification, and <code>ng-strict-di</code> finds the gaps before you ship.',

    visual: {
      captions: [
        'In the development build both work: the left injector reads the parameter names <code>$http</code> and <code>Users</code>, the right one reads the strings in the array.',
        'After minification the left function is <code>function(a,b)</code>, so the injector looks for a service called <code>a</code> and the screen fails, while the right lane still has its strings and keeps working.',
        'With <code>ng-strict-di</code> on, the left function throws <code>$injector:strictdi</code> the first time it is invoked in the development build, so the bug is found before it ships.',
        'Add <code>$inject</code> on the left and both lanes are safe, and a second consumer of <code>Users</code> gets the <b>same instance</b>, because every recipe creates its object once per injector.'
      ],
      lanes: [
        { label: 'Implicit (parameter names)', type: 'flow', steps: implicit },
        { label: 'Annotated (strings)', type: 'flow', steps: annotated }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `var app = angular.module('app', []);

// factory: you build and return the object
app.factory('Users', ['$http', function ($http) {
  return {
    get: function (id) { return $http.get('/api/users/' + id); }
  };
}]);

// service: AngularJS calls it with new; put methods on this
app.service('Clock', [function () {
  this.now = function () { return Date.now(); };
}]);

// provider: configurable in .config(), before any instance exists
app.provider('Api', function () {
  var base = '/api';
  this.setBase = function (url) { base = url; };      // config phase
  this.$get = ['$http', function ($http) {            // run phase, called once
    return { get: function (path) { return $http.get(base + path); } };
  }];
});
app.config(['ApiProvider', function (ApiProvider) {
  ApiProvider.setBase('https://api.example.test/v2');
}]);

// annotation, style 1: inline array (strings survive minification)
app.controller('UserCtrl', ['$http', 'Users', function ($http, Users) { /* … */ }]);

// annotation, style 2: $inject
function OrderCtrl($q, Users) { /* … */ }
OrderCtrl.$inject = ['$q', 'Users'];
app.controller('OrderCtrl', OrderCtrl);

// index.html: unannotated functions now throw, even in development
// <html ng-app="app" ng-strict-di>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Injectable, InjectionToken, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

interface User { id: number; name: string; }

// like provider config: a value you can override at bootstrap
export const API_BASE = new InjectionToken<string>('API_BASE', {
  providedIn: 'root',
  factory: () => '/api'
});

// one shared instance for the app, like a factory or service
@Injectable({ providedIn: 'root' })
export class Users {
  // the token is the class itself, so minification cannot break it
  private http = inject(HttpClient);
  private base = inject(API_BASE);

  get(id: number) {
    return this.http.get<User>(\`\${this.base}/users/\${id}\`);
  }
}

// main.ts
// bootstrapApplication(App, {
//   providers: [
//     provideHttpClient(),
//     { provide: API_BASE, useValue: 'https://api.example.test/v2' }
//   ]
// });` }
    ],

    tips: [
      'Add <code>ng-strict-di</code> next to <code>ng-app</code> (or pass <code>{ strictDi: true }</code> to <code>angular.bootstrap</code>). <b>Why:</b> any function without annotations throws the first time it is invoked in development, instead of only breaking in the minified production build.',
      'Use <code>factory</code> by default and reach for <code>provider</code> only when something must be set in a <code>.config()</code> block. <b>Why:</b> during config only providers and constants can be injected, because no service instance exists yet.',
      'Remember that every recipe gives you a <b>singleton</b>. <b>Why:</b> data stored on a service is shared by every controller that injects it, which is right for a cache and wrong for one screen\'s form state, which then leaks into the next screen.',
      'Never inject <code>$scope</code> into a service. <b>Why:</b> services are not tied to any scope, so the injector has no <code>$scope</code> to give and throws <code>Unknown provider: $scopeProvider &lt;- $scope &lt;- yourService</code>.'
    ],

    gotcha: 'The strings and the parameters must be in the <b>same order</b>. <code>[\'Users\', \'$http\', function ($http, Users) {…}]</code> raises no error: <code>$http</code> now holds the Users service and vice versa, and you get confusing "is not a function" errors much later. When you add or remove a dependency, edit both lists together, or use a build-time annotate plugin.',

    quiz: [
      { q: 'An app works in development but the production build fails with <code>Unknown provider: eProvider &lt;- e</code>. What is the most likely cause?', options: ['The API server is down', 'A module is missing from ng-app', 'A function relies on its parameter names, and the minifier renamed them', 'Two services depend on each other'], answer: 2, why: 'Implicit annotation reads parameter names from the function source. After minification the names are single letters, so the injector looks for a service called "e" that does not exist.' },
      { q: 'You need to set an API base URL before any service instance is created. Which recipe lets a <code>.config()</code> block do that?', options: ['provider, configured through ApiProvider', 'factory', 'service', 'run block'], answer: 0, why: 'Only providers (and constants) can be injected during config. The provider object is available then, and its $get creates the real service later, using the configured value.' },
      { q: 'Two controllers both inject the <code>Users</code> factory. How many Users objects exist?', options: ['One per controller', 'One, shared by both', 'One per digest', 'A new one on every route change'], answer: 1, why: 'The injector calls the factory function once, on first use, and caches the result. Every later injection gets that same object.' }
    ]
  });
})();
