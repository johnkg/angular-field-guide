(function () {
  /* Browser top-left, dev server bottom-middle, API top-right. Taller boxes so the labels fit in a half-width lane. */
  const B = (s, val) => ({ k: 'b', x: 105, y: 70, w: 190, h: 70, label: 'browser :4200', val, s });
  const D = (s, val) => ({ k: 'd', x: 300, y: 250, w: 220, h: 70, label: 'ng serve :4200', val, s });
  const A = (s, val) => ({ k: 'a', x: 495, y: 70, w: 190, h: 70, label: 'API :3000', val, s });
  const URL = (v, tone) => ({ label: 'URL in code', value: v, tone });
  const CORS = (n) => ({ label: 'CORS errors', value: n, tone: n ? 'bad' : 'good' });

  const direct = [
    { h: 330, meters: [URL('localhost:3000', 'warn'), CORS(0)], nodes: [B(''), D('dim', 'serves files'), A('')],
      edges: [{ from: 'd', to: 'b', s: 'dim', label: 'index.html' }] },
    { nodes: [B('hot', 'GET /api/users'), D('dim', 'serves files'), A('')],
      edges: [{ from: 'b', to: 'a', s: 'pulse', label: 'cross-origin' }, { from: 'd', to: 'b', s: 'dim' }] },
    { meters: [URL('localhost:3000', 'warn'), CORS(1)], nodes: [B('bad', 'blocked'), D('dim', 'serves files'), A('ok', '200 OK')],
      edges: [{ from: 'a', to: 'b', s: 'bad', label: 'no Allow-Origin' }, { from: 'd', to: 'b', s: 'dim' }] },
    { nodes: [B('bad', 'blocked'), D('dim', 'serves files'), A('ok', '200 OK')],
      edges: [{ from: 'a', to: 'b', s: 'bad', label: 'no Allow-Origin' }, { from: 'd', to: 'b', s: 'dim' }] },
    { meters: [URL('localhost:3000', 'bad'), CORS(1)], nodes: [B('bad', 'wrong URL in prod'), { k: 'd', x: 300, y: 250, w: 220, h: 70, label: 'web server', val: 'serves dist/', s: 'dim' }, A('', 'api.example.com')],
      edges: [{ from: 'd', to: 'b', s: 'dim' }] }
  ];
  const proxied = [
    { h: 330, meters: [URL('/api', 'good'), CORS(0)], nodes: [B(''), D('', 'proxy: /api/**'), A('')],
      edges: [{ from: 'd', to: 'b', label: 'index.html' }] },
    { nodes: [B('hot', 'GET /api/users'), D('hot', 'proxy: /api/**'), A('')],
      edges: [{ from: 'b', to: 'd', s: 'pulse', label: 'same origin' }] },
    { nodes: [B('', 'waiting'), D('hot', 'forwards'), A('ok', '200 OK')],
      edges: [{ from: 'b', to: 'd', s: 'flow' }, { from: 'd', to: 'a', s: 'pulse', label: 'server to server' }] },
    { meters: [URL('/api', 'good'), CORS(0)], nodes: [B('ok', 'users ✓'), D('ok', 'proxy: /api/**'), A('ok', '200 OK')],
      edges: [{ from: 'a', to: 'd', s: 'pulse' }, { from: 'd', to: 'b', s: 'pulse', label: 'response' }] },
    { nodes: [B('ok', 'users ✓'), { k: 'd', x: 300, y: 250, w: 220, h: 70, label: 'nginx / IIS', val: '/api → API', s: 'ok' }, A('ok', 'api.example.com')],
      edges: [{ from: 'b', to: 'd', s: 'flow', label: '/api' }, { from: 'd', to: 'a', s: 'flow' }] }
  ];

  AFG.lesson({
    id: 'cli-proxy',
    lead: 'A proxy file tells <code>ng serve</code> to forward some paths (usually <code>/api</code>) to your backend. The browser only ever talks to <code>localhost:4200</code>, so the call is same-origin and CORS never comes into it.',
    why: 'The app runs on port 4200 and the API on another port, which the browser treats as a different site. Without a proxy, every call fails with a CORS error until someone adds development-only CORS rules to the backend, and the code ends up with <code>http://localhost:3000</code> hard-coded, which then breaks in production.',

    visual: {
      captions: [
        'Same app, same API on port 3000: left calls the API by its full URL, right calls the relative path <code>/api/users</code>.',
        'The request leaves the browser: left goes straight to another origin, right goes to the dev server it was loaded from.',
        'Left, the API answers but the browser hides the response because it has no <code>Access-Control-Allow-Origin</code> header; right, the dev server forwards the call, and servers don\'t check CORS.',
        'On the right the response comes back through the proxy and the app gets its data, while the left is still stuck on the CORS error.',
        'In production there is no <code>ng serve</code>: the relative <code>/api</code> URL works behind any reverse proxy, and the hard-coded localhost URL is simply wrong.'
      ],
      lanes: [
        { label: 'No proxy: http://localhost:3000/api', type: 'flow', steps: direct },
        { label: 'proxy.conf.json: /api', type: 'flow', steps: proxied }
      ]
    },

    code: [
      { label: 'AngularJS era (browser-sync)', lang: 'js', src: `// gulpfile.js: the dev server needed proxy middleware wired by hand
const gulp = require('gulp');
const browserSync = require('browser-sync').create();
const { createProxyMiddleware } = require('http-proxy-middleware'); // v1/v2 API

gulp.task('serve', () => browserSync.init({
  server: 'app',
  middleware: [createProxyMiddleware('/api', { target: 'http://localhost:3000', changeOrigin: true })]
}));

// users.service.js: relative URL, same as in Angular
$http.get('/api/users');` },
      { label: 'src/proxy.conf.json', lang: 'json', src: `{
  "/api/**": {
    "target": "http://localhost:3000",
    "secure": false,
    "changeOrigin": true
  }
}` },
      { label: 'angular.json (serve target)', lang: 'json', src: `"serve": {
  "builder": "@angular/build:dev-server",
  "options": {
    "proxyConfig": "src/proxy.conf.json"
  },
  "configurations": {
    "production": { "buildTarget": "my-app:build:production" },
    "development": { "buildTarget": "my-app:build:development" }
  },
  "defaultConfiguration": "development"
}` },
      { label: 'Service (v22)', lang: 'ts', src: `import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class UserApi {
  private http = inject(HttpClient);

  // relative: the dev proxy forwards it locally,
  // the production web server forwards it in production
  list() {
    return this.http.get<User[]>('/api/users');
  }
}` }
    ],

    commands: [
      { cmd: 'ng serve', why: 'Picks up <code>proxyConfig</code> from <code>angular.json</code>, so nobody has to remember a flag.' },
      { cmd: 'ng serve --proxy-config src/proxy.conf.json', why: 'Same thing for a one-off, for example a second proxy file that points at a shared test API instead of your local one.' },
      { cmd: 'curl -i http://localhost:4200/api/users', why: 'Tests the proxy without the app. Getting the app\'s <code>index.html</code> back means the pattern didn\'t match (the dev server fell back to the app); an error status means the backend isn\'t reachable.' }
    ],

    tips: [
      'Use <code>/api/**</code> rather than <code>/api</code>. <b>Why:</b> the plain prefix also matches <code>/api-docs</code> and similar paths, so pages you meant the dev server to serve get sent to the backend.',
      'Add <code>"changeOrigin": true</code> when the backend checks the <code>Host</code> header (IIS Express, virtual hosts, cloud APIs). <b>Why:</b> otherwise it sees <code>localhost:4200</code> as the host and may answer 400 or 404.',
      'Set <code>"secure": false</code> for a local HTTPS backend with a self-signed certificate. <b>Why:</b> the proxy refuses untrusted certificates by default, so the browser gets a 502 and the terminal logs an <code>http proxy error</code>.',
      'Pick the backend through an environment variable in a <code>proxy.conf.js</code> if the team points at different servers. <b>Why:</b> one checked-in file then works for everyone, instead of local edits that get committed by accident.'
    ],

    gotcha: 'The proxy is part of <code>ng serve</code> only. <code>ng build</code> output has no proxy, so production needs the web server (nginx, IIS URL Rewrite, a cloud gateway) to forward <code>/api</code>, or the API must send real CORS headers. Also: edits to the proxy file only apply after you restart <code>ng serve</code>.',

    quiz: [
      { q: 'Why does a call through the dev proxy avoid CORS errors?', options: ['The proxy adds CORS headers to every response', 'The browser only talks to localhost:4200, so the request is same-origin; the server-to-server hop has no CORS check', 'Angular disables CORS in development', 'HttpClient retries with credentials'], answer: 1, why: 'CORS is enforced by browsers on cross-origin requests. The browser never sees port 3000, and the dev server calling the API is not a browser.' },
      { q: 'You change the target port in proxy.conf.json while ng serve is running. What happens?', options: ['Nothing until you restart ng serve', 'HMR applies it instantly', 'The build fails', 'The browser reloads with the new target'], answer: 0, why: 'The proxy file is read when the dev server starts, so restart ng serve after changing it.' },
      { q: 'Your app is deployed as static files from ng build. Who forwards /api now?', options: ['The proxy.conf.json inside dist/', 'Angular\'s HttpClient', 'Nobody; /api calls return 404', 'Your production web server or gateway, which you configure yourself'], answer: 3, why: 'The proxy file is a dev-server feature and is not part of the build. Production needs its own rewrite rule, or the API must allow your origin with CORS.' }
    ]
  });
})();
