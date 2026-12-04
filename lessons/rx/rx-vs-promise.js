/* Timing model: both ask the same price feed at t 0. The first price arrives at 20, then a new one every 20 ticks.
   The Observable is take(4), so it completes the moment the 4th value is emitted, at 80;
   the bar is drawn at 82 only so it stays readable. The Promise settles once, at 20. */
AFG.lesson({
  id: 'rx-vs-promise',
  lead: 'A Promise gives you <b>one value, once</b>. An Observable can give you <b>many values over time</b>, then say it is finished. It also does nothing until someone subscribes, and you can cancel it.',
  why: 'If you treat a live feed (prices, notifications, form changes) as a Promise, you get the first value and then silence: the screen shows a stale price and nobody notices. And a Promise cannot be cancelled, so a request started for a page the user already left still finishes and runs its callback.',

  visual: {
    interval: 1800,
    captions: [
      'Same question on both sides: "what is the price?" A Promise can answer once. An Observable can keep answering.',
      'At 20 the first price arrives. The Promise resolves with 42 and is now <b>settled</b> for good. The Observable emits 42 too.',
      'The price changes to 43. The Observable pushes it. The Promise cannot: to see 43 you would have to start a whole new request.',
      'Two more prices arrive. The Observable delivered four values; the Promise is still stuck on 42.',
      'Right after the fourth price, <code>take(4)</code> <b>completes</b> the Observable (the bar), so subscribers know no more values are coming. A Promise has no "more coming" idea at all.'
    ],
    lanes: [
      { label: 'Promise', type: 'marbles', steps: [
        { t: 0, meters: [{ label: 'values received', value: 0 }], streams: [
          { label: 'promise', op: "fetch('/api/price').then(r => r.json())", items: [{ t: 20, v: 42 }] }
        ] },
        { t: 25, meters: [{ label: 'values received', value: 1 }] },
        { t: 45, meters: [{ label: 'values received', value: 1, tone: 'bad' }] },
        { t: 81 },
        { t: 100 }
      ] },
      { label: 'Observable', type: 'marbles', steps: [
        { t: 0, meters: [{ label: 'values received', value: 0 }], streams: [
          { label: 'price$', op: 'prices$.pipe(take(4))', items: [{ t: 20, v: 42 }, { t: 40, v: 43 }, { t: 60, v: 41 }, { t: 80, v: 44 }, { t: 82, k: 'c' }] }
        ] },
        { t: 25, meters: [{ label: 'values received', value: 1 }] },
        { t: 45, meters: [{ label: 'values received', value: 2, tone: 'good' }] },
        { t: 81, meters: [{ label: 'values received', value: 4, tone: 'good' }] },
        { t: 100 }
      ] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x ($q)', lang: 'ts', src: `// one answer per call: to "stream" you poll and wire it up yourself
function PriceCtrl($http, $interval, $scope) {
  var vm = this;
  function load() {
    $http.get('/api/price').then(function (r) { vm.price = r.data; });
  }
  load();
  var poll = $interval(load, 5000);
  $scope.$on('$destroy', function () { $interval.cancel(poll); });
}` },
    { label: 'Angular v22', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { PriceService } from './price.service';

@Component({
  selector: 'app-price',
  imports: [AsyncPipe],
  template: \`<p>Price: {{ price$ | async }}</p>\`
})
export class Price {
  // lazy: nothing runs until the async pipe subscribes,
  // and it unsubscribes (cancels) when the component is destroyed
  price$ = inject(PriceService).prices$;
}` },
    { label: 'Converting', lang: 'ts', src: `import { firstValueFrom, from } from 'rxjs';

// Observable -> Promise (one value is all you want, e.g. in an async function)
const user = await firstValueFrom(this.http.get<User>('/api/user'));

// Promise -> Observable (to use it in a pipe())
const config$ = from(fetch('/config.json').then(r => r.json()));` }
  ],

  tips: [
    'An Observable is <b>lazy</b>: <code>this.http.get(...)</code> on its own sends nothing. A Promise is <b>eager</b>: <code>fetch()</code> starts the moment you call it. <b>Why:</b> you can build an Observable pipeline in a field initializer for free; the work starts only when the template or code subscribes.',
    'Unsubscribing cancels. For <code>HttpClient</code> it aborts the in-flight request. <b>Why:</b> when the user leaves the page, the request and its callback are stopped instead of updating a screen that no longer exists.',
    'Need a Promise? Use <code>firstValueFrom</code> or <code>lastValueFrom</code>. <code>.toPromise()</code> is deprecated in RxJS 7. <b>Why:</b> the new functions say which value you want, and they reject with an <code>EmptyError</code> if the stream completes with no value instead of quietly resolving <code>undefined</code>.',
    'For a one-shot call in an <code>async</code> function, a Promise is fine. <b>Why:</b> RxJS pays off when values keep coming or you need cancel, retry or combine; forcing it onto a single await only adds noise.'
  ],

  gotcha: '<code>await lastValueFrom(stream$)</code> waits for the stream to <b>complete</b>. On a stream that never completes (<code>interval</code>, <code>fromEvent</code>, a store selector) it never resolves, and your code silently stops at that line. Use <code>firstValueFrom</code>, or add <code>take(1)</code>, when you only need the current value.',

  quiz: [
    { q: 'A price feed sends a new value every few seconds. What does a Promise-based wrapper give you?', options: ['Every new price', 'Only the first price, then nothing', 'An error after the second price', 'The latest price on each .then()'], answer: 1, why: 'A Promise settles exactly once. Later values from the feed have nowhere to go; you would need a new Promise for each one.' },
    { q: 'You write user$ = this.http.get(\'/api/user\') and never subscribe. How many requests are sent?', options: ['One, immediately', 'One, on first change detection', 'Two', 'None'], answer: 3, why: 'HttpClient Observables are lazy (cold). No request is sent until something subscribes, such as the async pipe or .subscribe().' },
    { q: 'Which RxJS 7 function replaces the deprecated .toPromise() when you only need the first value?', options: ['firstValueFrom', 'lastValueFrom', 'from', 'of'], answer: 0, why: 'firstValueFrom resolves with the first value and unsubscribes. lastValueFrom waits for completion; from and of create Observables, they do not make Promises.' }
  ]
});
