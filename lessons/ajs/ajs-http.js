(function () {
  /* Interceptors registered as [auth, log]. ↓ = request side, ↑ = response side. Times are illustrative. */
  const B = (k, label, start, end, kind, note) => ({ k, label, start, end, kind, note });
  const M = (calls, sent, caller, tone) => [
    { label: 'interceptor calls', value: calls },
    { label: 'requests sent', value: sent, tone: sent > 1 ? 'warn' : undefined },
    { label: 'caller sees', value: caller, tone }
  ];
  const aReq = B('ar', 'auth ↓', 0, 40, 'js', 'request');
  const lReq = B('lr', 'log ↓', 40, 70, 'js', 'request');

  const okBars = [aReq, lReq, B('net', 'GET /orders', 70, 500, 'net', '200')];
  const okBack = okBars.concat([B('lres', 'log ↑', 500, 530, 'hydrate', 'response')]); // auth has no response hook
  const ok = [
    { total: 1000, cursor: 70, meters: M(2, 1, '—'), bars: [aReq, lReq] },
    { cursor: 300, bars: okBars },
    { cursor: 530, meters: M(3, 1, '—'), bars: okBack },
    { cursor: 570, meters: M(3, 1, 'orders', 'good'), bars: okBack.concat([B('then', '.then()', 530, 570, 'render', 'digest')]) },
    {}
  ];

  const errBars = [aReq, lReq, B('net', 'GET /orders', 70, 300, 'bad', '401')];
  const errBack = errBars.concat([B('lres', 'log ↑', 300, 320, 'hydrate', 'responseError'), B('ares', 'auth ↑', 320, 340, 'defer', 'responseError')]);
  const retry = errBack.concat([B('ref', 'POST /refresh', 340, 520, 'net', 'new token'), B('re', 'GET /orders', 540, 760, 'net', 'retry 200')]);
  const err = [
    { total: 1000, cursor: 70, meters: M(2, 1, '—'), bars: [aReq, lReq] },
    { cursor: 300, bars: errBars },
    { cursor: 340, meters: M(4, 1, '—'), bars: errBack },
    { cursor: 760, meters: M(9, 3, '—'), bars: retry },
    { cursor: 800, meters: M(10, 3, 'orders', 'good'), bars: retry.concat([B('then', '.then()', 760, 800, 'render', 'orders')]) }
  ];

  AFG.lesson({
    id: 'ajs-http',
    lead: '<code>$http</code> returns a <code>$q</code> promise, and every call passes through the <b>interceptors</b> registered on <code>$httpProvider.interceptors</code>: their <code>request</code> hooks run in array order on the way out, and their <code>response</code> / <code>responseError</code> hooks run in <b>reverse</b> order on the way back.',
    why: 'Interceptors are where auth headers, logging, spinners and "token expired, refresh and retry" belong, written once instead of in every service. Get the order or the return values wrong and requests go out without a token, a 401 silently turns into a "success" with no data, or injecting <code>$http</code> into an interceptor stops the app from starting with a circular dependency error.',

    visual: {
      captions: [
        'Both calls go out through <code>auth</code> then <code>log</code> (the array order), so the token is set before the log records the request.',
        'The left request succeeds with 200, while the right one comes back 401 because the token has expired.',
        'On the way back the order flips to <code>log</code> then <code>auth</code>. On the left <code>auth</code> has no <code>response</code> hook, so only <code>log</code> runs; on the right both <code>responseError</code> hooks run, so <code>auth</code> can catch the 401 before the caller sees it.',
        'The right <code>auth</code> refreshes the token and re-sends the original config through <code>$http</code>, which walks the interceptors again, while the left caller\'s <code>.then</code> has already updated the view.',
        'The right caller\'s <code>.then</code> finally receives the retried orders: it never saw the 401, only a slower answer.'
      ],
      lanes: [
        { label: '200 OK', type: 'timeline', steps: ok },
        { label: '401 → refresh → retry', type: 'timeline', steps: err }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app')
  .factory('authInterceptor', ['$q', '$injector', 'Token',
    function ($q, $injector, Token) {
      return {
        request: function (config) {
          config.headers = config.headers || {};
          config.headers.Authorization = 'Bearer ' + Token.value;
          return config;                       // always return the config
        },
        responseError: function (rejection) {
          var cfg = rejection.config || {};
          if (rejection.status === 401 && !cfg.retried && !cfg.skipAuth) {
            // fetched lazily: injecting $http (or a service that uses it)
            // here directly is a circular dependency
            var $http = $injector.get('$http');
            var Auth = $injector.get('Auth');  // refresh() sends skipAuth: true
            return Auth.refresh().then(function () {
              cfg.retried = true;
              return $http(cfg);               // the caller gets this result
            });
          }
          return $q.reject(rejection);         // keep it an error
        }
      };
    }])
  .factory('logInterceptor', ['$q', '$log', function ($q, $log) {
    return {
      request: function (config) { config.startedAt = Date.now(); return config; },
      response: function (res) {
        $log.debug(res.config.url, Date.now() - res.config.startedAt, 'ms');
        return res;
      },
      responseError: function (rej) { $log.warn(rej.status, rej.config && rej.config.url); return $q.reject(rej); }
    };
  }])
  .config(['$httpProvider', function ($httpProvider) {
    // requests: auth, then log. responses: log, then auth
    $httpProvider.interceptors.push('authInterceptor', 'logInterceptor');
  }]);

// $q: run in parallel, continue when both are done (inside a digest)
function loadDashboard($q, $http) {
  return $q.all({ me: $http.get('/api/me'), orders: $http.get('/api/orders') })
    .then(function (r) { return { me: r.me.data, orders: r.orders.data }; });
}` },
      { label: 'Angular v22', lang: 'ts', src: `import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn, HttpRequest,
         provideHttpClient, withInterceptors } from '@angular/common/http';
import { catchError, switchMap, throwError } from 'rxjs';
import { Auth } from './auth';
import { logInterceptor } from './log-interceptor';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  if (req.url.endsWith('/refresh')) return next(req);   // never retry the refresh

  // requests are immutable: clone to change them
  const withToken = (r: HttpRequest<unknown>) =>
    r.clone({ setHeaders: { Authorization: \`Bearer \${auth.token()}\` } });

  return next(withToken(req)).pipe(
    catchError((err: unknown) => {
      if (err instanceof HttpErrorResponse && err.status === 401) {
        return auth.refresh().pipe(switchMap(() => next(withToken(req))));
      }
      return throwError(() => err);
    })
  );
};

// app.config.ts: requests run in this order, responses come back in reverse
export const appConfig = {
  providers: [provideHttpClient(withInterceptors([authInterceptor, logInterceptor]))]
};` }
    ],

    tips: [
      'Register interceptors in the order the <b>request</b> should see them. <b>Why:</b> requests run in array order and responses in reverse, so an interceptor that changes the request (auth) should come before one that records it (logging), or the log shows the request without its token.',
      'Every hook must return something: the config, the response, or a promise of one; failures return <code>$q.reject(rejection)</code>. <b>Why:</b> a <code>request</code> hook that returns nothing sends no config, and a <code>responseError</code> that returns a plain value turns the failure into a success, so the caller\'s <code>.then</code> runs with an error object as its data.',
      'Inside an interceptor, get <code>$http</code> (and any service that uses it) with <code>$injector.get(...)</code> when you need it. <b>Why:</b> <code>$http</code> needs the interceptors to be built first, so injecting it directly throws <code>$injector:cdep</code> and the app does not start.',
      'Use <code>$q</code> and <code>$http</code>, not native <code>Promise</code>, <code>fetch</code> or <code>async</code>/<code>await</code>, for anything that updates the view. <b>Why:</b> <code>$q</code> resolves its callbacks inside a digest; code after an <code>await</code> runs outside one, so the screen does not update.'
    ],

    gotcha: 'A retry interceptor without a guard can loop forever: the retried request (or the refresh call itself) gets another 401, which triggers another refresh, and so on. Mark the config (<code>cfg.retried = true</code>, or a flag such as <code>skipAuth</code> on the refresh call) and only retry once.',

    quiz: [
      { q: 'Interceptors are registered as <code>[\'auth\', \'log\']</code>. In what order do their <code>response</code> hooks run?', options: ['auth, then log', 'log, then auth', 'Both at the same time', 'Only the last one registered'], answer: 1, why: 'The docs say interceptors are applied in array order on request and in reverse order on response, so the response passes through log first and auth last, just before the caller.' },
      { q: 'A <code>responseError</code> hook logs the error and ends with <code>return rejection;</code>. What does the caller see?', options: ['The request is retried', 'The error is logged twice', 'AngularJS throws an error', 'A success: its .then runs with the rejection object as the response'], answer: 3, why: 'Returning a plain value from a rejection handler resolves the promise. To keep the failure a failure, return $q.reject(rejection).' },
      { q: 'A controller does <code>vm.items = (await fetch(\'/api/items\').then(r =&gt; r.json()));</code> and the list does not appear. Why?', options: ['Native promises resolve outside the digest, so no watcher re-checks vm.items', 'fetch does not support JSON', 'vm.items needs a deep watch', 'Interceptors blocked the request'], answer: 0, why: 'Only $q and the AngularJS services start a digest when they resolve. Use $http, or wrap the assignment in $scope.$applyAsync.' }
    ]
  });
})();
