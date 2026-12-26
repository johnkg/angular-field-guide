(function () {
  /* Sample timings. A product page rendered on the server. The user clicks "Add to cart" at 500 ms,
     before main.js has downloaded and hydration has attached the listeners (done at 1050 ms). */
  const html = { k: 'h', label: 'GET / (server HTML)', start: 0, end: 200, kind: 'net' };
  const paint = { k: 'p', label: 'paint server HTML', start: 200, end: 260, kind: 'render' };
  const js = { k: 'j', label: 'main.js', start: 260, end: 900, kind: 'js' };
  const hyd = { k: 'y', label: 'hydrate', start: 900, end: 1050, kind: 'hydrate', note: 'reuse DOM' };
  const BASE = [html, paint, js];
  const lost = { k: 'c', label: 'click: no listener', start: 500, end: 530, kind: 'bad', note: 'lost' };
  const queued = { k: 'c', label: 'click queued', start: 500, end: 1050, kind: 'idle', note: 'jsaction' };
  const again = { k: 'a', label: 'user clicks again', start: 1250, end: 1300, kind: 'render' };
  const replay = { k: 'r', label: 'replay click', start: 1050, end: 1100, kind: 'render', note: 'cart = 1' };
  const M = (paintAt, lostClicks, tone) => [{ label: 'first paint', value: paintAt, tone: 'good' }, { label: 'clicks lost', value: lostClicks, tone }];

  AFG.lesson({
    id: 'ng-ssr',
    lead: 'With <b>SSR</b> the server renders the page to HTML, so the browser paints real content before any JavaScript runs. <b>Hydration</b> then reuses that DOM instead of rebuilding it, and <b>event replay</b> records clicks made before hydration and plays them back once the listeners exist.',
    why: 'A client-only app shows a blank page until <code>main.js</code> has downloaded and run, which hurts first paint and SEO. SSR fixes the paint, but opens a gap: the button is on screen before its listener is. Without event replay a click in that gap does nothing, and the user clicks again or gives up. Without hydration Angular would throw the server DOM away and re-render, which flickers.',

    visual: {
      captions: [
        'Sample timings. Both pages are server-rendered: the HTML arrives at 200 ms. Left: hydration without event replay (the v17/v18 setup). Right: with event replay.',
        'The browser paints the server HTML at 260 ms, long before <code>main.js</code> finishes. The "Add to cart" button is visible, but no Angular listener is attached yet.',
        'The user clicks at 500 ms. Without replay the click hits a button with no listener and is lost. With replay a tiny inline script (jsaction) records it.',
        'Hydration finishes at 1050 ms and reuses the server DOM. The replay lane runs the queued click straight away; the other lane only reacts when the user clicks a second time.'
      ],
      lanes: [
        { label: 'SSR, no event replay', type: 'timeline', steps: [
          { total: 1400, cursor: 0, meters: M('—', 0), bars: [html] },
          { cursor: 260, meters: M('260 ms', 0), bars: BASE },
          { cursor: 600, meters: M('260 ms', 1, 'bad'), bars: BASE.concat([lost]) },
          { cursor: 1300, bars: BASE.concat([lost, hyd, again]) }
        ] },
        { label: 'SSR + withEventReplay()', type: 'timeline', steps: [
          { total: 1400, cursor: 0, meters: M('—', 0), bars: [html] },
          { cursor: 260, meters: M('260 ms', 0), bars: BASE },
          { cursor: 600, meters: M('260 ms', 0, 'good'), bars: BASE.concat([queued]) },
          { cursor: 1300, bars: BASE.concat([queued, hyd, replay]) }
        ] }
      ]
    },

    code: [
      { label: 'app.config.ts', lang: 'ts', src: `import { ApplicationConfig } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),   // uses fetch by default since v22
    // Hydration + HttpClient transfer cache. In v22 incremental hydration is on
    // by default and turns event replay on with it; withEventReplay() is only
    // needed if you opt out with withNoIncrementalHydration().
    provideClientHydration(withEventReplay())
  ]
};` },
      { label: 'app.config.server.ts', lang: 'ts', src: `import { ApplicationConfig, mergeApplicationConfig } from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

const serverConfig: ApplicationConfig = {
  providers: [provideServerRendering(withRoutes(serverRoutes))]
};

export const config = mergeApplicationConfig(appConfig, serverConfig);

// app.routes.server.ts
import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },   // built once at build time
  { path: 'account', renderMode: RenderMode.Client },  // per-user, skip SSR
  { path: '**', renderMode: RenderMode.Server }     // rendered per request
];` },
      { label: 'Browser-only code', lang: 'ts', src: `import { Component, ElementRef, afterNextRender, viewChild } from '@angular/core';

@Component({
  selector: 'price-chart',
  template: \`<canvas #canvas width="600" height="300"></canvas>\`
})
export class PriceChart {
  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');

  constructor() {
    // ✗ window / localStorage / canvas in the constructor: crashes on the server
    // ✓ afterNextRender only runs in the browser, after hydration
    afterNextRender(() => {
      const ctx = this.canvas().nativeElement.getContext('2d');
      ctx?.fillRect(0, 0, 10, 10);
    });
  }
}` }
    ],

    commands: [
      { cmd: 'ng new shop --ssr', why: 'Creates the app with the server entry, <code>app.config.server.ts</code>, server routes and <code>provideClientHydration()</code> already wired. <b>Why:</b> adding SSR later means auditing every component for browser-only code at once.' },
      { cmd: 'ng add @angular/ssr', why: 'Adds the same files to an existing app. <b>Why:</b> it also switches the build to output a server bundle, so <code>ng build</code> produces both the browser files and the Node server.' }
    ],

    tips: [
      'Move code that touches <code>window</code>, <code>document</code>, <code>localStorage</code> or a canvas into <code>afterNextRender</code>. <b>Why:</b> the server has no browser globals, so that code throws during the server render and the page fails with a 500.',
      'Keep <code>provideClientHydration()</code>: it also turns on the HttpClient transfer cache. <b>Why:</b> GET requests made during the server render are sent inside the HTML, so the browser does not fetch the same data a second time on start-up.',
      'Write valid HTML in templates: an explicit <code>&lt;tbody&gt;</code>, no <code>&lt;div&gt;</code> inside <code>&lt;p&gt;</code>, no nested <code>&lt;a&gt;</code>. <b>Why:</b> the browser silently repairs invalid HTML, so the DOM no longer matches what the server rendered and hydration fails with NG0500.',
      'Use <code>ngSkipHydration</code> on a component host only as a last resort. <b>Why:</b> that component is destroyed and re-rendered on the client, which brings back the flicker hydration exists to remove.'
    ],

    gotcha: 'A third-party widget or your own code changes the DOM with <code>innerHTML</code>, <code>appendChild</code> or jQuery before hydration. Hydration then finds nodes it did not render and fails with NG0500 (node mismatch). <b>Why:</b> hydration walks the DOM expecting the exact structure the server sent. Change the DOM through templates and bindings, or do the manual work in <code>afterNextRender</code>.',

    quiz: [
      { q: 'What does hydration do when the browser takes over a server-rendered page?', options: ['Deletes the server HTML and renders from scratch', 'Reuses the existing DOM and attaches listeners and state to it', 'Renders the page a second time in a hidden iframe', 'Only downloads CSS'], answer: 1, why: 'Hydration matches the server DOM to the component tree and reuses it, so nothing is torn down and the page does not flicker.' },
      { q: 'The user clicks a server-rendered button before hydration has finished. What does event replay do?', options: ['Blocks the click until main.js loads', 'Reloads the page', 'Records the click and runs its handler once hydration has attached the listener', 'Nothing; replay only works for keyboard events'], answer: 2, why: 'A small inline script captures events early. After hydration Angular replays them against the real listeners, so the click is not lost.' },
      { q: 'A component reads <code>localStorage</code> in its constructor and the SSR build crashes. What is the fix?', options: ['Move that code into afterNextRender', 'Add ngSkipHydration', 'Turn off the transfer cache', 'Wrap it in setTimeout'], answer: 0, why: 'afterNextRender only runs in the browser, after rendering, so browser globals exist there. ngSkipHydration does not stop the server from running the constructor.' }
    ]
  });
})();
