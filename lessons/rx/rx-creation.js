/* Timing model: everything is subscribed at t 0, and 1 tick = 10 ms (the axis is 1 second).
   of() emits synchronously at subscribe time; its marbles are drawn at 2, 7, 12 only so they stay readable.
   The fetch promise resolves at 45. interval(250) emits at 25, 50, 75, 100. timer(300) emits 0 at 30, then completes.
   from() and timer() complete at the same moment as their value; the bars are drawn 3 ticks later to stay readable.
   The user clicks at 20, 45 and 80. */
(function () {
  const live = (n, tone) => [{ label: 'still running', value: n, tone }];

  AFG.lesson({
    id: 'rx-creation',
    lead: 'Before you can <code>pipe()</code> anything you need a stream. Five creation functions cover most cases, and the key difference is <b>when they emit</b> and <b>whether they ever complete</b>.',
    why: 'A stream that completes cleans itself up. One that never completes (<code>interval</code>, <code>fromEvent</code>) runs until someone unsubscribes, so if you forget, the timer keeps firing and the click listener stays attached after the component is gone. Knowing which is which tells you where cleanup is needed.',

    visual: {
      interval: 1900,
      steps: [
        { t: 0, meters: live(5),
          caption: 'All five are subscribed at 0. The axis is one second. The meter counts subscriptions that have not finished yet.',
          streams: [
            { label: 'of', op: 'of(1, 2, 3)', items: [{ t: 2, v: 1 }, { t: 7, v: 2 }, { t: 12, v: 3 }, { t: 15, k: 'c' }] },
            { label: 'from', op: 'from(fetch(url))', items: [{ t: 45, v: 'res' }, { t: 48, k: 'c' }] },
            { label: 'interval', op: 'interval(250)', items: [{ t: 25, v: 0 }, { t: 50, v: 1 }, { t: 75, v: 2 }, { t: 100, v: 3 }] },
            { label: 'timer', op: 'timer(300)', items: [{ t: 30, v: 0 }, { t: 33, k: 'c' }] },
            { label: 'fromEvent', op: "fromEvent(button, 'click')", items: [{ t: 20, v: 'ev' }, { t: 45, v: 'ev' }, { t: 80, v: 'ev' }] }
          ] },
        { t: 16, meters: live(4),
          caption: '<code>of(1, 2, 3)</code> emitted all three and completed <b>synchronously</b>, during the subscribe call itself (spread out here only so you can read them).' },
        { t: 35, meters: live(3),
          caption: 'A click at 20. <code>interval</code> waits one full period before its first value (0 at 250 ms). <code>timer(300)</code> emits 0 once at 300 ms and completes.' },
        { t: 55, meters: live(2),
          caption: 'The fetch Promise resolves at 450 ms: <code>from()</code> emits its one value and completes. Given an array, <code>from()</code> would emit each item synchronously, like <code>of</code>.' },
        { t: 100, meters: live(2, 'bad'),
          caption: '<code>interval</code> and <code>fromEvent</code> never complete. They keep running until you unsubscribe, which is why they need <code>takeUntilDestroyed()</code> or the async pipe.' }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `function ClockCtrl($scope, $element, $interval, $timeout, $q) {
  var tick = $interval(update, 250);            // like interval(250)
  $timeout(showHint, 300);                      // like timer(300)
  $q.when(42).then(use);                        // like from(promise): async, unlike of(42)
  $element.on('click', onClick);                // like fromEvent

  // every one that does not finish on its own needs manual cleanup
  $scope.$on('$destroy', function () {
    $interval.cancel(tick);
    $element.off('click', onClick);
  });
}` },
    { label: 'Angular v22', lang: 'ts', src: `import { Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { of, from, interval, timer, fromEvent } from 'rxjs';

@Component({ selector: 'app-demo', template: '' })
export class Demo {
  tick = 0;

  constructor() {
    of(1, 2, 3).subscribe(console.log);                  // sync, completes
    from(fetch('/api/ping')).subscribe(console.log);     // one value, completes
    timer(300).subscribe(() => this.showHint());         // one 0 after 300 ms, completes

    // never complete: tie them to the component's lifetime
    interval(250).pipe(takeUntilDestroyed())
      .subscribe(n => this.tick = n);
    fromEvent(document, 'keydown').pipe(takeUntilDestroyed())
      .subscribe(e => this.onKey(e as KeyboardEvent));
  }

  showHint() { /* ... */ }
  onKey(e: KeyboardEvent) { /* ... */ }
}` },
    { label: 'timer variants', lang: 'ts', src: `import { interval, switchMap, timer } from 'rxjs';

timer(300)          // 0 after 300 ms, then complete
timer(0, 1000)      // 0 now, then 1, 2, 3... every second; never completes
interval(1000)      // 0 after 1 s, then 1, 2, 3...; never completes

// "poll now, then every 30 s" is timer(0, 30000), not interval(30000)
timer(0, 30_000).pipe(switchMap(() => this.http.get('/api/status')))` }
    ],

    tips: [
      'Use <code>timer(0, period)</code> when you want the first value right away. <b>Why:</b> <code>interval(period)</code> waits a full period first, so a 30-second poll leaves the screen empty for 30 seconds.',
      '<code>of([1, 2, 3])</code> emits <b>one</b> value (the array); <code>from([1, 2, 3])</code> emits three. <b>Why:</b> <code>of</code> emits its arguments as they are, <code>from</code> unpacks an array, Promise or other iterable.',
      'In Angular, use template events like <code>(click)</code> for your own elements and keep <code>fromEvent</code> for things like <code>document</code> or <code>window</code>. <b>Why:</b> Angular removes template listeners for you when the view is destroyed; a <code>fromEvent</code> listener stays attached until you unsubscribe.',
      'Wrapping a Promise with <code>from()</code> does not make it lazy. <b>Why:</b> <code>fetch()</code> already started when you called it; use <code>defer(() => fetch(url))</code> if the request should wait for a subscriber.'
    ],

    gotcha: '<code>of()</code> and <code>from(array)</code> are <b>synchronous</b>. <code>let x; of(1).subscribe(v => x = v); console.log(x);</code> logs <code>1</code>, not <code>undefined</code>. Code that assumes "the callback runs later", like a Promise\'s <code>.then()</code> always does, can run in the wrong order.',

    quiz: [
      { q: 'Which of these never completes on its own?', options: ['of(1, 2, 3)', 'timer(500)', "fromEvent(window, 'resize')", 'from([1, 2])'], answer: 2, why: 'fromEvent keeps listening for events until you unsubscribe. of, from(array) and timer(500) each emit a fixed number of values and then complete.' },
      { q: 'You need to poll an API immediately and then every 10 seconds. Which source fits?', options: ['interval(10000)', 'timer(0, 10000)', 'timer(10000)', 'of(10000)'], answer: 1, why: 'timer(0, 10000) emits 0 right away and then every 10 s. interval(10000) waits 10 s before its first value; timer(10000) emits only once.' },
      { q: 'What does from([1, 2, 3]) emit?', options: ['1, then 2, then 3, then completes', 'The array [1, 2, 3] once', 'Nothing until a value is pushed with next()', '1, 2, 3 repeating every second'], answer: 0, why: 'from() unpacks an array into separate values, emitted synchronously one after another, and then completes. of([1, 2, 3]) would emit the array as one value.' }
    ]
  });
})();
