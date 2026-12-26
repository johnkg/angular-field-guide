AFG.lesson({
  id: 'cli-lint-e2e',
  lead: 'A new Angular project ships with no linter and no end-to-end test runner. <code>ng lint</code> and <code>ng e2e</code> exist, but each only runs whatever package you add: <b>angular-eslint</b> for linting, and Playwright, Cypress or another runner for e2e.',
  why: 'Lint catches mistakes the compiler allows: an empty <code>ngOnInit</code>, a <code>(click)</code> on a <code>div</code> that keyboard users can\'t reach, a <code>let</code> that should be <code>const</code>. End-to-end tests catch what unit tests can\'t: the real app, served and clicked through in a real browser. Both belong in CI so the problem fails a pull request instead of reaching users.',

  visual: {
    interval: 2800,
    steps: [
      { caption: 'In a fresh v22 app, <code>ng lint</code> finds no lint target and offers to add ESLint (all output in this lesson is a sample).', title: 'my-app',
        files: ['angular.json', 'package.json', 'src/app/app.ts', 'src/app/user-card/user-card.ts', 'src/app/user-card/user-card.html'],
        meters: [{ label: 'lint problems', value: '–' }, { label: 'e2e tests', value: '–' }],
        add: [{ t: 'cmd', text: 'ng lint' }, { t: 'err', text: 'Cannot find "lint" target for the specified project.' },
          { t: 'dim', text: 'You can add a package that implements these capabilities.' }, { t: 'dim', text: '  ESLint: ng add angular-eslint' }] },
      { caption: '<code>ng add angular-eslint</code> installs the packages, writes a flat <code>eslint.config.js</code> and adds a <code>lint</code> target to <code>angular.json</code>.',
        add: [{ t: 'cmd', text: 'ng add angular-eslint' }, { t: 'ok', text: 'CREATE eslint.config.js' }, { t: 'ok', text: 'UPDATE package.json' }, { t: 'ok', text: 'UPDATE angular.json' }],
        files: ['~ angular.json', '~ package.json', '+ eslint.config.js', 'src/app/app.ts', 'src/app/user-card/user-card.ts', 'src/app/user-card/user-card.html'] },
      { caption: 'The first run lints TypeScript <b>and</b> templates: one ESLint rule, one Angular rule and two accessibility rules fail.',
        meters: [{ label: 'lint problems', value: 4, tone: 'bad' }, { label: 'e2e tests', value: '–' }],
        add: [{ t: 'cmd', text: 'ng lint' }, { t: 'out', text: 'src/app/user-card/user-card.ts' },
          { t: 'err', text: "   9:5  error  'total' is never reassigned. Use 'const' instead  prefer-const" },
          { t: 'err', text: '  14:3  error  Lifecycle methods should not be empty  @angular-eslint/no-empty-lifecycle-method' },
          { t: 'out', text: 'src/app/user-card/user-card.html' },
          { t: 'err', text: '   3:1  error  click must be accompanied by either keyup, keydown or keypress event for accessibility  @angular-eslint/template/click-events-have-key-events' },
          { t: 'err', text: '   3:1  error  Elements with interaction handlers must be focusable  @angular-eslint/template/interactive-supports-focus' },
          { t: 'warn', text: '✖ 4 problems (4 errors, 0 warnings)' }],
        files: ['angular.json', 'package.json', 'eslint.config.js', 'src/app/app.ts', 'src/app/user-card/user-card.ts', 'src/app/user-card/user-card.html'] },
      { caption: '<code>--fix</code> rewrites what is mechanical; the empty hook and the <code>div</code> that should be a <code>button</code> are yours to fix, then lint is clean.',
        meters: [{ label: 'lint problems', value: 0, tone: 'good' }, { label: 'e2e tests', value: '–' }],
        add: [{ t: 'cmd', text: 'ng lint --fix' }, { t: 'warn', text: '✖ 3 problems (3 errors, 0 warnings)' }, { t: 'dim', text: '# remove empty ngOnInit, use <button> instead of <div (click)>' },
          { t: 'cmd', text: 'ng lint' }, { t: 'ok', text: 'All files pass linting.' }],
        files: ['angular.json', 'package.json', 'eslint.config.js', 'src/app/app.ts', '~ src/app/user-card/user-card.ts', '~ src/app/user-card/user-card.html'] },
      { caption: '<code>ng e2e</code> has no default runner either: it asks which package to add.',
        add: [{ t: 'cmd', text: 'ng e2e' }, { t: 'err', text: 'Cannot find "e2e" target for the specified project.' },
          { t: 'dim', text: '? Would you like to add a package with "e2e" capabilities now?' },
          { t: 'out', text: '  No / Playwright / Cypress / Nightwatch / WebdriverIO / Puppeteer' }] },
      { caption: 'After adding Playwright, install its browsers once. <code>ng e2e</code> then starts the dev server, runs each test in three browsers and shuts it down.',
        meters: [{ label: 'lint problems', value: 0, tone: 'good' }, { label: 'e2e tests', value: '3 passed', tone: 'good' }],
        add: [{ t: 'cmd', text: 'ng add playwright-ng-schematics' }, { t: 'ok', text: 'UPDATE angular.json' }, { t: 'ok', text: 'CREATE playwright.config.ts' },
          { t: 'cmd', text: 'npx playwright install' },
          { t: 'cmd', text: 'ng e2e' }, { t: 'dim', text: 'Running 3 tests using 3 workers' }, { t: 'ok', text: '  ✓  1 [chromium] › e2e/example.spec.ts:3:1 › has title (1.1s)' }, { t: 'ok', text: '  ✓  2 [firefox] › e2e/example.spec.ts:3:1 › has title (1.9s)' }, { t: 'ok', text: '  ✓  3 [webkit] › e2e/example.spec.ts:3:1 › has title (1.6s)' }, { t: 'ok', text: '  3 passed (4.8s)' }],
        files: ['~ angular.json', '~ package.json', 'eslint.config.js', '+ playwright.config.ts', '+ e2e/example.spec.ts', 'src/app/app.ts'] }
    ]
  },

  code: [
    { label: 'AngularJS 1.x (eslint-plugin-angular + Protractor)', lang: 'js', src: `// .eslintrc.js: legacy config with the community AngularJS plugin
module.exports = {
  plugins: ['angular'],
  extends: ['eslint:recommended', 'plugin:angular/johnpapa']
};

// protractor.conf.js: Protractor drove AngularJS e2e; it reached end of life in 2023
exports.config = {
  specs: ['e2e/**/*.spec.js'],
  baseUrl: 'http://localhost:8000'
};

// e2e/login.spec.js
it('logs in', () => {
  browser.get('/login');
  element(by.model('vm.email')).sendKeys('ada@example.com');
  element(by.buttonText('Sign in')).click();
  expect(element(by.css('h1')).getText()).toBe('Welcome');
});` },
    { label: 'eslint.config.js (v22, trimmed)', lang: 'js', src: `// @ts-check
const eslint = require('@eslint/js');
const { defineConfig } = require('eslint/config');
const tseslint = require('typescript-eslint');
const angular = require('angular-eslint');

module.exports = defineConfig([
  {
    files: ['**/*.ts'],
    extends: [eslint.configs.recommended, tseslint.configs.recommended, angular.configs.tsRecommended],
    processor: angular.processInlineTemplates,   // lints inline templates too
    rules: {
      '@angular-eslint/component-selector': ['error', { type: 'element', prefix: 'app', style: 'kebab-case' }]
    }
  },
  {
    files: ['**/*.html'],
    extends: [angular.configs.templateRecommended, angular.configs.templateAccessibility]
  }
]);` },
    { label: 'angular.json targets', lang: 'json', src: `"lint": {
  "builder": "@angular-eslint/builder:lint",
  "options": {
    "lintFilePatterns": ["src/**/*.ts", "src/**/*.html"]
  }
},
"e2e": {
  "builder": "playwright-ng-schematics:playwright",
  "options": { "devServerTarget": "my-app:serve" },
  "configurations": {
    "production": { "devServerTarget": "my-app:serve:production" }
  }
}` },
    { label: 'e2e/example.spec.ts (Playwright)', lang: 'ts', src: `import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Hello');
});

test('signs in', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL(/dashboard/);
});` }
  ],

  commands: [
    { cmd: 'ng add angular-eslint', why: 'Installs angular-eslint, writes <code>eslint.config.js</code> and adds the <code>lint</code> target. Doing it by hand means matching four package versions yourself.' },
    { cmd: 'ng lint', why: 'Lints every project in the workspace (or one, with <code>ng lint my-app</code>). Exits non-zero on errors, so it can gate CI.' },
    { cmd: 'ng lint --fix', why: 'Applies the fixes ESLint knows are safe, such as <code>let</code> to <code>const</code>. Commit first so you can review what it changed.' },
    { cmd: 'ng e2e', why: 'Runs the <code>e2e</code> target. With none configured it offers Playwright, Cypress, Nightwatch, WebdriverIO or Puppeteer instead of failing silently.' },
    { cmd: 'ng add playwright-ng-schematics', why: 'Sets up Playwright and the <code>e2e</code> target, which starts <code>ng serve</code> for you so tests always hit a fresh build.' },
    { cmd: 'ng add @cypress/schematic', why: 'The Cypress equivalent. Pick the runner your team already knows: switching later means rewriting every test.' },
    { cmd: 'ng e2e --ui', why: 'Playwright\'s UI mode: step through a test and see the page at each action, which is far quicker than reading a failure log.' },
    { cmd: 'ng e2e -c production', why: 'Runs the tests against the production configuration, to catch bugs that only appear minified or with production environment values.' }
  ],

  tips: [
    'Keep <code>templateAccessibility</code> in the config. <b>Why:</b> it flags clickable <code>div</code>s, missing <code>alt</code> text and labels without inputs, problems a screen-reader user hits immediately but sighted testers never notice.',
    'Install the ESLint extension in your editor. <b>Why:</b> the same rules then show as you type, so <code>ng lint</code> in CI rarely finds anything new.',
    'Find e2e elements by role and label (<code>getByRole</code>, <code>getByLabel</code>), not CSS classes. <b>Why:</b> a restyle changes classes and breaks class-based tests even though the app still works; roles change only when the behaviour does.',
    'Keep e2e tests few and focused on critical journeys (sign in, checkout). <b>Why:</b> each one starts a browser and a server, so a few hundred slow, flaky tests block every merge; detail belongs in unit tests.'
  ],

  gotcha: 'Projects upgraded from Angular 11 or older may still have a <code>tslint.json</code> and a Protractor <code>e2e/</code> folder. TSLint support was removed from the CLI and Protractor is end of life, so <code>ng lint</code> and <code>ng e2e</code> fail or do nothing useful. Delete them and add angular-eslint and a current e2e runner instead.',

  quiz: [
    { q: 'You run ng lint in a brand-new v22 project. What happens?', options: ['It lints with TSLint', 'It reports there is no lint target and suggests adding angular-eslint', 'It passes because there is nothing to lint', 'It runs the TypeScript compiler'], answer: 1, why: 'New projects have no lint target. ng lint only runs a builder that a package such as angular-eslint adds.' },
    { q: 'Which e2e runner does ng e2e use by default in v22?', options: ['Protractor', 'Playwright', 'Cypress', 'None: you pick one, and ng e2e offers a list if no e2e target exists'], answer: 3, why: 'There is no default since Protractor was removed. ng e2e prompts you to add Playwright, Cypress, Nightwatch, WebdriverIO or Puppeteer.' },
    { q: 'Which rule set catches a (click) on a &lt;div&gt; with no keyboard handler?', options: ['angular.configs.templateAccessibility', 'tseslint.configs.recommended', 'eslint.configs.recommended', 'The Angular compiler'], answer: 0, why: 'The template accessibility rules include click-events-have-key-events and interactive-supports-focus. TypeScript rules never see the template.' }
  ]
});
