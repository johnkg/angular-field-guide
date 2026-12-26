(function () {
  /* UpgradeModule hybrid with zone.js. Each lane is the chain a change must travel to reach the other framework's view.
     s per node: '' | 'ok' | 'bad' | 'dim' | 'hot'. A broken link turns the edge red and the view stale. */
  const H = 330;
  const Y = [40, 125, 210, 295];
  const chain = (keys, labels, vals, st, langs) => keys.map((k, i) => ({ k, x: 300, y: Y[i], w: 400, label: labels[i], val: vals[i] || '', s: st[i] || '', lang: (langs || [])[i] }));
  const edges = (keys, st) => keys.slice(1).map((k, i) => ({ from: keys[i], to: k, s: st[i] || '' }));

  const AK = ['src', 'trig', 'dig', 'view'];
  const AL = ['Angular code changes data', 'Angular zone turn ends (onMicrotaskEmpty)', 'UpgradeModule runs $rootScope.$digest()', '{{ $ctrl.total }}'];
  const BK = ['src', 'trig', 'dc', 'view'];
  const BL = ['AngularJS code changes data', 'a $digest runs', 'downgraded component $watch → detectChanges()', '{{ total() }}'];
  const A = (vals, st, est, m) => ({ meters: [m], nodes: chain(AK, AL, vals, st, [0, 0, 0, 'html']), edges: edges(AK, est) });
  const B = (vals, st, est, m) => ({ meters: [m], nodes: chain(BK, BL, vals, st, [0, 0, 0, 'html']), edges: edges(BK, est) });
  const fresh = (label, tone, value) => ({ label, value: value || 'fresh', tone: tone || 'good' });
  const stale = (label) => ({ label, value: 'stale', tone: 'bad' });

  const toAjs = [
    Object.assign({ h: H }, A(['(click) handler'], ['hot', 'ok', 'ok', 'ok'], ['pulse', 'pulse', 'pulse'], fresh('AngularJS view'))),
    A(['cart.total = x in runOutsideAngular(ws.onmessage)'], ['hot', 'bad', 'dim', 'bad'], ['bad', 'dim', 'dim'], stale('AngularJS view')),
    A(['cart.total = 42 in (click)'], ['hot', 'ok', 'ok', 'ok'], ['pulse', 'pulse', 'pulse'], fresh('AngularJS view')),
    A(['ws.onmessage → ngZone.run(…)'], ['hot', 'ok', 'ok', 'ok'], ['pulse', 'pulse', 'pulse'], fresh('AngularJS view')),
    A(['any async work inside NgZone'], ['ok', 'ok', 'ok', 'ok'], ['flow', 'flow', 'flow'], fresh('AngularJS view'))
  ];
  const toNg = [
    Object.assign({ h: H }, B(['ng-click → $ctrl.qty++'], ['hot', 'ok', 'ok', 'ok'], ['pulse', 'pulse', 'pulse'], fresh('Angular view'))),
    B(['jQuery plugin callback, no $apply'], ['hot', 'ok', 'ok', 'ok'], ['pulse', 'pulse', 'pulse'], fresh('Angular view', 'warn', 'fresh, by luck')),
    B(['cart.items.push(item)'], ['hot', 'ok', 'ok', 'bad'], ['pulse', 'pulse', 'bad'], stale('Angular view')),
    B(['cart.items.update(list => […list, item])'], ['hot', 'ok', 'ok', 'ok'], ['pulse', 'pulse', 'pulse'], fresh('Angular view')),
    B(['signals, inputs, or $apply'], ['ok', 'ok', 'ok', 'ok'], ['flow', 'flow', 'flow'], fresh('Angular view'))
  ];
  /* per-step values on the middle and view nodes */
  const extraA = [{ view: 'updated' }, { trig: 'no turn: outside the zone', view: 'stale' }, { view: 'dirty-checked: updated' }, { trig: 'turn ends', view: 'updated' }, {}];
  const extraB = [{ dc: 'checks the component' }, { trig: 'zone.js saw the callback', dc: 'runs' }, { dc: 'runs', view: 'OnPush, not dirty: skipped' }, { view: 'signal marked it dirty' }, {}];
  const patch = (steps, extra) => steps.forEach((s, i) => s.nodes.forEach((n) => { if (extra[i][n.k]) n.val = extra[i][n.k]; }));
  patch(toAjs, extraA);
  patch(toNg, extraB);

  AFG.lesson({
    id: 'mig-digest-zone',
    lead: 'In an <code>UpgradeModule</code> app a change only shows on the other side after that side runs its own check. Angular changes reach AngularJS views when the zone turn ends and the bridge runs <code>$digest()</code>; AngularJS changes reach Angular views through a <code>$watch</code> that calls <code>detectChanges()</code>. Break either link and the view stays stale.',
    why: 'Stale-view bugs in hybrid apps look random: the value is correct in the debugger but the screen shows the old one until the user clicks something else. They come from three places: work running outside the zone, the v22 OnPush default skipping components whose inputs did not change, and code that only worked because zone.js was triggering digests behind its back.',

    visual: {
      captions: [
        'The bridge working: an Angular click ends a zone turn, so the bridge digests AngularJS; an AngularJS <code>ng-click</code> digests, and each downgraded component\'s <code>$watch</code> checks it.',
        'Outside the zone, nothing ends a zone turn, so the AngularJS view stays stale. Meanwhile a jQuery callback with no <code>$apply</code> still updates Angular, because zone.js patched it: it works by luck, not by design.',
        'Mutating shared state. AngularJS dirty-checks every expression, so the left side is fine. On the right the digest runs, but in v22 components are OnPush by default and a <code>push()</code> marks nothing, so Angular skips the view.',
        'Fixes: re-enter the zone with <code>ngZone.run()</code> so the turn ends and the bridge digests; keep shared state in a signal, which marks every view that reads it.',
        'The rule: tell the framework that renders the data. AngularJS views need a digest (run inside the zone, or <code>$apply</code>); OnPush Angular views need a signal, a new input value or <code>markForCheck()</code>.'
      ],
      lanes: [
        { label: 'Angular change → AngularJS view', type: 'flow', steps: toAjs },
        { label: 'AngularJS change → Angular view', type: 'flow', steps: toNg }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// A jQuery plugin callback: no $apply.
// Works in an UpgradeModule app only because zone.js patched the event
// and the bridge digests afterwards. Make it explicit:
$('#date').datepicker({
  onSelect: (value: string) => {
    $scope.$apply(() => { this.date = value; });
  }
});

// Shared cart service used by AngularJS and downgraded Angular components
class CartController {
  static $inject = ['cartService'];
  constructor(private cart: CartService) {}

  add(item: Item) {
    // ✗ in-place mutation: OnPush Angular views that show the cart are skipped
    // this.cart.items().push(item);

    // ✓ signal update: every view that reads cart.items() is marked dirty
    this.cart.items.update((list) => [...list, item]);
  }
}` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, Injectable, NgZone, inject, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })        // downgraded to AngularJS as 'cartService'
export class CartService {
  readonly items = signal<Item[]>([]);
}

@Component({ selector: 'live-prices', template: '{{ cart.items().length }} items' })
export class LivePrices {
  private zone = inject(NgZone);
  protected cart = inject(CartService);

  constructor() {
    // Hot socket: outside the zone, a message ends no zone turn,
    // so it costs no Angular tick and no AngularJS digest...
    this.zone.runOutsideAngular(() => {
      const ws = new WebSocket('/prices');
      ws.onmessage = (e) => {
        const price = JSON.parse(e.data);
        if (!inCart(this.cart.items(), price.sku)) return;   // most messages stop here

        // ...but the cart is also shown by AngularJS: re-enter the zone
        // so the turn ends and the bridge runs $digest()
        this.zone.run(() => this.cart.items.update((list) => reprice(list, price)));
      };
    });
  }
}` }
    ],

    tips: [
      'Use <code>runOutsideAngular()</code> for hot event sources (scroll, mousemove, sockets, polling), and <code>ngZone.run()</code> only when a result must reach AngularJS. <b>Why:</b> in an <code>UpgradeModule</code> app every zone turn also digests the whole AngularJS app, so a 60 Hz listener inside the zone means 60 digests a second.',
      'Keep <code>$scope.$apply()</code> around third-party callbacks even though the hybrid makes it unnecessary. <b>Why:</b> code that "works without it" relies on zone.js; it breaks the day the code moves under <code>downgradeModule</code> or the app goes zoneless.',
      'Treat state shared across the bridge as immutable or signal-based. <b>Why:</b> AngularJS dirty-checks values, so mutation works there, but OnPush Angular views (the v22 default) only refresh when an input reference changes, a signal they read changes, or <code>markForCheck()</code> is called.',
      'Seeing "A digest was triggered while one was already in progress" in the console? <b>Why:</b> something started a digest from outside the zone, and a zone turn ended while that digest was still running; the bridge falls back to <code>$evalAsync()</code>, but find the caller and move it into the zone.',
      'Only if a downgraded component re-renders far too often: <code>downgradeComponent({ component, propagateDigest: false })</code>. <b>Why:</b> it stops the component being checked on every AngularJS digest; it is then checked when an input changes and on normal Angular ticks, so it must not read mutable AngularJS state.'
    ],

    gotcha: 'Moving a handler into <code>runOutsideAngular()</code> for speed fixes the profile and silently breaks every AngularJS view that shows the plain data the handler writes. (Setting a signal that an Angular view reads still schedules a tick, so that one digests.) Nothing throws; the value is right in the debugger and wrong on screen. When you move work out of the zone, search the AngularJS templates for the data it writes, and route those writes through <code>ngZone.run()</code>.',

    quiz: [
      { q: 'In an <code>UpgradeModule</code> app, Angular code inside <code>runOutsideAngular()</code> changes a plain object an AngularJS template shows. What happens?', options: ['The AngularJS view updates on the next zone turn', 'Angular throws', 'Nothing renders until something else triggers a digest', 'AngularJS re-renders immediately'], answer: 2, why: 'The bridge digests AngularJS when a zone turn ends. Work outside the zone ends no turn, so wrap the write in <code>ngZone.run()</code>.' },
      { q: 'AngularJS calls <code>cart.items().push(item)</code>. A downgraded Angular v22 component showing the cart does not update. Why?', options: ['downgraded components never update', 'It is OnPush by default, and an in-place push does not mark it dirty', 'zone.js does not patch arrays', 'AngularJS cannot call Angular services'], answer: 1, why: 'The digest runs and <code>detectChanges()</code> is called, but an OnPush view is only refreshed when it is marked dirty. Update the signal with a new array instead.' },
      { q: 'A jQuery callback without <code>$apply</code> updates the screen in the hybrid app. What is true?', options: ['It works only because zone.js patched the callback and the bridge digests after the turn', '<code>$apply</code> is no longer needed anywhere in AngularJS', 'jQuery calls <code>$apply</code> itself', 'Angular renders AngularJS templates now'], answer: 0, why: 'The AngularJS app runs inside NgZone, so any async callback ends a zone turn and the bridge digests. Without that (downgradeModule, or zoneless), the callback goes stale again.' }
    ]
  });
})();
