/* Graph: a query signal goes out to RxJS through toObservable, through switchMap(search), and back in through toSignal
   to the template. Values are illustrative. Step 4 shows the search failing with no catchError; step 5 the same failure
   with catchError inside switchMap. */
(function () {
  const N = (s) => [
    Object.assign({ k: 'q', x: 95, y: 60, w: 150, label: 'query = signal(\'\')' }, s.q),
    Object.assign({ k: 'o', x: 300, y: 60, w: 160, label: 'toObservable(query)' }, s.o),
    Object.assign({ k: 's', x: 495, y: 60, w: 190, h: 60, label: 'switchMap(q => search(q))' }, s.s),
    Object.assign({ k: 't', x: 470, y: 210, w: 240, h: 56, label: 'results = toSignal(…, { initialValue: [] })' }, s.t),
    Object.assign({ k: 'v', x: 140, y: 210, w: 210, label: '{{ results().length }}', lang: 'html', shape: 'pill' }, s.v)
  ];
  const E = (e) => [
    Object.assign({ from: 'q', to: 'o', label: 'effect' }, e.qo),
    Object.assign({ from: 'o', to: 's' }, e.os),
    Object.assign({ from: 's', to: 't', label: 'subscribe' }, e.st),
    Object.assign({ from: 't', to: 'v', label: 'reads' }, e.tv)
  ];
  const M = (sets, emits, req) => [{ label: 'set() calls', value: sets }, { label: 'emits after typing', value: emits }, { label: 'requests', value: req }];
  const step = (caption, meters, s, e) => ({ caption, h: 270, meters, nodes: N(s), edges: E(e) });

  AFG.lesson({
    id: 'rx-to-signal',
    lead: '<code>toSignal</code> subscribes to an Observable and gives you a signal that holds its latest value. <code>toObservable</code> goes the other way: a signal becomes an Observable you can <code>pipe()</code>. Together they let you use RxJS for the timing-heavy parts and signals for the template.',
    why: 'A zoneless OnPush component in v22 re-renders when a signal it reads changes, so streams have to end up as signals (or go through <code>| async</code>). Bridging badly costs you: <code>toSignal</code> in the wrong place opens a new subscription every time, a stream that errors leaves a signal that throws on every read, and expecting <code>toObservable</code> to report every <code>set()</code> loses values.',

    visual: {
      interval: 2200,
      steps: [
        step('A search box keeps its text in a signal. <code>toObservable</code> turns it into a stream, <code>switchMap</code> calls the API, and <code>toSignal</code> brings the answer back. Until the first answer, <code>results()</code> is the <code>initialValue</code>, so the template never sees <code>undefined</code>. The starting <code>\'\'</code> sends no request.',
          M(0, 0, 0),
          { q: { val: '\'\'' }, t: { val: '[]' }, v: { val: 0 } }, {}),
        step('The code calls <code>query.set(\'c\')</code>, <code>set(\'ca\')</code>, <code>set(\'cat\')</code> in one go. <code>toObservable</code> runs in an effect, so it only sees the value once things settle: <b>one</b> emission, "cat", not three.',
          M(3, 1, 0),
          { q: { val: 'cat', s: 'hot' }, o: { val: 'cat', s: 'hot' }, t: { val: '[]' }, v: { val: 0 } }, { qo: { s: 'pulse' } }),
        step('switchMap sends one search. The answer flows into <code>toSignal</code>, which sets the <code>results</code> signal, and the template that reads it is marked for update. No <code>subscribe()</code>, no manual change detection.',
          M(3, 1, 1),
          { q: { val: 'cat' }, o: { val: 'cat' }, s: { val: '3 hits', s: 'ok' }, t: { val: '[3]', s: 'ok' }, v: { val: 3, s: 'ok' } }, { os: { s: 'pulse' }, st: { s: 'pulse' }, tv: { s: 'pulse' } }),
        step('Next search, the server answers 500. With no <code>catchError</code>, the error ends the stream. <code>toSignal</code> stores it and <b>throws it on every read</b> of <code>results()</code>, so the template breaks, and later typing searches nothing.',
          M(4, 2, 2),
          { q: { val: 'car', s: 'hot' }, o: { val: 'car' }, s: { val: '500', s: 'bad' }, t: { val: 'error', s: 'bad' }, v: { val: 'throws', s: 'bad' } }, { os: { s: 'pulse' }, st: { s: 'bad' }, tv: { s: 'bad' } }),
        step('Same failure with <code>catchError(() => of([]))</code> on the request <b>inside</b> switchMap: the failure becomes an empty list, the signal stays readable, and the next keystroke searches again.',
          M(4, 2, 2),
          { q: { val: 'car' }, o: { val: 'car' }, s: { label: 'switchMap(q => search(q).pipe(catchError(…)))', val: '[]', s: 'ok' }, t: { val: '[]', s: 'ok' }, v: { val: 0, s: 'ok' } }, { st: { s: 'pulse' }, tv: { s: 'pulse' } })
      ]
    },

    code: [
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-search',
  template: \`
    <input #box [value]="query()" (input)="query.set(box.value)">
    <p>{{ results().length }} hits</p>\`
})
export class Search {
  private api = inject(SearchApi);
  query = signal('');

  // field initializer = injection context; subscribed once, unsubscribed on destroy
  results = toSignal(
    toObservable(this.query).pipe(
      debounceTime(300),
      distinctUntilChanged(),
      // '' (also emitted once at the start) sends nothing and clears the list
      switchMap(q => q ? this.api.search(q).pipe(catchError(() => of([]))) : of([]))
    ),
    { initialValue: [] as Hit[] }
  );
}` },
      { label: 'requireSync', lang: 'ts', src: `// a BehaviorSubject always has a value, synchronously on subscribe:
// requireSync drops the undefined from the type (it throws if that is not true)
user = toSignal(this.session.user$, { requireSync: true });   // Signal<User | null>

// without either option, the type includes undefined until the first value
rates = toSignal(this.http.get<Rate[]>('/api/rates'));        // Signal<Rate[] | undefined>` },
      { label: 'Input to request', lang: 'ts', src: `export class OrderDetail {
  private http = inject(HttpClient);
  id = input.required<string>();

  // signal input -> stream -> signal: switchMap drops the answer for an old id
  order = toSignal(
    toObservable(this.id).pipe(
      switchMap(id => this.http.get<Order>(\`/api/orders/\${id}\`))
    )
  );
}` },
      { label: 'Wrong place', lang: 'ts', src: `// ✗ a getter read by the template: that is a reactive context and not an
// injection context, so Angular throws instead of subscribing on every read
get user() { return toSignal(this.http.get<User>('/api/user')); }

// ✗ ngOnInit or a click handler: no injection context, so it throws too.
// Passing { injector } silences that, but every call is one more subscription
ngOnInit() { this.user = toSignal(this.http.get<User>('/api/user')); }

// ✓ once, as a field (or in the constructor)
user = toSignal(this.http.get<User>('/api/user'));` }
    ],

    tips: [
      'Create <code>toSignal</code> once, as a field or in the constructor. <b>Why:</b> it needs an injection context to know when to unsubscribe, so elsewhere it throws; and it subscribes immediately, so each extra call is another subscription (for HTTP, another request).',
      'Always decide what the signal holds before the first value: <code>initialValue</code>, or <code>requireSync: true</code> for sources that emit synchronously, like a <code>BehaviorSubject</code>. <b>Why:</b> otherwise the type includes <code>undefined</code> and the template has to guard every read.',
      'Handle errors <b>before</b> <code>toSignal</code>, with <code>catchError</code> on the inner request. <b>Why:</b> once the Observable errors, the signal rethrows that error on every read, and the stream behind it is finished for good.',
      '<code>toObservable</code> is not an event stream. <b>Why:</b> it reads the signal in an effect, so several <code>set()</code> calls in a row produce only the last value, and later values arrive asynchronously. Use a <code>Subject</code> if every event matters, like clicks.',
      '<code>toObservable</code> also emits the signal\'s <b>starting</b> value once, when its effect first runs. <b>Why:</b> without the <code>q ? … : of([])</code> check, the search box above would fire one request for the empty string on page load.',
      'If all you need is "fetch when this signal changes", look at <code>httpResource</code> (stable in v22). <b>Why:</b> it reads the signals directly and gives you value, loading and error signals, with no bridge in either direction.'
    ],

    gotcha: '<code>toSignal</code> on a stream that never completes, created in a <code>providedIn: \'root\'</code> service. Its cleanup is tied to the injector it was created in, which for a root service is the whole app, so the subscription runs for the life of the tab even when no component reads the signal. Create it in the component, or make the source end on its own.',

    quiz: [
      { q: 'results = toSignal(results$) with no options. What does results() return before results$ emits?', options: ['null', 'It throws an error', 'undefined', 'It blocks until the first value'], answer: 2, why: 'Without initialValue or requireSync, the signal starts as undefined, and its type is T | undefined. That is why most code passes initialValue.' },
      { q: 'query.set(1); query.set(2); query.set(3) run in a row. What does toObservable(query) emit?', options: ['Only 3', '1, 2, 3', '3, three times', 'Nothing until the next change detection'], answer: 0, why: 'toObservable reads the signal inside an effect. The effect runs once after the signal has settled, so only the latest value, 3, is emitted.' },
      { q: 'The Observable behind toSignal errors. What happens when the template reads the signal?', options: ['It returns the last good value', 'It throws the error', 'It returns undefined', 'It resubscribes automatically'], answer: 1, why: 'toSignal stores the error and rethrows it whenever the signal is read. Catch errors in the pipe, before toSignal, so the signal always holds a usable value.' }
    ]
  });
})();
