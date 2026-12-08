AFG.lesson({
  id: 'mig-testing',
  lead: 'A hybrid app has three kinds of unit test: AngularJS specs with <code>angular-mocks</code> (<code>module</code>/<code>inject</code>), Angular specs with <code>TestBed</code>, and bridge specs for services that cross the boundary, wired with <code>createAngularTestingModule</code> and <code>createAngularJSTestingModule</code> from <code>@angular/upgrade/static/testing</code>. All three can run in one <code>ng test</code>.',
  why: 'During a migration the tests are your safety net: every component you move must keep the old behaviour. If the AngularJS specs stop running when Angular arrives, or a service that now spans both injectors has no test at all, regressions slip through exactly where the code is changing. The bridge helpers let you test those services without booting the whole hybrid.',

  visual: {
    interval: 2600,
    steps: [
      { caption: 'One runner for both frameworks: Karma + Jasmine bundles the AngularJS specs and the TestBed specs together (sample output).', title: 'hybrid-app',
        meters: [{ label: 'passed', value: 0 }, { label: 'failed', value: 0 }],
        files: ['src/legacy/order-list.spec.ts', 'src/app/user-badge.spec.ts', '+ src/app/heroes.service.spec.ts', '+ src/legacy/hero-list.spec.ts'],
        add: [{ t: 'cmd', text: 'ng test --no-watch' }, { t: 'ok', text: 'Application bundle generation complete. [3.1 seconds]' },
          { t: 'dim', text: 'INFO [launcher]: Starting browser ChromeHeadless' }] },
      { caption: 'Old and new specs pass side by side: <code>angular.mock.module(\'app\')</code> builds an AngularJS injector per spec, <code>TestBed</code> an Angular one.',
        meters: [{ label: 'passed', value: 41, tone: 'good' }, { label: 'failed', value: 0 }],
        add: [{ t: 'ok', text: 'orderList controller › totals the open orders ✓' }, { t: 'ok', text: 'UserBadge › shows the avatar ✓' }] },
      { caption: '<code>HeroesService</code> is Angular but injects the upgraded AngularJS <code>titleCase</code> service. A plain <code>TestBed</code> has no AngularJS <code>$injector</code>, so the spec fails.',
        meters: [{ label: 'passed', value: 41, tone: 'good' }, { label: 'failed', value: 1, tone: 'bad' }],
        add: [{ t: 'err', text: 'HeroesService › title-cases names FAILED' }, { t: 'err', text: '  NG0201: No provider found for `$injector`.' }] },
      { caption: '<code>createAngularTestingModule([\'app\'])</code> creates the AngularJS injector and hands it to <code>TestBed</code>; <code>createAngularJSTestingModule([])</code> does the reverse for AngularJS code that injects a downgraded Angular service.',
        meters: [{ label: 'passed', value: 43, tone: 'good' }, { label: 'failed', value: 0 }],
        add: [{ t: 'ok', text: 'HeroesService › title-cases names ✓' }, { t: 'ok', text: 'heroList controller › loads prices from the Angular service ✓' },
          { t: 'ok', text: 'Executed 43 of 43 SUCCESS' }] },
      { caption: 'The helpers are for services only. A downgraded component inside an AngularJS page needs a real hybrid bootstrap, so cover that wiring with an end-to-end test against the running app.',
        add: [{ t: 'warn', text: 'order-page with <user-badge>: not covered by unit tests' }, { t: 'dim', text: '(test the wiring end to end; unit-test each side alone)' }] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x (angular-mocks)', lang: 'ts', src: `// src/legacy/order-list.spec.ts: unchanged AngularJS spec, now bundled by ng test
import angular from 'angular';
import 'angular-mocks';           // needs a jasmine (or mocha) global when it loads
import './app.module';            // registers angular.module('app')
import type { OrderListController } from './order-list.component';

describe('orderList controller', () => {
  beforeEach(angular.mock.module('app'));

  it('totals the open orders', angular.mock.inject(
    ($componentController: angular.IComponentControllerService) => {
      const ctrl: OrderListController = $componentController('orderList', {}, {
        orders: [{ total: 10, open: true }, { total: 5, open: false }]
      });
      expect(ctrl.openTotal()).toBe(10);
    }));
});` },
    { label: 'Angular v22: Angular service needs AngularJS', lang: 'ts', src: `// src/app/heroes.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { createAngularTestingModule } from '@angular/upgrade/static/testing';
import '../legacy/app.module';                 // registers 'titleCase' on 'app'
import { HeroesService } from './heroes.service';
import { titleCaseProvider } from './ajs-upgraded-providers';
// titleCaseProvider = { provide: TITLE_CASE, useFactory: (i: any) => i.get('titleCase'), deps: ['$injector'] }

describe('HeroesService', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      // builds an AngularJS injector for ['ng', 'app'] and provides it as '$injector'
      imports: [createAngularTestingModule(['app'], true)],
      providers: [titleCaseProvider]
    });
  });

  it('title-cases names', () => {
    expect(TestBed.inject(HeroesService).format('ada lovelace')).toBe('Ada Lovelace');
  });
});` },
    { label: 'Angular v22: AngularJS code needs Angular', lang: 'ts', src: `// src/legacy/hero-list.spec.ts
