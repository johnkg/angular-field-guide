/* Timing model: 1 tick = 100 ms. Each GET fails (503) 500 ms after it is sent. The first GET goes out at 10.
   retry waits 1 s before try 2 (sent 25, fails 30) and 2 s before try 3 (sent 50, answers 55).
   HttpClient emits and completes in the same instant; the complete bar is drawn at 58 only so both stay visible.
   Step 5 replays the right lane with the server still down: try 3 fails too and catchError takes over. */
(function () {
  const ok = [
    { label: 'try 1', op: 'http.get(\'/api/rates\')', items: [{ t: 15, k: 'e' }] },
    { label: 'try 2', op: 'retry: wait 1 s, resubscribe', spans: [{ from: 15, to: 25, label: 'wait 1 s' }], items: [{ t: 30, k: 'e' }] },
    { label: 'try 3', op: 'retry: wait 2 s, resubscribe', spans: [{ from: 30, to: 50, label: 'wait 2 s' }], items: [{ t: 55, v: 'ok' }, { t: 58, k: 'c' }] },
    { label: 'view', op: 'catchError(() => of(cached))', items: [{ t: 55, v: 'ok' }, { t: 58, k: 'c' }] }
  ];
  const down = [
    ok[0], ok[1],
    { label: 'try 3', op: 'retry: wait 2 s, resubscribe', spans: [{ from: 30, to: 50, label: 'wait 2 s' }], items: [{ t: 55, k: 'e' }] },
    { label: 'view', op: 'catchError(() => of(cached))', items: [{ t: 55, v: 'old' }, { t: 58, k: 'c' }] }
  ];
  const M = (req, screen, tone) => [{ label: 'requests', value: req }, { label: 'screen', value: screen, tone }];

  AFG.lesson({
    id: 'rx-errors',
    lead: 'An error <b>ends</b> an Observable: nothing comes after it. <code>retry</code> resubscribes, which for HttpClient means sending the request again, and <code>catchError</code> swaps the error for a fallback value so the screen has something to show.',
    why: 'Without them, one dropped packet or one 503 during a deploy leaves a blank panel, and an <code>async</code> pipe rethrows the error to the console. With a plain <code>retry(3)</code> and no delay, three more requests hit a server that is already struggling, within milliseconds.',

    visual: {
      interval: 2100,
      captions: [
        'The rates endpoint is briefly overloaded and answers 503. Left has no error handling. Right has <code>retry({ count: 2, delay })</code> with a growing wait, then <code>catchError</code>.',
        'The first GET fails at 15. Left: the error reaches the view and the stream is <b>dead</b>; nothing will ever arrive. Right: retry catches it and starts a 1 s timer.',
        'Try 2 is sent at 25 and fails too. retry waits longer this time, 2 s, to give the server room to recover.',
        'Try 3 succeeds at 55. The value passes straight through <code>catchError</code>, the view shows the rates, and the stream completes normally.',
        'Same right lane, but the server is still down: try 3 fails, retry has used its 2 retries and passes the error on, and <code>catchError</code> shows the cached rates instead of a blank panel.'
      ],
      lanes: [
        { label: 'No error handling', type: 'marbles', steps: [
          { t: 0, meters: M(0, '—'), streams: [
            { label: 'try 1', op: 'http.get(\'/api/rates\')', items: [{ t: 15, k: 'e' }] },
            { label: 'view', op: 'rates$ | async', items: [{ t: 15, k: 'e' }] }
          ] },
          { t: 20, meters: M(1, 'blank', 'bad') },
          { t: 40 },
          { t: 60 },
          { t: 100 }
        ] },
        { label: 'retry with backoff + catchError', type: 'marbles', steps: [
          { t: 0, meters: M(0, '—'), streams: ok },
          { t: 20, meters: M(1, 'waiting', 'warn') },
          { t: 40, meters: M(2, 'waiting', 'warn') },
          { t: 60, meters: M(3, 'rates', 'good') },
          { t: 100, meters: M(3, 'cached', 'warn'), streams: down }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `function getRates(attempt) {
  attempt = attempt || 0;
  return $http.get('/api/rates').catch(function (err) {
    var retryable = err.status === -1 || err.status >= 500;   // -1 = network error
    if (!retryable || attempt >= 2) return $q.reject(err);
    // wait 1 s, then 2 s; $timeout's promise follows the promise we return
    return $timeout(function () { return getRates(attempt + 1); }, 1000 * Math.pow(2, attempt));
  });
}

getRates()
  .then(function (r) { vm.rates = r.data; })
  .catch(function () { vm.rates = ratesCache.get(); vm.stale = true; });` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, retry, throwError, timer } from 'rxjs';

@Component({
  selector: 'app-rates',
  template: \`
    @if (state().stale) { <p class="warn">Showing saved rates</p> }
    @for (r of state().rates; track r.code) { <p>{{ r.code }} {{ r.value }}</p> }\`
})
export class Rates {
  private http = inject(HttpClient);
  private cache = inject(RatesCache);

  state = toSignal(
    this.http.get<Rate[]>('/api/rates').pipe(
      map(rates => ({ rates, stale: false })),
      retry({
        count: 2,
        // n is 1 on the first retry: wait 1 s, then 2 s. Most 4xx will not
        // fix themselves (408 and 429 are exceptions): give up now
        delay: (err: HttpErrorResponse, n) =>
          err.status >= 400 && err.status < 500 ? throwError(() => err) : timer(1000 * 2 ** (n - 1))
      }),
      catchError(() => of({ rates: this.cache.last(), stale: true }))
    ),
    { initialValue: { rates: [] as Rate[], stale: false } }
  );
}` },
      { label: 'Order matters', lang: 'ts', src: `// ✗ catchError first: the error is already replaced, retry never sees one
http.get(url).pipe(catchError(() => of([])), retry(2));

// ✓ retry first, catchError last: try again, then fall back
http.get(url).pipe(retry({ count: 2, delay: 1000 }), catchError(() => of([])));

// catchError must RETURN an Observable. To log and still fail, rethrow:
catchError(err => { log(err); return throwError(() => err); })` }
    ],

    tips: [
      'Always give <code>retry</code> a <code>count</code>. <b>Why:</b> <code>retry()</code> with no count resubscribes forever, so a server that is down gets hammered by every open tab until someone closes it.',
      'Add a <code>delay</code> that grows (backoff). <b>Why:</b> an overloaded server needs a moment; three retries in the same second just add to the load that made it fail.',
      'Only retry errors that can go away: network errors (status 0) and 5xx. <b>Why:</b> a 400, 401 or 404 will fail the same way every time, so retrying only delays the error message.',
      'Retry reads (GET) freely, writes (POST) carefully. <b>Why:</b> a POST that timed out on your side may have been saved on the server, and retrying it can create the order twice.',
      'Put <code>catchError</code> last and return a real fallback with <code>of(...)</code>, or <code>EMPTY</code> to just finish. <b>Why:</b> the screen gets a value it can render, and a reader of the code sees exactly what the user sees on failure.'
    ],

    gotcha: '<code>catchError</code> does not keep a long-lived stream alive. It <b>replaces</b> the failed stream with the fallback, and the fallback <code>of(x)</code> completes. On a stream of clicks or keystrokes, a <code>catchError</code> at the end means the first error ends it for good. Put the <code>catchError</code> on the inner request instead (inside <code>switchMap</code>); the Advanced lesson on inner vs outer errors shows why.',

    quiz: [
      { q: 'What does retry do when the HttpClient Observable errors?', options: ['Re-emits the last good value', 'Resubscribes to the source, which sends the request again', 'Ignores the error and completes', 'Waits for the server to push a new value'], answer: 1, why: 'retry resubscribes to the Observable above it. For a cold HttpClient Observable, every subscription is a new request.' },
      { q: 'http.get(url).pipe(catchError(() => of([])), retry(3)). The server returns 500. How many requests are sent?', options: ['Four', 'Three', 'Zero', 'One'], answer: 3, why: 'catchError sits above retry and replaces the error with of([]), so retry never sees an error and never resubscribes. Put retry before catchError.' },
      { q: 'retry({ count: 2, delay: (err, n) => timer(1000 * 2 ** (n - 1)) }). The first two attempts fail. When is the third request sent?', options: ['Immediately after the second failure', 'After 1 s', 'After 2 s', 'Never; count 2 means two requests in total'], answer: 2, why: 'n is the retry number, starting at 1. The first retry waits 1000 ms, the second retry (the third request) waits 2000 ms. count 2 means two retries on top of the first attempt.' }
    ]
  });
})();
