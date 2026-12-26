/* Timing model (checked with rxjs 7.8.2 TestScheduler): a hot input emits 'a' at 10, 'Ab' at 25, 'AB' at 40, 'Abc' at 55, 'xyz' at 85.
   The consumer unsubscribes at 70 (component destroyed). Output: 'ab' at 25, 'abc' at 55. The rxjs-built versions drop the
   input subscription at 70. A hand-written operator that does not return its inner subscription keeps it open: 'xyz' still
   runs through its code at 85, but nothing reaches the closed consumer. */
(function () {
  const input = { label: 'input', items: [{ t: 10, v: 'a' }, { t: 25, v: 'Ab' }, { t: 40, v: 'AB' }, { t: 55, v: 'Abc' }, { t: 85, v: 'xyz' }] };
  const out = [{ t: 25, v: 'ab' }, { t: 55, v: 'abc' }];
  const M = (subs, calls, tone) => [{ label: 'input subscriptions', value: subs, tone }, { label: 'runs after destroy', value: calls, tone }];

  AFG.lesson({
    id: 'rx-custom-ops',
    lead: 'An operator is just a function from one Observable to another. Most custom operators are a <code>pipe()</code> of existing ones given a name; the rare one you write from scratch with <code>new Observable</code> must hand back a teardown that unsubscribes from the source.',
    why: 'The same three-operator chain copied into ten components drifts: one copy forgets <code>distinctUntilChanged</code> and sends duplicate requests. A named operator fixes it in one place and can be tested once. Writing one by hand without the teardown is worse than copying: the source stays subscribed after the component is gone, so its listeners, timers or sockets leak.',

    visual: {
      interval: 2100,
      captions: [
        'Sample keystrokes. Left: the chain written inline, three boxes. Right: the same chain packed into one operator, <code>cleanTerm()</code>. The output must be identical.',
        '<code>\'a\'</code> is too short and is filtered out. <code>\'Ab\'</code> becomes <code>\'ab\'</code> and passes. Same result on both sides.',
        '<code>\'AB\'</code> lowercases to <code>\'ab\'</code> again, so <code>distinctUntilChanged</code> drops it; <code>\'Abc\'</code> passes. The one box hides three steps but changes nothing.',
        'The component is destroyed at 70. Because <code>cleanTerm</code> is built with <code>pipe()</code> from rxjs operators, unsubscribing reaches all the way up: the input subscription closes and <code>\'xyz\'</code> at 85 is never processed.',
        'Right lane swapped for a hand-written <code>new Observable</code> operator that forgot <code>return () =&gt; sub.unsubscribe()</code>. The consumer is closed, yet the input subscription stays open and its code still runs for <code>\'xyz\'</code>: a leak nobody sees on screen.'
      ],
      lanes: [
        { label: 'inline chain', type: 'marbles', steps: [
          { t: 0, meters: M(0, 0), streams: [
            input,
            { label: 'lower', op: 'map(v => v.toLowerCase())', items: [{ t: 10, v: 'a' }, { t: 25, v: 'ab' }, { t: 40, v: 'ab' }, { t: 55, v: 'abc' }] },
            { label: 'long', op: 'filter(v => v.length >= 2)', items: [{ t: 25, v: 'ab' }, { t: 40, v: 'ab' }, { t: 55, v: 'abc' }] },
            { label: 'out', op: 'distinctUntilChanged()', items: out }
          ] },
          { t: 30, meters: M(1, 0) },
          { t: 60, meters: M(1, 0) },
          { t: 100, meters: M(0, 0, 'good') },
          { t: 100 }
        ] },
        { label: 'one custom operator', type: 'marbles', steps: [
          { t: 0, meters: M(0, 0), streams: [
            input,
            { label: 'out', op: 'cleanTerm()', items: out }
          ] },
          { t: 30, meters: M(1, 0) },
          { t: 60, meters: M(1, 0) },
          { t: 100, meters: M(0, 0, 'good') },
          { t: 100, meters: M(1, 1, 'bad'), streams: [
            input,
            { label: 'inside', op: 'new Observable(...) with no teardown', items: [{ t: 10, v: 'a' }, { t: 25, v: 'ab' }, { t: 40, v: 'ab' }, { t: 55, v: 'abc' }, { t: 85, v: 'xyz' }] },
            { label: 'out', items: out }
          ] }
        ] }
      ]
    },

    code: [
      { label: 'Angular v22: compose with pipe()', lang: 'ts', src: `// search-term.ts
import { distinctUntilChanged, filter, map, MonoTypeOperatorFunction, pipe } from 'rxjs';

/** lowercases, drops short terms and repeats */
export function cleanTerm(minLength = 2): MonoTypeOperatorFunction<string> {
  return pipe(
    map((v: string) => v.toLowerCase()),
    filter(v => v.length >= minLength),
    distinctUntilChanged()
  );
}

// search.ts: reads like one step
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { cleanTerm } from './search-term';

results = toSignal(
  toObservable(this.query).pipe(
    cleanTerm(),   // a dropped term emits nothing, so clearing the box keeps the last hits
    switchMap(q => this.api.search(q))
  ),
  { initialValue: [] as Hit[] }
);` },
      { label: 'Changing the type', lang: 'ts', src: `import { filter, map, OperatorFunction, pipe } from 'rxjs';

type Ok<T> = { ok: true; data: T };
type Failed = { ok: false; message: string };
export type ApiResult<T> = Ok<T> | Failed;

// OperatorFunction<In, Out>: callers get Observable<T>, not ApiResult<T>
export function okData<T>(): OperatorFunction<ApiResult<T>, T> {
  return pipe(
    filter((r: ApiResult<T>): r is Ok<T> => r.ok),   // type guard narrows the type
    map(r => r.data)
  );
}` },
      { label: 'From scratch, with teardown', lang: 'ts', src: `import { MonoTypeOperatorFunction, Observable } from 'rxjs';

/** logs each subscribe and unsubscribe, passes values through */
export function traceSubs<T>(tag: string): MonoTypeOperatorFunction<T> {
  return (source) => new Observable<T>((subscriber) => {
    // per-subscription state goes HERE, not in traceSubs()
    let count = 0;
    console.debug(tag, 'subscribed');
    const sub = source.subscribe({
      next: (v) => { count++; subscriber.next(v); },
      error: (e) => subscriber.error(e),
      complete: () => subscriber.complete()
    });
    // the teardown: runs on unsubscribe, error or complete
    return () => {
      sub.unsubscribe();               // forget this and the source keeps running
      console.debug(tag, 'unsubscribed after', count);
    };
  });
}` },
      { label: 'Shared state bug', lang: 'ts', src: `import { defer, map, OperatorFunction } from 'rxjs';

// ✗ n lives in the factory: every subscriber to the piped Observable
// shares it, so a second subscriber carries on from the first one's count
export function numbered<T>(): OperatorFunction<T, [number, T]> {
  let n = 0;
  return map((v: T): [number, T] => [n++, v]);
}

// ✓ defer runs per subscription, so each one gets its own n
export function numberedFixed<T>(): OperatorFunction<T, [number, T]> {
  return (source) => defer(() => {
    let n = 0;
    return source.pipe(map((v): [number, T] => [n++, v]));
  });
}` }
    ],

    tips: [
      'Reach for <code>pipe()</code> of existing operators first. <b>Why:</b> each rxjs operator already forwards errors, completion and unsubscription correctly, so the composed one inherits all of it for free.',
      'Type it as <code>MonoTypeOperatorFunction&lt;T&gt;</code> when the type stays the same and <code>OperatorFunction&lt;A, B&gt;</code> when it changes. <b>Why:</b> callers get the right type after the operator, without casts, and a wrong input type fails at compile time.',
      'In a hand-written operator, always <code>return</code> a teardown that unsubscribes from the source. <b>Why:</b> otherwise a destroyed component leaves an event listener, interval or socket subscribed, and its handler keeps running.',
      'Keep per-subscriber state inside the <code>new Observable</code> callback or a <code>defer</code>. <b>Why:</b> state declared in the outer function is created once and shared by every subscriber, so counters and buffers mix between components.',
      'Test a custom operator once with marble tests. <b>Why:</b> it is used in many places, and a timing bug in it shows up everywhere at once.'
    ],

    gotcha: 'Calling <code>subscribe()</code> inside an operator and pushing into a <code>Subject</code> you return. It looks like it works, but the source is subscribed when the operator is <b>applied</b>, not when someone subscribes, it is shared by every subscriber, and nobody ever unsubscribes it. Build on <code>new Observable</code> (lazy, one run per subscriber) or <code>pipe()</code>.',

    quiz: [
      { q: 'What does rxjs <code>pipe(map(f), filter(g))</code> (the function, not the method) return?', options: ['An Observable', 'A function that takes an Observable and returns an Observable', 'A Subscription', 'A Subject'], answer: 1, why: 'The standalone pipe() composes operator functions into one operator function. Nothing runs until you apply it to a source with source.pipe(myOp) and subscribe.' },
      { q: 'A hand-written operator subscribes to the source but returns no teardown. The component unsubscribes. What happens?', options: ['The source subscription stays open and its handlers keep running', 'Everything is cleaned up anyway', 'The Observable throws', 'The source completes'], answer: 0, why: 'The consumer is closed, so it receives nothing more, but nobody told the source. Its subscription, and whatever it holds (listeners, timers), lives on.' },
      { q: 'Which type fits an operator that turns Observable&lt;ApiResult&lt;User&gt;&gt; into Observable&lt;User&gt;?', options: ['MonoTypeOperatorFunction&lt;User&gt;', 'UnaryFunction&lt;User, ApiResult&gt;', 'OperatorFunction&lt;ApiResult&lt;User&gt;, User&gt;', 'Observable&lt;User&gt;'], answer: 2, why: 'OperatorFunction&lt;In, Out&gt; describes an operator that changes the value type. MonoTypeOperatorFunction&lt;T&gt; is the special case where In and Out are the same.' }
    ]
  });
})();
