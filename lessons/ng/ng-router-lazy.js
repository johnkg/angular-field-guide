(function () {
  /* Sample sizes and timings, for illustration only. User opens /reports at 1200 ms, comes back to it at 1700 ms. */
  const E1 = [{ k: 'm', label: 'main.js', start: 0, end: 700, kind: 'js', note: '520 kB' }, { k: 'r', label: 'show /', start: 700, end: 800, kind: 'render' }];
  const L1 = [{ k: 'm', label: 'main.js', start: 0, end: 300, kind: 'js', note: '210 kB' }, { k: 'r', label: 'show /', start: 300, end: 400, kind: 'render' }];
  const E3 = E1.concat([{ k: 'n', label: 'show /reports', start: 1200, end: 1260, kind: 'render' }]);
  const L3 = L1.concat([{ k: 'c', label: 'reports.js', start: 1200, end: 1450, kind: 'net', note: '140 kB' }, { k: 'n', label: 'show /reports', start: 1450, end: 1510, kind: 'render' }]);
  const M = (first, chunks, tone) => [{ label: 'JS before first page', value: first, tone }, { label: 'chunk downloads', value: chunks }];

  AFG.lesson({
    id: 'ng-router-lazy',
    lead: 'A route with <code>loadComponent</code> or <code>loadChildren</code> points at a dynamic <code>import()</code>. The build puts that code in its own chunk, and the browser downloads it only when someone opens the route.',
    why: 'If every page is imported up front, users download the admin screens, reports and settings before they can see the home page, and the app gets slower to start with every feature you add. Lazy routes keep the first download small; the price is a short wait the first time each route opens.',

    visual: {
      captions: [
        'Sample timings. Eager routes put every page in <code>main.js</code>; with lazy routes, <code>main.js</code> holds only the shell and the home page.',
        'The home page shows up much sooner with lazy routes, because there is less JavaScript to download and parse first.',
        'The user opens <code>/reports</code>. Eager shows it at once; lazy downloads <code>reports.js</code> first, once.',
        'They come back to <code>/reports</code> later. The chunk is already loaded, so both lanes show it straight away.'
      ],
      lanes: [
        { label: 'Eager (component:)', type: 'timeline', steps: [
          { total: 2000, cursor: 0, meters: M('520 kB', 0), bars: E1 },
          { cursor: 800, meters: M('520 kB', 0, 'bad') },
          { cursor: 1260, bars: E3 },
          { cursor: 1760, bars: E3.concat([{ k: 'a', label: 'show again', start: 1700, end: 1760, kind: 'render' }]) }
        ] },
        { label: 'Lazy (loadComponent)', type: 'timeline', steps: [
          { total: 2000, cursor: 0, meters: M('210 kB', 0), bars: L1 },
          { cursor: 400, meters: M('210 kB', 0, 'good') },
          { cursor: 1510, meters: M('210 kB', 1, 'good'), bars: L3 },
          { cursor: 1760, bars: L3.concat([{ k: 'a', label: 'show again', start: 1700, end: 1760, kind: 'render' }]) }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// ngRoute: the template is fetched on demand, but ReportsCtrl is
// already in the bundle. Lazy-loading code needs a third-party
// library such as ocLazyLoad, or ui-router's lazyLoad.
angular.module('app', ['ngRoute']).config(['$routeProvider', function ($routeProvider) {
  $routeProvider
    .when('/', { templateUrl: 'home.html', controller: 'HomeCtrl' })
    .when('/reports', { templateUrl: 'reports.html', controller: 'ReportsCtrl' })
    .otherwise('/');
}]);` },
      { label: 'Angular v22', lang: 'ts', src: `// app.routes.ts
export const routes: Routes = [
  { path: '', component: Home },                                       // eager: in main.js
  { path: 'reports', loadComponent: () => import('./reports/reports') }, // default export
  { path: 'users/:id', loadComponent: () => import('./user/user').then(m => m.UserPage) },
  { path: 'admin', loadChildren: () => import('./admin/admin.routes') }, // a whole feature
  { path: '**', redirectTo: '' }
];

// reports/reports.ts
@Component({ selector: 'app-reports', templateUrl: './reports.html' })
export default class Reports {}` },
      { label: 'Config & outlet', lang: 'ts', src: `// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes,
      withComponentInputBinding(),           // :id → id = input()
      withPreloading(PreloadAllModules))     // fetch lazy chunks after first navigation
  ]
};

// app.ts
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: \`
    <nav><a routerLink="/reports" routerLinkActive="active">Reports</a></nav>
    <router-outlet />
  \`
})
export class App {}` }
    ],

    tips: [
      'Export the routed component as <code>default</code> and the loader becomes <code>() => import(\'./reports/reports\')</code>. <b>Why:</b> less code per route, and renaming the class cannot break the route.',
      'Add <code>withPreloading(PreloadAllModules)</code> once the app has a few lazy routes. <b>Why:</b> the first page stays small, and the other chunks download quietly afterwards, so later clicks do not wait.',
      'Use <code>withComponentInputBinding()</code> to receive route params as inputs (<code>id = input()</code>). <b>Why:</b> the component no longer has to inject <code>ActivatedRoute</code> and subscribe to its params.',
      'Check the "Lazy chunk files" section of the <code>ng build</code> output. <b>Why:</b> if a route you meant to be lazy is missing there, or its chunk is suspiciously tiny, its code is in the initial bundle and every user pays for it.'
    ],

    gotcha: 'One ordinary <code>import Reports from \'./reports/reports\'</code> in an eager file, or importing just a constant or a helper from it, pulls the whole component into the initial bundle. The lazy chunk disappears or shrinks to almost nothing. <b>Why:</b> the bundler follows static imports, so code reachable from the start can never be split off. Type-only imports are erased and are safe.',

    quiz: [
      { q: 'Without preloading, when does the browser download reports.js?', options: ['During ng build', 'When the app starts', 'The first time the user navigates to /reports', 'Every time the user navigates to /reports'], answer: 2, why: 'The router calls the loader on the first navigation to that route. After that the chunk is loaded and is not downloaded again.' },
      { q: 'reports.ts has export default class Reports. Which route works?', options: ['{ path: \'reports\', component: import(\'./reports/reports\') }', '{ path: \'reports\', loadComponent: () => import(\'./reports/reports\') }', '{ path: \'reports\', loadChildren: Reports }', '{ path: \'reports\', templateUrl: \'reports.html\' }'], answer: 1, why: 'loadComponent takes a function returning the import() promise. With a default export, no .then(m => m.Reports) is needed.' },
      { q: 'The code of a lazy route is no longer under "Lazy chunk files". What is the most likely cause?', options: ['The route path has a typo', 'The component uses signals', 'Preloading is turned on', 'An eager file imports the component directly'], answer: 3, why: 'A static import makes the component part of the initial bundle, so there is nothing left to split off. Preloading changes when chunks download, not whether they exist.' }
    ]
  });
})();
