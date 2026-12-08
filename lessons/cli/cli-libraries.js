(function () {
  /* App on top, the package entry (or entries) in the middle, source files and the chart.js peer below. */
  const N = (k, x, y, label, s, val, w) => ({ k, x, y, w: w || 150, h: 50, label, val, s });
  const BUILD = (v, tone) => ({ label: 'build', value: v, tone });
  const PEER = (v, tone) => ({ label: 'needs chart.js', value: v, tone });

  const single = [
    { h: 390, meters: [PEER('?', 'warn'), BUILD('…', 'warn')],
      nodes: [N('app', 300, 45, 'shop app', 'hot', 'imports Button', 220), N('e', 300, 140, 'ui-kit', ''),
        N('b', 100, 245, 'button', ''), N('t', 300, 245, 'table', ''), N('c', 500, 245, 'charts', ''), N('cj', 500, 340, 'chart.js', 'dim', 'peer')],
      edges: [{ from: 'app', to: 'e', s: 'pulse' }] },
    { nodes: [N('app', 300, 45, 'shop app', '', 'imports Button', 220), N('e', 300, 140, 'ui-kit', 'hot', 'one entry file'),
        N('b', 100, 245, 'button', 'hot'), N('t', 300, 245, 'table', 'hot'), N('c', 500, 245, 'charts', 'hot'), N('cj', 500, 340, 'chart.js', 'hot', 'imported')],
      edges: [{ from: 'app', to: 'e', s: 'flow' }, { from: 'e', to: 'b', s: 'flow' }, { from: 'e', to: 't', s: 'flow' }, { from: 'e', to: 'c', s: 'flow' }, { from: 'c', to: 'cj', s: 'pulse' }] },
    { meters: [PEER('yes', 'bad'), BUILD('failed', 'bad')],
      nodes: [N('app', 300, 45, 'shop app', 'bad', 'cannot resolve', 220), N('e', 300, 140, 'ui-kit', ''),
        N('b', 100, 245, 'button', ''), N('t', 300, 245, 'table', ''), N('c', 500, 245, 'charts', ''), N('cj', 500, 340, 'chart.js', 'bad', 'not installed')],
      edges: [{ from: 'app', to: 'e' }, { from: 'e', to: 'b' }, { from: 'e', to: 't' }, { from: 'e', to: 'c' }, { from: 'c', to: 'cj', s: 'bad' }] },
    { meters: [PEER('yes', 'warn'), BUILD('ok', 'good')],
      nodes: [N('app', 300, 45, 'shop app', 'ok', 'installs it', 220), N('e', 300, 140, 'ui-kit', ''),
        N('b', 100, 245, 'button', 'ok', 'kept'), N('t', 300, 245, 'table', 'dim', 'shaken'), N('c', 500, 245, 'charts', 'dim', 'shaken'), N('cj', 500, 340, 'chart.js', 'dim', 'dependency')],
      edges: [{ from: 'app', to: 'e' }, { from: 'e', to: 'b', s: 'flow' }, { from: 'e', to: 't', s: 'dim' }, { from: 'e', to: 'c', s: 'dim' }, { from: 'c', to: 'cj', s: 'dim' }] }
  ];
  const split = [
    { h: 390, meters: [PEER('?', 'warn'), BUILD('…', 'warn')],
      nodes: [N('app', 300, 45, 'shop app', 'hot', 'imports Button', 220), N('e', 170, 140, 'ui-kit', ''), N('e2', 440, 140, 'ui-kit/charts', '', '', 170),
        N('b', 90, 245, 'button', ''), N('t', 250, 245, 'table', ''), N('c', 440, 245, 'charts', ''), N('cj', 440, 340, 'chart.js', 'dim', 'peer')],
      edges: [{ from: 'app', to: 'e', s: 'pulse' }] },
    { nodes: [N('app', 300, 45, 'shop app', '', 'imports Button', 220), N('e', 170, 140, 'ui-kit', 'hot', 'primary entry'), N('e2', 440, 140, 'ui-kit/charts', 'dim', 'not imported', 170),
        N('b', 90, 245, 'button', 'hot'), N('t', 250, 245, 'table', 'hot'), N('c', 440, 245, 'charts', 'dim'), N('cj', 440, 340, 'chart.js', 'dim', 'peer')],
      edges: [{ from: 'app', to: 'e', s: 'flow' }, { from: 'e', to: 'b', s: 'flow' }, { from: 'e', to: 't', s: 'flow' }, { from: 'e2', to: 'c', s: 'dim' }, { from: 'c', to: 'cj', s: 'dim' }] },
    { meters: [PEER('no', 'good'), BUILD('ok', 'good')],
      nodes: [N('app', 300, 45, 'shop app', 'ok', 'builds', 220), N('e', 170, 140, 'ui-kit', 'ok'), N('e2', 440, 140, 'ui-kit/charts', 'dim', 'never opened', 170),
        N('b', 90, 245, 'button', 'ok', 'kept'), N('t', 250, 245, 'table', 'dim', 'shaken'), N('c', 440, 245, 'charts', 'dim'), N('cj', 440, 340, 'chart.js', 'dim', 'not needed')],
      edges: [{ from: 'app', to: 'e' }, { from: 'e', to: 'b', s: 'flow' }, { from: 'e', to: 't', s: 'dim' }, { from: 'e2', to: 'c', s: 'dim' }, { from: 'c', to: 'cj', s: 'dim' }] },
    { meters: [PEER('only /reports', 'good'), BUILD('ok', 'good')],
      nodes: [N('app', 300, 45, 'shop app', 'ok', 'lazy charts', 220), N('e', 170, 140, 'ui-kit', 'ok'), N('e2', 440, 140, 'ui-kit/charts', 'hot', 'own chunk', 170),
        N('b', 90, 245, 'button', 'ok', 'kept'), N('t', 250, 245, 'table', 'dim', 'shaken'), N('c', 440, 245, 'charts', 'hot'), N('cj', 440, 340, 'chart.js', 'hot', 'lazy chunk')],
      edges: [{ from: 'app', to: 'e' }, { from: 'e', to: 'b' }, { from: 'app', to: 'e2', s: 'pulse', label: 'reports route' }, { from: 'e2', to: 'c', s: 'flow' }, { from: 'c', to: 'cj', s: 'flow' }] }
  ];

  AFG.lesson({
    id: 'cli-libraries',
    lead: 'A library project builds into an npm-style package (the Angular Package Format). <b>Secondary entry points</b> split it into separately importable parts, <code>ui-kit</code> and <code>ui-kit/charts</code>, each with its own public API and its own dependencies. Since v22.3 new libraries use the <code>@angular/build:library</code> builder and list entry points in the library\'s <code>package.json</code> <code>exports</code>; older ones use ng-packagr with an <code>ng-package.json</code> per entry point.',
    why: 'With one entry point, importing a single button makes the bundler open the whole package, including the chart module and its <code>import \'chart.js\'</code>. Every consumer must install chart.js even if they never draw a chart, and one module with top-level side effects keeps code that tree-shaking can\'t drop. An entry point per feature means apps only resolve, install and download the parts they import.',

    visual: {
      captions: [
        'Same library, same app code: the app imports just <code>Button</code>; left ships one entry point, right ships <code>ui-kit</code> plus <code>ui-kit/charts</code>.',
        'The bundler opens the entry: on the left that file also re-exports charts, which imports chart.js; on the right charts lives behind another entry nobody imported.',
        'Left fails because chart.js must resolve even though no chart is drawn; right builds without it.',
        'Left only builds after installing a library it never uses (tree-shaking removes the code, not the install). Right loads charts and chart.js lazily, only on the reports route.'
      ],
      lanes: [
        { label: 'One entry point: ui-kit', type: 'flow', steps: single },
        { label: 'Entry points: ui-kit + ui-kit/charts', type: 'flow', steps: split }
      ]
    },

    code: [
      { label: 'AngularJS 1.x (module per file)', lang: 'html', src: `<!-- the "package" was separate modules and script files -->
<script src="vendor/acme-ui/acme-ui.js"></script>          <!-- angular.module('acme.ui', []) -->
<script src="vendor/acme-ui/acme-ui-charts.js"></script>   <!-- angular.module('acme.ui.charts', ['acme.ui']) -->
<script src="vendor/chart.js/chart.umd.js"></script>      <!-- only pages with charts need this -->

<script>
  // the app opts in to the parts it uses
  angular.module('shop', ['acme.ui']);
</script>` },
      { label: 'v22.3 library layout (@angular/build:library)', lang: 'json', src: `// projects/ui-kit/package.json
{
  "name": "ui-kit",
  "version": "0.0.1",
  "peerDependencies": {
    "@angular/common": "^22.0.0",
    "@angular/core": "^22.0.0",
    "chart.js": "^4.0.0"
  },
  "peerDependenciesMeta": { "chart.js": { "optional": true } },
  "sideEffects": false,
  "exports": {
    ".": "./src/public-api.ts",
    "./charts": "./charts/src/public-api.ts"   // added by: ng g entry-point charts --project ui-kit
  }
}

// angular.json
"ui-kit": {
  "projectType": "library",
  "root": "projects/ui-kit",
  "architect": {
    "build": { "builder": "@angular/build:library", "options": { "tsConfig": "projects/ui-kit/tsconfig.lib.json" } }
  }
}` },
      { label: 'Older libraries (ng-packagr)', lang: 'json', src: `// projects/ui-kit/ng-package.json   (primary entry point)
{
  "$schema": "../../node_modules/ng-packagr/ng-package.schema.json",
  "dest": "../../dist/ui-kit",
  "lib": { "entryFile": "src/public-api.ts" }
}

// projects/ui-kit/charts/ng-package.json   (secondary: ng-packagr finds it by folder)
{
  "lib": { "entryFile": "src/public-api.ts" }
}

// angular.json build target: "builder": "@angular/build:ng-packagr"  (deprecated in 22.3)` },
      { label: 'charts/src/public-api.ts', lang: 'ts', src: `// Secondary entry points import the primary by its package name, never by a relative path.
// The package name stays an external import; '../../src/lib/theme' pulls the file into this entry point's build.
import { THEME } from 'ui-kit';

export * from './line-chart';
export * from './bar-chart';
export { THEME };` },
      { label: 'tsconfig.json paths (workspace root)', lang: 'json', src: `{
  "compilerOptions": {
    "paths": {
      "ui-kit": ["./dist/ui-kit"],
      "ui-kit/*": ["./dist/ui-kit/*"]
    }
  }
}
// apps in the workspace resolve 'ui-kit' to the BUILT package in dist/,
// so run ng build ui-kit before building or serving the app` }
    ],

    commands: [
      { cmd: 'ng generate library ui-kit', why: 'Adds <code>projects/ui-kit</code>, a build target, <code>"sideEffects": false</code> in its package.json and the <code>paths</code> entry that maps <code>ui-kit</code> to <code>dist/ui-kit</code>, so apps in the workspace can import it straight away.' },
      { cmd: 'ng generate entry-point charts --project ui-kit', why: 'Creates <code>projects/ui-kit/charts/src/public-api.ts</code>, adds <code>./charts</code> to the library\'s <code>exports</code> and the <code>ui-kit/*</code> path. Libraries still on the ng-packagr builder are refused with an error.' },
      { cmd: 'ng update @angular/cli --name use-library-builder', why: 'Optional v22.3 migration from ng-packagr to <code>@angular/build:library</code>. Needed before the entry-point schematic works on an older library.' },
      { cmd: 'ng build ui-kit', why: 'Builds the publishable package into <code>dist/ui-kit</code> in partial compilation mode (the default), the format npm consumers on the same or a newer Angular version can link.' },
      { cmd: 'ng build ui-kit --configuration development --watch', why: 'Rebuilds the library on save (full compilation, declaration maps), so an app served next to it picks up changes without a manual rebuild.' },
      { cmd: 'cd dist/ui-kit && npm pack --dry-run', why: 'Lists the exact files that would be published. Catches a missing entry point or a stray source file before it reaches the registry.' }
    ],

    tips: [
      'Give each heavy or optional dependency its own entry point (charts, maps, editors). <b>Why:</b> the dependency is resolved only when someone imports that entry point, so it can be an optional peer, and apps that don\'t use it never install or download it.',
      'Keep <code>"sideEffects": false</code> true to its word. <b>Why:</b> it tells the bundler that unused modules can be dropped without running them. A module that registers something globally at import time then silently disappears from the bundle.',
      'Put test helpers in a <code>ui-kit/testing</code> entry point. <b>Why:</b> mocks and harnesses stay importable from specs, and never end up in production bundles through the main entry.',
      'Publish only from <code>dist/</code>, never from <code>projects/</code>. <b>Why:</b> the source package.json points at <code>.ts</code> files. Publishing it ships uncompiled TypeScript that no consumer can use.'
    ],

    gotcha: 'Importing the primary entry point from a secondary one by relative path (<code>../../src/lib/theme</code>) skips the package boundary. With ng-packagr, which builds each entry point on its own, that file can end up inside <code>ui-kit/charts</code> as a second copy, and two copies of an <code>InjectionToken</code> or a service are two different DI tokens, so a theme provided through one is "missing" in the other. The v22.3 builder bundles all entry points in one pass and moves shared files into a shared chunk, but the rule stays the same: import it as <code>\'ui-kit\'</code>.',

    quiz: [
      { q: 'Your library\'s single entry point re-exports a chart component that imports chart.js. An app imports only Button. What happens?', options: ['The app must still be able to resolve chart.js, even if tree-shaking later removes the chart code', 'chart.js is never looked at because Button doesn\'t use it', 'Angular lazy-loads chart.js automatically', 'The library build fails'], answer: 0, why: 'The bundler has to resolve every import of the entry file it opens. Tree-shaking removes unused code afterwards; it can\'t skip resolving the import.' },
      { q: 'In a v22.3 library built with @angular/build:library, where is the charts entry point declared?', options: ['In angular.json under "entryPoints"', 'In tsconfig.lib.json "files"', 'In public-api.ts of the primary entry point', 'In the library\'s package.json "exports" map'], answer: 3, why: 'ng generate entry-point adds "./charts" to the exports map of projects/ui-kit/package.json. The ng-packagr builder used an ng-package.json per entry folder instead.' },
      { q: 'Why does an app in the same workspace fail with "Cannot find module \'ui-kit\'" on a fresh checkout?', options: ['The library is missing "sideEffects": false', 'tsconfig paths point at dist/ui-kit, which doesn\'t exist until ng build ui-kit runs', 'Libraries can\'t be used inside the workspace', 'The app needs ng add ui-kit'], answer: 1, why: 'Workspace apps import the built package. Build the library (or run it with --watch) before building or serving the app.' }
    ]
  });
})();
