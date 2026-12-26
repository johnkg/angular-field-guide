(function () {
  /* Main-thread work in one second of activity, bars laid end to end (illustrative numbers).
     Scenario: user drags over an Angular chart (60 mousemove/s) while a price socket sends 20 messages/s.
     Costs per run: Angular tick 2 ms, AngularJS $digest 5 ms, 10 downgraded widgets × 0.2 ms per digest. */
  const TICK = 2, DIG = 5, WIDGET = 0.2;
  const work = (turns, digests, widgetChecks, note) => {
    const t = turns * TICK, d = digests * DIG, w = Math.round(widgetChecks * WIDGET);
    return {
      cursor: t + d + w,
      meters: [
        { label: 'zone turns / s', value: turns, tone: turns > 20 ? 'bad' : turns > 5 ? 'warn' : 'good' },
        { label: 'busy ms / s', value: t + d + w, tone: t + d + w > 300 ? 'bad' : t + d + w > 100 ? 'warn' : 'good' }
      ],
      bars: [
        { k: 'tick', label: 'Angular ticks', start: 0, end: t, kind: 'render', note: turns + ' × ' + TICK + ' ms' },
        { k: 'dig', label: 'AngularJS $digest', start: t, end: t + d, kind: 'bad', note: digests + ' × ' + DIG + ' ms' + (note || '') },
        { k: 'wid', label: 'widget checks', start: t + d, end: t + d + w, kind: 'js', note: widgetChecks + ' × ' + WIDGET + ' ms' }
      ]
    };
  };
  const base = Object.assign({ total: 1000, unit: 'ms' }, work(80, 80, 800));

  AFG.lesson({
    id: 'mig-hybrid-perf',
    lead: 'In an <code>UpgradeModule</code> hybrid, every zone turn costs an Angular tick <i>and</i> a full AngularJS <code>$digest</code>, and every digest checks each downgraded component. Tuning means cutting the number of zone turns (<code>runOutsideAngular</code>, batching) and the work per digest (<code>propagateDigest: false</code>); <code>downgradeModule</code> removes the bridge digest altogether.',
    why: 'A hybrid app is two frameworks checking the same page. A 60 Hz mouse listener or a chatty socket that was harmless in either framework alone now runs both change detectors dozens of times a second, and the page janks while the profiler shows nothing but <code>$digest</code>. Most fixes here remove whole digests, not microseconds.',

    visual: {
      captions: [
        'Illustrative numbers: one second of dragging over an Angular chart while a price socket sends 20 messages. All 80 events are zone turns, so each one runs a tick, a whole-app <code>$digest</code> and 10 widget checks.',
        'Mouse moves run outside the zone and re-enter with <code>ngZone.run()</code> only when the hovered point changes, about 6 times a second.',
        'Socket messages are buffered outside the zone and applied in one <code>ngZone.run()</code> every 250 ms: 4 zone turns instead of 20.',
        '<code>propagateDigest: false</code> on the 10 list widgets: they are checked when an input changes or Angular itself needs to, not on every digest.',
        'The same app on <code>downgradeModule</code>: Angular zone turns no longer digest AngularJS. Only the 4 socket batches that AngularJS shows call <code>$apply()</code> themselves.'
      ],
      lanes: [
        { label: 'UpgradeModule, defaults', type: 'timeline', steps: [base, {}, {}, {}, {}] },
        { label: 'Tuned', type: 'timeline', steps: [
          base,
          work(26, 26, 260),
          work(10, 10, 100),
          work(10, 10, 8, ', widgets skip'),
          work(10, 4, 8, ', $apply only')
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// Fewer digests on the AngularJS side.
// These count under downgradeModule (AngularJS is outside the zone).
// Under UpgradeModule each DOM event is a zone turn and digests anyway.
angular.module('app')
  .config(['$httpProvider', ($httpProvider: angular.IHttpProvider) => {
    // responses that arrive close together share one digest
    $httpProvider.useApplyAsync(true);
  }]);

// Typing: update the model (and digest) once the user pauses
// <input ng-model="$ctrl.query" ng-model-options="{ debounce: 300 }">

// Many callbacks in one turn: queue them into a single digest
socket.on('price', (p: Price) => {
  $rootScope.$applyAsync(() => prices.update(p));
});` },
      { label: 'Angular v22: zone turns', lang: 'ts', src: `import { Component, DestroyRef, ElementRef, NgZone, inject, signal } from '@angular/core';

@Component({
  selector: 'price-chart',
  template: \`<canvas></canvas><p>{{ hovered() ?? '–' }}</p>\`
})
export class PriceChart {
  private zone = inject(NgZone);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected hovered = signal<string | null>(null);

  constructor() {
    const el = this.host.nativeElement;
    const onMove = (e: MouseEvent) => {
      const point = this.pointAt(e);              // cheap maths, no change detection
      if (point === this.hovered()) return;       // most moves stop here
      this.zone.run(() => this.hovered.set(point));   // one turn: tick + bridge $digest
    };
    // registered outside the zone: a mousemove ends no zone turn
    this.zone.runOutsideAngular(() => el.addEventListener('mousemove', onMove));
    inject(DestroyRef).onDestroy(() => el.removeEventListener('mousemove', onMove));
  }

  private pointAt(e: MouseEvent): string | null {
    return e.offsetX > 0 ? String(Math.round(e.offsetX / 10)) : null;
  }
}` },
      { label: 'Angular v22: batching + propagateDigest', lang: 'ts', src: `import { Injectable, NgZone, inject, signal } from '@angular/core';
import { downgradeComponent } from '@angular/upgrade/static';
import angular from 'angular';
import { PriceRow } from './price-row';

@Injectable({ providedIn: 'root' })   // downgraded as 'priceFeed'
export class PriceFeed {
  private zone = inject(NgZone);
  readonly prices = signal<Record<string, number>>({});

  constructor() {
    this.zone.runOutsideAngular(() => {
      let buffer: Record<string, number> = {};
      const ws = new WebSocket('/prices');
      ws.onmessage = (e) => {
        const { sku, price } = JSON.parse(e.data);
        buffer[sku] = price;                     // no zone turn per message
      };
      setInterval(() => {
        if (!Object.keys(buffer).length) return;
        const batch = buffer;
        buffer = {};
        // one turn every 250 ms: one tick, one bridge $digest
        this.zone.run(() => this.prices.update((p) => ({ ...p, ...batch })));
      }, 250);
    });
  }
}

// List rows: checked when [price] changes, not on every AngularJS digest
angular.module('app').directive('priceRow',
  downgradeComponent({ component: PriceRow, propagateDigest: false }) as angular.IDirectiveFactory);` }
    ],

    tips: [
      'Measure before tuning: record a Chrome Performance profile while dragging or typing and count the repeated <code>$digest</code> calls per interaction. <b>Why:</b> the fixes cost code clarity; spend them where the digests actually are.',
      'Use <code>runOutsideAngular()</code> for high-frequency sources (mousemove, scroll, sockets, polling) and re-enter with <code>ngZone.run()</code> only when something visible changed. <b>Why:</b> in an <code>UpgradeModule</code> app each zone turn digests the whole AngularJS app, so 60 events a second means 60 digests.',
      'Setting a signal outside the zone is not a way around the bridge. <b>Why:</b> in v22 the zone app\'s scheduler then queues one tick per frame and runs it inside <code>NgZone</code> (v22 source), so AngularJS still gets a digest; it is coalesced, not skipped.',
      'Use <code>propagateDigest: false</code> only for components whose inputs are immutable values. <b>Why:</b> AngularJS digests then stop checking it, so an OnPush component waits for a new input reference or a signal; a parent that mutates an object in place leaves it stale.',
      'Debouncing on the AngularJS side (<code>ng-model-options</code> <code>debounce</code>, <code>$applyAsync</code>, <code>useApplyAsync</code>) pays off under <code>downgradeModule</code>. <b>Why:</b> under <code>UpgradeModule</code> AngularJS runs inside the zone, so the keystroke itself is a zone turn and the bridge digests whether or not the model updated.',
      'If most events are Angular-only and the two sides share little state, switch to <code>downgradeModule</code>. <b>Why:</b> Angular zone turns then never digest AngularJS; you call <code>$apply()</code> only for the few changes AngularJS must show.'
    ],

    gotcha: 'Moving a listener out of the zone also moves it out of the bridge. If the handler writes data that an AngularJS template shows, that template stays stale until some other event digests. Every <code>runOutsideAngular()</code> needs a matching <code>ngZone.run()</code> (or <code>$apply()</code> under <code>downgradeModule</code>) on the path where the result must appear.',

    quiz: [
      { q: 'In an <code>UpgradeModule</code> app, what does one zone turn cost?', options: ['Only an Angular tick', 'An Angular tick, a full AngularJS <code>$digest</code>, and a check of each downgraded component that propagates digests', 'Nothing until <code>$apply()</code> is called', 'A digest of the scopes that changed'], answer: 1, why: 'When the zone becomes stable the bridge runs <code>$rootScope.$digest()</code>, and every downgraded component\'s <code>$watch</code> calls <code>detectChanges()</code> during it.' },
      { q: 'Why does <code>ng-model-options="{ debounce: 300 }"</code> not reduce digests much under <code>UpgradeModule</code>?', options: ['It is not supported in AngularJS 1.8', 'Debounce only works on Angular inputs', 'Each keystroke is still a zone turn, and the bridge digests after every turn', '<code>UpgradeModule</code> removes <code>ng-model-options</code>'], answer: 2, why: 'AngularJS was bootstrapped inside <code>NgZone</code>, so its DOM listeners are zone tasks. The debounce delays the model update but not the zone turn.' },
      { q: 'What does <code>downgradeComponent({ component, propagateDigest: false })</code> change?', options: ['The component is checked when one of its inputs changes instead of on every AngularJS digest', 'The component is never checked', 'AngularJS stops digesting', 'The component runs outside the zone'], answer: 0, why: 'The adapter skips the per-digest <code>detectChanges()</code> and attaches the view to <code>ApplicationRef</code>; it still runs change detection when an input changes.' }
    ]
  });
})();
