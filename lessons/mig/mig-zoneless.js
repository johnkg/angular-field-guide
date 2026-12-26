(function () {
  /* The same UpgradeModule hybrid, with and without zone.js. `owner` colours the left edge of each row.
     s: 'check' = refreshed this step, 'dirty' = broken or stale, 'skip' = not checked, 'dim' = never ran. */
  const R = {
    mod: (o) => Object.assign({ k: 'mod', d: 0, label: '@NgModule AppModule (imports UpgradeModule)', owner: 'ng', badge: 'NgZone' }, o),
    shell: (o) => Object.assign({ k: 'shell', d: 1, label: '<app-shell>', owner: 'ajs', badge: 'AngularJS' }, o),
    list: (o) => Object.assign({ k: 'list', d: 2, label: '<order-list>  {{ $ctrl.orders.length }}', owner: 'ajs', badge: 'AngularJS' }, o),
    badge: (o) => Object.assign({ k: 'badge', d: 2, label: '<user-badge [user]="$ctrl.user">', owner: 'ng', badge: 'Angular' }, o),
    chart: (o) => Object.assign({ k: 'chart', d: 2, label: '<sales-chart>', owner: 'ng', badge: 'Angular' }, o)
  };
  const tree = (o) => [R.mod(o.mod), R.shell(o.shell), R.list(o.list), R.badge(o.badge), R.chart(o.chart)];
  const m = (zone, stale, tone) => [{ label: 'zone.js', value: zone }, { label: 'stale views', value: stale, tone }];

  const withZone = [
    { meters: m('loaded', 0, 'good'), nodes: tree({ mod: { s: 'check', note: 'UpgradeModule provides zone change detection' }, shell: {}, list: {}, badge: {}, chart: {} }) },
    { meters: m('loaded', 0, 'good'), nodes: tree({ mod: {}, shell: {}, list: {}, badge: {}, chart: {} }) },
    { meters: m('loaded', 0, 'good'), nodes: tree({ mod: { note: '(click) → zone turn ends' }, shell: { s: 'check' }, list: { s: 'check', badge: 'bridge $digest' }, badge: { s: 'check' }, chart: { s: 'check', badge: 'clicked' } }) },
    { meters: m('loaded', 0, 'warn'), nodes: tree({ mod: { note: 'jQuery callback, no $apply' }, shell: { s: 'check' }, list: { s: 'check', badge: 'works by luck' }, badge: { s: 'check' }, chart: { s: 'skip' } }) },
    { meters: m('loaded', 0, 'warn'), nodes: tree({ mod: { note: 'still a hybrid: every event pays twice' }, shell: { s: 'check' }, list: { s: 'check' }, badge: { s: 'check' }, chart: { s: 'check' } }) }
  ];

  const noZone = [
    { meters: m('removed', '–', 'bad'), nodes: [R.mod({ s: 'dirty', badge: 'NG0908', note: 'new NgZone() throws: "requires Zone.js"' })] },
    { meters: m('removed', 0, 'warn'), nodes: tree({ mod: { s: 'focus', badge: 'NoopNgZone', note: 'forced with provideZonelessChangeDetection(): undocumented' }, shell: { s: 'new' }, list: { s: 'new' }, badge: { s: 'new' }, chart: { s: 'new' } }) },
    { meters: m('removed', 0, 'good'), nodes: tree({ mod: { note: '(click) → scheduler tick → afterTick' }, shell: { s: 'check' }, list: { s: 'check', badge: 'bridge $digest' }, badge: { s: 'check' }, chart: { s: 'check', badge: 'clicked' } }) },
    { meters: m('removed', 1, 'bad'), nodes: tree({ mod: { note: 'jQuery callback, no $apply' }, shell: { s: 'dim' }, list: { s: 'dirty', badge: 'stale', note: 'nothing started a digest' }, badge: { s: 'dim' }, chart: { s: 'skip' } }) },
    { meters: m('removed', 0, 'good'), nodes: [
      { k: 'boot', d: 0, label: 'bootstrapApplication(App, appConfig)', owner: 'ng', badge: 'zoneless', s: 'focus', note: 'AngularJS is gone: the documented path' },
      { k: 'orders', d: 1, label: '<app-orders>  {{ orders().length }}', owner: 'ng', badge: 'Angular', s: 'check', note: 'signal changed: refreshed' },
      R.badge({ d: 1, label: '<user-badge [user]="user()">', s: 'skip', badge: 'Angular, not dirty' }),
      R.chart({ d: 1, s: 'skip', badge: 'Angular, not dirty' })
    ] }
  ];

  AFG.lesson({
    id: 'mig-zoneless',
    lead: 'An ngUpgrade hybrid keeps zone.js until AngularJS is gone. Since v21, <code>UpgradeModule</code> and <code>downgradeModule(SomeNgModule)</code> install zone change detection themselves, so removing zone.js makes the bootstrap throw NG0908. There is an undocumented <code>NoopNgZone</code> path in <code>UpgradeModule</code>, but the realistic path is: stay on zone, make the code zoneless-ready, remove AngularJS, then go zoneless.',
    why: 'zone.js is what makes the hybrid feel automatic: any async callback, in either framework, ends a zone turn that runs an Angular tick and an AngularJS digest. Take it away and every AngularJS callback that "worked without <code>$apply</code>" goes stale, with no error. Knowing this keeps you from planning zoneless as an early migration step, and tells you what to fix while you wait.',

    visual: {
      captions: [
        'Boot. With zone.js the hybrid starts. Without it, the NgZone that <code>UpgradeModule</code> provides is created and throws NG0908 before anything renders.',
        'Forcing it: <code>provideZonelessChangeDetection()</code> in <code>AppModule</code> overrides the module\'s NgZone with <code>NoopNgZone</code>, and <code>UpgradeModule</code> then digests after each Angular tick. Undocumented, so test it yourself.',
        'An Angular click works in both: the zoneless scheduler runs a tick, and the bridge digests AngularJS after it.',
        'A jQuery callback without <code>$apply</code>: with zone.js the turn ends and the bridge digests, by luck. Without it nothing starts a digest and the AngularJS list stays stale.',
        'The realistic end: once AngularJS is gone, <code>bootstrapApplication()</code> plus zoneless checks only the views a signal or input marked dirty.'
      ],
      lanes: [
        { label: 'Hybrid with zone.js', type: 'tree', steps: withZone },
        { label: 'Hybrid, zone.js removed', type: 'tree', steps: noZone }
      ]
    },

    code: [
      { label: 'AngularJS 1.x: fix now', lang: 'ts', src: `// Code that only works because zone.js digests for you.
// Fix these while still on zone; they keep working, and they
// stop being bugs the day zone.js goes.

// ✗ setTimeout(() => { this.saved = true; }, 1000);
this.$timeout(() => { this.saved = true; }, 1000);      // $timeout digests

// ✗ fetch(url).then((r) => r.json()).then((d) => { this.rows = d; });
this.$http.get<Row[]>(url).then((res) => { this.rows = res.data; });   // $http digests

// ✗ $('#date').datepicker({ onSelect: (v) => { this.date = v; } });
$('#date').datepicker({
  onSelect: (v: string) => this.$scope.$apply(() => { this.date = v; })
});` },
      { label: 'Angular v22: hybrid (keep zone)', lang: 'ts', src: `// main.ts: the hybrid keeps zone.js
import 'zone.js';
import { platformBrowser } from '@angular/platform-browser';
import { AppModule } from './app/app.module';

platformBrowser().bootstrapModule(AppModule);

// app.module.ts: UpgradeModule installs zone change detection (v21+)
import { DoBootstrap, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { UpgradeModule } from '@angular/upgrade/static';

@NgModule({ imports: [BrowserModule, UpgradeModule] })
export class AppModule implements DoBootstrap {
  constructor(private upgrade: UpgradeModule) {}
  ngDoBootstrap() {
    this.upgrade.bootstrap(document.body, ['app'], { strictDi: true });
  }
}

// Meanwhile, write Angular code as if zoneless:
// signals or inputs in templates, no plain fields set in callbacks.` },
      { label: 'Angular v22: after AngularJS', lang: 'ts', src: `// main.ts: no UpgradeModule, no NgModule bootstrap, no zone.js
import { bootstrapApplication } from '@angular/platform-browser';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { App } from './app/app';
import { routes } from './app/app.routes';

bootstrapApplication(App, {
  providers: [
    provideZonelessChangeDetection(),   // the v21+ default; explicit for readers
    provideRouter(routes)
  ]
});` }
    ],

    commands: [
      { cmd: 'npm uninstall zone.js', why: 'Only after AngularJS and <code>@angular/upgrade</code> are gone, and <code>zone.js</code> is out of the build and test <code>polyfills</code>. <b>Why:</b> in a hybrid this makes the bootstrap throw NG0908; afterwards, uninstalling turns any forgotten import into a build error instead of a silent 13 kB.' }
    ],

    tips: [
      'Do not plan "go zoneless" as a hybrid milestone. <b>Why:</b> the documented hybrid setups run on NgZone, and the bridge between the two frameworks is driven by zone turns; zoneless is the step after removing AngularJS.',
      'While the hybrid lives, replace <code>setTimeout</code>, native promises and third-party callbacks in AngularJS code with <code>$timeout</code>, <code>$q</code>/<code>$http</code> or an explicit <code>$apply</code>. <b>Why:</b> under zone.js these work by luck; each one becomes a stale view once zone.js is removed.',
      'Write new Angular code zoneless-ready now: signals, inputs, <code>output()</code>, <code>async</code> pipe. <b>Why:</b> v22 components are OnPush by default, so a plain field set in a callback is already stale today; code that renders correctly now needs no change when the zone goes.',
      '<code>downgradeModule()</code> given a bootstrap function (not an NgModule class) boots with Angular\'s default, which is zoneless since v21. <b>Why:</b> it does not add zone change detection itself; that is fine only if the Angular side is zoneless-ready, because no zone turn will tick it: only signals, events and AngularJS digests will.',
      'After going zoneless, still seeing zone.js in the bundle? <b>Why:</b> <code>provideZonelessChangeDetection()</code> warns NG0914 in dev mode when zone.js is loaded; remove it from <code>polyfills</code> in <code>angular.json</code> for both build and test.'
    ],

    gotcha: 'The <code>NoopNgZone</code> path is real but private. In v22 source, <code>UpgradeModule</code> checks whether its NgZone is a <code>NoopNgZone</code> and, if so, digests AngularJS after each <code>ApplicationRef</code> tick instead of on <code>onMicrotaskEmpty</code>. You only reach it by overriding the NgZone that <code>UpgradeModule</code> provides (for example <code>providers: [provideZonelessChangeDetection()]</code> on <code>AppModule</code>). No guide documents it, and every AngularJS callback without <code>$apply</code> goes stale. Treat it as an experiment, not a migration step.',

    quiz: [
      { q: 'A v22 <code>UpgradeModule</code> hybrid removes <code>zone.js</code> from <code>polyfills</code> and changes nothing else. What happens?', options: ['It runs zoneless automatically', 'Bootstrap throws NG0908, because <code>UpgradeModule</code> provides an NgZone that needs zone.js', 'Only AngularJS stops updating', 'Angular falls back to <code>$digest</code>'], answer: 1, why: 'Since v21 <code>UpgradeModule</code> installs zone change detection itself, and the NgZone constructor throws NG0908 ("requires Zone.js") when <code>Zone</code> is undefined.' },
      { q: 'In a hybrid with zone.js, a jQuery callback without <code>$apply</code> updates an AngularJS view. Why?', options: ['jQuery calls <code>$apply</code>', 'AngularJS polls for changes', 'Angular renders AngularJS templates', 'zone.js patched the callback, its zone turn ended, and the bridge ran <code>$digest()</code>'], answer: 3, why: 'AngularJS runs inside NgZone in an <code>UpgradeModule</code> app, so any async callback ends a zone turn and triggers the bridge digest. Without zone.js that safety net is gone.' },
      { q: 'What is the realistic order for a hybrid that wants to be zoneless?', options: ['Remove zone.js first, then AngularJS', 'Go zoneless inside the hybrid with <code>NoopNgZone</code>', 'Keep zone.js, make code zoneless-ready, remove AngularJS and <code>@angular/upgrade</code>, then switch to zoneless', 'Zoneless is not possible for migrated apps'], answer: 2, why: 'The hybrid relies on zone turns to sync both frameworks. Once AngularJS is gone, <code>bootstrapApplication()</code> with zoneless change detection is the documented setup.' }
    ]
  });
})();
