/* Timing model: each click starts a request that answers 25 ticks later. Clicks at 10, 30, 70. */
AFG.lesson({
  id: 'rx-flattening',
  lead: 'All four operators turn each value into a new inner Observable, such as an HTTP call. They differ in one way: what happens when a new value arrives <b>while the previous inner call is still running</b>.',
  why: 'Pick the wrong one and you get a stale search result painted over a fresh one, a double-submitted order, or saves landing out of order. These are the bugs that only show up on a slow network.',

  visual: {
    interval: 1800,
    steps: [
      { t: 0, caption: 'Three clicks at 10, 30 and 70. Each starts a request that answers 25 ticks later. Watch the four outputs.',
        streams: [
          { label: 'clicks', items: [{ t: 10, v: 1 }, { t: 30, v: 2 }, { t: 70, v: 3 }] },
          { label: 'switch', op: 'switchMap(n => load(n))', items: [{ t: 30, v: 'r1', k: 'x' }, { t: 55, v: 'r2' }, { t: 95, v: 'r3' }] },
          { label: 'merge', op: 'mergeMap(n => load(n))', items: [{ t: 35, v: 'r1' }, { t: 55, v: 'r2' }, { t: 95, v: 'r3' }] },
          { label: 'concat', op: 'concatMap(n => load(n))', items: [{ t: 35, v: 'r1' }, { t: 60, v: 'r2' }, { t: 95, v: 'r3' }] },
          { label: 'exhaust', op: 'exhaustMap(n => load(n))', items: [{ t: 30, v: '2', k: 'x' }, { t: 35, v: 'r1' }, { t: 95, v: 'r3' }] }
        ] },
      { t: 14, caption: 'Click 1: every operator starts request 1.' },
      { t: 32, caption: 'Click 2 lands while request 1 is still running. <b>switch</b> cancels request 1, <b>merge</b> runs both, <b>concat</b> queues 2, and <b>exhaust</b> ignores 2.' },
      { t: 40, caption: 'Request 1 answers at 35. merge, concat and exhaust emit r1. switch has already dropped it.' },
      { t: 62, caption: 'r2: switch and merge get it at 55. concat gets it at 60, because request 2 only started when request 1 finished.' },
      { t: 100, caption: 'Click 3 comes when everything is idle, so all four emit r3. Same input, four different outputs.' }
    ]
  },

  code: [
    { label: 'switchMap: latest wins', lang: 'ts', src: `// search box: only the newest query matters
results$ = this.query$.pipe(
  debounceTime(300),
  switchMap(q => this.http.get<Hit[]>('/api/search', { params: { q } }))
);` },
    { label: 'concatMap: in order', lang: 'ts', src: `// autosave: every save must land, in the order it was made
this.changes$.pipe(
  concatMap(draft => this.http.put('/api/doc/1', draft))
).subscribe();` },
    { label: 'exhaustMap: ignore while busy', lang: 'ts', src: `// submit button: double clicks must not create two orders
this.submit$.pipe(
  exhaustMap(() => this.http.post('/api/orders', this.form.value))
).subscribe();` },
    { label: 'mergeMap: all at once', lang: 'ts', src: `// load many independent things in parallel (cap concurrency)
this.ids$.pipe(
  mergeMap(id => this.http.get(\`/api/items/\${id}\`), 4)
).subscribe();` }
  ],

  tips: [
    '<b>switchMap</b> for reads where only the latest answer matters: search, typeahead, route params. <b>Why:</b> the old request is unsubscribed, so a slow stale answer can never overwrite a fresh one.',
    '<b>concatMap</b> for writes that must stay in order. <b>Why:</b> the next request only starts once the previous one finishes, so the server sees them in sequence.',
    '<b>exhaustMap</b> for actions that must not be repeated while one is in flight: submit, login, refresh. <b>Why:</b> extra clicks during the request are simply dropped.',
    '<b>mergeMap</b> for independent work that can run side by side. Pass a concurrency limit as the second argument. <b>Why:</b> without a limit, 500 ids means 500 requests at once.'
  ],

  gotcha: 'Don\'t use <code>switchMap</code> for writes. Cancelling an HTTP call only stops the <b>browser</b> waiting for the answer; the server may already have saved the first request. You end up with saves the UI never heard about. Use <code>concatMap</code> or <code>exhaustMap</code> for anything that changes data.',

  quiz: [
    { q: 'A typeahead fires a request on every keystroke. Which operator stops an old slow response overwriting the newest one?', options: ['mergeMap', 'concatMap', 'switchMap', 'exhaustMap'], answer: 2, why: 'switchMap unsubscribes from the previous inner request as soon as a new value arrives, so only the latest response can emit.' },
    { q: 'A user double-clicks "Place order". Which operator makes sure only one order request is sent?', options: ['exhaustMap', 'switchMap', 'mergeMap', 'map'], answer: 0, why: 'exhaustMap ignores new values while the current inner Observable is still running, so the second click is dropped.' },
    { q: 'Why is switchMap risky for PUT and POST requests?', options: ['It is slower', 'Cancelling only stops the client waiting; the server may still apply the first write', 'It sends requests twice', 'It does not work with HttpClient'], answer: 1, why: 'Unsubscribing aborts the browser request, but if the server has already received it, the write still happens and the UI never sees the result.' }
  ]
});
