(function () {
  /* The user picks user 1, then quickly user 2. Request 1 is slow. Timings are illustrative. */
  const R1 = { k: 'r1', label: 'GET /users/1', start: 0, end: 700, kind: 'net', note: 'slow' };
  const R2 = { k: 'r2', label: 'GET /users/2', start: 200, end: 450, kind: 'net' };
  const SHOW = (v, tone) => [{ label: 'on screen', value: v, tone }];

  const old = [
    { total: 1000, cursor: 0, meters: SHOW('—'), bars: [R1] },
    { cursor: 200, bars: [R1, R2] },
    { cursor: 450, meters: SHOW('user 2'), bars: [R1, R2, { k: 'd2', label: '.then → digest', start: 450, end: 490, kind: 'render', note: 'user 2' }] },
    { cursor: 740, meters: SHOW('user 1', 'bad'), bars: [R1, R2, { k: 'd2', label: '.then → digest', start: 450, end: 490, kind: 'render', note: 'user 2' }, { k: 'd1', label: 'late .then', start: 700, end: 740, kind: 'bad', note: 'user 1' }] }
  ];
  const neu = [
    { total: 1000, cursor: 0, meters: SHOW('—'), bars: [R1] },
    { cursor: 200, bars: [Object.assign({}, R1, { end: 200, kind: 'bad', note: 'cancelled' }), R2] },
    { cursor: 450, meters: SHOW('user 2'), bars: [Object.assign({}, R1, { end: 200, kind: 'bad', note: 'cancelled' }), R2, { k: 'd2', label: 'value()', start: 450, end: 490, kind: 'render', note: 'user 2' }] },
    { cursor: 740 }
  ];

  AFG.lesson({
    id: 'mig-http',
    lead: '<code>$http</code> returns a promise: the request starts at once and runs to the end unless you wire up a <code>timeout</code> promise to abort it. <code>HttpClient</code> returns a cold Observable you can cancel, and <code>httpResource</code> turns a request into signals that refetch when their inputs change.',
    why: 'Most migrated screens load data. Translating <code>$http(...).then</code> line by line keeps the old bugs: responses that arrive out of order overwrite newer data, and every screen hand-writes its own loading and error flags. <code>httpResource</code> cancels the stale request and gives you <code>isLoading()</code>, <code>error()</code> and <code>value()</code> for free.',

    visual: {
      captions: [
        'The user selects user 1. The request is slow.',
        'Before it returns, they select user 2. plain <code>$http</code> is not cancelled (that needs a hand-made <code>timeout</code> promise), so both requests are in flight; <code>httpResource</code> cancels request 1 as soon as the id signal changes.',
        'Request 2 is quicker, and both screens show user 2.',
        'Then request 1 finally lands. Its <code>.then</code> overwrites the screen with the wrong user. The resource never sees it, so the screen stays right.'
      ],
      lanes: [
        { label: '$http + .then', type: 'timeline', steps: old },
        { label: 'httpResource', type: 'timeline', steps: neu }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `angular.module('app')
  .service('Users', function ($http) {
    this.get = (id) => $http.get('/api/users/' + id).then(r => r.data);
  })
  .controller('UserCtrl', function (Users, $q) {
    const vm = this;
    vm.select = function (id) {
      vm.loading = true;
      Users.get(id)
        .then(u => vm.user = u)            // a late response still wins
        .catch(e => vm.error = e)
        .finally(() => vm.loading = false);
    };

    // run in parallel, wait for both
    $q.all([Users.get(1), Users.get(2)]).then(([a, b]) => { /* … */ });
  });` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';

@Component({
  selector: 'app-user',
  template: \`
    @if (user.isLoading()) { <p>Loading…</p> }
    @else if (user.error()) { <p>Could not load the user.</p> }
    @else if (user.hasValue()) { <h2>{{ user.value().name }}</h2> }
  \`
})
export class UserPage {
  id = signal(1);

  // refetches when id() changes; a pending request is cancelled first
  user = httpResource<User>(() => \`/api/users/\${this.id()}\`);

  select(id: number) { this.id.set(id); }
}

// app.config.ts: providers: [provideHttpClient()]` },
      { label: 'HttpClient (writes)', lang: 'ts', src: `import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class UserApi {
  private http = inject(HttpClient);

  // cold: nothing is sent until someone subscribes
  save(u: User) { return this.http.put<User>(\`/api/users/\${u.id}\`, u); }

  // $q.all → forkJoin
  both() {
    return forkJoin([
      this.http.get<User>('/api/users/1'),
      this.http.get<User>('/api/users/2')
    ]);
  }
}

// in a component:
// this.api.save(user).subscribe(saved => this.user.set(saved));` }
    ],

    tips: [
      'Use <code>httpResource</code> for reads and plain <code>HttpClient</code> for writes (POST, PUT, DELETE). <b>Why:</b> a resource refetches whenever its inputs change, which is right for loading data and wrong for a save you want to happen exactly once.',
      '<code>HttpClient</code> already gives you the parsed JSON body; there is no <code>response.data</code> to unwrap. <b>Why:</b> <code>.then(r => r.data)</code> copied over turns into reading <code>.data</code> on your user object, which is <code>undefined</code>.',
      '<code>$q.all</code> becomes <code>forkJoin</code>, and <code>$q.defer()</code> usually disappears: return the Observable, or use <code>async</code>/<code>await</code> with <code>firstValueFrom</code>. <b>Why:</b> fewer hand-made promises means fewer ones that never resolve.',
      '<code>$httpProvider.interceptors</code> become functional interceptors: <code>provideHttpClient(withInterceptors([authInterceptor]))</code>. <code>httpResource</code> goes through them too. <b>Why:</b> auth headers and error handling stay in one place for both styles.'
    ],

    gotcha: '<code>HttpClient</code> Observables are <b>cold</b>. <code>this.http.delete(url)</code> on its own sends nothing, because no one subscribed. And subscribing twice (say, once in code and once with the <code>async</code> pipe) sends the request twice. <code>$http</code> fired once, the moment you called it, so this catches almost every migrating team.',

    quiz: [
      { q: 'A migrated method calls this.http.post(url, body) and never subscribes. What happens?', options: ['The POST is sent once', 'Nothing is sent', 'It is sent on the next change detection', 'Angular throws an error'], answer: 1, why: 'HttpClient returns a cold Observable. The request only starts when something subscribes.' },
      { q: 'What replaces $q.all([a, b]) when a and b are HttpClient calls?', options: ['mergeMap', 'Promise.race', 'forkJoin([a, b])', 'switchMap'], answer: 2, why: 'forkJoin waits for every Observable to complete and emits their last values together, just like $q.all.' },
      { q: 'An httpResource reads id(). id changes while the first request is still pending. What happens?', options: ['The pending request is cancelled and a new one starts', 'Both responses are applied in order of arrival', 'The second request waits for the first', 'Nothing until reload() is called'], answer: 0, why: 'The resource cancels the outstanding request before issuing the new one, so a slow old response can never overwrite newer data.' }
    ]
  });
})();
