(function () {
  /* Sample timings. The same click on "Admin" for a signed-in and a signed-out user.
     /admin is a lazy route (loadChildren) guarded with canMatch; the admin page then loads orders over HTTP. */
  const g = { k: 'g', label: 'authGuard (canMatch)', start: 0, end: 60, kind: 'js', note: 'true' };
  const gx = { k: 'g', label: 'authGuard (canMatch)', start: 0, end: 60, kind: 'bad', note: '→ /login' };
  const chunk = { k: 'c', label: 'admin.routes.js', start: 60, end: 360, kind: 'net', note: 'lazy chunk' };
  const show = { k: 's', label: 'show /admin', start: 360, end: 420, kind: 'render' };
  const login = { k: 's', label: 'show /login', start: 60, end: 110, kind: 'render' };
  const i1 = { k: 'i1', label: 'authInterceptor', start: 420, end: 450, kind: 'js', note: '+ Bearer token' };
  const i2 = { k: 'i2', label: 'loggingInterceptor', start: 450, end: 470, kind: 'js' };
  const net = { k: 'n', label: 'GET /api/orders', start: 470, end: 820, kind: 'net' };
  const back = { k: 'b', label: 'loggingInterceptor ←', start: 820, end: 840, kind: 'js', note: '200 · 350 ms' };
  const out = { k: 'o', label: 'show orders', start: 840, end: 900, kind: 'render' };
  const M = (chunks, reqs, tone) => [{ label: 'chunks downloaded', value: chunks, tone }, { label: 'API requests', value: reqs, tone }];

  AFG.lesson({
    id: 'ng-guards',
    lead: 'Route guards and HTTP interceptors are plain functions. A guard (<code>CanMatchFn</code>, <code>CanActivateFn</code>, <code>CanDeactivateFn</code>) decides whether a navigation may go ahead. An interceptor (<code>HttpInterceptorFn</code>) sits between your code and the network and can change every request and response. Both call <code>inject()</code> for what they need.',
    why: 'Without a guard, every component has to check "am I allowed here?" itself, and the one that forgets shows a broken admin page. Without an interceptor, every service adds the auth header and handles a 401 by hand, and the one that forgets leaks a failed request. Functions instead of classes mean no boilerplate, and interceptors run in the order you list them.',

    visual: {
      captions: [
        'Sample timings. Two users click "Admin". The route is lazy (<code>loadChildren</code>) and guarded with <code>canMatch: [authGuard]</code>.',
        'The guard runs first. Signed in: it returns <code>true</code>. Signed out: it returns a <code>RedirectCommand</code> to <code>/login</code>.',
        'Signed in: the admin chunk downloads and the page shows. Signed out: <code>canMatch</code> failed before loading, so the admin code is never downloaded.',
        'The admin page asks for orders. The request passes <code>authInterceptor</code> (adds the token), then <code>loggingInterceptor</code>, then the network; the response comes back through them in reverse. The signed-out user sent no request at all.'
      ],
      lanes: [
        { label: 'Signed in', type: 'timeline', steps: [
          { total: 1000, cursor: 0, meters: M(0, 0), bars: [] },
          { cursor: 60, bars: [g] },
          { cursor: 420, meters: M(1, 0), bars: [g, chunk, show] },
          { cursor: 900, meters: M(1, 1), bars: [g, chunk, show, i1, i2, net, back, out] }
        ] },
        { label: 'Signed out', type: 'timeline', steps: [
          { total: 1000, cursor: 0, meters: M(0, 0), bars: [] },
          { cursor: 60, bars: [gx] },
          { cursor: 110, meters: M(0, 0, 'good'), bars: [gx, login] },
          { cursor: 900, meters: M(0, 0, 'good'), bars: [gx, login] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// "guard": a resolve that rejects cancels the route change
$routeProvider.when('/admin', {
  templateUrl: 'admin.html',
  controller: 'AdminCtrl',
  resolve: {
    user: ['auth', '$q', function (auth, $q) {
      return auth.isSignedIn() ? auth.user() : $q.reject('not-signed-in');
    }]
  }
});
// in a run() block
$rootScope.$on('$routeChangeError', function (e, next, prev, reason) {
  if (reason === 'not-signed-in') $location.path('/login');
});

// interceptor: a factory pushed onto $httpProvider.interceptors
$httpProvider.interceptors.push(['auth', function (auth) {
  return {
    request: function (config) {
      config.headers.Authorization = 'Bearer ' + auth.token();
      return config;
    }
  };
}]);` },
      { label: 'Guards (v22)', lang: 'ts', src: `import { inject } from '@angular/core';
import { CanDeactivateFn, CanMatchFn, RedirectCommand, Router, Routes } from '@angular/router';

export const authGuard: CanMatchFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return auth.isSignedIn()
    ? true
    : new RedirectCommand(router.parseUrl('/login'));
};

export const unsavedGuard: CanDeactivateFn<{ dirty(): boolean }> =
  (component) => !component.dirty() || confirm('Discard your changes?');

export const routes: Routes = [
  { path: 'admin', canMatch: [authGuard], loadChildren: () => import('./admin/admin.routes') },
  { path: 'profile', component: Profile, canDeactivate: [unsavedGuard] },
  { path: 'login', component: Login }
];` },
      { label: 'Interceptors (v22)', lang: 'ts', src: `import { inject } from '@angular/core';
import { HttpInterceptorFn, provideHttpClient, withInterceptors } from '@angular/common/http';
import { finalize } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(Auth).token();
  // requests are immutable: clone to change them
  return next(token ? req.clone({ setHeaders: { Authorization: \`Bearer \${token}\` } }) : req);
};

export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  const started = performance.now();
  return next(req).pipe(
    finalize(() => console.log(req.url, Math.round(performance.now() - started), 'ms'))
  );
};

// app.config.ts: listed order = request order; responses come back in reverse
provideHttpClient(withInterceptors([authInterceptor, loggingInterceptor]));` }
    ],

    tips: [
      'Use <code>canMatch</code> on lazy routes that a user may not open. <b>Why:</b> it runs before the route is matched, so a rejected user never downloads the chunk; with <code>loadChildren</code> the child routes are loaded during matching, before <code>canActivate</code> runs.',
      'Redirect by returning a <code>UrlTree</code> or <code>RedirectCommand</code>, not by calling <code>router.navigate()</code> and returning <code>false</code>. <b>Why:</b> the router then cancels this navigation and starts the redirect itself, in the right order, so two navigations do not race each other.',
      'A guard that returns an Observable must emit. <b>Why:</b> the router takes the first value; an Observable that completes empty throws <code>EmptyError</code> and the navigation fails. Add <code>defaultIfEmpty(false)</code> if it might.',
      'Treat guards as UX, not security. <b>Why:</b> anyone can change JavaScript in their own browser; the server must still refuse requests the user is not allowed to make.',
      'Use an <code>HttpContextToken</code> to switch an interceptor off for one request, for example the login call. <b>Why:</b> the interceptor reads a flag from the request, instead of matching URLs that break when an endpoint is renamed.'
    ],

    gotcha: 'After a partial migration, the old class interceptors stop running. <b>Why:</b> classes registered with <code>HTTP_INTERCEPTORS</code> only run if <code>provideHttpClient()</code> also gets <code>withInterceptorsFromDi()</code>; leave it out and the auth header silently disappears from every request, and the first sign is a wall of 401s.',

    quiz: [
      { q: 'A signed-out user opens a lazy <code>loadChildren</code> route. Which guard stops the chunk from downloading?', options: ['canActivate', 'canDeactivate', 'canActivateChild', 'canMatch'], answer: 3, why: 'canMatch runs before the route matches, so the lazy children are never loaded. canActivate runs after matching, when loadChildren has already fetched the child routes.' },
      { q: 'withInterceptors([auth, logging]). In what order do they see the request and the response?', options: ['Request: auth then logging. Response: logging then auth', 'Both in list order', 'Response first, then request', 'Random, depending on DI'], answer: 0, why: 'Each interceptor calls next() to pass the request on, so the first in the list sees the request first and the response last.' },
      { q: 'How should a guard send an unauthorised user to /login?', options: ['Call router.navigate() and return false', 'Throw an error', 'Return a RedirectCommand (or UrlTree) for /login', 'Return undefined'], answer: 2, why: 'A returned UrlTree or RedirectCommand lets the router cancel this navigation and start the redirect itself. If you navigate by hand and return false, the two are not linked and can race.' }
    ]
  });
})();
