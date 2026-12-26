/* Timing model (checked with rxjs 7.8.2 TestScheduler): source = interval(15).pipe(take(4)), cold, so each connection starts
   its own timer: 0 at 15, 1 at 30, 2 at 45, 3 at 60, complete at 60. Subscriber A joins at 0, B at 35, C at 75 (after complete).
   share(): B gets 2, 3; C starts a NEW run (0 at 90). Replay connector + resetOnComplete: false: B gets 1 at 35 (replayed),
   C gets 3 and complete at 75. Same-tick complete bars are drawn 3-4 ticks after the value only so both stay visible. */
(function () {
  const M = (subs, runs, tone) => [{ label: 'subscribers', value: subs }, { label: 'source runs', value: runs, tone }];
  const run1 = [{ t: 15, v: 0 }, { t: 30, v: 1 }, { t: 45, v: 2 }, { t: 60, v: 3 }, { t: 63, k: 'c' }];

  AFG.lesson({
    id: 'rx-hot-cold',
    lead: 'A <b>cold</b> Observable starts its work for each subscriber; a <b>hot</b> one is already producing and you only tune in. <code>share()</code> turns a cold source hot while it has subscribers, and its four options decide what a late subscriber gets and when the source starts over: <code>connector</code>, <code>resetOnError</code>, <code>resetOnComplete</code> and <code>resetOnRefCountZero</code>.',
    why: 'Get it wrong and a component that renders a moment late shows an empty panel because it missed the only value, or a finished request is sent again because someone subscribed after it completed. <code>shareReplay</code> is just one fixed preset of <code>share()</code>; knowing the options lets you pick the behaviour instead of inheriting it.',

    visual: {
      interval: 2200,
      captions: [
        'Sample timings. The source is cold: <code>interval(15).pipe(take(4))</code>, a timer per connection. A joins at 0, B at 35, C at 75 after the source has completed. Left is plain <code>share()</code>, right swaps the connector for a <code>ReplaySubject(1)</code>. Complete bars are drawn just after the last value, at the same tick.',
        'A subscribes, <code>share</code> connects once and the timer starts: 0 at 15, 1 at 30. One subscriber, one run.',
        'B joins at 35. Left: the connector is a plain <code>Subject</code>, so B has missed 0 and 1 and waits for 2. Right: the <code>ReplaySubject(1)</code> hands B the last value, 1, at once. Still one run each.',
        'The source completes at 60 and every subscriber completes with it. Left resets (<code>resetOnComplete</code> defaults to <code>true</code>). Right keeps its <code>ReplaySubject</code>, because we set <code>resetOnComplete: false</code>.',
        'C subscribes at 75. Left: the reset made it cold again, so C <b>starts a second run</b> and gets 0 at 90. Right: C gets the replayed 3 and the complete instantly, and the source never runs again. That right-hand setup is what <code>shareReplay({ bufferSize: 1, refCount: true })</code> is; <code>shareReplay(1)</code> also sets <code>resetOnRefCountZero: false</code>.'
      ],
      lanes: [
        { label: 'share()', type: 'marbles', steps: [
          { t: 0, meters: M(0, 0), streams: [
            { label: 'source', op: 'interval(15).pipe(take(4), share())', items: run1.concat([{ t: 90, v: 0 }]) },
            { label: 'A @0', items: [{ t: 0, k: 's' }].concat(run1) },
            { label: 'B @35', items: [{ t: 35, k: 's' }, { t: 45, v: 2 }, { t: 60, v: 3 }, { t: 63, k: 'c' }] },
            { label: 'C @75', items: [{ t: 75, k: 's' }, { t: 90, v: 0 }] }
          ] },
          { t: 32, meters: M(1, 1) },
          { t: 50, meters: M(2, 1, 'good') },
          { t: 70, meters: M(0, 1) },
          { t: 100, meters: M(1, 2, 'warn') }
        ] },
        { label: 'share({ connector: ReplaySubject(1), resetOnComplete: false })', type: 'marbles', steps: [
          { t: 0, meters: M(0, 0), streams: [
            { label: 'source', op: 'share({ connector: () => new ReplaySubject(1), resetOnComplete: false })', items: run1 },
            { label: 'A @0', items: [{ t: 0, k: 's' }].concat(run1) },
            { label: 'B @35', items: [{ t: 35, k: 's' }, { t: 35, v: 1 }, { t: 45, v: 2 }, { t: 60, v: 3 }, { t: 63, k: 'c' }] },
            { label: 'C @75', items: [{ t: 75, k: 's' }, { t: 75, v: 3 }, { t: 79, k: 'c' }] }
          ] },
          { t: 32, meters: M(1, 1) },
          { t: 50, meters: M(2, 1, 'good') },
          { t: 70, meters: M(0, 1) },
          { t: 100, meters: M(1, 1, 'good') }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// A promise is "hot": $http sends the request when get() is CALLED,
// not when someone calls .then(), and every .then() shares that one result
var p = $http.get('/api/stock/42');      // request starts, .then() or not
p.then(showA);
p.then(showB);                            // same request, same answer

// $rootScope events are hot too: a listener added after the
// $broadcast never hears it (like a plain Subject)
$rootScope.$broadcast('stock:changed', 7);
$scope.$on('stock:changed', fn);          // too late, fn never runs` },
      { label: 'Angular v22: pick the preset', lang: 'ts', src: `import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ReplaySubject, share, timer } from 'rxjs';
import { webSocket } from 'rxjs/webSocket';

@Injectable({ providedIn: 'root' })
export class Stock {
  private http = inject(HttpClient);

  // one GET for everyone, answer kept after it completes, retried after an error
  // (this is exactly shareReplay(1))
  readonly level$ = this.http.get<number>('/api/stock/42').pipe(
    share({
      connector: () => new ReplaySubject<number>(1),
      resetOnError: true,
      resetOnComplete: false,
      resetOnRefCountZero: false
    })
  );

  // live feed: close the socket when nobody listens, but wait 2 s first so
  // a route change (old component out, new one in) does not reconnect
  readonly ticks$ = webSocket<Tick>('wss://example.com/ticks').pipe(
    share({
      connector: () => new ReplaySubject<Tick>(1),
      resetOnRefCountZero: () => timer(2000)
    })
  );
}` },
      { label: 'connectable: start on cue', lang: 'ts', src: `import { connectable, of, ReplaySubject, Subscription } from 'rxjs';

// subscribers attach first, nothing runs until connect():
// no one misses the first value, even from a synchronous source like of()
const quotes$ = connectable(of(101, 102, 103), {
  connector: () => new ReplaySubject<number>(1),
  resetOnDisconnect: true            // default: connect() again starts fresh
});

quotes$.subscribe(v => drawChart(v));
quotes$.subscribe(v => fillTable(v));
const connection: Subscription = quotes$.connect();   // source starts here

// later: stops the source for everyone
connection.unsubscribe();` }
    ],

    tips: [
      '<code>share()</code> with no options means a plain <code>Subject</code> connector and reset on error, on complete and at zero subscribers. <b>Why:</b> a late subscriber gets nothing old, and one that arrives after completion silently restarts the source (for HTTP, a second request).',
      'Use <code>connector: () =&gt; new ReplaySubject(1)</code> when a late subscriber needs the current value. <b>Why:</b> with a plain <code>Subject</code>, a component created after the first emission renders empty until the next one, which may never come.',
      'Pass a function to a reset option, like <code>resetOnRefCountZero: () =&gt; timer(2000)</code>. <b>Why:</b> the reset waits for that Observable, and is cancelled if someone subscribes again, so navigating between two pages that both use the feed keeps one connection instead of closing and reopening it.',
      '<code>fromEvent</code> has a hot producer but adds one listener per subscriber. <b>Why:</b> events before you subscribe are gone, and ten subscribers mean ten <code>addEventListener</code> calls; put <code>share()</code> after it if many parts of the app listen.',
      'Put <code>share</code> as the <b>last</b> operator of the shared part. <b>Why:</b> operators after it run once per subscriber, so a <code>map</code> or a <code>switchMap(http)</code> placed below it is repeated for everyone.'
    ],

    gotcha: '<code>resetOnRefCountZero</code> does nothing once the source has completed or errored. In rxjs 7.8 the zero-subscriber reset only runs while the source is still live; after completion only <code>resetOnComplete</code> decides. So <code>share({ connector: () =&gt; new ReplaySubject(1), resetOnComplete: false })</code> on an HTTP call caches the answer for the life of the app, even with the default <code>resetOnRefCountZero: true</code>.',

    quiz: [
      { q: 'source$.pipe(share()) where source$ is an HTTP GET. A subscribes, the GET completes, then B subscribes. What does B get?', options: ['The cached response', 'Nothing, only a complete', 'An error', 'A new GET is sent and B gets its response'], answer: 3, why: 'share() resets on complete by default, so the shared Observable is cold again and B triggers a fresh request. Use a ReplaySubject connector with resetOnComplete: false (or shareReplay(1)) to keep the answer.' },
      { q: 'Which share() options does shareReplay({ bufferSize: 1, refCount: true }) use?', options: ['connector: ReplaySubject(1), resetOnError: true, resetOnComplete: false, resetOnRefCountZero: true', 'connector: Subject, all resets true', 'connector: ReplaySubject(1), all resets false', 'connector: BehaviorSubject, resetOnComplete: true'], answer: 0, why: 'In rxjs 7.8 shareReplay is a thin wrapper over share: a ReplaySubject connector, reset on error, never on complete, and refCount maps to resetOnRefCountZero.' },
      { q: 'You need two subscribers attached before a source starts, so neither misses its first synchronous value. What do you use?', options: ['share()', 'connectable(source) and call connect() after both subscribe', 'A plain Subject', 'shareReplay(1)'], answer: 1, why: 'share() connects on the first subscribe, so a synchronous source can finish before the second subscriber arrives. connectable waits for an explicit connect().' }
    ]
  });
})();
