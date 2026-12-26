(function () {
  /* One URL, two routers. Each lane renders the same five boxes; values show the URL and what each outlet displays. */
  const H = 330;
  const nodes = (url, o) => {
    o = o || {};
    return [
      { k: 'url', x: 300, y: 40, w: 240, label: 'URL', val: url, shape: 'pill', s: o.url || 'hot' },
      { k: 'ajs', x: 140, y: 155, w: 210, label: '$location + ngRoute', s: o.ajs || '', val: o.ajsVal || '' },
      { k: 'ng', x: 460, y: 155, w: 210, label: 'Angular Router', s: o.ng || '', val: o.ngVal || '' },
      { k: 'view', x: 140, y: 275, w: 210, label: '<div ng-view>', lang: 'html', val: o.view || '(empty)', s: o.viewS || '' },
      { k: 'out', x: 460, y: 275, w: 210, label: '<router-outlet>', lang: 'html', val: o.out || '(empty)', s: o.outS || '' }
    ];
  };
  const M = (page, ok, extra) => [{ label: 'on screen', value: page, tone: ok ? 'good' : 'bad' }].concat(extra || []);

  const naive = [
    { h: H, meters: M('Users', true), nodes: nodes('/users', { view: 'UsersPage', viewS: 'ok' }),
      edges: [{ from: 'url', to: 'ajs' }, { from: 'url', to: 'ng', s: 'dim' }, { from: 'ajs', to: 'view' }] },
    { meters: M('Users', false, [{ label: 'redirects', value: 1, tone: 'bad' }]),
      nodes: nodes('/reports → /users', { url: 'bad', ajs: 'bad', ajsVal: "otherwise: redirectTo '/users'", ng: 'dim', ngVal: 'never told', view: 'UsersPage' }),
      edges: [{ from: 'url', to: 'ajs', s: 'pulse' }, { from: 'ajs', to: 'url', s: 'bad', label: 'redirect' }, { from: 'url', to: 'ng', s: 'dim' }, { from: 'ajs', to: 'view' }] },
    { meters: M('Users', false, [{ label: 'redirects', value: 1, tone: 'bad' }]),
      nodes: nodes('/users', { url: '', ng: 'bad', ngVal: 'NG04002: no route', view: 'UsersPage' }),
      edges: [{ from: 'ng', to: 'url', s: 'bad', label: 'routerLink /users/7' }, { from: 'url', to: 'ajs' }, { from: 'ajs', to: 'view' }] },
    { meters: M('Users', false, [{ label: 'redirects', value: 2, tone: 'bad' }]),
      nodes: nodes('/reports → /users', { url: 'bad', ajs: 'bad', ajsVal: 'redirects again', ng: 'dim', view: 'UsersPage' }),
      edges: [{ from: 'url', to: 'ajs', s: 'pulse', label: 'bookmark' }, { from: 'ajs', to: 'url', s: 'bad', label: 'redirect' }, { from: 'url', to: 'ng', s: 'dim' }, { from: 'ajs', to: 'view' }] }
  ];

  const synced = [
    { h: H, meters: M('Users', true), nodes: nodes('/users', { view: 'UsersPage', viewS: 'ok', ngVal: "'**' → empty" }),
      edges: [{ from: 'url', to: 'ajs' }, { from: 'url', to: 'ng' }, { from: 'ajs', to: 'view' }, { from: 'ng', to: 'out', s: 'dim' }] },
    { meters: M('Reports', true),
      nodes: nodes('/reports', { ajs: 'hot', ajsVal: "otherwise: template ''", ng: 'ok', ngVal: 'navigateByUrl', out: 'ReportsPage', outS: 'ok' }),
      edges: [{ from: 'url', to: 'ajs', s: 'pulse' }, { from: 'ajs', to: 'ng', s: 'pulse', label: 'setUpLocationSync' }, { from: 'ng', to: 'out', s: 'pulse' }, { from: 'ajs', to: 'view', s: 'dim' }] },
    { meters: M('User 7', true),
      nodes: nodes('/users/7', { ajs: 'ok', ajsVal: 'sees it on next $digest', ng: 'hot', ngVal: "'**' → empty", view: 'UserDetail', viewS: 'ok' }),
      edges: [{ from: 'ng', to: 'url', s: 'pulse', label: 'routerLink /users/7' }, { from: 'url', to: 'ajs', s: 'pulse' }, { from: 'ajs', to: 'view', s: 'pulse' }, { from: 'ng', to: 'out', s: 'dim' }] },
    { meters: M('Reports', true),
      nodes: nodes('/reports', { ajs: 'ok', ajsVal: "otherwise: template ''", ng: 'ok', ngVal: 'Reports', out: 'ReportsPage', outS: 'ok' }),
      edges: [{ from: 'url', to: 'ajs', s: 'pulse', label: 'bookmark' }, { from: 'ajs', to: 'ng', s: 'pulse' }, { from: 'ng', to: 'out', s: 'pulse' }, { from: 'ajs', to: 'view', s: 'dim' }] }
  ];

  AFG.lesson({
    id: 'mig-routing',
    lead: 'In a hybrid app the AngularJS router and the Angular Router both read the same browser URL. Each URL must belong to exactly one of them, the other must show nothing, and <code>setUpLocationSync()</code> tells the Angular Router about URL changes AngularJS makes.',
    why: 'Without these rules the two routers fight over the URL. A link from an old page to a new one goes nowhere, AngularJS\'s <code>otherwise</code> redirect bounces users and bookmarks back, and the Angular Router throws "Cannot match any routes" for every AngularJS URL.',

    visual: {
      captions: [
        'One URL, two routers. <code>/users</code> is still an AngularJS page. In the synced lane, the Angular Router has a <code>\'**\'</code> route to an empty component, so it has an answer for URLs it does not own.',
        'An AngularJS link to <code>/reports</code>, a page that is now Angular. <code>$location</code> changes the URL with <code>pushState</code>, which fires no event. Unsynced, the Angular Router never hears about it and ngRoute\'s <code>otherwise</code> redirects back. Synced, <code>setUpLocationSync</code> makes the Angular Router navigate, and ngRoute shows an empty template.',
        'An Angular <code>routerLink</code> to <code>/users/7</code>, still an AngularJS page. Without a <code>\'**\'</code> route the Angular Router fails (NG04002) and the URL never changes. With it, the URL changes and AngularJS picks it up on its next digest.',
        'A user opens a bookmark to <code>/reports</code>. Unsynced, ngRoute redirects it to <code>/users</code>, so links to new pages never land. Synced, <code>ng-view</code> stays empty and the Angular Router, started with <code>initialNavigation()</code>, shows the page.'
      ],
      lanes: [
        { label: 'Unsynced, otherwise → redirect', type: 'flow', steps: naive },
        { label: 'setUpLocationSync + empty fallbacks', type: 'flow', steps: synced }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `angular.module('app', ['ngRoute'])
  .config(['$routeProvider', '$locationProvider', ($routeProvider, $locationProvider) => {
    $locationProvider.html5Mode(true);

    $routeProvider
      .when('/users', { template: '<users-page></users-page>' })
      .when('/users/:id', { template: '<user-detail></user-detail>' })
      // ✗ redirectTo fights the Angular Router for every Angular URL
      // .otherwise({ redirectTo: '/users' })
      // ✓ URLs AngularJS does not own render nothing in ng-view
      .otherwise({ template: '' });
  }]);

// index.html
// <div ng-view></div>
// <app-root></app-root>   <!-- downgraded Angular component with <router-outlet> -->` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { Router, RouterOutlet, Routes, provideRouter } from '@angular/router';
import { setUpLocationSync } from '@angular/router/upgrade';
import { UpgradeModule } from '@angular/upgrade/static';

@Component({ selector: 'app-empty', template: '' })
export class EmptyRoute {}

const routes: Routes = [
  { path: 'reports', loadComponent: () => import('./reports/reports-page') },
  { path: '**', component: EmptyRoute }   // AngularJS owns everything else
];

@Component({ selector: 'app-root', imports: [RouterOutlet], template: '<router-outlet />' })
export class AppRoot {}   // downgraded with downgradeComponent, placed in index.html

@NgModule({
  imports: [BrowserModule, UpgradeModule],
  providers: [provideRouter(routes)]
})
export class AppModule {
  constructor(private upgrade: UpgradeModule, private router: Router) {}

  ngDoBootstrap() {
    this.upgrade.bootstrap(document.body, ['app'], { strictDi: true });
    setUpLocationSync(this.upgrade);   // must run after upgrade.bootstrap()
    this.router.initialNavigation();   // no bootstrapped root component, so start the router yourself
  }
}` }
    ],

    tips: [
      'Call <code>setUpLocationSync(this.upgrade)</code> right after <code>upgrade.bootstrap()</code>, and pass <code>\'hash\'</code> as the second argument if the old app uses <code>#/</code> URLs (<code>hashPrefix(\'\')</code>). <b>Why:</b> it needs the running AngularJS app to listen to, and with the wrong URL type the Angular Router receives paths that match none of its routes; <code>\'hash\'</code> only drops the <code>#</code>, so <code>#!/users</code> arrives as <code>/!/users</code>.',
      'Call <code>router.initialNavigation()</code> after <code>setUpLocationSync()</code>. <b>Why:</b> the Router starts its first navigation when a root component is bootstrapped, and a hybrid <code>ngDoBootstrap()</code> bootstraps none, so a bookmarked Angular URL would show nothing.',
      'Give each router an empty fallback: <code>otherwise({ template: \'\' })</code> in ngRoute (or an empty state in ui-router) and <code>{ path: \'**\', component: EmptyRoute }</code> in Angular. <b>Why:</b> a redirect or an error in one router undoes or blocks every navigation the other one owns.',
      'Move a whole URL subtree at a time (<code>/reports/**</code>), not single pages inside it. <b>Why:</b> child pages, guards and resolvers of one area live in one router, so you never split one feature\'s navigation across two routers.',
      'From v8, <code>LocationUpgradeModule.config()</code> from <code>@angular/common/upgrade</code> plus <code>.factory(\'$location\', downgradeInjectable($locationShim))</code> replaces AngularJS\'s <code>$location</code> with one backed by Angular. <b>Why:</b> one location service owns the URL and history, so navigations from either side go through the same code.'
    ],

    gotcha: '<code>setUpLocationSync</code> takes the <code>UpgradeModule</code> instance, so it only works with the <code>UpgradeModule</code> bootstrap. With <code>downgradeModule</code> there is no such instance, so you sync the routers yourself. <code>$locationShim</code> does not help there, because it needs <code>UpgradeModule</code> too.',

    quiz: [
      { q: 'An AngularJS link changes the URL to an Angular route, but the Angular page never appears. What is missing?', options: ['A <code>\'**\'</code> route in Angular', '<code>setUpLocationSync()</code>, so the Angular Router hears about URL changes AngularJS makes', '<code>html5Mode(false)</code>', 'zone.js'], answer: 1, why: '<code>pushState</code> fires no event, so the Angular Router does not know the URL changed unless something tells it. <code>setUpLocationSync()</code> forwards AngularJS location changes to it.' },
      { q: 'Which ngRoute fallback is safe in a hybrid app?', options: ['<code>otherwise({ template: \'\' })</code>', '<code>otherwise({ redirectTo: \'/\' })</code>', 'No <code>otherwise</code> and a 404 page', '<code>otherwise({ templateUrl: \'404.html\' })</code>'], answer: 0, why: 'URLs owned by Angular must leave <code>ng-view</code> empty. A redirect or a 404 page competes with the Angular page for the same URL.' },
      { q: 'Why does the Angular Router need <code>{ path: \'**\', component: EmptyRoute }</code>?', options: ['To lazy-load AngularJS', 'To make <code>setUpLocationSync</code> work with hash URLs', 'It is required by <code>UpgradeModule</code>', 'Without it, navigating to an AngularJS-owned URL fails with "Cannot match any routes"'], answer: 3, why: 'The Angular Router treats an unmatched URL as an error and cancels the navigation. The empty route lets it accept the URL and render nothing.' }
    ]
  });
})();
