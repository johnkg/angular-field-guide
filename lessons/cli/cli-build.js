AFG.lesson({
  id: 'cli-build',
  lead: '<code>ng build</code> compiles the app ahead of time, bundles it, minifies it and writes deployable files to <code>dist/</code>. Since v17 new projects use the esbuild-based <code>application</code> builder, which is much faster than the old webpack one.',
  why: 'Build time is paid on every CI run and every deploy, and rebuild time on every save. A build that takes seconds instead of a minute means shorter pipelines and less waiting. The production defaults (minified, hashed file names, size budgets) also stop a slow or stale bundle from reaching users.',

  visual: {
    captions: [
      'Same app, two builders. Both start by compiling TypeScript and templates. All timings here are illustrative samples, not benchmarks.',
      'Bundling: esbuild is written in Go and works in parallel, so it bundles in a fraction of webpack\'s time.',
      'Minifying and optimizing: esbuild finishes the whole production build while webpack is still working.',
      'webpack finishes too. Same output files; the gap is the time you wait on every CI run.',
      'Rebuild after one saved file (<code>ng build --watch</code> or <code>ng serve</code>): esbuild only redoes what changed.'
    ],
    lanes: [
      { label: 'webpack (browser builder, default up to v16)', type: 'timeline', steps: [
        { total: 46, unit: 's', cursor: 0, meters: [{ label: 'build s (sample)', value: 0 }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 14, kind: 'js' }] },
        { cursor: 14, meters: [{ label: 'build s (sample)', value: 14 }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 14, kind: 'js' }, { k: 'b', label: 'bundle', start: 14, end: 27, kind: 'net' }] },
        { cursor: 27, meters: [{ label: 'build s (sample)', value: 27 }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 14, kind: 'js' }, { k: 'b', label: 'bundle', start: 14, end: 27, kind: 'net' }, { k: 'o', label: 'minify', start: 27, end: 37, kind: 'defer' }] },
        { cursor: 38, meters: [{ label: 'build s (sample)', value: 38, tone: 'bad' }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 14, kind: 'js' }, { k: 'b', label: 'bundle', start: 14, end: 27, kind: 'net' }, { k: 'o', label: 'minify', start: 27, end: 37, kind: 'defer' }, { k: 'w', label: 'write dist/', start: 37, end: 38, kind: 'render', note: 'done' }] },
        { cursor: 45, meters: [{ label: 'build s (sample)', value: 6, tone: 'bad' }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 14, kind: 'js' }, { k: 'b', label: 'bundle', start: 14, end: 27, kind: 'net' }, { k: 'o', label: 'minify', start: 27, end: 37, kind: 'defer' }, { k: 'w', label: 'write dist/', start: 37, end: 38, kind: 'render', note: 'done' }, { k: 'r', label: 'rebuild', start: 39, end: 45, kind: 'bad', note: '~6s' }] }
      ] },
      { label: 'esbuild (application builder, default v17+)', type: 'timeline', steps: [
        { total: 46, unit: 's', cursor: 0, meters: [{ label: 'build s (sample)', value: 0 }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 4, kind: 'js' }] },
        { cursor: 5, meters: [{ label: 'build s (sample)', value: 5 }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 4, kind: 'js' }, { k: 'b', label: 'bundle', start: 4, end: 5, kind: 'net' }] },
        { cursor: 7, meters: [{ label: 'build s (sample)', value: 7, tone: 'good' }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 4, kind: 'js' }, { k: 'b', label: 'bundle', start: 4, end: 5, kind: 'net' }, { k: 'o', label: 'minify', start: 5, end: 6.5, kind: 'defer' }, { k: 'w', label: 'write dist/', start: 6.5, end: 7, kind: 'render', note: 'done' }] },
        { cursor: 7 },
        { cursor: 39.5, meters: [{ label: 'build s (sample)', value: 0.5, tone: 'good' }],
          bars: [{ k: 'c', label: 'compile', start: 0, end: 4, kind: 'js' }, { k: 'b', label: 'bundle', start: 4, end: 5, kind: 'net' }, { k: 'o', label: 'minify', start: 5, end: 6.5, kind: 'defer' }, { k: 'w', label: 'write dist/', start: 6.5, end: 7, kind: 'render', note: 'done' }, { k: 'r', label: 'rebuild', start: 39, end: 39.5, kind: 'render', note: '<1s' }] }
      ] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x era (gulp)', lang: 'js', src: `// gulpfile.js: every build step wired by hand
const gulp = require('gulp');
const concat = require('gulp-concat');
const uglify = require('gulp-uglify');
const ngAnnotate = require('gulp-ng-annotate');   // keeps DI working after minify
const templateCache = require('gulp-angular-templatecache');

