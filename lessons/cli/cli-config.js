(function () {
  /* Two lanes resolve the same angular.json for a different configuration. Each step adds one more setting. */
  const SRC = (dev) => [
    { k: 'cmd', d: 0, label: dev ? 'ng serve' : 'ng build', lang: 'sh', badge: dev ? 'development' : 'production' },
    { k: 'e1', d: 1, label: 'src/environments/environment.ts', lang: 'sh', note: "apiUrl: 'https://api.example.com'" },
    { k: 'e2', d: 1, label: 'src/environments/environment.development.ts', lang: 'sh', note: "apiUrl: 'http://localhost:3000'" }
  ];
  const dev = [
    { nodes: SRC(true).map((n) => Object.assign({}, n, { badge: n.k === 'cmd' ? '' : n.badge })) },
    { nodes: SRC(true).map((n) => n.k === 'cmd' ? Object.assign({}, n, { s: 'focus', note: 'serve → defaultConfiguration: development' }) : n) },
    { nodes: [SRC(true)[0], Object.assign({}, SRC(true)[1], { s: 'hide', badge: 'replaced' }), Object.assign({}, SRC(true)[2], { s: 'new', badge: 'used' }),
      { k: 'fr', d: 1, label: '"fileReplacements": [{ "replace": "…/environment.ts", "with": "…/environment.development.ts" }]', lang: 'json', s: 'focus' }] },
    { nodes: [SRC(true)[0], Object.assign({}, SRC(true)[1], { s: 'hide', badge: 'replaced' }), Object.assign({}, SRC(true)[2], { badge: 'used' }),
      { k: 'fr', d: 1, label: '"fileReplacements": [ … ]', lang: 'json' },
      { k: 'df', d: 1, label: '"define": { "BUILD_LABEL": "\'local\'" }', lang: 'json', s: 'new' }] },
    { meters: [{ label: 'main.js (sample)', value: '1.9 MB', tone: 'warn' }, { label: 'source maps', value: 'on', tone: 'good' }],
      nodes: [SRC(true)[0], Object.assign({}, SRC(true)[1], { s: 'hide', badge: 'replaced' }), Object.assign({}, SRC(true)[2], { badge: 'used' }),
      { k: 'fr', d: 1, label: '"fileReplacements": [ … ]', lang: 'json' },
      { k: 'df', d: 1, label: '"define": { "BUILD_LABEL": "\'local\'" }', lang: 'json' },
      { k: 'op', d: 1, label: '"optimization": false, "sourceMap": true', lang: 'json', s: 'new', note: 'readable code, fast rebuilds' }] }
  ];
  const prod = [
    { nodes: SRC(false).map((n) => Object.assign({}, n, { badge: '' })) },
    { nodes: SRC(false).map((n) => n.k === 'cmd' ? Object.assign({}, n, { s: 'focus', note: 'build → defaultConfiguration: production' }) : n) },
    { nodes: [SRC(false)[0], Object.assign({}, SRC(false)[1], { s: 'new', badge: 'used' }), Object.assign({}, SRC(false)[2], { s: 'skip', badge: 'not bundled' }),
      { k: 'fr', d: 1, label: 'no fileReplacements', lang: 'sh', s: 'focus' }] },
    { nodes: [SRC(false)[0], Object.assign({}, SRC(false)[1], { badge: 'used' }), Object.assign({}, SRC(false)[2], { s: 'skip', badge: 'not bundled' }),
      { k: 'fr', d: 1, label: 'no fileReplacements', lang: 'sh' },
      { k: 'df', d: 1, label: "ng build --define \"BUILD_LABEL='2026.12.04'\"", lang: 'sh', s: 'new', note: 'set by the CI pipeline' }] },
    { meters: [{ label: 'main.js (sample)', value: '260 kB', tone: 'good' }, { label: 'source maps', value: 'off', tone: 'good' }],
      nodes: [SRC(false)[0], Object.assign({}, SRC(false)[1], { badge: 'used' }), Object.assign({}, SRC(false)[2], { s: 'skip', badge: 'not bundled' }),
      { k: 'fr', d: 1, label: 'no fileReplacements', lang: 'sh' },
      { k: 'df', d: 1, label: "ng build --define \"BUILD_LABEL='2026.12.04'\"", lang: 'sh' },
      { k: 'op', d: 1, label: '"optimization": true, "outputHashing": "all", "budgets": [ … ]', lang: 'json', s: 'new', note: 'minified, cache-busted, size-checked' }] }
  ];

  AFG.lesson({
    id: 'cli-config',
    lead: 'A <b>configuration</b> is a named set of overrides in <code>angular.json</code> (<code>development</code>, <code>production</code>, <code>staging</code>…). It decides which environment file is bundled (<code>fileReplacements</code>), which constants are baked in (<code>define</code>), and whether the output is optimised.',
    why: 'Without configurations you edit the API URL before every deploy, and one day the production build ships pointing at <code>localhost</code>. With them, the command you run (<code>ng serve</code> or <code>ng build</code>) picks the right file and settings every time, and nothing has to be remembered.',

    visual: {
      captions: [
        'Same source code, two commands: both import <code>./environments/environment</code>, and there are two candidate files.',
        'Each target has a <code>defaultConfiguration</code>: <code>ng serve</code> uses development and <code>ng build</code> uses production.',
        'Development swaps <code>environment.ts</code> for <code>environment.development.ts</code> at build time; production has no replacement, so the base file (holding production values) is used.',
        '<code>define</code> bakes a constant into the code; the pipeline can pass a different value per build without any file.',
        'The rest of the configuration: development keeps source maps for debugging, production minifies, hashes file names and checks budgets.'
      ],
      lanes: [
        { label: 'ng serve (development)', type: 'tree', steps: dev },
        { label: 'ng build (production)', type: 'tree', steps: prod }
      ]
    },

    code: [
      { label: 'AngularJS 1.x (gulp-ng-config)', lang: 'js', src: `// gulpfile.js: generate a constants module from config.json per environment
const gulp = require('gulp');
const ngConfig = require('gulp-ng-config');

gulp.task('config', () =>
  gulp.src('config.json')                       // { "development": {...}, "production": {...} }
    .pipe(ngConfig('app.config', { environment: process.env.APP_ENV || 'development' }))
    .pipe(gulp.dest('app')));

// app.module.js
angular.module('app', ['app.config'])
  .run((apiUrl) => console.log('API at', apiUrl));` },
      { label: 'angular.json (v22)', lang: 'json', src: `"build": {
  "builder": "@angular/build:application",
  "options": {
    "define": { "BUILD_LABEL": "'release'" }
  },
  "configurations": {
    "production": {
      "budgets": [{ "type": "initial", "maximumWarning": "500kB", "maximumError": "1MB" }],
      "outputHashing": "all"
    },
    "development": {
      "optimization": false,
      "extractLicenses": false,
      "sourceMap": true,
      "fileReplacements": [
        { "replace": "src/environments/environment.ts",
          "with": "src/environments/environment.development.ts" }
      ],
      "define": { "BUILD_LABEL": "'local'" }
    },
    "staging": {
      "fileReplacements": [
        { "replace": "src/environments/environment.ts",
          "with": "src/environments/environment.staging.ts" }
      ]
    }
  },
  "defaultConfiguration": "production"
}` },
      { label: 'Using it', lang: 'ts', src: `// src/environments/environment.ts (production values, the default)
export const environment = {
  production: true,
  apiUrl: 'https://api.example.com'
};

// src/types.d.ts: tell TypeScript the define'd constant exists
declare const BUILD_LABEL: string;

// any file: always import the BASE file; the build swaps it
import { environment } from '../environments/environment';

export class Footer {
  label = BUILD_LABEL;                 // replaced with the literal at build time
  api = environment.apiUrl;
}` }
    ],

    commands: [
      { cmd: 'ng generate environments', why: 'Creates <code>src/environments/</code> with a base and a development file, and adds the <code>fileReplacements</code> entry to the development configuration, so you don\'t write the JSON by hand.' },
      { cmd: 'ng build -c staging', why: 'Builds with the <code>staging</code> configuration instead of the default. Short for <code>--configuration staging</code>.' },
      { cmd: 'ng build -c production,staging', why: 'Applies several configurations in order; when they set the same option, the last one wins. Lets staging reuse production\'s optimisation and only change the API file.' },
      { cmd: 'ng serve -c production', why: 'Serves the production build locally, to reproduce a bug that only shows up minified. Needs a <code>production</code> entry under the serve target pointing at <code>my-app:build:production</code> (new projects have it).' },
      { cmd: "ng build --define \"BUILD_LABEL='2026.12.04'\"", why: 'Passes a constant from the command line, e.g. a build number from CI. String values need their own quotes inside, or the identifier is inserted as raw code.' }
    ],

    tips: [
      'Always import the base <code>environment.ts</code>, never <code>environment.development.ts</code>. <b>Why:</b> <code>fileReplacements</code> only swaps the base file; importing the variant directly ships development values to production.',
      'Never put secrets in environment files or <code>define</code>. <b>Why:</b> both end up as plain text in the JavaScript every visitor downloads. Keep API keys on the server.',
      'Give each <code>define</code> constant a <code>declare const</code> in a <code>.d.ts</code> file. <b>Why:</b> without it TypeScript reports "Cannot find name" and the build fails before the value is ever replaced. Set a value in the base <code>options</code> too: a configuration without one would crash with a <code>ReferenceError</code> in the browser.',
      'For one build that runs in many places (dev, test, prod servers), load a <code>config.json</code> at startup with <code>provideAppInitializer</code> instead. <b>Why:</b> configurations are baked in at build time, so each environment would otherwise need its own build.'
    ],

    gotcha: 'Adding a <code>staging</code> configuration to the <b>build</b> target is not enough for <code>ng serve -c staging</code>. The serve target has its own <code>configurations</code>, and each needs a <code>buildTarget</code> such as <code>my-app:build:staging</code>; without it, serve reports that the configuration is not set.',

    quiz: [
      { q: 'Which file should your services import to read apiUrl?', options: ['environment.development.ts', 'environment.prod.ts', 'environment.ts', 'angular.json'], answer: 2, why: 'Import the base file. fileReplacements swaps it for the right variant during the build; a direct import of a variant skips that swap.' },
      { q: 'You run ng build -c production,staging and both set outputHashing differently. Which wins?', options: ['production, because it comes first', 'staging, because the last configuration wins on conflicts', 'The build fails with a conflict error', 'Neither; the target options are used'], answer: 1, why: 'Configurations are applied in order, and the later one overrides options that both set.' },
      { q: 'Is it safe to put an API secret in environment.ts?', options: ['No: it is bundled into the JavaScript that every browser downloads', 'Yes, because it is replaced at build time', 'Yes, if the file is in .gitignore', 'Only in production builds'], answer: 0, why: 'Environment files and define values become part of the client bundle, readable by anyone in DevTools.' }
    ]
  });
})();
