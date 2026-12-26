(function () {
  /* Two hybrid setups side by side. Boot nodes morph into the runtime nodes (event → zone/digest → Angular CD). */
  const H = 320;
  const N = (k, x, y, label, o) => Object.assign({ k, x, y, w: 230, label }, o || {});

  /* runtime layout shared by both lanes */
  const run = (ev, st, vals) => [
    N('ev', 300, 40, ev, { w: 300, shape: 'pill', s: 'hot', lang: 'html' }),
    N('zone', 150, 150, 'NgZone turn ends', { s: st.zone || '', val: vals.zone }),
    N('cd', 450, 150, 'Angular CD (appRef.tick)', { s: st.cd || '', val: vals.cd }),
    N('dig', 150, 270, '$rootScope.$digest()', { s: st.dig || '', val: vals.dig }),
    N('dc', 450, 270, 'downgraded $watch → detectChanges()', { s: st.dc || '', val: vals.dc })
  ];

  const upgrade = [
    { h: H, meters: [{ label: 'Angular booted', value: 'first' }, { label: 'digests / event', value: '–' }],
      nodes: [
        N('ev', 300, 40, 'platformBrowser().bootstrapModule(AppModule)', { w: 420, s: 'hot' }),
        N('zone', 150, 150, 'ngDoBootstrap()', { s: 'ok' }),
        N('dig', 150, 270, "upgrade.bootstrap(document.body, ['app'])", { w: 260, s: 'ok', val: 'inside NgZone' }),
        N('cd', 450, 150, 'Angular root injector', { s: 'ok' })
      ],
      edges: [{ from: 'ev', to: 'cd', s: 'pulse' }, { from: 'ev', to: 'zone', s: 'pulse' }, { from: 'zone', to: 'dig', s: 'pulse' }] },
    { meters: [{ label: 'Angular booted', value: 'first' }, { label: 'digests / event', value: '–' }],
      nodes: run('<user-badge> appears', { dc: 'ok' }, { dc: 'created' }),
      edges: [{ from: 'ev', to: 'dc', s: 'pulse' }] },
    { meters: [{ label: 'Angular booted', value: 'first' }, { label: 'digests / event', value: 2, tone: 'warn' }],
      nodes: run('keystroke in ng-model', { dig: 'bad', zone: 'hot', cd: 'hot', dc: 'hot' }, { dig: '×2', cd: 'tick', dc: '' }),
      edges: [{ from: 'ev', to: 'dig', s: 'pulse' }, { from: 'ev', to: 'zone', s: 'pulse' }, { from: 'zone', to: 'dig', label: 'again', s: 'pulse' }, { from: 'zone', to: 'cd', s: 'pulse' }, { from: 'dig', to: 'dc', s: 'pulse' }] },
    { meters: [{ label: 'Angular booted', value: 'first' }, { label: 'digests / event', value: 1, tone: 'bad' }],
      nodes: run('mousemove in an Angular chart', { dig: 'bad', zone: 'hot', cd: 'hot', dc: 'hot' }, { dig: 'whole app', cd: 'tick' }),
      edges: [{ from: 'ev', to: 'zone', s: 'pulse' }, { from: 'zone', to: 'cd', s: 'pulse' }, { from: 'zone', to: 'dig', s: 'pulse' }, { from: 'dig', to: 'dc', s: 'pulse' }] },
    { meters: [{ label: 'Angular booted', value: 'first' }, { label: 'sync', value: 'automatic', tone: 'good' }],
      nodes: run('any change, either side', { zone: 'ok', dig: 'ok', cd: 'ok', dc: 'ok' }, {}),
      edges: [{ from: 'ev', to: 'zone', s: 'flow' }, { from: 'zone', to: 'cd', s: 'flow' }, { from: 'zone', to: 'dig', s: 'flow' }, { from: 'dig', to: 'dc', s: 'flow' }] }
  ];

  const lazy = [
    { h: H, meters: [{ label: 'Angular booted', value: 'no', tone: 'warn' }, { label: 'digests / event', value: '–' }],
      nodes: [
        N('ev', 300, 40, "angular.bootstrap(el, ['app', ngLazy])", { w: 420, s: 'hot' }),
        N('dig', 150, 270, 'AngularJS running', { s: 'ok', val: 'no zone' }),
        N('cd', 450, 150, 'Angular: not started', { s: 'dim' })
      ],
      edges: [{ from: 'ev', to: 'dig', s: 'pulse' }, { from: 'ev', to: 'cd', s: 'dim' }] },
    { meters: [{ label: 'Angular booted', value: 'on demand', tone: 'good' }, { label: 'digests / event', value: '–' }],
      nodes: run('<user-badge> appears', { cd: 'ok', dc: 'ok' }, { cd: 'boots now', dc: 'created' }),
      edges: [{ from: 'ev', to: 'cd', label: 'bootstrapFn', s: 'pulse' }, { from: 'cd', to: 'dc', s: 'pulse' }] },
    { meters: [{ label: 'Angular booted', value: 'on demand', tone: 'good' }, { label: 'digests / event', value: 1, tone: 'good' }],
      nodes: run('keystroke in ng-model', { dig: 'ok', zone: 'dim', cd: 'hot', dc: 'hot' }, { dig: '×1', cd: 'one tick', dc: 'inside ngZone.run()' }),
      edges: [{ from: 'ev', to: 'dig', s: 'pulse' }, { from: 'dig', to: 'dc', s: 'pulse' }, { from: 'dc', to: 'cd', s: 'pulse' }, { from: 'ev', to: 'zone', s: 'dim' }] },
    { meters: [{ label: 'Angular booted', value: 'on demand', tone: 'good' }, { label: 'digests / event', value: 0, tone: 'good' }],
      nodes: run('mousemove in an Angular chart', { dig: 'dim', zone: 'hot', cd: 'hot', dc: 'dim' }, { cd: 'Angular only' }),
      edges: [{ from: 'ev', to: 'zone', s: 'pulse' }, { from: 'zone', to: 'cd', s: 'pulse' }, { from: 'zone', to: 'dig', s: 'dim' }] },
    { meters: [{ label: 'Angular booted', value: 'on demand', tone: 'good' }, { label: 'sync', value: 'manual', tone: 'warn' }],
      nodes: run('Angular changes AngularJS data', { zone: 'ok', cd: 'ok', dig: 'bad' }, { dig: 'needs $apply' }),
      edges: [{ from: 'ev', to: 'zone', s: 'pulse' }, { from: 'zone', to: 'cd', s: 'pulse' }, { from: 'zone', to: 'dig', s: 'bad', label: 'no bridge' }] }
  ];

  AFG.lesson({
    id: 'mig-upgrade-bootstrap',
    lead: 'There are two ways to boot a hybrid app. <code>UpgradeModule</code> starts Angular first, boots AngularJS inside Angular\'s zone and keeps both in sync automatically. <code>downgradeModule</code> lets AngularJS boot as usual and starts Angular only when the first Angular component is needed, and you keep the two in sync yourself.',
    why: 'The choice decides who triggers change detection, and so how much work every event costs. With <code>UpgradeModule</code> an AngularJS keystroke runs two full digests plus an Angular tick, and every mouse move in an Angular widget digests the whole AngularJS app. With <code>downgradeModule</code> the keystroke runs one digest and the mouse move runs none, but a change Angular makes to AngularJS data does not show until something calls <code>$apply()</code>.',

    visual: {
      captions: [
        'Boot. <code>UpgradeModule</code>: Angular boots first, then <code>ngDoBootstrap()</code> boots AngularJS inside NgZone. <code>downgradeModule</code>: AngularJS boots on its own, outside any zone, and Angular has not started.',
        'The first downgraded component appears. With <code>downgradeModule</code>, Angular boots now, once, so pages without Angular components never pay for starting it.',
        'A keystroke in an AngularJS input. <code>UpgradeModule</code>: <code>ng-model</code> digests, then the zone turn ends and the bridge digests again, and an Angular tick runs too. <code>downgradeModule</code>: one digest. The downgraded component\'s <code>$watch</code> checks it inside <code>ngZone.run()</code>, which also causes one Angular tick (<code>propagateDigest: false</code> avoids that).',
        'A <code>mousemove</code> listener in an Angular chart. <code>UpgradeModule</code> digests the whole AngularJS app on every move. <code>downgradeModule</code> only runs Angular change detection.',
        'The trade-off: <code>UpgradeModule</code> is automatic and simple but pays on every event; <code>downgradeModule</code> is cheaper but you call <code>$apply()</code> or <code>ngZone.run()</code> when one side changes the other\'s data.'
      ],
      lanes: [
        { label: 'UpgradeModule', type: 'flow', steps: upgrade },
        { label: 'downgradeModule', type: 'flow', steps: lazy }
      ]
    },

    code: [
      { label: 'AngularJS 1.x (today)', lang: 'html', src: `<!-- Before the hybrid: AngularJS boots itself -->
<body ng-app="app" ng-strict-di>
  <app-shell></app-shell>
</body>

<!-- Both hybrid setups remove ng-app: the bootstrap moves into code -->` },
      { label: 'Angular v22: UpgradeModule', lang: 'ts', src: `// app.module.ts: the documented hybrid bootstrap is NgModule-based
import { DoBootstrap, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { UpgradeModule } from '@angular/upgrade/static';

@NgModule({
  imports: [BrowserModule, UpgradeModule]
})
export class AppModule implements DoBootstrap {
  constructor(private upgrade: UpgradeModule) {}

  ngDoBootstrap() {
    // Angular is already running; boot AngularJS inside its zone
    this.upgrade.bootstrap(document.body, ['app'], { strictDi: true });
  }
}

// main.ts
import 'zone.js';   // UpgradeModule runs on NgZone: keep zone.js
import { platformBrowser } from '@angular/platform-browser';
import './legacy/app.module';   // the AngularJS code, as ES modules
import { AppModule } from './app/app.module';

platformBrowser().bootstrapModule(AppModule);` },
      { label: 'Angular v22: downgradeModule', lang: 'ts', src: `// main.ts: AngularJS boots; Angular starts on first use
import 'zone.js';   // downgradeModule(LazyModule) also runs Angular on NgZone
import angular from 'angular';
import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { downgradeComponent, downgradeModule } from '@angular/upgrade/static';
import { UserBadge } from './app/user-badge';

@NgModule({ imports: [BrowserModule] })
export class LazyModule {
  ngDoBootstrap() {}
}

// Pass the class: a custom bootstrap function gets the v21+ zoneless default
const ngLazy = downgradeModule(LazyModule);

angular.module('app')
  .directive('userBadge', downgradeComponent({ component: UserBadge }) as angular.IDirectiveFactory);

angular.bootstrap(document.body, ['app', ngLazy], { strictDi: true });` }
    ],

    commands: [
      { cmd: 'npm install @angular/upgrade', why: 'Adds <code>@angular/upgrade/static</code>, which holds <code>UpgradeModule</code>, <code>downgradeModule</code> and the component and service helpers. <b>Why:</b> it is a separate package; nothing in <code>@angular/core</code> knows about AngularJS.' }
    ],

    tips: [
      'Start with <code>UpgradeModule</code> unless profiling shows digests are the problem. <b>Why:</b> automatic sync means fewer "it did not update" bugs while the team is learning the hybrid; switch when the double digest actually hurts.',
      'Pick <code>downgradeModule</code> for big, change-heavy AngularJS apps, or when Angular is only on a few pages. <b>Why:</b> AngularJS stays out of the zone, so Angular events no longer digest the whole old app, and Angular does not start until it is needed. It is still in the main bundle, unless you pass a function that loads the module with <code>import()</code>.',
      'Keep <code>zone.js</code> in <code>main.ts</code> or the <code>polyfills</code> list for both setups, even though new v21+ apps are zoneless. <b>Why:</b> since v21 <code>UpgradeModule</code>, and <code>downgradeModule()</code> given an NgModule class, switch the app to NgZone change detection themselves, and NgZone throws at startup (NG0908) when zone.js is missing. A custom bootstrap function passed to <code>downgradeModule()</code> gets the zoneless default instead.',
      'Remove <code>ng-app</code> from <code>index.html</code>. <b>Why:</b> with it AngularJS boots itself before Angular, outside the zone, and then a second bootstrap on the same element fails.'
    ],

    gotcha: 'The documented hybrid bootstrap is NgModule-based: <code>UpgradeModule.bootstrap()</code> is called from <code>ngDoBootstrap()</code>, and <code>downgradeModule()</code> takes an NgModule class or a function returning a promise of an <code>NgModuleRef</code>. There is no documented <code>bootstrapApplication()</code> form. Your components and services can still be standalone; only the small bootstrap module stays an NgModule until AngularJS is removed.',

    quiz: [
      { q: 'With <code>UpgradeModule</code>, which boots first?', options: ['AngularJS, then Angular', 'Angular, then AngularJS from <code>ngDoBootstrap()</code>', 'Both at the same time', 'Whichever is listed first in <code>index.html</code>'], answer: 1, why: 'Angular boots the NgModule, and its <code>ngDoBootstrap()</code> calls <code>upgrade.bootstrap()</code>, so AngularJS starts inside Angular\'s zone.' },
      { q: 'An app uses <code>downgradeModule</code>. Angular code changes a value an AngularJS template shows. What happens?', options: ['It updates on the next zone turn', 'Angular throws', 'Nothing until something runs a digest, for example <code>$rootScope.$apply()</code>', 'The downgraded component re-renders the AngularJS view'], answer: 2, why: '<code>downgradeModule</code> does not run <code>$digest()</code> after Angular changes. You notify AngularJS yourself.' },
      { q: 'Why can a single AngularJS keystroke cost two digests under <code>UpgradeModule</code>?', options: ['<code>ng-model</code> digests, then the zone turn ends and the bridge digests again', 'AngularJS always digests twice', 'zone.js duplicates events', 'Angular re-renders AngularJS templates'], answer: 0, why: 'The event runs inside NgZone. <code>ng-model</code> calls <code>$apply</code>, and when the zone becomes stable <code>UpgradeModule</code> runs <code>$rootScope.$digest()</code> as well.' }
    ]
  });
})();
