/* Two dependency graphs for the same feature: load a user by id, cancel the stale request, show loading / error, retry.
   Left: RxJS (toObservable -> switchMap with catchError inside -> toSignal). Right: rxResource. Values are illustrative.
   Steps: id 1 -> id 2 while GET 1 runs (both cancel) -> GET 2 answers -> id 3 fails with 500 -> the user clicks Retry. */
(function () {
  const C = 240, W = 360;   // main column centre and width; side nodes sit at x 520
  const L = (s) => [
    Object.assign({ k: 'i', x: C, y: 40, w: W, label: 'id = input.required()' }, s.i),
    Object.assign({ k: 'o', x: C, y: 120, w: W, label: 'toObservable(this.id)' }, s.o),
    Object.assign({ k: 's', x: C, y: 205, w: W, h: 58, label: 'switchMap + catchError' }, s.s),
    Object.assign({ k: 't', x: C, y: 290, w: W, h: 58, label: 'toSignal(…, initialValue)' }, s.t),
    Object.assign({ k: 'v', x: C, y: 370, w: W, label: '{{ view().kind }}', lang: 'html', shape: 'pill' }, s.v)
  ].concat(s.extra || []);
  const R = (s) => [
    Object.assign({ k: 'i', x: C, y: 40, w: W, label: 'id = input.required()' }, s.i),
    Object.assign({ k: 'r', x: C, y: 160, w: W, h: 58, label: 'rxResource({ params, stream })' }, s.r),
    Object.assign({ k: 'g', x: C, y: 280, w: W, h: 58, label: 'value · status · error' }, s.g),
    Object.assign({ k: 'v', x: C, y: 370, w: W, label: '{{ user.status() }}', lang: 'html', shape: 'pill' }, s.v)
  ].concat(s.extra || []);
  const LE = (e) => [
    Object.assign({ from: 'i', to: 'o' }, e.io), Object.assign({ from: 'o', to: 's' }, e.os),
    Object.assign({ from: 's', to: 't' }, e.st), Object.assign({ from: 't', to: 'v' }, e.tv)
  ].concat(e.extra || []);
  const RE = (e) => [
    Object.assign({ from: 'i', to: 'r', label: 'params' }, e.ir), Object.assign({ from: 'r', to: 'g' }, e.rg),
    Object.assign({ from: 'g', to: 'v' }, e.gv)
  ].concat(e.extra || []);
  const M = (sent, cancelled, tone) => [{ label: 'requests sent', value: sent }, { label: 'cancelled', value: cancelled, tone }];
  const H = 410;

  AFG.lesson({
    id: 'rx-vs-resource',
    lead: 'The same feature twice: load a user when an <code>id</code> input changes, cancel the stale request, show loading and error, and offer Retry. With RxJS you wire it from <code>toObservable</code>, <code>switchMap</code>, <code>catchError</code>, <code>startWith</code> and <code>toSignal</code>. With <code>rxResource</code> (or <code>httpResource</code>), all of that is built in.',
    why: 'Each hand-written bridge is a place to get it wrong: <code>catchError</code> in the wrong spot kills the feature after one failure, a forgotten <code>startWith</code> leaves the old user on screen while the next one loads, and Retry needs its own <code>Subject</code>. A resource has the cancel, the status, the error and <code>reload()</code> already, so for "fetch when this signal changes" it is less code with fewer traps. RxJS still wins when time is part of the logic.',

    visual: {
      interval: 2400,
      captions: [
        'Illustrative graph. The id input is 1. Left, the signal goes out to RxJS and back through two bridges; right, the resource reads <code>id()</code> directly. Both send GET 1 and report loading.',
        'id changes to 2 before GET 1 answers. Left: <code>switchMap</code> unsubscribes from GET 1. Right: the resource aborts the load because its <code>params</code> changed, which unsubscribes from the stream. Same result, one request cancelled each.',
        'GET 2 answers. Left: your own <code>map</code> turns it into <code>{ kind: \'ok\' }</code> for <code>toSignal</code>. Right: <code>status()</code> becomes <code>resolved</code> and <code>value()</code> holds Ben, with no mapping code.',
        'id 3 fails with a 500. Left survives only because <code>catchError</code> sits <b>inside</b> <code>switchMap</code> and maps the error to a value. Right: <code>status()</code> is <code>error</code>, <code>error()</code> holds it, and <code>value()</code> now throws, so the template checks <code>hasValue()</code>.',
        'The user clicks Retry. Left needs an extra <code>refresh$</code> Subject combined with the id to start the request again. Right just calls <code>user.reload()</code>, which re-runs the stream for the current id.'
      ],
      lanes: [
        { label: 'RxJS: switchMap + toSignal', type: 'flow', steps: [
          { h: H, meters: M(1, 0), nodes: L({ i: { val: 1, s: 'hot' }, s: { val: 'GET 1', s: 'hot' }, t: { val: 'loading' }, v: { val: 'loading' } }),
            edges: LE({ io: { s: 'pulse' }, os: { s: 'pulse' } }) },
          { meters: M(2, 1, 'good'), nodes: L({ i: { val: 2, s: 'hot' }, s: { val: 'GET 2 · 1 dropped', s: 'hot' }, t: { val: 'loading' }, v: { val: 'loading' } }),
            edges: LE({ io: { s: 'pulse' }, os: { s: 'pulse' } }) },
          { meters: M(2, 1, 'good'), nodes: L({ i: { val: 2 }, s: { val: 'Ben' }, t: { val: 'ok: Ben', s: 'ok' }, v: { val: 'ok', s: 'ok' } }),
            edges: LE({ st: { s: 'pulse' }, tv: { s: 'pulse' } }) },
          { meters: M(3, 1, 'good'), nodes: L({ i: { val: 3, s: 'hot' }, s: { val: '500 → error value', s: 'bad' }, t: { val: 'error', s: 'bad' }, v: { val: 'error' } }),
            edges: LE({ io: { s: 'pulse' }, os: { s: 'pulse' }, st: { s: 'bad' } }) },
          { meters: M(4, 1, 'good'), nodes: L({ i: { val: 3 }, s: { val: 'GET 3', s: 'hot' }, t: { val: 'loading' }, v: { val: 'loading' },
            extra: [{ k: 'f', x: 520, y: 120, w: 140, label: 'refresh$', val: 'next()', s: 'hot' }] }),
            edges: LE({ extra: [{ from: 'f', to: 's', s: 'pulse' }] }) }
        ] },
        { label: 'rxResource', type: 'flow', steps: [
          { h: H, meters: M(1, 0), nodes: R({ i: { val: 1, s: 'hot' }, r: { val: 'GET 1', s: 'hot' }, g: { val: 'loading' }, v: { val: 'loading' } }),
            edges: RE({ ir: { s: 'pulse' } }) },
          { meters: M(2, 1, 'good'), nodes: R({ i: { val: 2, s: 'hot' }, r: { val: 'GET 2 · 1 aborted', s: 'hot' }, g: { val: 'loading' }, v: { val: 'loading' } }),
            edges: RE({ ir: { s: 'pulse' } }) },
          { meters: M(2, 1, 'good'), nodes: R({ i: { val: 2 }, r: { val: 'Ben' }, g: { val: 'resolved · Ben', s: 'ok' }, v: { val: 'resolved', s: 'ok' } }),
            edges: RE({ rg: { s: 'pulse' }, gv: { s: 'pulse' } }) },
          { meters: M(3, 1, 'good'), nodes: R({ i: { val: 3, s: 'hot' }, r: { val: '500', s: 'bad' }, g: { val: 'error · value() throws', s: 'bad' }, v: { val: 'error' } }),
            edges: RE({ ir: { s: 'pulse' }, rg: { s: 'bad' } }) },
          { meters: M(4, 1, 'good'), nodes: R({ i: { val: 3 }, r: { val: 'GET 3', s: 'hot' }, g: { val: 'reloading' }, v: { val: 'reloading' },
            extra: [{ k: 'f', x: 520, y: 160, w: 140, label: 'reload()', shape: 'pill', s: 'hot' }] }),
            edges: RE({ extra: [{ from: 'f', to: 'r', s: 'pulse' }] }) }
        ] }
      ]
    },

    code: [
      { label: 'RxJS + toSignal', lang: 'ts', src: `import { Component, inject, input } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, of, startWith, Subject, switchMap } from 'rxjs';

type View = { kind: 'loading' } | { kind: 'ok'; user: User } | { kind: 'error' };

@Component({
  selector: 'app-user-card',
  template: \`
    @let v = view();
    @if (v.kind === 'loading') { <p>Loading…</p> }
    @if (v.kind === 'error') { <p>Could not load. <button (click)="retry()">Retry</button></p> }
    @if (v.kind === 'ok') { <h2>{{ v.user.name }}</h2> }\`
})
export class UserCard {
  private http = inject(HttpClient);
  id = input.required<number>();
  private refresh$ = new Subject<void>();

  view = toSignal(
    combineLatest([toObservable(this.id), this.refresh$.pipe(startWith(undefined))]).pipe(
      switchMap(([id]) => this.http.get<User>(\`/api/users/\${id}\`).pipe(
        map((user): View => ({ kind: 'ok', user })),
        catchError(() => of<View>({ kind: 'error' })),    // inside: the outer survives
        startWith<View>({ kind: 'loading' })               // no stale user while loading
      ))
    ),
    { initialValue: { kind: 'loading' } as View }
  );

  retry() { this.refresh$.next(); }
}` },
      { label: 'rxResource', lang: 'ts', src: `import { Component, inject, input } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { rxResource } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-user-card',
  template: \`
    @if (user.isLoading()) {
      <p>Loading…</p>
    } @else if (user.error()) {   <!-- still set while reload() runs -->
      <p>Could not load. <button (click)="user.reload()">Retry</button></p>
    } @else if (user.hasValue()) {
      <h2>{{ user.value().name }}</h2>
    }\`
})
export class UserCard {
  private http = inject(HttpClient);
  id = input.required<number>();

  // params change -> the old stream is unsubscribed, the new one starts
  user = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) => this.http.get<User>(\`/api/users/\${id}\`)
  });
}` },
      { label: 'httpResource', lang: 'ts', src: `import { Component, input } from '@angular/core';
import { httpResource } from '@angular/common/http';

@Component({
  selector: 'app-user-card',
  template: \`
    @if (user.hasValue()) { <h2>{{ user.value().name }}</h2> }
    @else if (user.error()) { <button (click)="user.reload()">Retry</button> }\`
})
export class UserCard {
  id = input.required<number>();

  // same signals (value, status, error, isLoading, hasValue, reload),
  // plus headers(), statusCode() and progress(); goes through interceptors
  user = httpResource<User>(() => \`/api/users/\${this.id()}\`);
}` },
      { label: 'Where RxJS still wins', lang: 'ts', src: `import { Component, inject, input, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, switchMap, timer } from 'rxjs';

@Component({
  selector: 'app-ticker',
  template: \`
    <input #box (input)="query.set(box.value)">
    <p>{{ hits.hasValue() ? hits.value().length : 0 }} hits · price {{ price.hasValue() ? price.value() : '–' }}</p>\`
})
export class Ticker {
  private api = inject(PriceApi);
  symbol = input.required<string>();
  query = signal('');

  // httpResource has no debounce option: shape the signal first, with RxJS
  // (stable) or debounced() from @angular/core (experimental in v22)
  private term = toSignal(toObservable(this.query).pipe(debounceTime(300)), { initialValue: '' });
  hits = httpResource<Hit[]>(() => this.term() ? \`/api/search?q=\${this.term()}\` : undefined);

  // polling: rxResource's stream may emit many times, value() follows each one
  price = rxResource({
    params: () => this.symbol(),
    stream: ({ params }) => timer(0, 5000).pipe(switchMap(() => this.api.price(params)))
  });
}` }
    ],

    tips: [
      'Reach for <code>httpResource</code> first for a GET that depends on signals, <code>rxResource</code> when the data comes from an Observable API. <b>Why:</b> cancel on change, status, error and <code>reload()</code> come built in, and every hand-written bridge you skip is one less place for a misplaced <code>catchError</code>.',
      'Keep RxJS for logic that is about <b>time</b>: throttle, polling, retry with backoff, merging sockets. (For a plain debounce, v22 has the experimental <code>debounced()</code>.) <b>Why:</b> a resource only reacts to signal changes; it has no notion of "every 5 s" or "wait longer each time", and faking that with effects is worse than an operator.',
      'An <code>rxResource</code> stream must emit a value or an error before it completes. <b>Why:</b> one that completes empty (say, <code>catchError(() =&gt; EMPTY)</code>) puts the resource in the <code>error</code> state with <code>NG0991</code> ("Resource completed before producing a value"); let the error through and read <code>error()</code> instead.',
      'In a resource template, test <code>hasValue()</code> before <code>value()</code>. <b>Why:</b> in the <code>error</code> state <code>value()</code> throws, and the throw takes the whole template down, not just one line.',
      'Use a resource for reads only. <b>Why:</b> it re-runs and cancels whenever its params change, which is exactly wrong for a POST that must happen once; send writes with <code>HttpClient</code> and call <code>reload()</code> afterwards.'
    ],

    gotcha: 'Expecting the RxJS and resource versions to keep the old value the same way. On a params change a resource goes to <code>loading</code> and <code>value()</code> drops to <code>undefined</code> (or <code>defaultValue</code>); only <code>reload()</code> gives <code>reloading</code> and keeps the old value. The RxJS version does whatever you wrote: with <code>startWith(loading)</code> it blanks, without it the old user stays until the new one arrives.',

    quiz: [
      { q: 'In the RxJS version, why does <code>catchError</code> sit inside the <code>switchMap</code> projection?', options: ['It is faster there', 'toSignal requires it', 'So a failed request ends only that request, and later id changes still load', 'So the error is retried'], answer: 2, why: 'An error in the inner request travels to the outer stream and ends it, unless caught on the inner one. Then the next id change would do nothing.' },
      { q: 'An <code>rxResource</code> is in the <code>error</code> state. What does reading <code>value()</code> do?', options: ['It throws', 'It returns undefined', 'It returns the last good value', 'It returns the error'], answer: 0, why: 'The v22 typings say value() throws when the resource is in the error state. Guard with hasValue() or check error() first.' },
      { q: 'Which part of loading data is still better done with RxJS than with a resource?', options: ['Cancelling the stale request', 'Retrying three times, waiting longer each time', 'Exposing a loading flag', 'Loading again on a button click'], answer: 1, why: 'Resources already cancel, expose status and reload. They have no automatic retry, though, so waiting and trying again belongs in the stream, with the retry operator and a delay.' }
    ]
  });
})();
