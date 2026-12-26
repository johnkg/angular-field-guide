(function () {
  /* Sample sizes and timings. A server-rendered product page: a header, reviews below the fold
     (hydrate on viewport), a chat widget (hydrate on interaction) and a static footer (hydrate never).
     The user scrolls to the reviews at 900 ms and clicks the chat button at 1300 ms. */
  const html = { k: 'h', label: 'server HTML + paint', start: 0, end: 250, kind: 'render' };
  const fullJs = { k: 'j', label: 'main.js', start: 250, end: 850, kind: 'js', note: '420 kB' };
  const fullHyd = { k: 'y', label: 'hydrate whole page', start: 850, end: 1100, kind: 'hydrate' };
  const fullRev = { k: 'rv', label: 'reviews: already live', start: 900, end: 920, kind: 'render' };
  const fullChat = { k: 'ch', label: 'chat click', start: 1300, end: 1330, kind: 'render' };

  const incJs = { k: 'j', label: 'main.js', start: 250, end: 500, kind: 'js', note: '180 kB' };
  const shell = { k: 'y', label: 'hydrate shell', start: 500, end: 560, kind: 'hydrate' };
  const revJs = { k: 'rj', label: 'reviews.js', start: 900, end: 1000, kind: 'defer', note: 'on viewport' };
  const revHyd = { k: 'rh', label: 'hydrate reviews', start: 1000, end: 1040, kind: 'hydrate' };
  const chatQ = { k: 'cq', label: 'click queued', start: 1300, end: 1430, kind: 'idle' };
  const chatJs = { k: 'cj', label: 'chat.js', start: 1300, end: 1400, kind: 'defer', note: 'on interaction' };
  const chatHyd = { k: 'chh', label: 'hydrate + replay', start: 1400, end: 1450, kind: 'hydrate' };
  const foot = { k: 'f', label: 'footer: static HTML', start: 250, end: 1600, kind: 'idle', note: 'hydrate never' };

  const M = (js, blocks, tone) => [{ label: 'JS before interactive', value: js, tone }, { label: 'blocks hydrated', value: blocks }];

  AFG.lesson({
    id: 'ng-incremental-hydration',
    lead: 'Incremental hydration lets a server-rendered <code>@defer</code> block stay as plain HTML until its own <code>hydrate</code> trigger fires. Only then is its code downloaded and the block made interactive. Since v22 it is <b>on by default</b> with <code>provideClientHydration()</code>.',
    why: 'Full hydration has to download and run the JavaScript for every component on the page before any of it responds. On a long page that is mostly reading, most of that work is for parts the user never touches. With incremental hydration the page is interactive sooner, and code for a block that is never used is never downloaded.',

    visual: {
      captions: [
        'Sample sizes and timings. Both pages arrive as server HTML and paint at 250 ms. Left: full hydration (<code>withNoIncrementalHydration()</code>). Right: the v22 default.',
        'Full hydration needs the whole 420 kB bundle before anything works. Incremental hydrates the shell from a 180 kB bundle at 560 ms; the deferred blocks stay as server HTML, still visible.',
        'The reviews scroll into view: <code>hydrate on viewport</code> fetches <code>reviews.js</code> and hydrates only that block.',
        'The user clicks the chat button: <code>hydrate on interaction</code> downloads its chunk, hydrates the block and replays the click. Nothing is lost, it just runs 150 ms later.',
        'The footer has <code>hydrate never</code>: it stays static HTML and its code is never downloaded. Three of four blocks hydrated, only when needed.'
      ],
      lanes: [
        { label: 'Full hydration', type: 'timeline', steps: [
          { total: 1600, cursor: 250, meters: M('—', '0'), bars: [html] },
          { cursor: 1100, meters: M('420 kB', 'all', 'bad'), bars: [html, fullJs, fullHyd] },
          { cursor: 1100, bars: [html, fullJs, fullHyd, fullRev] },
          { cursor: 1450, bars: [html, fullJs, fullHyd, fullRev, fullChat] },
          { cursor: 1600 }
        ] },
        { label: 'Incremental (v22 default)', type: 'timeline', steps: [
          { total: 1600, cursor: 250, meters: M('—', '0'), bars: [html] },
          { cursor: 560, meters: M('180 kB', 'shell', 'good'), bars: [html, incJs, shell] },
          { cursor: 1040, meters: M('180 kB', 'shell + 1', 'good'), bars: [html, incJs, shell, revJs, revHyd] },
          { cursor: 1450, meters: M('180 kB', 'shell + 2', 'good'), bars: [html, incJs, shell, revJs, revHyd, chatQ, chatJs, chatHyd] },
          { cursor: 1600, meters: M('180 kB', 'shell + 2 of 3', 'good'), bars: [html, incJs, shell, revJs, revHyd, chatQ, chatJs, chatHyd, foot] }
        ] }
      ]
    },

    code: [
      { label: 'Template', lang: 'html', src: `<app-header />
<app-product-summary [product]="product()" />

<!-- server-rendered; hydrated when scrolled into view -->
@defer (on viewport; hydrate on viewport) {
  <app-reviews [productId]="product().id" />
} @placeholder {
  <div class="reviews-skeleton">Reviews</div>
}

<!-- server-rendered; hydrated on the first click or keydown inside it -->
@defer (on idle; hydrate on interaction) {
  <app-chat-widget />
} @placeholder {
  <button>Chat with us</button>
}

<!-- server-rendered; never hydrated, its code never downloaded -->
@defer (hydrate never) {
  <app-footer-links />
} @placeholder {
  <footer></footer>
}` },
      { label: 'app.config.ts', lang: 'ts', src: `import { ApplicationConfig } from '@angular/core';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';

export const appConfig: ApplicationConfig = {
  providers: [
    // v22: incremental hydration (and event replay) are on by default.
    provideClientHydration()

    // Opt out, for the pre-v22 behaviour (ng update adds this to existing apps):
    // provideClientHydration(withNoIncrementalHydration())

    // opt-in before v22 (preview v19, stable v20), deprecated since v22:
    // provideClientHydration(withIncrementalHydration())
  ]
};` },
      { label: 'Hydrate triggers', lang: 'html', src: `@defer (hydrate on idle) { … }            <!-- requestIdleCallback -->
@defer (hydrate on viewport) { … }        <!-- IntersectionObserver -->
@defer (hydrate on interaction) { … }     <!-- click or keydown -->
@defer (hydrate on hover) { … }           <!-- mouseover or focusin -->
@defer (hydrate on immediate) { … }       <!-- right after the page renders -->
@defer (hydrate on timer(2s)) { … }
@defer (hydrate when isReady()) { … }     <!-- only on the top-most dehydrated block -->
@defer (hydrate never) { … }              <!-- stays static, whole subtree -->
@defer (on viewport; hydrate on idle) { … } <!-- 'on' = client-side render, 'hydrate' = SSR'd load -->` }
    ],

    commands: [
      { cmd: 'ng update @angular/core', why: 'The v22 migration adds <code>withNoIncrementalHydration()</code> to every <code>provideClientHydration()</code> that had not opted in. <b>Why:</b> existing apps keep hydrating everything up front. Remove the opt-out when you are ready, or your <code>hydrate</code> triggers have no effect.' }
    ],

    tips: [
      'Put a <code>hydrate</code> trigger on heavy blocks people rarely touch: reviews, chat, footers, related products. <b>Why:</b> their code leaves the initial bundle, so the parts people do use respond sooner.',
      'Give each block a normal <code>on</code> trigger and a <code>@placeholder</code> as well. <b>Why:</b> <code>hydrate</code> triggers only apply to the server-rendered first load. After a client-side navigation the block renders like any <code>@defer</code>, using its <code>on</code> trigger and placeholder.',
      'Use <code>hydrate never</code> only for content that never needs a listener. <b>Why:</b> the whole subtree stays static HTML, so a button inside it will never do anything.',
      'Drop <code>withEventReplay()</code> when incremental hydration is on. <b>Why:</b> incremental hydration turns event replay on by itself, so clicks on dehydrated blocks are queued and replayed.'
    ],

    gotcha: 'Nested blocks hydrate top-down: a child cannot be hydrated before the dehydrated parent around it. A child with <code>hydrate on interaction</code> inside a parent with <code>hydrate never</code> never hydrates, and a <code>hydrate when</code> condition is only checked on the top-most dehydrated block. <b>Why:</b> a child component needs its parent\'s injector and inputs, so Angular always hydrates from the outermost dehydrated block down to the one that fired.',

    quiz: [
      { q: 'In a new v22 app with SSR, what must you add to use <code>hydrate</code> triggers?', options: ['withIncrementalHydration()', 'Nothing: provideClientHydration() enables it by default', 'withEventReplay()', 'A separate @angular/hydration package'], answer: 1, why: 'Since v22 incremental hydration is on by default. withIncrementalHydration() is deprecated, and withNoIncrementalHydration() is the opt-out.' },
      { q: 'A user clicks inside a block with <code>hydrate on interaction</code> that is still dehydrated. What happens to the click?', options: ['It is lost; the user must click again', 'The page reloads', 'Only keyboard events are kept', 'Angular hydrates the block and replays the click'], answer: 3, why: 'Incremental hydration enables event replay. The click is queued, the block is downloaded and hydrated, then the click is replayed against the real listener.' },
      { q: 'What does <code>@defer (hydrate never)</code> do on a server-rendered page?', options: ['The block stays static HTML and its code is never downloaded on the initial load', 'The block is never server-rendered', 'The block hydrates when the browser is idle', 'It throws at build time'], answer: 0, why: 'The HTML from the server stays on screen, but its JavaScript is never fetched, so nothing inside it becomes interactive.' }
    ]
  });
})();
