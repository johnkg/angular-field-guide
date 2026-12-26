(function () {
  /* App start-up, defaults vs tuned config. All timings are illustrative samples, not measurements.
     Three $http responses land within a few ms of each other: each starts its own digest by default;
     with useApplyAsync(true) they share one. */
  const T = 900;
  const defComp = { k: 'c', label: 'compile + link', start: 0, end: 300, kind: 'js', note: 'debug data on' };
  const defNet = [
    { k: 'r1', label: 'GET /me', start: 300, end: 410, kind: 'net' },
    { k: 'r2', label: 'GET /orders', start: 300, end: 414, kind: 'net' },
    { k: 'r3', label: 'GET /prefs', start: 300, end: 418, kind: 'net' }
  ];
  const defDig = [
    { k: 'd1', label: 'digest 1', start: 410, end: 470, kind: 'render' },
    { k: 'd2', label: 'digest 2', start: 470, end: 530, kind: 'render' },
    { k: 'd3', label: 'digest 3', start: 530, end: 590, kind: 'render' }
  ];
  const tunComp = { k: 'c', label: 'compile + link', start: 0, end: 220, kind: 'js', note: 'lean' };
  const tunNet = [
    { k: 'r1', label: 'GET /me', start: 220, end: 330, kind: 'net' },
    { k: 'r2', label: 'GET /orders', start: 220, end: 334, kind: 'net' },
    { k: 'r3', label: 'GET /prefs', start: 220, end: 338, kind: 'net' }
  ];
  const tunDig = [{ k: 'd1', label: 'digest (all 3)', start: 345, end: 405, kind: 'render' }];
  const M = (digests, ready, dTone, rTone) => [
    { label: 'digests', value: digests, tone: dTone },
    { label: 'ready at', value: ready, tone: rTone }
  ];

  AFG.lesson({
    id: 'ajs-perf',
    lead: 'Four settings make a production AngularJS app start and run faster without changing a single feature: <code>$compileProvider.debugInfoEnabled(false)</code>, <code>commentDirectivesEnabled(false)</code>, <code>cssClassDirectivesEnabled(false)</code> and <code>$httpProvider.useApplyAsync(true)</code>. A fifth, <code>ng-strict-di</code>, costs nothing and keeps the minified build from breaking.',
    why: 'By default the compiler adds classes and scope data to every bound element, searches every class name and HTML comment for directives, and every <code>$http</code> response starts its own full digest. On a big page that is wasted work at start-up and on every list render. Without strict DI, a missing <code>$inject</code> annotation is only found after minification, as a broken production page.',

    visual: {
      captions: [
        'Compile and link: with the defaults the compiler adds <code>ng-scope</code>, <code>ng-binding</code> and scope data to each element and scans classes and comments for directives; the tuned app skips all of that (all timings are illustrative samples).',
        'Start-up fires three <code>$http</code> requests, and the responses land within about 8 ms of each other.',
        'By default each response runs its own digest, so every watcher in the app is checked three times; with <code>useApplyAsync(true)</code> responses that land in the same ~10 ms window share one digest.',
        'After minification an un-annotated controller breaks: by default you find out from users as <code>$injector:unpr</code>; with <code>ng-strict-di</code> the dev build already throws <code>$injector:strictdi</code>.'
      ],
      lanes: [
        { label: 'Defaults', type: 'timeline', steps: [
          { total: T, cursor: 300, meters: M(0, '…'), bars: [defComp] },
          { cursor: 418, bars: [defComp].concat(defNet) },
          { cursor: 590, meters: M(3, '590 ms', 'bad', 'warn'), bars: [defComp].concat(defNet, defDig) },
          { cursor: 900, bars: [defComp].concat(defNet, defDig, [{ k: 'x', label: 'minified build', start: 600, end: 900, kind: 'bad', note: 'unpr in prod' }]) }
        ] },
        { label: 'Tuned', type: 'timeline', steps: [
          { total: T, cursor: 220, meters: M(0, '…'), bars: [tunComp] },
          { cursor: 338, bars: [tunComp].concat(tunNet) },
          { cursor: 405, meters: M(1, '405 ms', 'good', 'good'), bars: [tunComp].concat(tunNet, tunDig) },
          { cursor: 900, bars: [tunComp].concat(tunNet, tunDig, [{ k: 'x', label: 'dev build', start: 600, end: 640, kind: 'defer', note: 'strictdi: fixed' }]) }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').config(['$compileProvider', '$httpProvider',
  function ($compileProvider, $httpProvider) {
    // no ng-scope / ng-binding classes, no scope data on elements
    // (Batarang and Protractor need it; angular.reloadWithDebugInfo() brings it back)
    $compileProvider.debugInfoEnabled(false);

    // only if no directive (yours or third-party) uses restrict 'C' or 'M',
    // and no element uses class="ng-cloak" (use the ng-cloak attribute)
    $compileProvider.commentDirectivesEnabled(false);
    $compileProvider.cssClassDirectivesEnabled(false);

    // responses landing within ~10 ms share one digest
    $httpProvider.useApplyAsync(true);
  }]);

// strict DI: throws $injector:strictdi for un-annotated functions
//   <body ng-app="app" ng-strict-di>
// or, when bootstrapping by hand:
//   angular.bootstrap(document.body, ['app'], { strictDi: true });` },
      { label: 'Angular v22', lang: 'sh', src: `# production is the default build configuration: dev-mode checks
# (ngDevMode, the extra checkNoChanges pass) are compiled out,
# much like debugInfoEnabled(false)
ng build

# zoneless (the default since v21) schedules one change detection
# for many signal writes, so there is no useApplyAsync to turn on.
# The compiler records what each class needs at build time and
# inject() takes the token itself, so there is no strict-di mode either.` }
    ],

    tips: [
      'Turn off debug info in production only, and keep <code>angular.reloadWithDebugInfo()</code> in mind for support calls. <b>Why:</b> without it <code>angular.element(el).scope()</code> returns <code>undefined</code>, so Batarang and console debugging stop working until you reload with debug info.',
      'Before turning off comment and class directives, search your code and your third-party modules for <code>restrict</code> values containing <code>C</code> or <code>M</code>. <b>Why:</b> those directives silently stop compiling, so a widget simply does not appear and nothing is logged. Built-in ones count too: an element with <code>class="ng-cloak"</code> stays hidden for good, so use the <code>ng-cloak</code> attribute.',
      'Turn on <code>$httpProvider.useApplyAsync(true)</code> in apps that fire many requests at start-up or on route change. <b>Why:</b> each response otherwise runs a digest that checks every watcher; 20 responses in a burst cost 20 full digests instead of a few.',
      'Add <code>ng-strict-di</code> to the dev and test builds, not just production. <b>Why:</b> a minifier renames <code>$http</code> to <code>e</code>; strict mode refuses un-annotated functions on your machine, before the build ships and breaks with <code>Unknown provider: eProvider</code>.'
    ],

    gotcha: 'Some production code reaches into scopes through the DOM: <code>angular.element(el).scope()</code> in a drag-and-drop helper, a jQuery plugin or an analytics snippet. With <code>debugInfoEnabled(false)</code> those calls return <code>undefined</code>, so the feature breaks only in the production build. Search for <code>.scope()</code> and <code>.isolateScope()</code> before you flip the switch, and pass data in through bindings or services instead.',

    quiz: [
      { q: 'What does <code>$compileProvider.debugInfoEnabled(false)</code> remove?', options: ['Console error messages', 'The <code>ng-scope</code>/<code>ng-binding</code> classes and scope data the compiler attaches to elements', 'Watchers on hidden elements', 'Source maps'], answer: 1, why: 'Debug info is the binding and scope data added to DOM elements (plus the details in placeholder comments). Tools like Batarang and Protractor use it; production users do not, so skipping it saves work on every compile.' },
      { q: 'Your app fires 12 <code>$http</code> requests at start-up and they finish within a few milliseconds of each other. What does <code>useApplyAsync(true)</code> change?', options: ['The requests are sent in parallel instead of in sequence', 'Fewer watchers are registered', 'Responses close together are processed in one digest instead of one digest each', 'Responses are cached'], answer: 2, why: 'useApplyAsync makes $http schedule its digest with $applyAsync, so responses that arrive in the same roughly 10 ms window share one digest cycle.' },
      { q: 'What is the main reason to run <code>ng-strict-di</code> in development?', options: ['Functions without explicit <code>$inject</code> annotations fail immediately, instead of breaking after minification', 'It makes digests faster', 'It disables two-way binding', 'It enables the CSP-safe parser'], answer: 0, why: 'Implicit annotation reads parameter names from the function source, which minifiers rename. Strict mode throws $injector:strictdi for those functions, so you catch them before the build ships.' }
    ]
  });
})();
