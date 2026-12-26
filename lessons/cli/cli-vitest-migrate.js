AFG.lesson({
  id: 'cli-vitest-migrate',
  lead: 'Moving an existing suite from Karma + Jasmine to Vitest takes two tools: the optional <code>migrate-karma-to-vitest</code> migration rewrites the <b>config</b> (builder, tsconfig types, Karma files), then the <code>refactor-jasmine-vitest</code> schematic rewrites the <b>specs</b> (spies, matchers, globals). Whatever they can\'t convert gets a TODO comment.',
  why: 'Done by hand, this is hundreds of small edits. Each one can quietly change what a test proves: a Jasmine <code>spyOn</code> stubs the method, while <code>vi.spyOn</code> calls the real one. The two tools do the mechanical part the same way every time. They leave a written list of what they couldn\'t convert, so you review only those few spots.',

  visual: {
    interval: 2800,
    steps: [
      { caption: 'Starting point: a v22 app that still runs Karma, with a browser window and Jasmine globals in every spec (all output here is a sample).', title: 'shop',
        meters: [{ label: 'runner', value: 'Karma', tone: 'warn' }, { label: 'TODOs', value: 0, tone: 'good' }],
        files: ['angular.json', 'karma.conf.js', 'tsconfig.spec.json', 'package.json', 'src/app/cart/cart-store.spec.ts'],
        add: [{ t: 'cmd', text: 'ng test --no-watch' }, { t: 'dim', text: 'INFO [launcher]: Starting browser ChromeHeadless' },
          { t: 'ok', text: 'TOTAL: 48 SUCCESS' }] },
      { caption: 'The config migration switches the test target to <code>@angular/build:unit-test</code>, swaps <code>jasmine</code> for <code>vitest/globals</code> in tsconfig, deletes a default <code>karma.conf.js</code> and adds <code>vitest</code>.',
        meters: [{ label: 'runner', value: 'Vitest', tone: 'good' }],
        files: ['~ angular.json', '- karma.conf.js', '~ tsconfig.spec.json', '~ package.json', 'src/app/cart/cart-store.spec.ts'],
        add: [{ t: 'cmd', text: 'ng update @angular/cli --name migrate-karma-to-vitest' },
          { t: 'dim', text: '--- Karma to Vitest Migration Summary ---' }, { t: 'out', text: 'Projects migrated: 1' }, { t: 'out', text: '  - shop' },
          { t: 'ok', text: 'DELETE karma.conf.js' }, { t: 'ok', text: 'UPDATE angular.json' }, { t: 'ok', text: 'UPDATE tsconfig.spec.json' }, { t: 'ok', text: 'UPDATE package.json' }] },
      { caption: 'The first run stops before any test: Vitest needs a DOM emulator in Node, and the migration does not install one.',
        files: ['angular.json', 'tsconfig.spec.json', '~ package.json', 'src/app/cart/cart-store.spec.ts'],
        add: [{ t: 'cmd', text: 'ng test' }, { t: 'err', text: 'A DOM environment is required for non-browser tests. Please install either "jsdom" or "happy-dom".' },
          { t: 'cmd', text: 'npm install --save-dev jsdom' }, { t: 'ok', text: 'added 43 packages in 4s' }] },
      { caption: 'Now the build fails on the specs themselves: with Jasmine types gone, <code>jasmine.createSpyObj</code> and bare <code>spyOn</code> no longer exist.',
        files: ['angular.json', 'tsconfig.spec.json', 'package.json', 'src/app/cart/cart-store.spec.ts'],
        add: [{ t: 'cmd', text: 'ng test' }, { t: 'err', text: "✘ [ERROR] TS2304: Cannot find name 'jasmine'." }, { t: 'dim', text: '    src/app/cart/cart-store.spec.ts:9:10' },
          { t: 'err', text: "✘ [ERROR] TS2304: Cannot find name 'spyOn'." }, { t: 'dim', text: '    src/app/cart/cart-store.spec.ts:21:17' }] },
      { caption: 'The refactor schematic converts the specs, writes a report file, and leaves a TODO where Vitest has no direct equivalent (here <code>withArgs</code>).',
        meters: [{ label: 'TODOs', value: 3, tone: 'warn' }],
        files: ['angular.json', 'tsconfig.spec.json', 'package.json', '~ src/app/cart/cart-store.spec.ts', '+ jasmine-vitest-20261207T093012345Z.md'],
        add: [{ t: 'cmd', text: 'ng g @schematics/angular:refactor-jasmine-vitest' }, { t: 'out', text: 'Jasmine to Vitest Refactoring Summary:' },
          { t: 'out', text: '- 31 test file(s) scanned.' }, { t: 'out', text: '- 24 file(s) transformed.' }, { t: 'out', text: '- 7 file(s) skipped (no changes needed).' },
          { t: 'warn', text: '- 3 TODO(s) added for manual review:' }, { t: 'warn', text: '  - 2x withArgs' }, { t: 'warn', text: '  - 1x addMatchers' }] },
      { caption: 'Fix the three TODOs by hand, run once, then remove the Karma packages so nobody can wire them back in.',
        meters: [{ label: 'TODOs', value: 0, tone: 'good' }],
        files: ['angular.json', 'tsconfig.spec.json', '~ package.json', 'src/app/cart/cart-store.spec.ts'],
        add: [{ t: 'cmd', text: 'ng test --no-watch' }, { t: 'ok', text: ' Test Files  31 passed (31)' }, { t: 'ok', text: '      Tests  48 passed (48)' },
          { t: 'cmd', text: 'npm uninstall karma karma-chrome-launcher karma-coverage karma-jasmine karma-jasmine-html-reporter jasmine-core @types/jasmine' }] }
    ]
  },

  code: [
    { label: 'Spec before (Jasmine)', lang: 'ts', src: `import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CartApi } from './cart-api';
import { CartStore } from './cart-store';

describe('CartStore', () => {
  let api: jasmine.SpyObj<CartApi>;

  beforeEach(() => {
    api = jasmine.createSpyObj('CartApi', ['load', 'save']);
    api.load.and.returnValue(of([{ id: 1, name: 'Mug', qty: 2 }]));
    TestBed.configureTestingModule({ providers: [CartStore, { provide: CartApi, useValue: api }] });
  });

  it('loads items', () => {
    const store = TestBed.inject(CartStore);
    store.refresh();
    expect(api.load).toHaveBeenCalledTimes(1);
    expect(store.items()).toEqual([jasmine.objectContaining({ name: 'Mug' })]);
  });

  it('does not log on success', () => {
    const warn = spyOn(console, 'warn');   // Jasmine: stubbed, the real warn never runs
    TestBed.inject(CartStore).refresh();
    expect(warn).not.toHaveBeenCalled();
  });
});` },
    { label: 'Spec after (Vitest)', lang: 'ts', src: `import type { MockedObject } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CartApi } from './cart-api';
import { CartStore } from './cart-store';

// describe / it / expect / vi come from vitest/globals (tsconfig.spec.json "types")
describe('CartStore', () => {
  let api: MockedObject<CartApi>;

  beforeEach(() => {
    api = {
      load: vi.fn().mockName('CartApi.load'),
      save: vi.fn().mockName('CartApi.save'),
    };
    api.load.mockReturnValue(of([{ id: 1, name: 'Mug', qty: 2 }]));
    TestBed.configureTestingModule({ providers: [CartStore, { provide: CartApi, useValue: api }] });
  });

  it('loads items', () => {
    const store = TestBed.inject(CartStore);
    store.refresh();
    expect(api.load).toHaveBeenCalledTimes(1);
    expect(store.items()).toEqual([expect.objectContaining({ name: 'Mug' })]);
  });

  it('does not log on success', () => {
    // vi.spyOn calls through by default; the schematic appends this to keep Jasmine's stub behaviour
    const warn = vi.spyOn(console, 'warn').mockReturnValue(undefined);
    TestBed.inject(CartStore).refresh();
    expect(warn).not.toHaveBeenCalled();
  });
});` },
    { label: 'angular.json + tsconfig (what the migration changed)', lang: 'json', src: `// angular.json: test target
"test": {
  "builder": "@angular/build:unit-test",
  "options": {
    "runner": "vitest",
    "buildTarget": ":build:testing"
  }
}
// test-only build options (assets, styles, polyfills...) moved into a
// "testing" configuration of the build target, because unit-test has no assets or styles
// options of its own

// tsconfig.spec.json
"compilerOptions": {
  "types": ["vitest/globals"]
}` },
    { label: 'What needs your hands', lang: 'ts', src: `import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { CartApi } from './cart-api';
import { CartStore } from './cart-store';

describe('CartStore search', () => {
  const api = { load: vi.fn(), save: vi.fn(), find: vi.fn() };

  beforeEach(() => {
    vi.useFakeTimers();
    // 1. the schematic left this line alone, with a comment above it:
    //    TODO: vitest-migration: Vitest does not have a direct equivalent for spy.withArgs(). ...
    //    api.find.withArgs('mu').and.returnValue(of([mug]));
    //    rewritten as an implementation that checks the argument:
    api.find.mockImplementation((q: string) => (q === 'mu' ? of([{ id: 1, name: 'Mug', qty: 1 }]) : of([])));
    TestBed.configureTestingModule({ providers: [CartStore, { provide: CartApi, useValue: api }] });
  });

  afterEach(() => vi.useRealTimers());

  // 2. was fakeAsync(() => { store.search('mu'); tick(300); ... })
  //    (--fake-async converts these; zoneless apps have no zone for fakeAsync)
  it('debounces search', async () => {
    const store = TestBed.inject(CartStore);
    store.search('mu');
    await vi.advanceTimersByTimeAsync(300);
    expect(api.find).toHaveBeenCalledOnce();
  });
});

// 3. a spec that needs real layout: run that project in browser mode
//    npm i -D @vitest/browser-playwright   then   "browsers": ["chromium"]` }
  ],

  commands: [
    { cmd: 'ng update @angular/cli --name use-application-builder', why: 'Do this first. The Karma migration skips any project whose build target is not <code>@angular/build:application</code> and only logs a line saying so, so you can miss it.' },
    { cmd: 'ng update @angular/cli --name migrate-karma-to-vitest', why: 'Optional v22 migration that converts the test target, tsconfig types and a default <code>karma.conf.js</code>. Run it by name when you skipped it at the <code>ng update</code> prompt.' },
    { cmd: 'npm install --save-dev jsdom', why: 'Vitest emulates the DOM in Node and needs <code>jsdom</code> or <code>happy-dom</code>. The migration does not add one, so without it the first <code>ng test</code> stops with an error.' },
    { cmd: 'ng g @schematics/angular:refactor-jasmine-vitest --include src/app/cart', why: 'Converts one folder first. A small diff is easy to review, and you learn which patterns your codebase uses before you convert the rest.' },
    { cmd: 'ng g @schematics/angular:refactor-jasmine-vitest --verbose', why: 'Logs every transformation per file. Use it when a converted test behaves differently and you need to know what the schematic changed.' },
    { cmd: 'ng g @schematics/angular:refactor-jasmine-vitest --fake-async', why: 'Also rewrites <code>fakeAsync</code> tests to Vitest fake timers. Off by default, because timer semantics differ and each converted test needs a look.' },
    { cmd: 'ng g @schematics/angular:refactor-jasmine-vitest --browser-mode', why: 'Leaves <code>toHaveClass</code> as it is, because Vitest browser mode has that matcher. In jsdom mode the schematic rewrites it.' },
    { cmd: 'ng test --no-watch', why: 'One full run after each step, so a failure points at the step that caused it.' }
  ],

  tips: [
    'Commit between the two steps: config migration, then spec refactor. <b>Why:</b> the spec diff can touch hundreds of files. Kept separate, a reviewer can tell config fallout from spec fallout.',
    'Read the generated <code>jasmine-vitest-*.md</code> report before deleting it. <b>Why:</b> it lists every TODO with file and line. That is the whole manual to-do list, and nothing else in the diff needs that level of attention.',
    'Libraries are skipped by the config migration, which only handles application projects. <b>Why:</b> a workspace with libs can end up half-migrated. Check the summary\'s "skipped" lines and move the library test targets by hand.',
    'Leaning on <code>fakeAsync</code>? Add <code>zone.js/plugins/vitest-patch</code> (zone.js 0.16.2 or newer) to the test polyfills as a bridge. <b>Why:</b> it keeps those tests running now, but it keeps zone.js in the test build, so plan to move them to Vitest fake timers.'
  ],

  gotcha: 'The silent difference: a bare <code>spyOn(obj, \'save\')</code> in Jasmine <b>replaces</b> the method, while <code>vi.spyOn(obj, \'save\')</code> <b>calls the real one</b>. Converted by hand without <code>.mockReturnValue(undefined)</code> (or <code>.mockImplementation()</code>), the test suddenly makes real HTTP calls or writes to storage, and still passes. The schematic adds the stub for you; hand-written conversions often forget it.',

  quiz: [
    { q: 'You run the Karma-to-Vitest migration and ng test immediately fails with "A DOM environment is required". What is missing?', options: ['A Vitest config file', 'Chrome on the machine', 'jsdom or happy-dom as a dev dependency', 'The refactor-jasmine-vitest schematic'], answer: 2, why: 'Without browsers configured, Vitest runs in Node and needs a DOM emulator. The migration adds vitest but not jsdom or happy-dom.' },
    { q: 'Which tool rewrites jasmine.createSpyObj and spyOn inside your .spec.ts files?', options: ['ng g @schematics/angular:refactor-jasmine-vitest', 'ng update @angular/cli --name migrate-karma-to-vitest', 'ng test --runner vitest', 'npm uninstall jasmine-core'], answer: 0, why: 'The migration only changes configuration (builder, tsconfig types, Karma files). The refactor schematic changes the spec code.' },
    { q: 'A hand-converted test now does a real HTTP call. The original was spyOn(api, \'save\') with nothing chained. Why?', options: ['Vitest ignores spies on services', 'vi.spyOn calls the original method unless you mock it, while Jasmine\'s spyOn stubs it', 'TestBed is not reset between tests in Vitest', 'jsdom performs real network requests for every call'], answer: 1, why: 'Jasmine spies stub by default; Vitest spies call through. Add .mockReturnValue(undefined) or .mockImplementation() to keep the old behaviour.' }
  ]
});
