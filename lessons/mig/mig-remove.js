(function () {
  /* Two lanes step together: initial JS (kB gzip: a stacked total, then its parts end to end) and startup (ms).
     angular.js (62 kB) and zone.js (13 kB) are their min files gzipped; every other number is illustrative. */
  const lay = (items) => {
    let at = 0;
    return items.map(([k, label, size, kind, note]) => {
      const bar = { k, label, start: at, end: at + size, kind, note: note || size + ' kB' };
      at += size;
      return bar;
    });
  };
  const sum = (items) => items.reduce((n, i) => n + i[2], 0);
  const bundle = (items, frameworks, tone) => ({
    cursor: sum(items),
    meters: [{ label: 'initial JS (gzip)', value: sum(items) + ' kB', tone }, { label: 'frameworks', value: frameworks }],
    bars: [{ k: 'all', label: 'total', start: 0, note: sum(items) + ' kB', segs: items.map(([k, , v, kind]) => ({ k, v, kind })) }].concat(lay(items))
  });

  const NGJS = ['ajs', 'angular.js 1.8.3', 62, 'bad'];
  const PLUG = ['plug', 'AngularJS plugins', 30, 'bad'];
  const UPG = ['upg', '@angular/upgrade', 15, 'hydrate'];
  const ZONE = ['zone', 'zone.js', 13, 'idle'];

  const size = [
    Object.assign({ total: 450, unit: 'kB' }, bundle([NGJS, PLUG, ['ajsapp', 'AngularJS app code', 90, 'bad'], UPG, ZONE, ['ng', 'Angular + app', 210, 'js']], 2, 'bad')),
    bundle([NGJS, PLUG, UPG, ZONE, ['ng', 'Angular + app', 260, 'js', '260 kB (ported code)']], 2, 'warn'),
    bundle([ZONE, ['ng', 'Angular + app', 255, 'js']], 1, 'good'),
    bundle([ZONE, ['ng', 'Angular + app', 252, 'js']], 1, 'good'),
    bundle([['ng', 'Angular + app', 252, 'js']], 1, 'good')
  ];

  const boot = (dl, ng, ajs, render, cd, tone) => {
    const bars = [{ k: 'dl', label: 'download + parse', start: 0, end: dl, kind: 'net' }, { k: 'ngb', label: 'Angular bootstrap', start: dl, end: dl + ng, kind: 'js' }];
    let at = dl + ng;
    if (ajs) { bars.push({ k: 'ajsb', label: 'AngularJS boot + digest', start: at, end: at + ajs, kind: 'bad' }); at += ajs; }
    bars.push({ k: 'r', label: 'first render', start: at, end: at + render, kind: 'render' });
    return { cursor: at + render, meters: [{ label: 'first render', value: at + render + ' ms' }, { label: 'change detection', value: cd, tone }], bars };
  };
  const start = [
    Object.assign({ total: 1000, unit: 'ms' }, boot(450, 110, 200, 60, 'zone (UpgradeModule)', 'warn')),
    boot(400, 100, 100, 50, 'zone (UpgradeModule)', 'warn'),
    boot(290, 100, 0, 50, 'zoneless by surprise', 'bad'),
    boot(290, 100, 0, 50, 'zone, explicit', 'warn'),
    boot(275, 95, 0, 45, 'zoneless', 'good')
  ];

  AFG.lesson({
    id: 'mig-remove',
    lead: 'The last migration step is deleting code: the last <code>downgradeComponent</code> and <code>downgradeInjectable</code> registrations, <code>UpgradeModule</code>, the <code>angular</code> and <code>@angular/upgrade</code> packages, and the NgModule bootstrap. Then switch to <code>bootstrapApplication()</code>, and only after that drop zone.js.',
    why: 'Until AngularJS is gone, every user downloads and boots two frameworks, and every event pays for two change detectors. The removal is also where a quiet trap sits: in v21+ the zone change detection came from <code>UpgradeModule</code>, so deleting it switches the app to zoneless by surprise, and views that relied on zone.js stop updating with no error.',

    visual: {
      captions: [
        'The hybrid today, illustrative numbers (angular.js and zone.js are their measured min + gzip sizes). Every user downloads AngularJS, its plugins, the old app code, the bridge and zone.js, and boots both frameworks before the first render.',
        'The last screen is ported and the last <code>downgradeComponent</code> deleted. The Angular code grows, but AngularJS itself and the bridge still ship.',
        'Remove <code>UpgradeModule</code>, <code>angular</code>, the plugins and <code>@angular/upgrade</code>. The download shrinks by almost a third and AngularJS no longer boots, but the app is now zoneless by accident: <code>UpgradeModule</code> was what installed zone change detection.',
        'Switch to <code>bootstrapApplication()</code> with <code>provideZoneChangeDetection()</code> on purpose, so behaviour matches the hybrid while you fix the code that needs zone.js.',
        'Once views update through signals, inputs and events only, use zoneless and uninstall zone.js. The last 13 kB go, and Angular checks only the views marked dirty.'
      ],
      lanes: [
        { label: 'Initial JS (kB gzip)', type: 'timeline', steps: size },
        { label: 'Startup (ms)', type: 'timeline', steps: start }
      ]
    },

    code: [
      { label: 'AngularJS 1.x: last module', lang: 'ts', src: `// src/legacy/app.module.ts: the last AngularJS module.
// When the last registration below is gone, delete the file,
// every other *.module.ts under legacy/, and their specs.
import angular from 'angular';
import 'angular-route';
import { downgradeComponent, downgradeInjectable } from '@angular/upgrade/static';
import { UserBadge } from '../app/user-badge';
import { PriceService } from '../app/price.service';

angular.module('app', ['ngRoute'])
  .directive('userBadge', downgradeComponent({ component: UserBadge }) as angular.IDirectiveFactory)
  .factory('priceService', downgradeInjectable(PriceService));

// index.html: remove <app-shell>, ng-strict-di and any AngularJS <script> tags;
// add the Angular root, e.g. <app-root></app-root>` },
      { label: 'Angular v22: step 1, keep zone', lang: 'ts', src: `// main.ts: no NgModule, no UpgradeModule. zone.js stays in angular.json "polyfills".
import { bootstrapApplication } from '@angular/platform-browser';
import { provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/app.routes';

bootstrapApplication(App, {
  providers: [
    // bootstrapApplication is zoneless by default since v21:
    // keep zone change detection explicitly until the code is ready
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes)
  ]
});` },
      { label: 'Angular v22: step 2, zoneless', lang: 'ts', src: `// main.ts: zone.js removed from "polyfills" (build and test) and uninstalled
import { bootstrapApplication } from '@angular/platform-browser';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/app.routes';

bootstrapApplication(App, {
  providers: [
    provideZonelessChangeDetection(),   // same as the v21+ default, stated for readers
    provideRouter(routes)
  ]
});` }
    ],

    commands: [
      { cmd: 'npm uninstall angular angular-route angular-mocks @angular/upgrade @types/angular @types/angular-route @types/angular-mocks', why: 'Removes AngularJS, its plugins and test mocks, the bridge, and their typings in one go. <b>Why:</b> while the packages are installed, a forgotten <code>import \'angular\'</code> keeps 62 kB in the bundle silently; once they are gone it is a build error you can find.' },
      { cmd: 'ng build', why: 'Compare the "Initial total" line with the hybrid build. <b>Why:</b> it proves the frameworks really left the initial bundle and catches any file that still imports them.' },
      { cmd: 'npm uninstall zone.js', why: 'Last, after <code>provideZonelessChangeDetection()</code> is in and <code>zone.js</code> / <code>zone.js/testing</code> are out of the build and test <code>polyfills</code>. <b>Why:</b> uninstalling earlier breaks the explicit zone step; later, a leftover import becomes a build error instead of dead weight.' }
    ],

    tips: [
      'Delete in this order: last <code>downgradeComponent</code>/<code>downgradeInjectable</code> and <code>UpgradeComponent</code> wrappers, then <code>UpgradeModule</code> (let <code>ngDoBootstrap(appRef)</code> call <code>appRef.bootstrap(App)</code> instead), then the packages, then <code>bootstrapApplication()</code>, then zone.js. <b>Why:</b> each step builds and runs on its own, so a regression points at one change instead of five.',
      'When you remove <code>UpgradeModule</code>, add <code>provideZoneChangeDetection()</code> in the same change. <b>Why:</b> in v21+ both <code>bootstrapModule()</code> and <code>bootstrapApplication()</code> default to zoneless, and the zone providers came from <code>UpgradeModule</code>; without them, views fed by plain callbacks stop updating with no error.',
      'Remove <code>LocationUpgradeModule</code> and <code>setUpLocationSync()</code> from the router setup too. <b>Why:</b> with no AngularJS router left they only add listeners, and <code>LocationUpgradeModule</code> (from <code>@angular/common/upgrade</code>) imports <code>@angular/upgrade/static</code> and injects <code>UpgradeModule</code>, so it breaks once that package is gone.',
      'Grep for <code>$rootScope</code>, <code>$injector</code> and <code>\'angular\'</code> before uninstalling. <b>Why:</b> upgraded-provider factories (<code>deps: [\'$injector\']</code>) compile fine and only fail at runtime when a service is first injected.'
    ],

    gotcha: 'Removing <code>UpgradeModule</code> but keeping <code>platformBrowser().bootstrapModule(AppModule)</code> looks like a no-op refactor. It is not: in v22 <code>bootstrapModule()</code> adds zoneless change detection first, and only <code>UpgradeModule</code>\'s own providers replaced it with NgZone. zone.js is still loaded, nothing throws, and Angular simply stops ticking after async callbacks. Make the change-detection choice explicit in the same commit.',

    quiz: [
      { q: 'An app deletes <code>UpgradeModule</code> and starts its root component with <code>appRef.bootstrap(App)</code> in <code>ngDoBootstrap()</code>. Nobody touches change detection, and zone.js is still in <code>polyfills</code>. What happens in v22?', options: ['It keeps running on NgZone as before', 'The app runs zoneless, so views that relied on zone.js stop updating, with no error', 'Bootstrap throws NG0908', 'AngularJS keeps running'], answer: 1, why: 'The zone change detection providers came from <code>UpgradeModule</code>. Without them the v21+ zoneless default applies, even though zone.js is still loaded.' },
      { q: 'Which order is safest for the final steps?', options: ['Uninstall zone.js, then remove <code>UpgradeModule</code>', 'Switch to <code>bootstrapApplication()</code> while <code>UpgradeModule</code> is still imported', 'Remove all of it in one commit', 'Last downgrades, <code>UpgradeModule</code>, packages, <code>bootstrapApplication()</code> with explicit zone, then zoneless'], answer: 3, why: 'Each step builds and runs on its own, and zone.js stays until nothing needs it.' },
      { q: 'Why run <code>npm uninstall angular @angular/upgrade</code> rather than only deleting imports?', options: ['A forgotten import then fails the build instead of silently shipping the framework', 'npm requires it', 'It makes the build faster', 'Angular refuses to build with AngularJS installed'], answer: 0, why: 'An installed package resolves, so a stray import keeps AngularJS in the bundle. An uninstalled one is a build error you can find and fix.' }
    ]
  });
})();
