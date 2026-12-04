/* Timing model (illustrative): the template's first async pipe subscribes at 100 ms, the header's second one at 120 ms.
   The server answers each GET 250 ms after it is sent. A Refresh click at 450 ms subscribes once more on both sides. */
(function () {
  const def = { k: 'def', label: 'user$ = http.get()', start: 0, end: 12, kind: 'idle', note: 'no request yet' };
  const get1 = { k: 'g1', label: 'GET /api/user', start: 100, end: 350, kind: 'net' };
  const get2 = { k: 'g2', label: 'GET /api/user', start: 120, end: 370, kind: 'bad', note: 'duplicate' };
  const ren = (end) => ({ k: 'r', label: 'render', start: end, end: end + 40, kind: 'render' });
  const refresh = { k: 'g3', label: 'GET (refresh)', start: 450, end: 700, kind: 'net', note: 'on purpose' };
  const R = (n, tone) => [{ label: 'requests', value: n, tone }];

  AFG.lesson({
    id: 'rx-cold-http',
    lead: 'An <code>HttpClient</code> Observable is <b>cold</b>: it is a recipe for a request, not the request itself. Nothing is sent until someone subscribes, and <b>every</b> subscription sends its own request.',
    why: 'Two <code>| async</code> pipes on the same <code>user$</code> mean two identical GETs. On a busy page that doubles server load, and for a POST it means the same order created twice. It surprises AngularJS developers most, because calling <code>.then()</code> twice on one <code>$http</code> promise never sent a second request.',

    visual: {
      interval: 2000,
      captions: [
        '<code>user$ = this.http.get(...)</code> runs in both components. The Observable exists, but the network is idle: cold means no subscriber, no request.',
        'The template\'s first <code>| async</code> subscribes, and the GET goes out on both sides.',
        'Left: the header has its own <code>| async</code> on <code>user$</code>, which is a second subscription, so a second identical GET goes out. Right: the value was read once with <code>@let</code>, so nothing new is sent.',
        'The responses arrive. Each HttpClient Observable emits once and <b>completes</b>; left did the work twice to render the same user.',
        'Cold is also useful: subscribing again is how you refetch. A Refresh button that subscribes once more sends exactly one fresh GET.'
      ],
      lanes: [
        { label: 'Two | async on user$', type: 'timeline', steps: [
          { total: 800, cursor: 0, meters: R(0), bars: [def] },
          { cursor: 110, meters: R(1), bars: [def, get1] },
          { cursor: 130, meters: R(2, 'bad'), bars: [def, get1, get2] },
          { cursor: 410, bars: [def, get1, get2, ren(370)] },
          { cursor: 700, meters: R(3, 'bad'), bars: [def, get1, get2, ren(370), refresh] }
        ] },
        { label: 'Subscribed once (@let)', type: 'timeline', steps: [
          { total: 800, cursor: 0, meters: R(0), bars: [def] },
          { cursor: 110, meters: R(1), bars: [def, get1] },
          { cursor: 130, meters: R(1, 'good') },
          { cursor: 410, bars: [def, get1, ren(350)] },
          { cursor: 700, meters: R(2, 'good'), bars: [def, get1, ren(350), refresh] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x ($q)', lang: 'ts', src: `// a promise is the RESULT of a request that already started:
// .then() twice just reads the same answer twice
var userPromise = $http.get('/api/user');   // request sent now

userPromise.then(function (r) { vm.user = r.data; });
userPromise.then(function (r) { vm.header = r.data.name; });
// -> 1 request` },
      { label: 'Angular v22: 2 requests', lang: 'html', src: `<!-- user$ = this.http.get<User>('/api/user') -->
<!-- each async pipe is its own subscription = its own GET -->
<header>{{ (user$ | async)?.name }}</header>
<main>{{ (user$ | async)?.email }}</main>
<!-- -> 2 requests -->` },
      { label: 'Angular v22: 1 request', lang: 'html', src: `<!-- subscribe once, read the value as often as you like -->
@let user = user$ | async;

<header>{{ user?.name }}</header>
<main>{{ user?.email }}</main>
<!-- -> 1 request -->` },
      { label: 'Angular v22: toSignal', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-profile',
  template: \`
    <header>{{ user()?.name }}</header>
    <main>{{ user()?.email }}</main>\`
})
export class Profile {
  // toSignal subscribes once, right here; every read of user() shares that one result
  user = toSignal(inject(HttpClient).get<User>('/api/user'));
}` }
    ],

    tips: [
      'Count subscriptions, not Observables. Every <code>| async</code>, <code>.subscribe()</code>, <code>toSignal()</code> and <code>firstValueFrom()</code> on an HttpClient Observable is one request. <b>Why:</b> it is the subscription that triggers the request, so one variable can still mean many calls.',
      'To refetch, subscribe again. <b>Why:</b> because it is cold, the same <code>http.get()</code> Observable sends a fresh request each time; you do not need to rebuild it.',
      'HttpClient Observables emit once and complete (for a normal request). <b>Why:</b> a <code>.subscribe()</code> on them does not leak a running stream like <code>interval</code> would, but unsubscribing early still matters: it aborts the request if the user leaves.',
      'To share one response between parts of the app that subscribe separately (for example two components using a service), you need an operator like <code>shareReplay</code>. <b>Why:</b> a cold Observable cannot share on its own; that is covered in the shareReplay lesson.'
    ],

    gotcha: 'Calling a method in the template, like <code>{{ (getUser() | async)?.name }}</code>, where <code>getUser()</code> returns <code>this.http.get(...)</code>. Each change detection creates a <b>new</b> Observable; the async pipe sees a new reference, unsubscribes from the old one and subscribes to the new one, so you get a stream of repeated requests. Create the Observable once, in a field.',

    quiz: [
      { q: 'user$ = this.http.get(\'/api/user\') is used with | async in two places in one template. How many GET requests are sent?', options: ['One, shared', 'Two', 'None until you call .subscribe()', 'One per change detection cycle'], answer: 1, why: 'Each async pipe subscribes on its own, and an HttpClient Observable is cold: every subscription sends its own request.' },
      { q: 'In AngularJS, p = $http.get(url); then p.then(a) and p.then(b). How many requests?', options: ['One', 'Two', 'None', 'It depends on the digest'], answer: 0, why: 'The request starts when $http.get is called. A promise just holds the result, so any number of .then() calls read the same response.' },
      { q: 'What happens to an HttpClient Observable after the response arrives (normal request)?', options: ['It keeps the connection open for more values', 'It errors', 'It emits the response and completes', 'It waits for you to unsubscribe'], answer: 2, why: 'For a normal request, HttpClient emits the response body once and then completes. Interceptors can change this, but the default is one value, then done.' }
    ]
  });
})();
