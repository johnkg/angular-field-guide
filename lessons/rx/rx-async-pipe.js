/* Timing model: both components subscribe to interval(200) at t 0 (1 tick = 10 ms), so it emits at 20, 40, 60, 80, 100.
   The user navigates away at t 50 and the component is destroyed. Struck-out marbles were never produced. */
AFG.lesson({
  id: 'rx-async-pipe',
  lead: 'Calling <code>.subscribe()</code> yourself means <b>you</b> must unsubscribe. The <code>async</code> pipe subscribes for the template and unsubscribes on its own when the component is destroyed.',
  why: 'A subscription does not end when its component does. Forget to unsubscribe and the stream keeps running in the background: timers keep ticking, callbacks keep running against a dead component, and every visit to the page adds one more. That is a memory leak, and with HTTP or WebSocket streams it is also wasted network traffic.',

  visual: {
    interval: 1800,
    captions: [
      'Two components show the same ticker, <code>interval(200)</code>. Left: <code>.subscribe()</code> in <code>ngOnInit</code>. Right: <code>{{ tick$ | async }}</code>.',
      'Ticks 0 and 1 arrive. Both screens update; so far they look identical.',
      'At 50 the user navigates away and both components are destroyed. The async pipe unsubscribes; the manual subscription is still open.',
      'Left: the timer keeps firing and the callback keeps running on a component that is gone. Right: the timer was stopped, so ticks 2 and 3 never happen.',
      'The user opens the page again. Left now has <b>two</b> subscriptions running, and each visit adds another. Right is back to exactly one.'
    ],
    lanes: [
      { label: '.subscribe() in ngOnInit', type: 'marbles', steps: [
        { t: 0, meters: [{ label: 'subscriptions', value: 1 }], streams: [
          { label: 'tick$', op: 'interval(200)', items: [{ t: 20, v: 0 }, { t: 40, v: 1 }, { t: 60, v: 2 }, { t: 80, v: 3 }, { t: 100, v: 4 }] },
          { label: 'callback', op: 'tick$.subscribe(v => this.n.set(v))', items: [{ t: 20, v: 0 }, { t: 40, v: 1 }, { t: 60, v: 2 }, { t: 80, v: 3 }, { t: 100, v: 4 }] }
        ] },
        { t: 45 },
        { t: 52, meters: [{ label: 'subscriptions', value: 1, tone: 'bad' }] },
        { t: 85 },
        { t: 100, meters: [{ label: 'subscriptions', value: 2, tone: 'bad' }] }
      ] },
      { label: '| async', type: 'marbles', steps: [
        { t: 0, meters: [{ label: 'subscriptions', value: 1 }], streams: [
          { label: 'tick$', op: 'interval(200)', items: [{ t: 20, v: 0 }, { t: 40, v: 1 }, { t: 60, v: 2, k: 'x' }, { t: 80, v: 3, k: 'x' }, { t: 100, v: 4, k: 'x' }] },
          { label: 'view', op: '{{ tick$ | async }}', items: [{ t: 20, v: 0 }, { t: 40, v: 1 }] }
        ] },
        { t: 45 },
        { t: 52, meters: [{ label: 'subscriptions', value: 0, tone: 'good' }] },
        { t: 85 },
        { t: 100, meters: [{ label: 'subscriptions', value: 1, tone: 'good' }] }
      ] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x', lang: 'ts', src: `// same leak, older API: $interval keeps running after the view is gone
function TickerCtrl($scope, $interval) {
  var vm = this;
  vm.n = 0;
  var stop = $interval(function () { vm.n++; }, 200);

  // without this, every visit to the page adds another timer
  $scope.$on('$destroy', function () { $interval.cancel(stop); });
}` },
    { label: 'Angular v22: leak', lang: 'ts', src: `@Component({
  selector: 'app-ticker',
  template: \`<p>{{ n() }}</p>\`
})
export class Ticker implements OnInit {
  n = signal(0);

  ngOnInit() {
    // nobody ever unsubscribes: this keeps running after destroy
    interval(200).subscribe(v => this.n.set(v));
  }
}` },
    { label: 'Angular v22: async pipe', lang: 'ts', src: `import { Component } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { interval } from 'rxjs';

@Component({
  selector: 'app-ticker',
  imports: [AsyncPipe],
  template: \`<p>{{ tick$ | async }}</p>\`
})
export class Ticker {
  // subscribed by the template, unsubscribed when the component is destroyed
  tick$ = interval(200);
}` },
    { label: 'Angular v22: toSignal', lang: 'ts', src: `import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval } from 'rxjs';

@Component({
  selector: 'app-ticker',
  template: \`<p>{{ tick() }}</p>\`
})
export class Ticker {
  // also unsubscribes on destroy; read it like any signal, in templates or computed()
  tick = toSignal(interval(200), { initialValue: 0 });
}` }
  ],

  tips: [
    'Prefer <code>| async</code> (or <code>toSignal</code>) over <code>.subscribe()</code> for anything you only display. <b>Why:</b> the subscription is tied to the component, so there is nothing to forget and nothing to leak.',
    'The async pipe also marks the component for check on every new value. <b>Why:</b> with OnPush components, or in a zoneless app (the default since v21), a plain field set inside a manual <code>.subscribe()</code> callback may not appear until something else triggers a check.',
    'If you really need <code>.subscribe()</code> (to call a method, not to display), add <code>takeUntilDestroyed()</code> before it (in the constructor; in <code>ngOnInit</code> pass it an injected <code>DestroyRef</code>). <b>Why:</b> it completes the stream when the component is destroyed, which is the same safety net the async pipe gives you.',
    'Before the first value, <code>x$ | async</code> returns <code>null</code>. <b>Why:</b> your template must cope with it, for example <code>@if (user$ | async; as user)</code>, or you get "cannot read properties of null" on first render.'
  ],

  gotcha: 'Every <code>| async</code> is its own subscription. Writing <code>{{ (user$ | async)?.name }}</code> and <code>{{ (user$ | async)?.email }}</code> on an <code>HttpClient</code> Observable sends <b>two</b> requests. Subscribe once with <code>@let user = user$ | async;</code> and read <code>user</code> everywhere below it.',

  quiz: [
    { q: 'A component calls interval(1000).subscribe(...) in ngOnInit and never unsubscribes. What happens after you navigate away?', options: ['The interval stops when the component is destroyed', 'The interval keeps running and the callback keeps firing', 'Angular throws an error', 'The interval pauses until you come back'], answer: 1, why: 'Destroying a component does not touch subscriptions it made by hand. The timer stays alive until someone unsubscribes, so it leaks.' },
    { q: 'What does the async pipe do when its component is destroyed?', options: ['Nothing; you must call unsubscribe', 'It completes the source Observable for every subscriber', 'It caches the last value for next time', 'It unsubscribes its own subscription'], answer: 3, why: 'The async pipe unsubscribes from the Observable it subscribed to. Other subscribers to the same source are not affected.' },
    { q: 'A template uses user$ | async three times on an HttpClient Observable. How many requests are sent?', options: ['Three', 'One', 'One, then two cached', 'None until you call subscribe()'], answer: 0, why: 'Each async pipe subscribes separately, and HttpClient Observables are cold: every subscription sends its own request. Use @let or toSignal to subscribe once.' }
  ]
});
