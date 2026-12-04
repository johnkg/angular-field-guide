/* Timing model: the source emits 1..5 at 10, 30, 50, 70, 90 and completes at 96.
   tap, filter and map are synchronous, so each output marble sits at the same tick as the input that caused it. */
AFG.lesson({
  id: 'rx-map-filter',
  lead: 'Three operators cover most daily work: <code>map</code> changes each value, <code>filter</code> lets only some values through, and <code>tap</code> does something on the side <b>without</b> changing anything.',
  why: 'Without operators, every subscriber repeats the same <code>if</code> checks and conversions in its callback, and side effects like logging or a loading flag get tangled into the code that shows the data. Put them in <code>pipe()</code> once and every subscriber gets clean, already-shaped values.',

  visual: {
    interval: 1800,
    steps: [
      { t: 0, meters: [{ label: 'in', value: 0 }, { label: 'logged', value: 0 }, { label: 'out', value: 0 }],
        caption: 'One chain, read top to bottom: <code>source.pipe(tap(...), filter(...), map(...))</code>. Each lane shows what leaves that operator.',
        streams: [
          { label: 'source', items: [{ t: 10, v: 1 }, { t: 30, v: 2 }, { t: 50, v: 3 }, { t: 70, v: 4 }, { t: 90, v: 5 }, { t: 96, k: 'c' }] },
          { label: 'tap', op: 'tap(n => console.log(n))', items: [{ t: 10, v: 1 }, { t: 30, v: 2 }, { t: 50, v: 3 }, { t: 70, v: 4 }, { t: 90, v: 5 }, { t: 96, k: 'c' }] },
          { label: 'filter', op: 'filter(n => n % 2 === 1)', items: [{ t: 10, v: 1 }, { t: 30, v: 2, k: 'x' }, { t: 50, v: 3 }, { t: 70, v: 4, k: 'x' }, { t: 90, v: 5 }, { t: 96, k: 'c' }] },
          { label: 'map', op: 'map(n => n * 10)', items: [{ t: 10, v: 10 }, { t: 50, v: 30 }, { t: 90, v: 50 }, { t: 96, k: 'c' }] }
        ] },
      { t: 15, meters: [{ label: 'in', value: 1 }, { label: 'logged', value: 1 }, { label: 'out', value: 1 }],
        caption: '1 arrives. <code>tap</code> logs it and passes the <b>same</b> value on, <code>filter</code> keeps it (odd), and <code>map</code> turns it into 10.' },
      { t: 35, meters: [{ label: 'in', value: 2 }, { label: 'logged', value: 2 }, { label: 'out', value: 1 }],
        caption: '2 arrives. It is logged, then <code>filter</code> drops it (even), so <code>map</code> never sees it and nothing comes out.' },
      { t: 75, meters: [{ label: 'in', value: 4 }, { label: 'logged', value: 4 }, { label: 'out', value: 2 }],
        caption: '3 becomes 30; 4 is dropped. Every value takes the whole trip down the chain the moment it arrives, before the next one.' },
      { t: 100, meters: [{ label: 'in', value: 5 }, { label: 'logged', value: 5 }, { label: 'out', value: 3, tone: 'good' }],
        caption: '5 becomes 50, then the source completes and the completion passes straight through every operator. Five in, three out.' }
    ]
  },

  code: [
    { label: 'AngularJS 1.x ($q)', lang: 'ts', src: `// shape the data inside .then(): one value (the whole array), array methods
$http.get('/api/users').then(function (r) {
  console.log('loaded', r.data.length);
  vm.names = r.data
    .filter(function (u) { return u.active; })
    .map(function (u) { return u.name; });
});` },
    { label: 'Angular v22', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { map, tap } from 'rxjs';

@Component({
  selector: 'app-users',
  template: \`@for (n of names(); track n) { <li>{{ n }}</li> }\`
})
export class Users {
  private http = inject(HttpClient);

  names = toSignal(
    this.http.get<User[]>('/api/users').pipe(
      tap(users => console.log('loaded', users.length)),        // side effect only
      // ONE value (the array): use array methods inside RxJS map
      map(users => users.filter(u => u.active).map(u => u.name))
    ),
    { initialValue: [] }
  );
}` },
    { label: 'Stream of many values', lang: 'ts', src: `import { filter, fromEvent, map } from 'rxjs';

// a stream of MANY values: here the RxJS filter/map run once per value
const enter$ = fromEvent<KeyboardEvent>(input, 'keyup').pipe(
  filter(e => e.key === 'Enter'),                      // drop other keys
  map(e => (e.target as HTMLInputElement).value.trim())
);` }
  ],

  tips: [
    'Import operators straight from <code>\'rxjs\'</code>. Since RxJS 7.2 <code>\'rxjs/operators\'</code> is no longer needed. <b>Why:</b> one import line, and it matches what the RxJS docs and Angular samples use.',
    'Put <code>filter</code> before <code>map</code> when you can. <b>Why:</b> dropped values never reach <code>map</code>, so the expensive work runs only on the values you keep.',
    'Use <code>tap</code> for side effects only: logging, a <code>loading</code> flag, analytics. <b>Why:</b> whatever <code>tap</code> returns is ignored, so trying to change a value there silently does nothing; use <code>map</code> for that.',
    'Never call <code>.subscribe()</code> inside <code>map</code> or <code>tap</code>. <b>Why:</b> each inner subscription lives outside the chain, so unsubscribing does not cancel it and results can arrive out of order; when one value should start another request, that is a job for <code>switchMap</code>.'
  ],

  gotcha: '<code>http.get&lt;User[]&gt;()</code> emits <b>one</b> value: the whole array. So the RxJS <code>filter(u => u.active)</code> receives the array, not each user, and either lets the whole array through or drops it. To filter the items, use the array method inside <code>map</code>: <code>map(users => users.filter(u => u.active))</code>.',

  quiz: [
    { q: 'source emits 1, 2, 3, 4. What comes out of source.pipe(filter(n => n > 2), map(n => n * 2))?', options: ['2, 4, 6, 8', '6, 8', '3, 4', '4, 6, 8'], answer: 1, why: 'filter keeps only 3 and 4; map then doubles each surviving value to 6 and 8.' },
    { q: 'What does tap(x => x * 100) do to the values in the stream?', options: ['Multiplies them by 100', 'Drops them', 'Nothing: they pass through unchanged', 'Turns them into Observables'], answer: 2, why: 'tap runs your function for its side effect and ignores the return value. The original value continues down the pipe unchanged.' },
    { q: 'http.get&lt;User[]>() returns 10 users. How many times does the function inside the RxJS filter operator run?', options: ['10 times', 'Once per active user', 'Never', 'Once, with the whole array'], answer: 3, why: 'An HttpClient Observable emits the response body as a single value. The RxJS operator sees one array; use Array.filter inside map to filter its items.' }
  ]
});