gulp.task('build', () =>
  gulp.src(['app/**/*.module.js', 'app/**/*.js'])
    .pipe(ngAnnotate())
    .pipe(concat('app.min.js'))
    .pipe(uglify())
    .pipe(gulp.dest('dist')));` },
    { label: 'Angular ≤ v16 (webpack)', lang: 'ts', src: `"build": {
  "builder": "@angular-devkit/build-angular:browser",
  "options": {
    "outputPath": "dist/my-app",
    "main": "src/main.ts",
    "polyfills": "src/polyfills.ts"
  }
}` },
    { label: 'Angular v22 (esbuild)', lang: 'ts', src: `"build": {
  "builder": "@angular/build:application",
  "options": {
    "browser": "src/main.ts",
    "tsConfig": "tsconfig.app.json",
    "styles": ["src/styles.css"]
  },
  "configurations": {
    "production": {
      "budgets": [
        { "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" },
        { "type": "anyComponentStyle", "maximumWarning": "4kB", "maximumError": "8kB" }
      ],
      "outputHashing": "all"
    },
    "development": {
      "optimization": false,
      "extractLicenses": false,
      "sourceMap": true
    }
  },
  "defaultConfiguration": "production"
}` },
    { label: 'Output (sample)', lang: 'sh', src: `$ ng build
Initial chunk files   | Names         |  Raw size | Estimated transfer size
main-HASH.js          | main          | 212.40 kB |                58.12 kB
styles-HASH.css       | styles        |   0 bytes |                 0 bytes

                      | Initial total | 212.40 kB |                58.12 kB

Application bundle generation complete. [3.104 seconds]

Output location: dist/my-app` }
  ],

  commands: [
    { cmd: 'ng build', why: 'Production build by default (<code>defaultConfiguration</code>): minified, hashed file names, budgets checked. Files land in <code>dist/my-app/browser</code>.' },
    { cmd: 'ng build -c development', why: 'Unminified with source maps. Faster, and readable when you need to debug the built output.' },
    { cmd: 'ng build --watch -c development', why: 'Rebuilds on every save and writes to <code>dist/</code>. Useful when another server (for example a .NET or Node backend) serves the files.' },
    { cmd: 'ng build --base-href /my-app/', why: 'Sets <code>&lt;base href&gt;</code> for apps hosted in a sub-path. Without it, deep links and assets 404 on the server.' },
    { cmd: 'ng build --stats-json', why: 'Writes a stats file you can load into a bundle analyzer to see what makes the bundle big.' },
    { cmd: 'ng update @angular/cli --name use-application-builder', why: 'Moves an older project from the webpack <code>browser</code> builder to <code>application</code>. It is optional, so older apps may still be on webpack.' }
  ],

  tips: [
    'Upload the <code>browser</code> folder, not <code>dist/my-app</code> itself. <b>Why:</b> the application builder puts client files in <code>dist/my-app/browser</code> (and server files in <code>server</code> when SSR is on); deploying the parent folder serves a 404 at the root.',
    'Treat budget warnings as a signal, not noise. <b>Why:</b> the default production budget warns at 500 kB and fails the build at 1 MB of initial bundle, which is what stops a heavy import from quietly slowing every page load.',
    'Run <code>ng build</code> locally before pushing if you only ever use <code>ng serve</code>. <b>Why:</b> serve uses the development configuration; production-only settings such as budgets and optimization can fail in CI even though serve worked.'
  ],

  gotcha: 'Older projects migrated with <code>ng update</code> may still say <code>@angular-devkit/build-angular:browser</code> in <code>angular.json</code>. They run on webpack and miss the speed-up until you run the <code>use-application-builder</code> migration. Check the <code>builder</code> line before comparing build times.',

  quiz: [
    { q: 'Which builder does a new v22 app use for ng build?', options: ['@angular-devkit/build-angular:browser', '@angular/build:application', '@angular/build:webpack', '@nguniversal/builders:ssr'], answer: 1, why: 'Since v17, new apps use the esbuild-based application builder; current versions ship it in the @angular/build package.' },
    { q: 'With the application builder, where are the files you deploy to a static host?', options: ['dist/', 'src/', 'dist/my-app/browser', 'dist/my-app/server'], answer: 2, why: 'Client files go in the browser subfolder; the server folder only appears with SSR and runs on Node.' },
    { q: 'You run ng build with no flags. Which configuration is used?', options: ['production, because it is the defaultConfiguration', 'development', 'none, you must pass -c', 'test'], answer: 0, why: 'New projects set "defaultConfiguration": "production" for the build target, so a plain ng build is a production build.' }
  ]
});
