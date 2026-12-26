AFG.lesson({
  id: 'cli-test',
  lead: '<code>ng test</code> builds your <code>*.spec.ts</code> files and runs them. New projects since v21 use Vitest, which runs in Node with an emulated DOM; older projects use Karma, which opens a real browser.',
  why: 'Tests only help if people run them. A runner that starts in a second without a browser window gets run on every save and in every CI job; one that needs Chrome installed and a window open gets skipped. Knowing which runner a project uses also tells you which spy and mock APIs its specs can use.',

  visual: {
    interval: 2600,
    captions: [
      'Same two specs, two runners. Karma starts a server and launches Chrome; Vitest runs straight away in Node (sample output).',
      'Both pass. Karma reports per browser; Vitest reports per file.',
      'Break one expectation. Both point at the failing test, but Vitest shows the file and the test path on one line.',
      'In CI: Karma still needs a browser on the build agent; Vitest needs none and turns watch mode off by itself when there is no terminal.'
    ],
    lanes: [
      { label: 'Karma + Jasmine (default up to v20)', type: 'terminal', steps: [
        { title: 'my-app', meters: [{ label: 'browser windows', value: 1, tone: 'bad' }],
          add: [{ t: 'cmd', text: 'ng test' }, { t: 'ok', text: 'Application bundle generation complete. [2.4 seconds]' },
            { t: 'dim', text: 'INFO [karma-server]: Karma server started at http://localhost:9876/' },
            { t: 'dim', text: 'INFO [launcher]: Launching browsers Chrome with concurrency unlimited' }] },
        { add: [{ t: 'ok', text: 'Chrome: Executed 2 of 2 SUCCESS (0.05 secs / 0.04 secs)' }, { t: 'ok', text: 'TOTAL: 2 SUCCESS' }] },
        { add: [{ t: 'err', text: 'Chrome: App should render title FAILED' }, { t: 'err', text: "  Error: Expected 'Hello, my-app' to contain 'Hi'." },
          { t: 'err', text: 'Chrome: Executed 2 of 2 (1 FAILED)' }] },
        { add: [{ t: 'cmd', text: 'ng test --no-watch --browsers=ChromeHeadless' }, { t: 'dim', text: 'INFO [launcher]: Starting browser ChromeHeadless' },
          { t: 'warn', text: '(CI agent must have Chrome installed)' }] }
      ] },
      { label: 'Vitest (default v21+)', type: 'terminal', steps: [
        { title: 'my-app', meters: [{ label: 'browser windows', value: 0, tone: 'good' }],
          add: [{ t: 'cmd', text: 'ng test' }, { t: 'ok', text: 'Application bundle generation complete. [1.3 seconds]' },
            { t: 'ok', text: ' ✓ src/app/app.spec.ts (2 tests) 48ms' }] },
        { add: [{ t: 'ok', text: ' Test Files  1 passed (1)' }, { t: 'ok', text: '      Tests  2 passed (2)' }, { t: 'dim', text: '   Duration  1.10s' }] },
        { add: [{ t: 'err', text: ' ❯ src/app/app.spec.ts (2 tests | 1 failed)' }, { t: 'err', text: '   × App > should render title' },
          { t: 'err', text: " AssertionError: expected 'Hello, my-app' to contain 'Hi'" }, { t: 'err', text: '      Tests  1 failed | 1 passed (2)' }] },
        { add: [{ t: 'cmd', text: 'ng test --no-watch' }, { t: 'ok', text: '      Tests  2 passed (2)' }, { t: 'dim', text: '(runs in Node with jsdom, no browser needed)' }] }
      ] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x (Karma + ngMock)', lang: 'js', src: `// karma.conf.js: files listed by hand, in load order
module.exports = (config) => config.set({
  frameworks: ['jasmine'],
  browsers: ['Chrome'],
  files: [
    'node_modules/angular/angular.js',
    'node_modules/angular-mocks/angular-mocks.js',
    'app/**/*.module.js',
    'app/**/*.js'
  ]
});

// user.service.spec.js
describe('userService', () => {
  beforeEach(module('app'));
  it('formats names', inject((userService) => {
    expect(userService.fullName({ first: 'Ada', last: 'L' })).toBe('Ada L');
  }));
});` },
    { label: 'Angular v22 app.spec.ts', lang: 'ts', src: `import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Hello, my-app');
  });
});` },
    { label: 'angular.json test target', lang: 'ts', src: `"test": {
  "builder": "@angular/build:unit-test"
}

// keep Karma in a project that already uses it
"test": {
  "builder": "@angular/build:unit-test",
  "options": { "runner": "karma" }
}` },
    { label: 'Spies: Jasmine vs Vitest', lang: 'ts', src: `// Jasmine (Karma projects)
const save = jasmine.createSpy('save').and.returnValue(true);
spyOn(api, 'load').and.returnValue(of(users));

// Vitest
import { vi } from 'vitest';
const save = vi.fn().mockReturnValue(true);
vi.spyOn(api, 'load').mockReturnValue(of(users));` }
  ],

  commands: [
    { cmd: 'ng test', why: 'Runs every spec and keeps watching in a terminal, so tests re-run when you save.' },
    { cmd: 'ng test --no-watch', why: 'Run once and exit with a pass or fail code. Watch mode is already off when there is no terminal (as in CI).' },
    { cmd: 'ng test --coverage', why: 'Writes a report to <code>coverage/&lt;project&gt;/</code>, so you can see which lines no test touches. Run <code>npm i -D @vitest/coverage-v8</code> first; a new app does not include it. Only the older <code>karma</code> builder calls it <code>--code-coverage</code>.' },
    { cmd: 'ng test --filter "should render"', why: 'Runs only tests whose suite or test name matches. Fast feedback while you fix one test.' },
    { cmd: 'ng test --include src/app/cart', why: 'Limits the run to one folder or file.' },
    { cmd: 'ng test --ui', why: 'Opens the Vitest UI in the browser: a clickable tree of tests and their results. Needs <code>npm i -D @vitest/ui</code>.' },
    { cmd: 'ng test --browsers=ChromiumHeadless', why: 'Runs Vitest in a real browser (needs a provider such as Playwright installed) when a test depends on real browser layout or APIs.' }
  ],

  tips: [
    'Vitest runs in Node with an emulated DOM (jsdom by default, or happy-dom if you install it). <b>Why:</b> no browser start-up makes it fast, but things like real layout sizes don\'t exist there; use browser mode for those few tests.',
    'Existing projects keep their runner after <code>ng update</code>. <b>Why:</b> switching to Vitest changes spy and timer APIs in your specs, so the CLI never does it silently; you opt in with a migration.',
    'Run <code>ng test --no-watch</code> before you push. <b>Why:</b> it is exactly what CI runs, so a failure shows up on your machine first instead of in a red pipeline.'
  ],

  gotcha: 'Specs copied from a Karma project often fail under Vitest because they use Jasmine-only globals such as <code>jasmine.createSpy</code> and <code>spyOn(...).and.returnValue</code>, or zone-based <code>fakeAsync</code>, which a zoneless app does not load. Rewrite them with <code>vi.fn()</code> and <code>vi.spyOn()</code>, or run the <code>refactor-jasmine-vitest</code> schematic for the bulk of it.',

  quiz: [
    { q: 'You create a new app with ng new in v22 and run ng test. Which runner runs your specs?', options: ['Karma', 'Jest', 'Protractor', 'Vitest'], answer: 3, why: 'Vitest has been the default test runner for new projects since v21. --test-runner=karma picks Karma instead.' },
    { q: 'Where does Vitest run your specs by default under ng test?', options: ['In Node, with an emulated DOM such as jsdom', 'In a Chrome window', 'In a headless Firefox', 'In the dev server'], answer: 0, why: 'With no browsers configured, Vitest uses Node plus jsdom (or happy-dom). --browsers switches to real-browser mode.' },
    { q: 'A spec uses jasmine.createSpy and now fails under Vitest. What is the Vitest equivalent?', options: ['jest.fn()', 'vi.fn()', 'spyOn()', 'TestBed.spy()'], answer: 1, why: 'Vitest\'s mock functions come from vi: vi.fn() for a standalone spy and vi.spyOn() to wrap an existing method.' }
  ]
});
