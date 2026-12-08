/* Timing model (checked with rxjs 7.8.2 TestScheduler): ids 1 at 10, 2 at 30, 3 at 60. Each GET answers 10 ticks later;
   GET 2 fails at 40. Outer catchError: u1 at 20, fallback at 40 and complete at 40, ids unsubscribed at 40, id 3 is never
   requested. Inner catchError: u1 at 20, fallback at 40, u3 at 70. Step 5 swaps the inner fallback to EMPTY: nothing at 40.
   Same-tick complete is drawn at 43 only so both marbles stay visible. */
(function () {
  const ids = (dead) => ({ label: 'ids', items: [{ t: 10, v: 1 }, { t: 30, v: 2 }, { t: 60, v: 3, k: dead ? 'x' : 'n' }] });
  const M = (outer, screen, tone, toneS) => [{ label: 'outer stream', value: outer, tone }, { label: 'screen', value: screen, tone: toneS }];

  AFG.lesson({
    id: 'rx-inner-errors',
    lead: 'In <code>ids$.pipe(switchMap(id =&gt; get(id)))</code> there are two streams: the long-lived <b>outer</b> one (ids) and a short <b>inner</b> one per request. An error in an inner stream is passed to the outer one and ends it, unless it is caught <b>inside</b> the <code>switchMap</code> projection.',
    why: 'Catch in the wrong place and one failed request (a 404 for one user, a timeout during a deploy) kills the whole feature: the outer stream completes, every later click or route change does nothing, and there is no error in the console because <code>catchError</code> "handled" it. Users have to reload the page.',

    visual: {
      interval: 2200,
      captions: [
        'Sample timings. A user picks user 1, 2 and 3; each GET answers 10 ticks later, and GET 2 fails. Left catches <b>after</b> <code>switchMap</code>, right <b>inside</b> it, on the request.',
        'User 1 loads on both sides. So far the two pipelines behave the same.',
        'GET 2 fails at 40. Left: the error escapes the inner stream, ends the outer one, and <code>catchError</code> replaces the <b>whole</b> pipeline with <code>of(fallback)</code>, which completes. Right: only that one request is replaced; the outer stream lives.',
        'The user picks 3 at 60. Left: nobody is listening any more, so no request is sent and the screen is stuck on the fallback. Right: GET 3 goes out and user 3 shows at 70.',
        'Right lane again, with <code>catchError(() =&gt; EMPTY)</code> inside. The outer survives, but nothing is emitted for 2, so the screen keeps showing user 1 while user 2 is selected. Return a value that says "error", not nothing.'
      ],
      lanes: [
        { label: 'catchError outside switchMap', type: 'marbles', steps: [
          { t: 0, meters: M('alive', '—'), streams: [
            ids(true),
            { label: 'GET', op: 'switchMap(id => get(id))', items: [{ t: 20, v: 'u1' }, { t: 40, k: 'e' }] },
            { label: 'out', op: 'catchError(() => of(fallback))', items: [{ t: 20, v: 'u1' }, { t: 40, v: 'fb' }, { t: 43, k: 'c' }] }
          ] },
          { t: 25, meters: M('alive', 'user 1') },
          { t: 45, meters: M('completed', 'fallback', 'bad', 'warn') },
          { t: 80, meters: M('completed', 'fallback', 'bad', 'bad') },
          { t: 100 }
        ] },
        { label: 'catchError inside switchMap', type: 'marbles', steps: [
          { t: 0, meters: M('alive', '—'), streams: [
            ids(false),
            { label: 'GET', op: 'get(id)', items: [{ t: 20, v: 'u1' }, { t: 40, k: 'e' }, { t: 70, v: 'u3' }] },
            { label: 'out', op: 'switchMap(id => get(id).pipe(catchError(() => of(fallback))))', items: [{ t: 20, v: 'u1' }, { t: 40, v: 'fb' }, { t: 70, v: 'u3' }] }
          ] },
          { t: 25, meters: M('alive', 'user 1') },
          { t: 45, meters: M('alive', 'fallback', 'good', 'warn') },
          { t: 80, meters: M('alive', 'user 3', 'good', 'good') },
          { t: 100, meters: M('alive', 'user 1 (stale)', 'good', 'bad'), streams: [
            ids(false),
            { label: 'GET', op: 'get(id)', items: [{ t: 20, v: 'u1' }, { t: 40, k: 'e' }, { t: 70, v: 'u3' }] },
            { label: 'out', op: 'switchMap(id => get(id).pipe(catchError(() => EMPTY)))', items: [{ t: 20, v: 'u1' }, { t: 70, v: 'u3' }] }
          ] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// A $watch cannot "die": each change starts its own promise chain,
// and a failed request only rejects that one promise
$scope.$watch('vm.userId', function (id) {
  if (id == null) return;
  $http.get('/api/users/' + id)
    .then(function (res) { vm.user = res.data; vm.error = null; })
    // without this catch: "Possibly unhandled rejection" in the console,
    // and the old user stays on screen
    .catch(function (err) { vm.error = 'Could not load user ' + id; });
});` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject, input } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';

type View =
  | { kind: 'loading' }
  | { kind: 'ok'; user: User }
  | { kind: 'error'; message: string };

@Component({
  selector: 'app-user-view',
  template: \`
    @let v = view();
    @if (v.kind === 'loading') { <p>Loading…</p> }
    @if (v.kind === 'error') { <p class="err">{{ v.message }}</p> }
    @if (v.kind === 'ok') { <h2>{{ v.user.name }}</h2> }\`
})
export class UserView {
  private http = inject(HttpClient);
  id = input.required<number>();

  view = toSignal(
    toObservable(this.id).pipe(
      switchMap(id => this.http.get<User>(\`/api/users/\${id}\`).pipe(
        // everything below is per request: a failure ends only this one
        map((user): View => ({ kind: 'ok', user })),
        catchError(() => of<View>({ kind: 'error', message: \`Could not load user \${id}\` })),
        startWith<View>({ kind: 'loading' })
      ))
    ),
    { initialValue: { kind: 'loading' } as View }
  );
}` },
      { label: 'Where each operator goes', lang: 'ts', src: `ids$.pipe(
  switchMap(id => api.get(id).pipe(
    retry({ count: 2, delay: 1000 }),   // inner: retries THIS request
    catchError(err => of(failed(err))) // inner: the outer stream survives
  )),
  // outer: only for errors of ids$ itself, or a last-resort log + rethrow
  catchError(err => { report(err); return throwError(() => err); })
);

// ✗ retry on the outer: resubscribes to ids$ itself. For a Subject
// that is harmless, for a BehaviorSubject or toObservable() it re-runs
// the current id, and for a cold source it starts it all over again
ids$.pipe(switchMap(id => api.get(id)), retry(2));` }
    ],

    tips: [
      'Put <code>catchError</code> (and <code>retry</code>) on the inner Observable, inside the <code>switchMap</code>, <code>mergeMap</code>, <code>concatMap</code> or <code>exhaustMap</code> projection. <b>Why:</b> the error then ends only that one request, and the next click, keystroke or route change still works.',
      'Turn the error into a value, like <code>{ kind: \'error\' }</code>, rather than <code>EMPTY</code>. <b>Why:</b> with <code>EMPTY</code> nothing is emitted, so the screen silently keeps showing the previous result for the wrong id.',
      'Add <code>startWith(loading)</code> inside the projection, after <code>catchError</code>. <b>Why:</b> every new id first shows a loading state, so neither the old user nor the old error stays on screen while the next request runs.',
      'An outer <code>catchError</code> is still useful as a last resort that logs and rethrows. <b>Why:</b> errors from the outer source itself (a broken mapping, a bug) still end the stream, and you want to hear about them instead of a quiet fallback.',
      'With <code>toSignal</code>, an uncaught inner error is fatal twice over. <b>Why:</b> it ends the stream and the signal rethrows it on every read, so the template breaks as well as the feature.'
    ],

    gotcha: '<code>catchError</code> at the end of a long-lived stream looks like error handling but works like an off switch. It swaps the failed stream for the fallback and, when the fallback completes, the whole pipeline is done for good. Its <code>caught</code> argument (<code>catchError((err, caught) =&gt; caught)</code>) resubscribes instead, but that restarts the outer source too; catching inside the projection is almost always what you want.',

    quiz: [
      { q: '<code>clicks$.pipe(switchMap(() =&gt; http.get(url)), catchError(() =&gt; of([])))</code>. The second request fails. What happens on the third click?', options: ['A request is sent as usual', 'The error is thrown again', 'Nothing: the stream completed after the fallback', 'switchMap retries the second request'], answer: 2, why: 'The inner error reached the outer stream and ended it. catchError replaced the whole pipeline with of([]), which emitted once and completed, so clicks$ is no longer subscribed.' },
      { q: 'Where should <code>retry</code> go to retry a failed search request without restarting the input stream?', options: ['Inside the switchMap projection, on the request', 'After switchMap', 'Before switchMap, on the input', 'Anywhere; it is the same'], answer: 0, why: 'retry resubscribes to whatever is above it. Inside the projection, that is the request; outside, it is the whole input stream.' },
      { q: 'Inside switchMap you use <code>catchError(() =&gt; EMPTY)</code>. The request for id 2 fails. What does the screen show?', options: ['An error message', 'The result for id 1, still', 'A blank screen', 'A loading spinner forever'], answer: 1, why: 'EMPTY completes without emitting, so nothing replaces the previous value. The outer stream survives, but the screen shows data for the wrong id. Emit an error state instead.' }
    ]
  });
})();
