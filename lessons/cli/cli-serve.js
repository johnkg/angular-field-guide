AFG.lesson({
  id: 'cli-serve',
  lead: '<code>ng serve</code> builds the app in memory, serves it at <code>http://localhost:4200</code> and rebuilds on every save. With hot module replacement (HMR), a template or style edit swaps in place instead of reloading the page.',
  why: 'A full page reload throws away everything on screen: half-filled forms, open dialogs, the step of a wizard you clicked through. HMR keeps what lives in the component class when you change a template or a style, so you see the change without redoing the setup each time. Text that exists only in the DOM, in an input bound to nothing, is still lost when its template changes.',

  visual: {
    interval: 2600,
    captions: [
      'Both start the dev server. Output is a sample: sizes and timings vary.',
      'In the browser you type 8 characters into a checkout form that is bound to a signal. Neither terminal prints anything; the state lives in the page.',
      'Edit <code>checkout.html</code>. HMR swaps the template and the 8 characters stay; without HMR the whole page reloads and the form is empty.',
      'Edit <code>checkout.css</code>. Same story: HMR patches the styles in place, live reload starts the page over.',
      'Edit <code>checkout.ts</code>. HMR covers templates and styles only, so a class change reloads the page in both.'
    ],
    lanes: [
      { label: 'ng serve (HMR on, default)', type: 'terminal', steps: [
        { title: 'my-app', meters: [{ label: 'full reloads', value: 0 }, { label: 'typed chars kept', value: 0 }],
          add: [{ t: 'cmd', text: 'ng serve' }, { t: 'ok', text: 'Application bundle generation complete. [1.2 seconds]' },
            { t: 'dim', text: 'Watch mode enabled. Watching for file changes...' }, { t: 'out', text: '  ➜  Local:   http://localhost:4200/' }] },
        { meters: [{ label: 'full reloads', value: 0 }, { label: 'typed chars kept', value: 8, tone: 'good' }] },
        { add: [{ t: 'dim', text: 'checkout.html changed' }, { t: 'ok', text: 'Component update sent to client(s).' }] },
        { add: [{ t: 'dim', text: 'checkout.css changed' }, { t: 'ok', text: 'Stylesheet update sent to client(s).' }] },
        { meters: [{ label: 'full reloads', value: 1, tone: 'bad' }, { label: 'typed chars kept', value: 0 }],
          add: [{ t: 'dim', text: 'checkout.ts changed' }, { t: 'warn', text: 'Page reload sent to client(s).' }] }
      ] },
      { label: 'ng serve --no-hmr (live reload)', type: 'terminal', steps: [
        { title: 'my-app', meters: [{ label: 'full reloads', value: 0 }, { label: 'typed chars kept', value: 0 }],
          add: [{ t: 'cmd', text: 'ng serve --no-hmr' }, { t: 'ok', text: 'Application bundle generation complete. [1.2 seconds]' },
            { t: 'dim', text: 'Watch mode enabled. Watching for file changes...' }, { t: 'out', text: '  ➜  Local:   http://localhost:4200/' }] },
        { meters: [{ label: 'full reloads', value: 0 }, { label: 'typed chars kept', value: 8, tone: 'good' }] },
        { meters: [{ label: 'full reloads', value: 1, tone: 'bad' }, { label: 'typed chars kept', value: 0 }],
          add: [{ t: 'dim', text: 'checkout.html changed' }, { t: 'warn', text: 'Page reload sent to client(s).' }] },
        { meters: [{ label: 'full reloads', value: 2, tone: 'bad' }, { label: 'typed chars kept', value: 0 }],
          add: [{ t: 'dim', text: 'checkout.css changed' }, { t: 'warn', text: 'Page reload sent to client(s).' }] },
        { meters: [{ label: 'full reloads', value: 3, tone: 'bad' }, { label: 'typed chars kept', value: 0 }],
          add: [{ t: 'dim', text: 'checkout.ts changed' }, { t: 'warn', text: 'Page reload sent to client(s).' }] }
      ] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x era (gulp)', lang: 'js', src: `// gulpfile.js: a hand-built dev server with live reload
const gulp = require('gulp');
const browserSync = require('browser-sync').create();

gulp.task('serve', () => {
  browserSync.init({ server: './app', port: 3000 });
  // any change reloads the whole page; form state is lost
  gulp.watch('app/**/*.{js,html,css}').on('change', browserSync.reload);
});` },
    { label: 'angular.json serve target', lang: 'ts', src: `"serve": {
  "builder": "@angular/build:dev-server",
  "configurations": {
    "production": { "buildTarget": "my-app:build:production" },
    "development": { "buildTarget": "my-app:build:development" }
  },
  "defaultConfiguration": "development"
}` },
    { label: 'Turn HMR off in angular.json', lang: 'ts', src: `"serve": {
  "builder": "@angular/build:dev-server",
  "options": {
    "hmr": false
  }
}` }
  ],

  commands: [
    { cmd: 'ng serve', why: 'Development build, served from memory at port 4200, rebuilt on save. Nothing is written to <code>dist/</code>.' },
    { cmd: 'ng serve -o', why: 'Opens the browser for you once the first build is done.' },
    { cmd: 'ng serve --port 4300', why: 'Run two apps side by side, or dodge a port that is already taken. A <code>PORT</code> environment variable wins over this.' },
    { cmd: 'ng serve --no-hmr', why: 'Back to plain live reload. Use it when HMR leaves the page in an odd state you want to rule out.' },
    { cmd: 'ng serve --proxy-config src/proxy.conf.json', why: 'Forwards <code>/api</code> calls to a local backend, so the browser sees one origin and you avoid CORS errors.' },
    { cmd: 'ng serve --host 0.0.0.0', why: 'Listens on all network interfaces, so a phone on the same network can open the app. Leave it on localhost otherwise.' },
    { cmd: 'ng serve -c production', why: 'Serves the optimized production build. Handy to reproduce a bug that only shows up in production settings.' }
  ],

  tips: [
    'HMR covers component templates, component styles and global stylesheets. <b>Why:</b> those can be swapped without re-running your class code; a change to a <code>.ts</code> file still reloads the page.',
    'Press <code>h</code> then Enter in the running server to list its shortcuts. <b>Why:</b> you can trigger a reload or quit without hunting for the right key combination.',
    'Restart <code>ng serve</code> after changing <code>angular.json</code>, a proxy file or installing a package. <b>Why:</b> the server reads those once at start-up, so your edit has no effect until you restart it.'
  ],

  gotcha: '<code>ng serve</code> is for development only. It is not a production web server: no hardening and dev-time settings. Deploy the output of <code>ng build</code> to a real host instead.',

  quiz: [
    { q: 'You change a component\'s HTML template while ng serve runs with default settings. What happens in the browser?', options: ['The whole page reloads', 'Nothing until you refresh', 'The template is swapped in place and page state is kept', 'The dev server restarts'], answer: 2, why: 'HMR is on by default for templates and styles, so only that component\'s view is updated.' },
    { q: 'Which edit still causes a full page reload even with HMR on?', options: ['A change to the component class in checkout.ts', 'A change to checkout.css', 'A change to checkout.html', 'A change to styles.css'], answer: 0, why: 'HMR handles templates and stylesheets. TypeScript code changes fall back to a page reload.' },
    { q: 'Which port does ng serve use if you pass nothing and PORT is not set?', options: ['3000', '8080', '5173', '4200'], answer: 3, why: 'The default is 4200. --port or the PORT environment variable changes it.' }
  ]
});
