(function () {
  /* Sample sizes and timings. A product page with a comments section below the fold and a heavy chart behind a button.
     Browser goes idle at 500 ms, user scrolls to comments at 1100 ms, clicks "Show chart" at 1500 ms. */
  const E = [
    { k: 'm', label: 'main.js', start: 0, end: 700, kind: 'js', note: '460 kB' },
    { k: 'r', label: 'first paint', start: 700, end: 800, kind: 'render' }
  ];
  const D = [
    { k: 'm', label: 'main.js', start: 0, end: 300, kind: 'js', note: '190 kB' },
    { k: 'r', label: 'first paint', start: 300, end: 400, kind: 'render', note: 'placeholders' }
  ];
  const idle = { k: 'i', label: 'browser idle', start: 450, end: 700, kind: 'idle' };
  const cm = { k: 'cm', label: 'comments.js', start: 500, end: 650, kind: 'defer', note: 'prefetch' };
  const cmR = { k: 'cr', label: 'show comments', start: 1100, end: 1150, kind: 'render' };
  const ch = { k: 'ch', label: 'chart.js', start: 1500, end: 1800, kind: 'defer', note: '210 kB' };
  const chL = { k: 'cl', label: '@loading', start: 1600, end: 1800, kind: 'idle' };
  const chR = { k: 'cx', label: 'show chart', start: 1800, end: 1860, kind: 'render' };
  const eCm = { k: 'cr', label: 'show comments', start: 1100, end: 1110, kind: 'render', note: 'already there' };
  const eCh = { k: 'cx', label: 'show chart', start: 1500, end: 1520, kind: 'render' };
  const M = (first, chunks, tone) => [{ label: 'JS before first paint', value: first, tone }, { label: 'deferred chunks', value: chunks }];

  AFG.lesson({
    id: 'ng-defer',
    lead: 'A <code>@defer</code> block moves the components inside it into a separate chunk. The browser downloads that chunk only when a <b>trigger</b> fires: the browser is idle, the block scrolls into view, the user hovers or clicks, a timer runs out, or a condition becomes true.',
    why: 'Everything in a template is normally part of the page\'s JavaScript, so a heavy chart or a comments widget far below the fold delays the first paint for every visitor, even the ones who never scroll. <code>@defer</code> keeps that code out of the first download and fetches it just before it is needed.',

    visual: {
      captions: [
        'Sample sizes and timings. Without <code>@defer</code>, the chart and comments are inside <code>main.js</code>. With it, the first paint shows small placeholders, much sooner.',
        'The browser goes idle. <code>prefetch on idle</code> downloads <code>comments.js</code> in the background, but does not render it yet.',
        'The user scrolls the comments into view: <code>on viewport</code> fires, and they render at once because the chunk is already prefetched.',
        'The user clicks "Show chart": <code>on interaction</code> starts the download. <code>@loading (after 100ms)</code> shows a spinner only because it takes longer than 100 ms.'
      ],
      lanes: [
        { label: 'No @defer', type: 'timeline', steps: [
          { total: 2000, cursor: 0, meters: M('460 kB', 0), bars: E },
          { cursor: 800, meters: M('460 kB', 0, 'bad') },
          { cursor: 1110, bars: E.concat([eCm]) },
          { cursor: 1520, bars: E.concat([eCm, eCh]) }
        ] },
        { label: '@defer (triggers)', type: 'timeline', steps: [
          { total: 2000, cursor: 0, meters: M('190 kB', 0, 'good'), bars: D },
          { cursor: 700, meters: M('190 kB', 1, 'good'), bars: D.concat([idle, cm]) },
          { cursor: 1150, bars: D.concat([idle, cm, cmR]) },
          { cursor: 1860, meters: M('190 kB', 2, 'good'), bars: D.concat([idle, cm, cmR, ch, chL, chR]) }
        ] }
      ]
    },

    code: [
      { label: 'Angular v22', lang: 'html', src: `<app-product-summary [product]="product()" />

<!-- below the fold: fetch early when idle, show when scrolled into view -->
@defer (on viewport; prefetch on idle) {
  <app-comments [productId]="product().id" />
} @placeholder {
  <div class="comments-skeleton">Comments</div>
}

<!-- heavy and optional: only when asked for -->
<button #showChart>Show price history</button>
@defer (on interaction(showChart)) {
  <app-price-chart [productId]="product().id" />
} @placeholder (minimum 300ms) {
  <p>Chart not loaded</p>
} @loading (after 100ms; minimum 200ms) {
  <p>Loading chart…</p>
} @error {
  <p>Could not load the chart.</p>
}` },
      { label: 'Component', lang: 'ts', src: `import { Component, input } from '@angular/core';
import { ProductSummary } from './product-summary';
import { Comments } from './comments/comments';        // deferred
import { PriceChart } from './price-chart/price-chart'; // deferred

@Component({
  selector: 'app-product-page',
  // Deferred components must be standalone and used ONLY inside @defer
  // in this file: no viewChild(PriceChart), no other template use.
  imports: [ProductSummary, Comments, PriceChart],
  templateUrl: './product-page.html'
})
export class ProductPage {
  product = input.required<Product>();
}` },
      { label: 'Triggers', lang: 'html', src: `@defer { … }                          <!-- same as on idle -->
@defer (on idle(500)) { … }          <!-- idle, with a 500 ms requestIdleCallback timeout (v22) -->
@defer (on viewport) { … }           <!-- placeholder scrolls into view -->
@defer (on interaction) { … }        <!-- click or keydown on the placeholder -->
@defer (on hover) { … }              <!-- mouseover or focusin -->
@defer (on immediate) { … }          <!-- right after the page renders -->
@defer (on timer(2s)) { … }          <!-- after a delay -->
@defer (when isAdmin()) { … }        <!-- once true; does not undo when false -->
@defer (on hover; prefetch on idle) { … }` }
    ],

    tips: [
      'Defer what is below the fold or behind a click; never defer what is visible on first load. <b>Why:</b> content that is on screen from the start would pop in late and shift the layout (CLS), which is worse than loading it eagerly.',
      'Give <code>@placeholder</code> the same size as the real content. <b>Why:</b> when the chunk arrives, nothing below it jumps.',
      'Use <code>prefetch on idle</code> with a user-driven trigger. <b>Why:</b> the download happens while the user is reading, so the click or scroll renders instantly instead of waiting on the network.',
      'Give nested <code>@defer</code> blocks different triggers. <b>Why:</b> blocks that fire together start several chunk downloads at once and compete for bandwidth.',
      'Check a defer with <code>ng serve --no-hmr</code>. <b>Why:</b> with hot module replacement on, the dev server loads every deferred chunk eagerly, so triggers look like they do nothing.'
    ],

    gotcha: 'The <code>@defer</code> block works, but the bundle did not get smaller. Two usual causes: the component is also used outside <code>@defer</code> in the same file (a <code>viewChild(PriceChart)</code>, a second template use), or it is imported through a barrel file (<code>index.ts</code>). <b>Why:</b> any reference outside the block makes Angular load it eagerly, without an error, and a bundler keeps everything a barrel exports together. Import it directly from its own file and only use it inside the block.',

    quiz: [
      { q: 'A <code>@defer</code> block has no trigger written. When does it load?', options: ['Immediately', 'When the browser is idle', 'When it scrolls into view', 'Never, a trigger is required'], answer: 1, why: 'on idle is the default trigger. It loads once the browser has finished its urgent work.' },
      { q: '<code>@defer (on interaction; prefetch on idle)</code>: what happens when the browser goes idle?', options: ['The content renders', 'Nothing until the user clicks', 'The placeholder is removed', 'The chunk downloads, but renders only after the interaction'], answer: 3, why: 'prefetch only downloads the code. The main trigger, here interaction, decides when the content renders.' },
      { q: 'You deferred <code>&lt;app-chart&gt;</code>, but it is still in main.js. What is the likely cause?', options: ['The component is also referenced outside @defer in the same file', '@defer only works in production', 'The trigger was on idle', 'The placeholder was empty'], answer: 0, why: 'A dependency referenced outside @defer (template, viewChild, other code) is loaded eagerly. It must be standalone and used only inside the block.' }
    ]
  });
})();
