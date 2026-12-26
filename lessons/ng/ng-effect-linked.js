(function () {
  /* Same shipping form two ways. Left: city is a plain signal kept in sync by an effect. Right: city is a linkedSignal.
     Short labels on purpose: two flow lanes sit side by side, so each canvas is about half width. */
  const H = 300;
  const A = (s) => [
    Object.assign({ k: 'c', x: 100, y: 90, w: 150, h: 56, label: 'country' }, s.c),
    Object.assign({ k: 'e', x: 210, y: 235, w: 170, h: 56, label: 'effect(set city)' }, s.e),
    Object.assign({ k: 'y', x: 320, y: 90, w: 150, h: 56, label: 'city (signal)' }, s.y),
    Object.assign({ k: 't', x: 510, y: 90, w: 140, h: 56, label: '{{ city() }}', lang: 'html', shape: 'pill' }, s.t)
  ];
  const B = (s) => [
    Object.assign({ k: 'c', x: 100, y: 90, w: 150, h: 56, label: 'country' }, s.c),
    Object.assign({ k: 'y', x: 320, y: 90, w: 150, h: 56, label: 'city (linked)' }, s.y),
    Object.assign({ k: 'e', x: 320, y: 235, w: 170, h: 56, label: 'effect(save)' }, s.e),
    Object.assign({ k: 't', x: 510, y: 90, w: 140, h: 56, label: '{{ city() }}', lang: 'html', shape: 'pill' }, s.t)
  ];
  const eA = (o) => [Object.assign({ from: 'c', to: 'e', label: 'reads' }, o.ce), Object.assign({ from: 'e', to: 'y', label: 'set' }, o.ey), Object.assign({ from: 'y', to: 't' }, o.yt)];
  const eB = (o) => [Object.assign({ from: 'c', to: 'y', label: 'source' }, o.cy), Object.assign({ from: 'y', to: 't' }, o.yt), Object.assign({ from: 'y', to: 'e', label: 'reads' }, o.ye)];
  const M = (stale, writes, tone) => [{ label: 'stale reads', value: stale, tone }, { label: 'writes to city', value: writes }];

  AFG.lesson({
    id: 'ng-effect-linked',
    lead: '<code>effect()</code> runs code when signals it reads change: use it for side effects such as saving to storage or drawing a chart. <code>linkedSignal()</code> is a writable signal whose value resets from a source signal: use it for state like "the selected city" that the user can change, but that must reset when the country changes.',
    why: 'Copying one signal into another with an effect looks like it works, but effects run later, during change detection. Until then every reader sees the old, mismatched value, and each copy can cost another change-detection round, or loop. <code>linkedSignal</code> recalculates the moment it is read, so the value is never out of step with its source.',

    visual: {
      captions: [
        'Country is NZ and city is Auckland in both. Left: an effect wrote the first city into a plain signal. Right: <code>linkedSignal</code> derived it, with no write.',
        'The user picks Wellington. Both are writable, so <code>city.set(\'Wellington\')</code> works the same. On the right, the save effect runs: that is a real side effect.',
        '<code>country.set(\'AU\')</code>, and the same click handler reads <code>city()</code> to price shipping. Left still says Wellington, because the effect has not run yet. Right recalculates on read and says Sydney.',
        'Later, during change detection, the left effect runs and writes Sydney: one more write, and the wrong shipping price is already calculated. The right side did all of this with no extra writes.'
      ],
      lanes: [
        { label: 'signal + effect that copies (✗)', type: 'flow', steps: [
          { h: H, meters: M(0, 1), nodes: A({ c: { val: 'NZ' }, e: { val: 'ran 1×' }, y: { val: 'Auckland' }, t: { val: 'Auckland' } }), edges: eA({}) },
          { meters: M(0, 2), nodes: A({ c: { val: 'NZ', s: 'dim' }, e: { val: 'ran 1×', s: 'dim' }, y: { val: 'Wellington', s: 'hot' }, t: { val: 'Wellington', s: 'ok' } }), edges: eA({ ce: { s: 'dim' }, ey: { s: 'dim' }, yt: { s: 'pulse' } }) },
          { meters: M(1, 2, 'bad'), nodes: A({ c: { val: 'AU', s: 'hot' }, e: { val: 'scheduled', s: 'dim' }, y: { val: 'Wellington', s: 'bad' }, t: { val: 'Wellington', s: 'bad' } }), edges: eA({ ce: { s: 'pulse' }, ey: { s: 'dim' }, yt: { s: 'dim' } }) },
          { meters: M(1, 3, 'bad'), nodes: A({ c: { val: 'AU' }, e: { val: 'ran 2×', s: 'hot' }, y: { val: 'Sydney', s: 'ok' }, t: { val: 'Sydney', s: 'ok' } }), edges: eA({ ey: { s: 'pulse' }, yt: { s: 'pulse' } }) }
        ] },
        { label: 'linkedSignal (✓)', type: 'flow', steps: [
          { h: H, meters: M(0, 0), nodes: B({ c: { val: 'NZ' }, y: { val: 'Auckland' }, e: { val: 'saved' }, t: { val: 'Auckland' } }), edges: eB({}) },
          { meters: M(0, 1), nodes: B({ c: { val: 'NZ', s: 'dim' }, y: { val: 'Wellington', s: 'hot' }, e: { val: 'saved', s: 'ok' }, t: { val: 'Wellington', s: 'ok' } }), edges: eB({ cy: { s: 'dim' }, yt: { s: 'pulse' }, ye: { s: 'pulse' } }) },
          { meters: M(0, 1, 'good'), nodes: B({ c: { val: 'AU', s: 'hot' }, y: { val: 'Sydney', s: 'ok' }, e: { val: 'saved', s: 'dim' }, t: { val: 'Wellington', s: 'dim' } }), edges: eB({ cy: { s: 'pulse' }, yt: { s: 'dim' }, ye: { s: 'dim' } }) },
          { meters: M(0, 1, 'good'), nodes: B({ c: { val: 'AU' }, y: { val: 'Sydney' }, e: { val: 'saved', s: 'ok' }, t: { val: 'Sydney', s: 'ok' } }), edges: eB({ yt: { s: 'pulse' }, ye: { s: 'pulse' } }) }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').controller('ShippingCtrl', function ($scope) {
  var vm = this;
  vm.country = 'NZ';

  // resets city when country changes; runs on a later digest pass,
  // so code that reads vm.city right after setting vm.country sees the old city
  $scope.$watch('vm.country', function (country) {
    vm.city = CITIES[country][0];
  });

  // side effect: save every change
  $scope.$watch('vm.city', function (city) {
    localStorage.setItem('city', city);
  });
});` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, computed, effect, linkedSignal, signal } from '@angular/core';

const CITIES: Record<string, string[]> = {
  NZ: ['Auckland', 'Wellington'],
  AU: ['Sydney', 'Melbourne']
};

@Component({
  selector: 'app-shipping',
  template: \`
    @for (c of countries; track c) {
      <button (click)="country.set(c)">{{ c }}</button>
    }
    <select [value]="city()" (change)="pick($event)">
      @for (c of cities(); track c) { <option [value]="c">{{ c }}</option> }
    </select>
  \`
})
export class Shipping {
  countries = Object.keys(CITIES);
  country = signal('NZ');
  cities = computed(() => CITIES[this.country()]);

  // writable, and resets to the first city whenever cities() changes
  city = linkedSignal(() => this.cities()[0]);

  constructor() {
    // a real side effect: nothing in the app reads what it writes
    effect(() => localStorage.setItem('city', this.city()));
  }

  pick(e: Event) {
    this.city.set((e.target as HTMLSelectElement).value);
  }
}` },
      { label: 'Keep the old pick', lang: 'ts', src: `// The list reloads (new array, maybe the same cities).
// Keep the user's choice if it is still offered, else fall back to the first.
city = linkedSignal<string[], string>({
  source: this.cities,
  computation: (cities, previous) =>
    cities.find(c => c === previous?.value) ?? cities[0]
});` },
      { label: 'effect cleanup', lang: 'ts', src: `effect((onCleanup) => {
  const userId = this.userId();   // read here, not in the timer, so the effect tracks it
  const timer = setInterval(() => this.poll(userId), 5000);
  // runs before the next run and when the component is destroyed
  onCleanup(() => clearInterval(timer));
});` }
    ],

    tips: [
      'Ask "does anything read what this effect writes?" If yes, it should be <code>computed</code> or <code>linkedSignal</code>. <b>Why:</b> an effect that feeds other signals adds a delay, an extra change-detection round, and a risk of loops.',
      'Good effects talk to the outside world: <code>localStorage</code>, analytics, a canvas or chart library, a <code>document.title</code>. <b>Why:</b> those are things Angular templates cannot do, and nothing else in the app depends on the timing.',
      'Create effects in a constructor or field initializer, or pass <code>{ injector }</code>. <b>Why:</b> an effect needs an injection context so Angular can destroy it with its component; outside one it throws.',
      'Return cleanup through <code>onCleanup</code> for timers, sockets and listeners. <b>Why:</b> the effect may run many times; without cleanup each run leaves another interval or listener running.',
      'Use the <code>{ source, computation }</code> form of <code>linkedSignal</code> when the reset should depend on the old value. <b>Why:</b> <code>previous</code> lets you keep the user\'s choice when it is still valid instead of always jumping back to the first item.'
    ],

    gotcha: 'An effect reads a signal and writes back into one it also reads (directly or through a computed). <b>Why:</b> each write schedules the effect again, so it can loop forever or flicker. If you really need to read something without depending on it, wrap that read in <code>untracked()</code>, but first check whether a <code>computed</code> or <code>linkedSignal</code> removes the effect entirely.',

    quiz: [
      { q: 'You need a "selected city" the user can change, which resets when the country changes. What fits best?', options: ['computed()', 'signal() plus an effect() that copies', 'linkedSignal()', 'A getter'], answer: 2, why: 'linkedSignal is writable like a signal but recalculates from its source when the source changes. computed is read-only; an effect copy runs late.' },
      { q: 'Right after <code>country.set(\'AU\')</code>, the same handler reads <code>city()</code>. With an effect that copies, what does it get?', options: ['The new city', 'The old city: the effect has not run yet', 'undefined', 'An error'], answer: 1, why: 'Effects run later, during change detection. Until then the copied signal still holds the old value. linkedSignal recalculates on read, so it is never behind.' },
      { q: 'Which is a good use of effect()?', options: ['Saving a value to localStorage', 'Calculating a total from two signals', 'Keeping a form field in sync with another signal', 'Resetting a selection when a list changes'], answer: 0, why: 'Effects are for side effects that leave the signal graph. The other three are derived state: computed or linkedSignal.' }
    ]
  });
})();