import angular from 'angular';
import 'angular-mocks';
import { createAngularJSTestingModule } from '@angular/upgrade/static/testing';
import './app.module';   // app.factory('priceService', downgradeInjectable(PriceService))
import type { HeroListController } from './hero-list.component';

describe('heroList controller', () => {
  // Angular NgModules whose providers are needed; root services need none
  beforeEach(angular.mock.module(createAngularJSTestingModule([])));
  beforeEach(angular.mock.module('app'));

  it('loads prices from the Angular service', angular.mock.inject(
    ($componentController: angular.IComponentControllerService, $rootScope: angular.IRootScopeService) => {
      const ctrl: HeroListController = $componentController('heroList', {});
      ctrl.$onInit();
      $rootScope.$apply();      // the helpers do not wire digests to zone hooks
      expect(ctrl.prices.length).toBeGreaterThan(0);
    }));
});` }
  ],

  commands: [
    { cmd: 'npm install -D angular-mocks @types/angular-mocks', why: 'Gives the AngularJS specs <code>angular.mock.module</code>, <code>inject</code>, <code>$componentController</code> and <code>$httpBackend</code>. <b>Why:</b> the hybrid keeps its AngularJS specs; they are the proof that the old screens still work while pieces move.' },
    { cmd: 'ng test --no-watch', why: 'Runs every spec, both frameworks, once. <b>Why:</b> one command for CI means nobody forgets the legacy half of the suite.' }
  ],

  tips: [
    'Keep the hybrid suite on Karma + Jasmine until AngularJS is gone, then move to Vitest. <b>Why:</b> <code>angular-mocks</code> 1.8.3 only sets up <code>module</code>/<code>inject</code> when it finds a <code>jasmine</code> or <code>mocha</code> global at load time, and hooks the global <code>beforeEach</code>/<code>afterEach</code>; under another runner <code>angular.mock.module</code> is simply undefined.',
    'Use <code>angular.mock.module</code> and <code>angular.mock.inject</code> instead of the bare globals in TypeScript specs. <b>Why:</b> <code>angular-mocks</code> assigns the same function to both, and the namespaced form does not depend on a global named <code>module</code>, a name Node and CommonJS code also use.',
    'Use the bridge helpers once per spec file and never both in one file. <b>Why:</b> they store the shared injectors in module-level variables, so a second call in the same spec replaces the first.',
    'Call <code>$rootScope.$apply()</code> yourself in bridge specs. <b>Why:</b> the helpers wire the two injectors but not digests to zone hooks, so AngularJS handlers of Angular async work do not run until you digest.',
    'Unit-test a component that is about to be downgraded with <code>TestBed</code> alone, and its AngularJS host with <code>$componentController</code> alone. <b>Why:</b> the helpers do not cover components; testing each side in isolation keeps the slow end-to-end tests for the wiring only.'
  ],

  gotcha: 'The helpers in <code>@angular/upgrade/static/testing</code> are documented "for testing services not Components". People reach for them to render a downgraded component inside an AngularJS template and get nothing useful. For that, bootstrap the real hybrid (an end-to-end test), or test the Angular component with <code>TestBed</code> and the AngularJS template with <code>$compile</code> separately.',

  quiz: [
    { q: 'An Angular service injects an upgraded AngularJS service. Its <code>TestBed</code> spec fails with NG0201 for <code>$injector</code>. What fixes it?', options: ['Bootstrap <code>UpgradeModule</code> in the spec', 'Mock <code>$injector</code> with <code>useValue: {}</code>', 'Import <code>createAngularTestingModule([\'app\'])</code> into the testing module', 'Move the spec to <code>angular-mocks</code>'], answer: 2, why: 'The helper builds an AngularJS injector from the listed modules and provides it to <code>TestBed</code>, so the upgraded provider\'s <code>deps: [\'$injector\']</code> resolve.' },
    { q: 'Which pieces can <code>createAngularJSTestingModule</code> and <code>createAngularTestingModule</code> test?', options: ['Services that cross the framework boundary', 'Downgraded components inside AngularJS templates', 'Upgraded components inside Angular templates', 'Routing between both routers'], answer: 0, why: 'Their docs say they are for services, not components. Component wiring needs a bootstrapped hybrid.' },
    { q: 'After moving the hybrid suite to a non-Jasmine runner, <code>angular.mock.module</code> is undefined. Why?', options: ['AngularJS 1.8 removed it', '<code>angular-mocks</code> only installs it when a <code>jasmine</code> or <code>mocha</code> global exists when it loads', 'It needs zone.js', 'It must be imported from <code>@angular/upgrade</code>'], answer: 1, why: 'The <code>angular-mocks</code> 1.8.3 source wraps that setup in a check for <code>window.jasmine || window.mocha</code>.' }
  ]
});
