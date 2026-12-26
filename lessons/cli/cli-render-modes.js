(function () {
  /* Three routes of one app on a shared request-time axis (ms, illustrative). Bars appear once the cursor reaches their start. */
  const PRE = [
    { k: 'h', label: 'HTML from CDN', start: 0, end: 90, kind: 'net', note: 'built earlier' },
    { k: 'p', label: 'paint', start: 90, end: 130, kind: 'render', note: 'content' },
    { k: 'j', label: 'main.js', start: 130, end: 520, kind: 'js' },
    { k: 'y', label: 'hydrate', start: 520, end: 580, kind: 'hydrate' }
  ];
  const SSR = [
    { k: 'r', label: 'request', start: 0, end: 60, kind: 'net' },
    { k: 's', label: 'server render', start: 60, end: 380, kind: 'idle', note: 'data + HTML' },
    { k: 'h', label: 'HTML', start: 380, end: 440, kind: 'net' },
    { k: 'p', label: 'paint', start: 440, end: 480, kind: 'render', note: 'content' },
    { k: 'j', label: 'main.js', start: 480, end: 860, kind: 'js' },
    { k: 'y', label: 'hydrate', start: 860, end: 920, kind: 'hydrate' }
  ];
  const CSR = [
    { k: 'h', label: 'index.html', start: 0, end: 60, kind: 'net', note: 'empty shell' },
    { k: 'j', label: 'main.js', start: 60, end: 450, kind: 'js' },
    { k: 'd', label: 'GET /api', start: 450, end: 750, kind: 'net' },
    { k: 'p', label: 'render', start: 750, end: 820, kind: 'render', note: 'content' }
  ];
  const CURSORS = [0, 130, 480, 820, 940];
  const lane = (bars, seen, cost, costTone) => CURSORS.map((c, n) => {
    const s = { cursor: c, bars: bars.filter((b) => b.start < c || (n === 0 && b.start === 0)) };
    if (n === 0) Object.assign(s, { total: 1000, unit: 'ms' });
    const shown = seen <= c;
    s.meters = [{ label: 'content at', value: shown ? seen + ' ms' : '…', tone: shown ? (seen < 300 ? 'good' : seen < 600 ? 'warn' : 'bad') : 'warn' },
      { label: 'server work / request', value: cost, tone: costTone }];
    return s;
  });

  AFG.lesson({
    id: 'cli-render-modes',
    lead: 'With server routes each URL picks how it renders: <code>RenderMode.Prerender</code> builds the HTML once at <b>build time</b>, <code>RenderMode.Server</code> renders it on <b>every request</b>, and <code>RenderMode.Client</code> leaves it to the <b>browser</b>. One <code>app.routes.server.ts</code> file lists the choice per path.',
    why: 'Using one mode for the whole app always costs something. All-SSR pays server CPU on every visit, even for an "About" page that never changes. All-CSR shows search engines and slow phones an empty page until the JavaScript and the API call finish. All-prerender can\'t show a logged-in user\'s own data. Choosing per route keeps static pages static and puts server cost only where the content is personal.',

    visual: {
      captions: [
        'One app, three routes, three render modes; the clock starts when the user asks for the page (all timings are illustrative).',
        '<code>/about</code> was prerendered at build time, so the CDN answers with finished HTML and the content shows almost at once.',
        '<code>/account</code> renders on the server for each request, so content appears once the server has fetched the data and built the HTML.',
        '<code>/dashboard</code> renders in the browser: empty shell, then JavaScript, then the API call, and only then content.',
        'Server and prerendered pages hydrate when <code>main.js</code> arrives, and only the server route costs server CPU on every single request.'
      ],
      lanes: [
        { label: '/about · Prerender', type: 'timeline', steps: lane(PRE, 130, '0 (static file)', 'good') },
        { label: '/account · Server', type: 'timeline', steps: lane(SSR, 480, '≈320 ms', 'warn') },
        { label: '/dashboard · Client', type: 'timeline', steps: lane(CSR, 820, '0 (static file)', 'good') }
      ]
    },

    code: [
      { label: 'app.routes.server.ts', lang: 'ts', src: `import { inject } from '@angular/core';
import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';
import { ProductApi } from './product-api';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'about', renderMode: RenderMode.Prerender },
  {
    path: 'products/:id',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Server,        // ids added after the build are rendered on request
    async getPrerenderParams() {
      const api = inject(ProductApi);          // inject before any await
      const ids = await api.topProductIds();   // e.g. ['1', '2', '3']
      return ids.map((id) => ({ id }));        // -> /products/1, /products/2, /products/3
    },
  },
  { path: 'account', renderMode: RenderMode.Server, headers: { 'Cache-Control': 'private, no-store' } },
  { path: 'dashboard', renderMode: RenderMode.Client },  // charts need window; no SEO value
  { path: '**', renderMode: RenderMode.Server },         // anything not listed above
];` },
      { label: 'app.config.server.ts', lang: 'ts', src: `import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes))],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);` },
      { label: 'angular.json (build options)', lang: 'json', src: `"build": {
  "builder": "@angular/build:application",
  "options": {
    "browser": "src/main.ts",
    "server": "src/main.server.ts",
    "outputMode": "server",          // "static" = prerender only, no server to deploy
    "ssr": { "entry": "src/server.ts" }
  }
}` },
      { label: 'Build output (sample)', lang: 'sh', src: `$ ng build
Browser bundles
Initial chunk files   | Names   |  Raw size | Estimated transfer size
main-HASH.js          | main    | 212.40 kB |                58.10 kB
...
Server bundles
Initial chunk files   | Names        |  Raw size
server.mjs            | server       |   1.20 MB
...
Prerendered 5 static routes.
Application bundle generation complete. [6.400 seconds] - 2026-12-26T09:00:00.000Z
Output location: C:/src/shop/dist/shop

dist/shop/
  browser/                 # static files, served as-is (CDN)
    about/index.html       # prerendered at build time
    products/1/index.html
    main-HASH.js ...
  server/
    server.mjs             # node dist/shop/server/server.mjs  (Server + fallback routes)` }
    ],

    commands: [
      { cmd: 'ng new shop --ssr', why: 'Creates the app with <code>server.ts</code>, <code>app.config.server.ts</code> and <code>app.routes.server.ts</code> already wired, which is easier than adding SSR to a grown app.' },
      { cmd: 'ng add @angular/ssr', why: 'Adds the same files to an existing app. By default every route is prerendered; switch the routes that show per-user data to <code>RenderMode.Server</code>.' },
      { cmd: 'ng build', why: 'Prerenders every <code>Prerender</code> route (and each <code>getPrerenderParams</code> result) at build time. A page that throws during prerender fails the build, so you find it before users do.' },
      { cmd: 'ng build --output-mode static', why: 'No server bundle at all: only prerendered and client routes. Deploys to any static host or CDN. A route still set to <code>RenderMode.Server</code> fails the build with an error, so switch those first.' },
      { cmd: 'node dist/shop/server/server.mjs', why: 'Runs the built Node server locally (the generated <code>serve:ssr:shop</code> npm script does this). Test it before deploying; <code>ng serve</code> renders differently from production.' },
      { cmd: 'ng serve', why: 'The dev server also renders on the server and applies server routes, so browser-only code (<code>window</code>, <code>localStorage</code>) fails during development, not first in production.' }
    ],

    tips: [
      'Prerender everything that is the same for every visitor: home, docs, product pages. <b>Why:</b> a static file served from a CDN costs no server CPU and is the fastest first paint you can get, and crawlers see full HTML.',
      'Use <code>RenderMode.Server</code> only for per-user or always-fresh pages, and set <code>Cache-Control</code> through <code>headers</code>. <b>Why:</b> without it a CDN may cache one user\'s account page and serve it to the next visitor.',
      'Choose <code>RenderMode.Client</code> for pages behind login that rely on browser APIs, such as chart dashboards. <b>Why:</b> they have no SEO value, so rendering them on the server spends CPU on every request for HTML no crawler reads, and the chart code would need guarding against the missing <code>window</code>.',
      'Run browser-only code in <code>afterNextRender</code>, not in the constructor. <b>Why:</b> constructors run on the server too, and a <code>window</code> access there crashes the render for that route (or the whole prerender build).'
    ],

    gotcha: 'Calling <code>inject()</code> <b>after</b> an <code>await</code> inside <code>getPrerenderParams</code> throws, because the injection context is gone once the function resumes. Get every service first (<code>const api = inject(ProductApi);</code>), then await. A second trap: a parameterised <code>Prerender</code> route needs <code>getPrerenderParams</code>; without it the build fails with an error that <code>\'getPrerenderParams\' is missing</code>.',

    quiz: [
      { q: 'A page shows the logged-in user\'s orders. Which render mode fits?', options: ['RenderMode.Prerender', 'RenderMode.Server', 'Either; they produce the same HTML', 'PrerenderFallback.None'], answer: 1, why: 'Prerendered HTML is built once at build time for everyone, so it can\'t hold one user\'s data. Server rendering builds the HTML per request.' },
      { q: 'When does getPrerenderParams run?', options: ['On every request', 'In the browser after hydration', 'Only when ng serve starts', 'At build time, to list the parameter values to prerender'], answer: 3, why: 'It belongs to RenderMode.Prerender and runs during ng build. Each returned object becomes one prerendered URL.' },
      { q: 'A Prerender route with getPrerenderParams gets a request for an id that wasn\'t prerendered. With no fallback set, what happens?', options: ['It is rendered on the server (PrerenderFallback.Server is the default)', 'The server returns 404', 'The build fails', 'The browser shows a blank page forever'], answer: 0, why: 'The default fallback is PrerenderFallback.Server. Use Client to hand it to the browser, or None to not handle it at all.' }
    ]
  });
})();
