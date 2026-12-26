(function () {
  /* Sample timings. The user types "lamp" (keys at 0, 110, 220, 330 ms), pauses, then clears the box at 1150 ms.
     Left: httpResource reads query() directly. Right: it reads debounced(query, 300).value(). */
  const keys = { k: 'ks', label: 'keys l·a·m·p', start: 0, end: 340, kind: 'render' };
  const g = (k, q, s, e, aborted) => ({ k, label: 'GET ?q=' + q, start: s, end: e, kind: aborted ? 'bad' : 'net', note: aborted ? 'aborted' : '' });
  const rawReqs = [g('r1', 'l', 0, 110, true), g('r2', 'la', 110, 220, true), g('r3', 'lam', 220, 330, true), g('r4', 'lamp', 330, 600)];
  const rawShow = { k: 'rs', label: 'show results', start: 600, end: 640, kind: 'render' };
  const clear = { k: 'cl', label: 'clear box', start: 1150, end: 1190, kind: 'render', note: 'idle' };

  const wait = { k: 'w', label: 'wait 300 ms (restarts per key)', start: 0, end: 630, kind: 'idle' };
  const deb = g('d1', 'lamp', 630, 900);
  const debShow = { k: 'ds', label: 'show results', start: 900, end: 940, kind: 'render' };
  const debClear = { k: 'cl', label: 'clear: no wait', start: 1150, end: 1190, kind: 'render', note: 'wait fn → undefined' };

  const MA = (sent, aborted, tone) => [{ label: 'requests sent', value: sent, tone }, { label: 'aborted', value: aborted, tone }];
  const MB = (status, value, sent) => [{ label: 'q.status()', value: status }, { label: 'q.value()', value: value }, { label: 'requests sent', value: sent, tone: 'good' }];

  AFG.lesson({
    id: 'ng-debounced',
    lead: '<code>debounced(source, wait)</code> from <code>@angular/core</code> gives you a <b>Resource</b> that follows a signal, but only after it has stopped changing for <code>wait</code> ms. While it waits, <code>status()</code> is <code>loading</code> and <code>value()</code> keeps the last settled value. Experimental in v22.',
    why: 'A search box bound straight to a request fires one request per keystroke. Even when the stale ones are aborted, the server already received them and did the work. Before v22 the fix was a round trip through RxJS: <code>toObservable</code>, <code>debounceTime</code>, <code>toSignal</code>. <code>debounced()</code> does the same in one line and stays a signal.',

    visual: {
      captions: [
        'Sample timings. The user types "lamp", one key every 110 ms. Left: the resource reads <code>query()</code>. Right: it reads <code>debounced(query, 300).value()</code>.',
        'Left: every key changes the URL, so four requests start and three are aborted half-way. Right: each key restarts the 300 ms timer; <code>status()</code> is <code>loading</code> and <code>value()</code> still holds <code>\'\'</code>.',
        'The typing stopped at 330 ms, so the timer ends at 630 ms. <code>value()</code> becomes <code>\'lamp\'</code>, status <code>resolved</code>, and exactly one request goes out.',
        'The user clears the box. This needs a custom wait function instead of plain <code>300</code>: it returns <code>undefined</code> for an empty query, so <code>debounced</code> applies it at once and the results disappear without a 300 ms lag.'
      ],
      lanes: [
        { label: 'query() → httpResource', type: 'timeline', steps: [
          { total: 1300, cursor: 0, meters: MA(0, 0), bars: [] },
          { cursor: 340, meters: MA(4, 3, 'bad'), bars: [keys].concat(rawReqs) },
          { cursor: 640, bars: [keys].concat(rawReqs, [rawShow]) },
          { cursor: 1190, bars: [keys].concat(rawReqs, [rawShow, clear]) }
        ] },
        { label: 'debounced(query, 300) → httpResource', type: 'timeline', steps: [
          { total: 1300, cursor: 0, meters: MB('resolved', "''", 0), bars: [] },
          { cursor: 340, meters: MB('loading', "''", 0), bars: [keys, wait] },
          { cursor: 940, meters: MB('resolved', "'lamp'", 1), bars: [keys, wait, deb, debShow] },
          { cursor: 1190, meters: MB('resolved', "''", 1), bars: [keys, wait, deb, debShow, debClear] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- ng-model-options delays updating the model, so the watcher fires once -->
<input ng-model="vm.query"
       ng-model-options="{ updateOn: 'default blur', debounce: { default: 300, blur: 0 } }"
       ng-change="vm.search()">` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, debounced, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';

interface Product { id: number; name: string }

@Component({
  selector: 'product-search',
  template: \`
    <input [value]="query()" (input)="query.set($any($event.target).value)" />
    @if (q.isLoading() || results.isLoading()) { <p>Searching…</p> }
    @if (results.hasValue()) {
      @for (p of results.value(); track p.id) { <p>{{ p.name }}</p> }
    }
  \`
})
export class ProductSearch {
  query = signal('');

  // Resource<string>: settles 300 ms after the last keystroke.
  // Must be created in an injection context (a field initializer is fine).
  q = debounced(this.query, 300);

  results = httpResource<Product[]>(() => {
    const term = this.q.value();
    return term ? \`/api/products?q=\${encodeURIComponent(term)}\` : undefined;
  });
}` },
      { label: 'Custom wait', lang: 'ts', src: `// wait can be a function: return a Promise to wait, or undefined to apply at once.
q = debounced(this.query, (value, last) => {
  if (value === '' || last.status === 'error') return; // clear or retry immediately
  const ms = value.length < 3 ? 500 : 200;             // short terms: wait longer
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
});` },
      { label: 'Before v22 (RxJS)', lang: 'ts', src: `import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';

// same effect, three conversions; no loading status while waiting
term = toSignal(
  toObservable(this.query).pipe(debounceTime(300), distinctUntilChanged()),
  { initialValue: '' }
);` }
    ],

    tips: [
      'Read <code>q.value()</code> in the consumer, and show <code>q.isLoading()</code> as "typing…". <b>Why:</b> while the timer runs, <code>value()</code> still holds the previous term, so the old results stay on screen instead of flashing empty.',
      'Create it in a field initializer or the constructor, or pass <code>{ injector }</code>. <b>Why:</b> <code>debounced</code> needs an injection context so it can cancel its timer when the component is destroyed; called in a click handler it throws.',
      'Pass <code>equal</code> when the source is an object, for example a filter form. <b>Why:</b> the default <code>Object.is</code> treats every new object as a change and restarts the wait even when nothing that matters changed.',
      'Return <code>undefined</code> from a custom wait for values that should apply at once. <b>Why:</b> clearing a box or retrying after an error should not make the user wait 300 ms for nothing.'
    ],

    gotcha: '<code>debounced</code> is <b>experimental</b> in v22: the name, signature or status rules can change in a minor release. <b>Why:</b> code that depends on it may need edits on <code>ng update</code>. Keep it in a few obvious places (search boxes, filters) rather than spreading it through shared services, so the change is small if the API moves.',

    quiz: [
      { q: 'The user is still typing. What does <code>debounced(query, 300).value()</code> return?', options: ['The previous settled value', 'undefined', 'The current raw text', 'It throws until the timer ends'], answer: 0, why: 'While the timer runs, status() is loading and value() keeps the last resolved value, so dependants do not flicker.' },
      { q: 'Where can you call <code>debounced()</code> without passing an injector?', options: ['Inside a click handler', 'Inside setTimeout', 'In a component field initializer', 'Inside computed()'], answer: 2, why: 'It needs an injection context, which field initializers and constructors have. It uses the injector to cancel its timer on destroy.' },
      { q: 'A custom wait function returns <code>undefined</code> for an empty string. What happens when the user clears the box?', options: ['The resource goes to error', 'It waits the default 300 ms', 'Nothing until the next keystroke', 'The empty value is applied immediately'], answer: 3, why: 'Returning undefined instead of a Promise tells debounced to settle at once, so clearing the search does not lag.' }
    ]
  });
})();
