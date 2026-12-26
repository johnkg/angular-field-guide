(function () {
  /* Sample timings. userId: undefined → 1 at 100 ms → 2 at 250 ms. /users/1 is slow (answers at 750), /users/2 is fast (answers at 450).
     Then a reload at 1000 ms fails. */
  const r1 = { k: 'r1', label: 'GET /users/1', start: 100, end: 750, kind: 'net', note: 'slow' };
  const r1x = { k: 'r1', label: 'GET /users/1', start: 100, end: 250, kind: 'bad', note: 'aborted' };
  const r2 = { k: 'r2', label: 'GET /users/2', start: 250, end: 450, kind: 'net' };
  const s2 = { k: 's2', label: 'show Ben', start: 450, end: 500, kind: 'render' };
  const s1 = { k: 's1', label: 'show Ana (wrong)', start: 750, end: 800, kind: 'bad' };
  const rl = { k: 'rl', label: 'reload()', start: 1000, end: 1250, kind: 'bad', note: '500' };
  const MA = (shown, loading, tone) => [{ label: 'shown', value: shown, tone }, { label: 'loading flag', value: loading }];
  const MB = (status, val, tone) => [{ label: 'status()', value: status, tone }, { label: 'value()', value: val }];

  AFG.lesson({
    id: 'ng-resource',
    lead: 'A <b>resource</b> turns async data into signals: <code>value()</code>, <code>status()</code>, <code>error()</code>, <code>isLoading()</code> and <code>hasValue()</code>. It re-fetches when the signals it depends on change, and cancels the request that is no longer wanted. <code>httpResource</code> does this for HttpClient GETs, <code>rxResource</code> for Observables, and <code>resource</code> for any Promise.',
    why: 'Hand-written loading code needs a loading flag, an error flag, and an unsubscribe, and it usually forgets one. The classic bug is a race: the user switches from user 1 to user 2, the slow answer for user 1 arrives last, and the screen shows the wrong person. A resource aborts the stale request, so only the latest answer can land.',

    visual: {
      captions: [
        'Sample timings. <code>userId()</code> is still <code>undefined</code>, so the resource is <code>idle</code> and sends nothing. The hand-written version also waits.',
        'The user picks user 1, then user 2 at 250 ms. By hand, both requests are now in flight. The resource aborts <code>/users/1</code> when its params change.',
        '<code>/users/2</code> answers first. Both show Ben, and the resource is <code>resolved</code>.',
        'The slow <code>/users/1</code> answer arrives at 750 ms. By hand, it overwrites the screen with Ana: the wrong user. The resource cancelled it, so nothing happens.',
        'A <code>reload()</code> fails with a 500. The resource moves to <code>error</code> and <code>error()</code> holds the reason. The hand-written code had no error branch, so its spinner never stops.'
      ],
      lanes: [
        { label: 'HttpClient + subscribe() by hand', type: 'timeline', steps: [
          { total: 1400, cursor: 0, meters: MA('—', 'false'), bars: [] },
          { cursor: 260, meters: MA('—', 'true'), bars: [r1, r2] },
          { cursor: 500, meters: MA('Ben', 'false'), bars: [r1, r2, s2] },
          { cursor: 800, meters: MA('Ana', 'false', 'bad'), bars: [r1, r2, s2, s1] },
          { cursor: 1300, meters: MA('Ana', 'true', 'bad'), bars: [r1, r2, s2, s1, Object.assign({}, rl, { label: 'refresh' })] }
        ] },
        { label: 'httpResource', type: 'timeline', steps: [
          { total: 1400, cursor: 0, meters: MB('idle', 'undefined'), bars: [] },
          { cursor: 260, meters: MB('loading', 'undefined'), bars: [r1x, r2] },
          { cursor: 500, meters: MB('resolved', 'Ben', 'good'), bars: [r1x, r2, s2] },
          { cursor: 800, meters: MB('resolved', 'Ben', 'good'), bars: [r1x, r2, s2] },
          { cursor: 1300, meters: MB('error', 'throws', 'warn'), bars: [r1x, r2, s2, rl] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// every flag by hand; cancelling needs a "timeout" promise per request
var canceller;
vm.load = function (id) {
  if (canceller) canceller.resolve();          // abort the previous request
  var mine = canceller = $q.defer();
  vm.loading = true;
  vm.error = null;
  $http.get('/api/users/' + id, { timeout: mine.promise })
    .then(function (res) { vm.user = res.data; })
    .catch(function (err) { if (err.xhrStatus !== 'abort') vm.error = err; })
    // an aborted request also ends up here: only the latest may clear the flag
    .finally(function () { if (mine === canceller) vm.loading = false; });
};` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, input } from '@angular/core';
import { httpResource } from '@angular/common/http';

@Component({
  selector: 'user-panel',
  template: \`
    @if (user.isLoading()) { <p>Loading…</p> }
    @if (user.error()) {
      <p>Could not load. <button (click)="user.reload()">Retry</button></p>
    } @else if (user.hasValue()) {
      <h2>{{ user.value().name }}</h2>
    }
  \`
})
export class UserPanel {
  userId = input<number>();

  // re-fetches when userId() changes; undefined → no request (idle)
  user = httpResource<User>(() => {
    const id = this.userId();
    return id === undefined ? undefined : \`/api/users/\${id}\`;
  });
}` },
      { label: 'resource & rxResource', lang: 'ts', src: `import { resource } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';

// any Promise: pass abortSignal on so a stale fetch is really cancelled
weather = resource({
  params: () => ({ city: this.city() }),
  loader: ({ params, abortSignal }) =>
    fetch(\`/api/weather?city=\${params.city}\`, { signal: abortSignal })
      .then(r => r.json() as Promise<Weather>)
});

// an Observable: the previous subscription is dropped when params change
orders = rxResource({
  params: () => this.userId(),
  stream: ({ params }) => this.ordersApi.forUser(params)
});` }
    ],

    tips: [
      'Check <code>hasValue()</code> before reading <code>value()</code> in a template. <b>Why:</b> in the <code>error</code> state <code>value()</code> throws, and the throw breaks the whole template, not just one line.',
      'Return <code>undefined</code> from <code>params</code> (or the <code>httpResource</code> URL function) until you have what you need. <b>Why:</b> the resource stays <code>idle</code> instead of firing <code>/api/users/undefined</code> at your server.',
      'Use <code>httpResource</code> for reads only; send POST, PUT and DELETE with <code>HttpClient</code>. <b>Why:</b> a resource re-runs and cancels requests whenever its signals change, which is exactly wrong for a save that must happen once.',
      'In <code>resource()</code>, pass <code>abortSignal</code> to <code>fetch</code>. <b>Why:</b> the resource ignores the stale result anyway, but only the signal stops the browser downloading it.',
      '<code>httpResource</code> goes through <code>HttpClient</code>. <b>Why:</b> your auth and logging interceptors still apply, so switching from <code>subscribe()</code> does not lose the token header.'
    ],

    gotcha: '<code>status()</code> after a param change is <code>loading</code>, and <code>value()</code> drops back to <code>undefined</code> (or <code>defaultValue</code>) until the new answer arrives; only <code>reload()</code> gives <code>reloading</code> and keeps the old value. <b>Why:</b> if the template hides everything while <code>value()</code> is empty, the page flashes blank on every change. Show a placeholder or keep the layout steady with <code>isLoading()</code>.',

    quiz: [
      { q: 'The user switches from user 1 to user 2 while /users/1 is still loading. What does httpResource do?', options: ['Waits for /users/1, then loads /users/2', 'Cancels /users/1 and requests /users/2', 'Shows whichever answers last', 'Throws an error'], answer: 1, why: 'When params change during a load, the resource aborts the outstanding request, so a slow stale answer can never overwrite the new one.' },
      { q: 'What does <code>status()</code> report while the URL function returns undefined?', options: ['loading', 'error', 'resolved', 'idle'], answer: 3, why: 'With undefined params the loader does not run and the resource stays idle.' },
      { q: 'You need to POST a new order when the user clicks Save. What should you use?', options: ['HttpClient.post() in the click handler', 'httpResource with method POST', 'rxResource', 'An effect that calls httpResource'], answer: 0, why: 'Resources re-run and cancel when their signals change, which suits reads. A save must run exactly once, so call HttpClient directly. The docs advise against httpResource for mutations.' }
    ]
  });
})();
