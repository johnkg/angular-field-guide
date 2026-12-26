/* Sample timings (ms, illustrative). One script schedules eight pieces of work; the bars show when each runs.
   Order follows rxjs 7.8.2 source: queueScheduler with no delay runs synchronously; asapScheduler flushes in a
   Promise.resolve().then microtask; asyncScheduler uses setInterval; animationFrameScheduler uses requestAnimationFrame.
   asap before Promise and async before setTimeout because each was scheduled first. rAF after the 0 ms timers is typical,
   not guaranteed: a frame can be due first, and hidden tabs pause rAF. */
(function () {
  const B = (k, label, start, kind, note) => ({ k, label, start, end: start + 0.6, kind, note });
  const queued = [
    { k: 'sc', label: 'script', start: 0, end: 4, kind: 'idle' },
    B('of', '2 of()', 0.6, 'idle'), B('qu', '3 queue', 1.6, 'idle'),
    B('as', '5 asap', 4.2, 'idle', 'queued'), B('pr', '6 Promise', 4.8, 'idle', 'queued'),
    B('ay', '7 async', 6.2, 'idle', 'queued'), B('st', '8 setTimeout', 6.8, 'idle', 'queued'),
    B('fr', '9 frame', 16.2, 'idle', 'queued')
  ];
  const run = (keys, kind, note) => (b) => keys.includes(b.k) ? Object.assign({}, b, { kind, note }) : b;
  const s1 = queued;
  const s2 = s1.map(run(['sc', 'of', 'qu'], 'js')).map((b) => b.k === 'sc' ? Object.assign({}, b, { note: '1 … 4' }) : b);
  const s3 = s2.map(run(['as', 'pr'], 'defer', 'microtask'));
  const s4 = s3.map(run(['ay', 'st'], 'net', 'macrotask'));
  const s5 = s4.map(run(['fr'], 'render', 'next frame'));
  const M = (logged, micro, timers, frames) => [{ label: 'logged up to', value: logged }, { label: 'microtasks', value: micro }, { label: 'timers', value: timers }, { label: 'frame callbacks', value: frames }];

  AFG.lesson({
    id: 'rx-schedulers',
    lead: 'A scheduler decides <b>when</b> RxJS runs a piece of work: right now (no scheduler, or <code>queueScheduler</code>), in a microtask (<code>asapScheduler</code>), in a timer macrotask (<code>asyncScheduler</code>) or just before the next paint (<code>animationFrameScheduler</code>). <code>observeOn</code> moves where values are delivered; <code>subscribeOn</code> moves when the subscription starts.',
    why: 'Timing bugs come from assuming the wrong one: code after <code>subscribe()</code> that expects a value <code>of()</code> already delivered, a <code>delay(0)</code> that lets the browser paint a flash of the old state, or a socket handler that repaints a chart 30 times per frame. Knowing the queue each scheduler uses tells you what has already happened when your code runs.',

    visual: {
      interval: 2300,
      captions: [
        'Sample timings. One script makes nine logs (numbered in the order they typically print). Faint bars are work that is waiting in a queue.',
        'Synchronous first: <code>of()</code> delivers during <code>subscribe()</code>, and <code>queueScheduler</code> with no delay runs on the spot. Only then does the script log 4 and end.',
        'The stack is empty, so microtasks drain: <code>asapScheduler</code> (rxjs flushes it in a <code>Promise.resolve().then</code>) and then the plain <code>Promise</code>, in the order they were queued. No timer and no paint can run before these.',
        'Then timers: <code>asyncScheduler</code> uses <code>setInterval</code>, so it is a macrotask like <code>setTimeout</code>, and runs before it only because it was scheduled first. <code>delay</code>, <code>debounceTime</code>, <code>timer</code> and <code>interval</code> all default to it.',
        '<code>animationFrameScheduler</code> waits for <code>requestAnimationFrame</code>, once per frame just before the browser paints, so it typically logs last (a frame can be due before a 0 ms timer, and hidden tabs pause it).'
      ],
      steps: [
        { total: 24, unit: 'ms', cursor: 0, meters: M('—', 2, 2, 1), bars: s1 },
        { cursor: 4, meters: M(4, 2, 2, 1), bars: s2 },
        { cursor: 5.4, meters: M(6, 0, 2, 1), bars: s3 },
        { cursor: 7.4, meters: M(8, 0, 0, 1), bars: s4 },
        { cursor: 16.8, meters: M(9, 0, 0, 0), bars: s5 }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// AngularJS had its own queues, all tied to the digest
$scope.$evalAsync(fn);    // after the current function, in this digest
                          // (outside a digest, it schedules one with setTimeout)
$q.resolve().then(fn);    // $q callbacks also go through $evalAsync
$timeout(fn);             // setTimeout, then a full $apply: a macrotask
$scope.$applyAsync(fn);   // batches calls into one digest, a little later

// RxJS schedulers line up only roughly like this:
// $evalAsync ≈ asapScheduler, $timeout ≈ asyncScheduler,
// $applyAsync ≈ "collect, then one update" (auditTime)` },
      { label: 'Angular v22: the order', lang: 'ts', src: `import { animationFrameScheduler, asapScheduler, asyncScheduler, of, queueScheduler } from 'rxjs';

const log = (s: string) => console.log(s);

log('1 sync start');
of('2 of').subscribe(log);                          // sync, during subscribe
queueScheduler.schedule(() => log('3 queue'));      // sync (no delay)
asapScheduler.schedule(() => log('5 asap'));        // microtask
Promise.resolve().then(() => log('6 promise'));     // microtask
asyncScheduler.schedule(() => log('7 async'));      // setInterval macrotask
setTimeout(() => log('8 setTimeout'));              // macrotask
animationFrameScheduler.schedule(() => log('9 frame'));  // before next paint, typically last
log('4 sync end');` },
      { label: 'observeOn vs subscribeOn', lang: 'ts', src: `import { asapScheduler, asyncScheduler, from, observeOn, subscribeOn } from 'rxjs';

// subscribeOn: the subscription itself (and the source's synchronous
// work) starts later, in a macrotask; the caller is not blocked
from(bigArray).pipe(subscribeOn(asyncScheduler)).subscribe(render);

// observeOn: the source runs now; each value is DELIVERED later,
// here as a microtask, after the current code has finished
from(bigArray).pipe(observeOn(asapScheduler)).subscribe(render);` },
      { label: 'One update per frame', lang: 'ts', src: `import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { animationFrameScheduler, auditTime } from 'rxjs';

@Component({
  selector: 'app-price-chart',
  template: \`<canvas #chart width="600" height="200"></canvas>\`
})
export class PriceChart {
  private canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('chart');

  constructor() {
    // a socket feed can push many messages per frame
    inject(PriceFeed).prices$.pipe(
      // keep the latest one, delivered once per frame, just before paint
      auditTime(0, animationFrameScheduler),
      takeUntilDestroyed()
    ).subscribe(prices => this.draw(prices));
  }

  private draw(prices: number[]) { /* repaint this.canvas() */ }
}` }
    ],

    tips: [
      'With no scheduler, <code>of</code>, <code>from(array)</code> and a <code>BehaviorSubject</code> deliver synchronously inside <code>subscribe()</code>. <b>Why:</b> the line after <code>subscribe</code> already sees the value, which is why <code>toSignal(behavior$, { requireSync: true })</code> works.',
      '<code>delay(0)</code> and <code>timer(0)</code> are timer macrotasks, not microtasks. <b>Why:</b> the browser may paint in between, so a "wait a tick" with <code>delay(0)</code> can show one frame of the old state.',
      'Use <code>asapScheduler</code> when you need "after this code, before anything is painted". <b>Why:</b> microtasks all run before the next timer and the next render, so the user never sees the in-between state.',
      'Use <code>auditTime(0, animationFrameScheduler)</code> for sources that can emit many times per frame, such as a socket feed that repaints a chart. <b>Why:</b> the user sees one picture per frame, so the extra repaints are wasted work. <code>scroll</code> and <code>resize</code> do not need it: browsers already send them about once per frame.',
      '<code>queueScheduler</code> exists for recursion. <b>Why:</b> work it schedules from inside its own task waits until that task ends instead of running nested, so a task that reschedules itself loops without growing the call stack.'
    ],

    gotcha: '<code>observeOn(animationFrameScheduler)</code> does not throttle. Every value is still delivered, just in the next frame, so 20 socket messages in one frame still mean 20 repaints in a row. To keep only the last one per frame, use <code>auditTime(0, animationFrameScheduler)</code>.',

    quiz: [
      { q: 'Which runs first: <code>asyncScheduler.schedule(a)</code> or <code>Promise.resolve().then(b)</code>, scheduled in that order?', options: ['a, because it was scheduled first', 'b, because a Promise callback is a microtask and asyncScheduler uses a timer', 'They run at the same time', 'It depends on the browser'], answer: 1, why: 'asyncScheduler uses setInterval, a macrotask. All microtasks, including Promise callbacks, run before the next macrotask, whatever order they were scheduled in.' },
      { q: 'What does <code>debounceTime(300)</code> use to wait, by default?', options: ['requestAnimationFrame', 'A microtask', 'Nothing; it is synchronous', 'asyncScheduler, which is a setInterval timer'], answer: 3, why: 'Time-based operators (delay, debounceTime, throttleTime, timer, interval) default to asyncScheduler. That is also why marble tests replace it with virtual time.' },
      { q: 'You want a long synchronous source not to block the code that subscribes. Which operator?', options: ['subscribeOn(asyncScheduler)', 'observeOn(asyncScheduler)', 'observeOn(queueScheduler)', 'share()'], answer: 0, why: 'subscribeOn delays the subscription itself, so the source starts in a later task. observeOn only delays delivery: the source would still run immediately and block.' }
    ]
  });
})();
