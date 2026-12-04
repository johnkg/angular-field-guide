/* Timing model: a$ emits a at 10, b at 40, c at 70 and completes at 80. b$ emits 1 at 25, 2 at 55 and completes at 90.
   forkJoin really emits c2 and completes in the same instant (90); the complete bar is drawn at 94 only so both stay visible.
   Struck-out marbles: a value that came in but produced no output (withLatestFrom dropped it, zip never found a partner). */
AFG.lesson({
  id: 'rx-combining',
  lead: 'All four take several streams and give you one. They differ in <b>when</b> they emit: on every change, only when one main stream fires, in matched pairs, or once at the very end.',
  why: 'Pick the wrong one and the screen silently waits forever: <code>forkJoin</code> on a stream that never completes never emits, and <code>combineLatest</code> on a stream that has not emitted yet shows nothing. Or it fires too often: <code>combineLatest</code> on a save button\'s inputs sends a save every time a field changes.',

  visual: {
    interval: 2000,
    steps: [
      { t: 0, caption: 'Two sources: <code>a$</code> emits a, b, c and completes at 80. <code>b$</code> emits 1, 2 and completes at 90. Watch when each of the four outputs fires.',
        streams: [
          { label: 'a$', items: [{ t: 10, v: 'a' }, { t: 40, v: 'b' }, { t: 70, v: 'c' }, { t: 80, k: 'c' }] },
          { label: 'b$', items: [{ t: 25, v: 1 }, { t: 55, v: 2 }, { t: 90, k: 'c' }] },
          { label: 'combine', op: 'combineLatest([a$, b$])', items: [{ t: 25, v: 'a1' }, { t: 40, v: 'b1' }, { t: 55, v: 'b2' }, { t: 70, v: 'c2' }, { t: 90, k: 'c' }] },
          { label: 'with', op: 'a$.pipe(withLatestFrom(b$))', items: [{ t: 10, v: 'a', k: 'x' }, { t: 40, v: 'b1' }, { t: 70, v: 'c2' }, { t: 80, k: 'c' }] },
          { label: 'zip', op: 'zip(a$, b$)', items: [{ t: 25, v: 'a1' }, { t: 55, v: 'b2' }, { t: 70, v: 'c', k: 'x' }, { t: 90, k: 'c' }] },
          { label: 'fork', op: 'forkJoin([a$, b$])', items: [{ t: 90, v: 'c2' }, { t: 94, k: 'c' }] }
        ] },
      { t: 30, caption: '<b>a</b> arrives first, but <code>b$</code> has no value yet. combineLatest waits, and withLatestFrom <b>drops</b> a. When 1 arrives at 25, combineLatest emits a1 and zip pairs the first of each: a1.' },
      { t: 60, caption: '<b>b</b> at 40: combineLatest and withLatestFrom both emit b1. <b>2</b> at 55: combineLatest emits b2, withLatestFrom stays quiet (only <code>a$</code> triggers it), and zip pairs the second of each: b2.' },
      { t: 85, caption: '<b>c</b> at 70: combineLatest and withLatestFrom emit c2. zip holds c, because <code>b$</code> has no third value. <code>a$</code> completes at 80, so withLatestFrom completes with it.' },
      { t: 100, caption: '<code>b$</code> completes at 90. Now forkJoin emits, <b>once</b>, the last value of each (c2), and completes. combineLatest completes because all inputs did; zip completes because c can never be paired.' }
    ]
  },

  code: [
    { label: 'AngularJS 1.x', lang: 'js', src: `// $q.all is forkJoin: one callback once every promise has resolved
$q.all({ user: $http.get('/api/user'), rates: $http.get('/api/rates') })
  .then(function (r) {
    vm.user = r.user.data;
    vm.rates = r.rates.data;
  });

// $watchGroup is combineLatest: runs again when any watched value changes
$scope.$watchGroup(['vm.filter', 'vm.sort'], function (vals) {
  vm.view = applyFilterAndSort(vm.rows, vals[0], vals[1]);
});` },
    { label: 'forkJoin: page load', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  template: \`
    @if (data(); as d) {
      <h2>{{ d.user.name }}</h2>
      <p>{{ d.rates.length }} rates</p>
    } @else { <p>Loading…</p> }\`
})
export class Dashboard {
  private http = inject(HttpClient);

  // three independent requests in parallel; one value when ALL are back
  data = toSignal(forkJoin({
    user: this.http.get<User>('/api/user'),
    rates: this.http.get<Rate[]>('/api/rates'),
    limits: this.http.get<Limits>('/api/limits')
  }));
}` },
    { label: 'combineLatest: filters', lang: 'ts', src: `// re-run whenever EITHER input changes; startWith gives sort$ a first value
// so the list shows before the user ever touches the sort dropdown
rows$ = combineLatest([
  this.filter$,
  this.sort$.pipe(startWith('name'))
]).pipe(
  switchMap(([filter, sort]) => this.api.rows(filter, sort))
);` },
    { label: 'withLatestFrom: save', lang: 'ts', src: `// in the constructor: only a click sends; the form value is just read.
// startWith: valueChanges is silent until the first edit, and
// withLatestFrom would drop a click on an untouched form
this.saveClicks$.pipe(
  withLatestFrom(this.form.valueChanges.pipe(startWith(this.form.value))),
  concatMap(([, value]) => this.http.put('/api/doc/1', value)),
  takeUntilDestroyed()
).subscribe();` },
    { label: 'Signals: computed', lang: 'ts', src: `// when the inputs are already signals, you do not need combineLatest
filter = signal('');
sort = signal<'name' | 'date'>('name');
rows = signal<Row[]>([]);

view = computed(() => applyFilterAndSort(this.rows(), this.filter(), this.sort()));` }
  ],

  tips: [
    '<b>forkJoin</b> for "several requests, render when all are back". <b>Why:</b> it emits exactly once with the last value of each, so there is one render instead of three half-filled ones.',
    '<b>combineLatest</b> for "recompute when any input changes", such as filters and sort order. <b>Why:</b> it always has the newest value of every input, but it waits until <b>each</b> one has emitted once, so add <code>startWith(...)</code> to inputs that may stay quiet.',
    '<b>withLatestFrom</b> when one stream is the trigger and the others are just context. <b>Why:</b> a save should fire on the click, not every time a form field changes, which is what <code>combineLatest</code> would do.',
    '<b>zip</b> only when values truly belong together by position (request n with response n). <b>Why:</b> if one side runs faster, zip buffers its values in memory while it waits for partners that may never arrive.',
    'If every input is a signal, use <code>computed()</code>. <b>Why:</b> it has no subscription to manage, always has a value, and only recomputes when it is read.'
  ],

  gotcha: '<code>forkJoin</code> on a stream that never completes, such as <code>form.valueChanges</code>, a <code>BehaviorSubject</code> or <code>toObservable(sig)</code>, never emits, and there is no error to tell you why. The same goes for a source that completes <b>without</b> emitting (like <code>EMPTY</code> from a <code>catchError</code>): forkJoin then completes with no value at all. Use forkJoin for things that finish, like HTTP calls, and add <code>take(1)</code> to anything that does not.',

  quiz: [
    { q: 'forkJoin([http.get(a), form.valueChanges]) never emits. Why?', options: ['forkJoin needs at least three inputs', 'HTTP requests must be shared first', 'valueChanges never completes, and forkJoin waits for every input to complete', 'valueChanges is a Subject'], answer: 2, why: 'forkJoin emits the last value of each input only once all of them have completed. valueChanges keeps going for the life of the form, so forkJoin waits forever.' },
    { q: 'a$ emits "x" before b$ has emitted anything. What does a$.pipe(withLatestFrom(b$)) do with "x"?', options: ['Drops it', 'Holds it until b$ emits', 'Emits ["x", undefined]', 'Errors'], answer: 0, why: 'withLatestFrom needs a value from every other input before it can emit. A source value that arrives before that is simply ignored, not buffered.' },
    { q: 'You show a list filtered by filter$ and sorted by sort$. The user should see changes from either one at once. Which fits?', options: ['forkJoin', 'combineLatest', 'zip', 'withLatestFrom'], answer: 1, why: 'combineLatest emits whenever any input changes, using the newest value of each. forkJoin waits for completion, zip pairs by position, and withLatestFrom reacts to only one input.' }
  ]
});
