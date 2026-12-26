(function () {
  /* One screen, two schedulers. Tick counts are illustrative. "ticks" = how many times Angular ran change detection for that event. */
  const TREE = [
    ['app', 0, '<app-root>'],
    ['search', 1, '<search-box>'],
    ['results', 1, '<map-results>'],
    ['map', 2, '<div #map> (3rd-party map lib)'],
    ['clock', 1, '<live-clock>']
  ];
  const nodes = (s, def, badges) => TREE.map(([k, d, label]) => ({ k, d, label, s: s[k] !== undefined ? s[k] : def, badge: (badges || {})[k] || '' }));
  const M = (ticks, checked, tone) => [{ label: 'ticks', value: ticks, tone }, { label: 'components checked', value: checked, tone }];

  const zone = [
    { meters: M(0, 0), nodes: nodes({}, '') },
    { meters: M(60, 240, 'bad'), nodes: nodes({ map: 'focus' }, 'check', { map: 'mousemove ×60/s', app: 'tick ×60' }) },
    { meters: M(1, 4), nodes: nodes({ clock: 'focus', map: '' }, 'check', { clock: 'setInterval 1s' }) },
    { meters: M(1, 4), nodes: nodes({ map: 'focus', results: 'check' }, 'check', { map: "map.on('click')", results: 'selected = id' }) },
    { meters: M(1, 4), nodes: nodes({ map: 'focus' }, 'check', { map: "map.on('click')", results: 'selected.set(id)' }) }
  ];
  const zoneless = [
    { meters: M(0, 0), nodes: nodes({}, 'onpush') },
    { meters: M(0, 0, 'good'), nodes: nodes({ map: 'focus' }, 'skip', { map: 'mousemove ×60/s', app: 'nothing scheduled' }) },
    { meters: M(1, 1, 'good'), nodes: nodes({ clock: 'check' }, 'skip', { clock: 'now.set(…)' }) },
    { meters: M(0, 0, 'bad'), nodes: nodes({ map: 'focus', results: 'dirty' }, 'skip', { map: "map.on('click')", results: 'stale: plain field' }) },
    { meters: M(1, 1, 'good'), nodes: nodes({ map: 'focus', results: 'check' }, 'skip', { map: "map.on('click')", results: 'selected.set(id)' }) }
  ];

  AFG.lesson({
    id: 'ng-zoneless',
    lead: 'zone.js patches every timer, promise and DOM listener so that <i>anything</i> async can trigger change detection. Zoneless Angular drops it and runs change detection only when it is told something changed: a signal the template reads, a template or host listener, <code>markForCheck()</code>, or <code>setInput()</code>.',
    why: 'With zone.js, a chart library firing 60 <code>mousemove</code> callbacks a second makes Angular walk the tree 60 times a second, even though nothing on screen changed. Zoneless removes that noise and the zone.js download. The cost: a third-party callback that sets a plain field no longer updates the screen, because nobody tells Angular about it.',

    visual: {
      captions: [
        'Illustrative counts. The same screen with a third-party map. Left: a zone.js app with Eager components. Right: zoneless (default for new apps since v21) with OnPush.',
        'The map library listens to <code>mousemove</code>. zone.js sees each callback and runs a full tick every time. Zoneless hears nothing from Angular code, so nothing runs.',
        'A clock updates once a second. zone.js ticks because the timer was patched; zoneless ticks because <code>now.set(…)</code> changed a signal, and checks only the clock.',
        'A map click sets a plain field, <code>this.selected = id</code>. zone.js happens to catch it. Zoneless is never notified, so the results panel stays stale.',
        'Fix: <code>selected.set(id)</code>. The signal schedules one tick and refreshes only the component that reads it. The same code also works in the zone.js app.'
      ],
      lanes: [
        { label: 'zone.js + Eager', type: 'tree', steps: zone },
        { label: 'Zoneless + OnPush', type: 'tree', steps: zoneless }
      ]
    },

    code: [
      { label: 'Angular v22', lang: 'ts', src: `import { Component, ElementRef, afterNextRender, signal, viewChild } from '@angular/core';

@Component({
  selector: 'map-results',
  template: \`
    <div #map class="map"></div>
    <p>Selected: {{ selected() ?? 'none' }}</p>
  \`
})
export class MapResults {
  mapEl = viewChild.required<ElementRef<HTMLElement>>('map');
  selected = signal<string | null>(null);

  constructor() {
    // runs once, after the first render: the element exists now
    afterNextRender(() => {
      const map = createMap(this.mapEl().nativeElement); // 3rd-party lib
      // ✗ this.selected = id   (plain field: zoneless never hears about it)
      map.on('click', (id: string) => this.selected.set(id)); // ✓ schedules one tick
    });
  }
}` },
      { label: 'app.config.ts', lang: 'ts', src: `import { ApplicationConfig, provideZonelessChangeDetection } from '@angular/core';

// v21+ new apps: zoneless by default, nothing to add.
// v20.2+ existing app: opt in explicitly, then drop zone.js.
export const appConfig: ApplicationConfig = {
  providers: [provideZonelessChangeDetection()]
};

// An app that still needs zone.js in v21+ says so instead:
// providers: [provideZoneChangeDetection({ eventCoalescing: true })]` },
      { label: 'angular.json', lang: 'json', src: `"build": {
  "options": {
    "polyfills": []
  }
},
"test": {
  "options": {
    "polyfills": []
  }
}` },
      { label: 'Test', lang: 'ts', src: `it('shows the selected pin', async () => {
  const fixture = TestBed.createComponent(MapResults);
  fixture.componentInstance.selected.set('akl');

  // let Angular schedule the render the way production does
  await fixture.whenStable();

  expect(fixture.nativeElement.textContent).toContain('akl');
});` }
    ],

    commands: [
      { cmd: 'npm uninstall zone.js', why: 'Do this once <code>provideZonelessChangeDetection()</code> is in and <code>zone.js</code> is gone from the build and test <code>polyfills</code>. <b>Why:</b> if anything still imports it, zone.js keeps patching the browser for nothing; removing the package makes a forgotten import fail the build instead.' }
    ],

    tips: [
      'Remove <code>NgZone.onStable</code>, <code>onUnstable</code> and <code>onMicrotaskEmpty</code> subscriptions. <b>Why:</b> they never emit without zone.js, so code waiting on them silently never runs. Use <code>afterNextRender</code> or <code>afterEveryRender</code> instead.',
      'Do not branch on <code>NgZone.isStable</code>. <b>Why:</b> it is always <code>true</code> in a zoneless app, so the "wait until stable" path is skipped.',
      'With SSR, wrap your own async work that the page needs (a timer, <code>fetch</code>, an SDK call) in <code>PendingTasks</code> (or <code>pendingUntilEvent()</code> for observables). <b>Why:</b> Angular already waits for the router and <code>HttpClient</code>, but without zone.js it cannot see other async work, and may send the HTML before your data arrived.',
      'In tests, prefer <code>await fixture.whenStable()</code> over <code>fixture.detectChanges()</code>. <b>Why:</b> it uses the same notifications as production, so a missing signal shows up as a failing test instead of a stale screen in the browser.'
    ],

    gotcha: 'Everything works until a callback from outside Angular sets a plain field: a WebSocket <code>onmessage</code>, a map or chart library, <code>addEventListener</code> in code, or a <code>.subscribe()</code> that assigns <code>this.x = …</code>. <b>Why:</b> zone.js used to notice every async callback; zoneless only listens for signals, template listeners and <code>markForCheck()</code>. Make that field a signal (or use the <code>async</code> pipe or <code>toSignal()</code>).',

    quiz: [
      { q: 'A third-party chart fires 60 mousemove callbacks a second and changes nothing Angular renders. How many change-detection ticks does a zoneless app run?', options: ['60 per second', 'Zero', 'One per second', 'One per component'], answer: 1, why: 'Zoneless only schedules change detection on Angular notifications. Callbacks that touch no signal and no template listener schedule nothing.' },
      { q: 'Which of these does NOT schedule change detection in a zoneless app?', options: ['Updating a signal the template reads', 'A (click) handler in the template', 'NgZone.onStable emitting', 'Calling markForCheck()'], answer: 2, why: 'NgZone.onStable never emits without zone.js. Signals, bound listeners, markForCheck() (used by the async pipe) and setInput() are the notifications.' },
      { q: 'You need to run code once the DOM has rendered, in a zoneless app. What should you use?', options: ['afterNextRender()', 'NgZone.onStable.pipe(take(1))', 'setTimeout(fn, 0)', 'if (zone.isStable)'], answer: 0, why: 'afterNextRender runs after the next render regardless of zone.js. onStable never emits and isStable is always true without a zone.' }
    ]
  });
})();
