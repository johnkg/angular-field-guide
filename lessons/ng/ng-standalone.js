(function () {
  /* One lane on purpose: the point is watching the NgModule hub dissolve and its edges re-attach to the components. */
  const dep = (k, x, label, s) => ({ k, x, y: 50, w: 160, label, s });
  const cmp = (k, x, label, s) => ({ k, x, y: 270, w: 150, label, s });
  const MOD = { k: 'm', x: 300, y: 160, w: 200, h: 52, label: '@NgModule', val: 'AppModule' };
  const M = (n, f) => [{ label: 'NgModules', value: n }, { label: 'files to edit per new component', value: f }];

  AFG.lesson({
    id: 'ng-standalone',
    lead: 'A standalone component lists what its template uses in its own <code>imports</code> array. There is no NgModule in between, and since v19 every new component is standalone by default.',
    why: 'With NgModules, a component got its pipes and directives from whichever module declared it, so you had to open a second file to know what it could use, and forgetting to declare it broke the build with "not a known element". Standalone puts the answer in the component itself, so each one can be read, tested and lazy-loaded on its own.',

    visual: {
      steps: [
        { caption: 'The NgModule way: every import goes into <code>AppModule</code>, and every component gets all of them through the module, whether it needs them or not.',
          h: 320, meters: M(1, 2),
          nodes: [dep('c', 110, 'CommonModule'), dep('f', 300, 'FormsModule'), dep('r', 490, 'RouterModule'), MOD,
            cmp('uc', 180, 'UserCard'), cmp('ul', 420, 'UserList')],
          edges: [{ from: 'c', to: 'm' }, { from: 'f', to: 'm' }, { from: 'r', to: 'm' }, { from: 'm', to: 'uc' }, { from: 'm', to: 'ul' }] },
        { caption: 'Add <code>UserBadge</code>: you create the file <b>and</b> edit the module to declare it. Forget the module and the template fails with "not a known element".',
          nodes: [dep('c', 110, 'CommonModule'), dep('f', 300, 'FormsModule'), dep('r', 490, 'RouterModule'), Object.assign({}, MOD, { s: 'hot' }),
            cmp('uc', 110, 'UserCard'), cmp('ul', 300, 'UserList'), cmp('ub', 490, 'UserBadge', 'hot')],
          edges: [{ from: 'c', to: 'm', s: 'dim' }, { from: 'f', to: 'm', s: 'dim' }, { from: 'r', to: 'm', s: 'dim' }, { from: 'm', to: 'uc', s: 'dim' }, { from: 'm', to: 'ul', s: 'dim' }, { from: 'm', to: 'ub', s: 'pulse' }] },
        { caption: 'Standalone: the module stops being the middleman. Each component will now say for itself what its template needs.',
          nodes: [dep('c', 110, 'CommonModule', 'dim'), dep('f', 300, 'FormsModule', 'dim'), dep('r', 490, 'RouterModule', 'dim'), Object.assign({}, MOD, { s: 'dim', val: 'removed' }),
            cmp('uc', 110, 'UserCard'), cmp('ul', 300, 'UserList'), cmp('ub', 490, 'UserBadge')],
          edges: [{ from: 'c', to: 'm', s: 'dim' }, { from: 'f', to: 'm', s: 'dim' }, { from: 'r', to: 'm', s: 'dim' }, { from: 'm', to: 'uc', s: 'dim' }, { from: 'm', to: 'ul', s: 'dim' }, { from: 'm', to: 'ub', s: 'dim' }] },
        { caption: 'The module is gone. <code>UserCard</code> imports <code>DatePipe</code> and <code>UserBadge</code>; <code>UserList</code> imports <code>FormsModule</code> and <code>RouterLink</code>. Each arrow is one line in that component\'s <code>imports</code>.',
          meters: M(0, 1),
          nodes: [dep('d', 110, 'DatePipe', 'ok'), dep('f', 300, 'FormsModule', 'ok'), dep('r', 490, 'RouterLink', 'ok'),
            { k: 'ub', x: 245, y: 160, w: 130, label: 'UserBadge', s: 'ok' },
            cmp('uc', 110, 'UserCard', 'hot'), cmp('ul', 490, 'UserList', 'hot')],
          edges: [{ from: 'd', to: 'uc', s: 'pulse' }, { from: 'ub', to: 'uc', s: 'pulse' }, { from: 'f', to: 'ul', s: 'pulse' }, { from: 'r', to: 'ul', s: 'pulse' }] },
        { caption: 'Every component is now self-contained: the router can lazy-load <code>UserList</code> alone, and a test only needs the component itself.',
          nodes: [dep('d', 110, 'DatePipe'), dep('f', 300, 'FormsModule'), dep('r', 490, 'RouterLink'),
            { k: 'ub', x: 245, y: 160, w: 130, label: 'UserBadge' },
            cmp('uc', 110, 'UserCard'), Object.assign(cmp('ul', 490, 'UserList', 'ok'), { val: 'lazy ✓' })],
          edges: [{ from: 'd', to: 'uc' }, { from: 'ub', to: 'uc' }, { from: 'f', to: 'ul' }, { from: 'r', to: 'ul' }] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// Modules only group registrations. Once 'shop' is loaded,
// <user-card> works in ANY template of the app: there is no
// per-component list of what a template may use.
angular.module('shop', ['ngRoute'])
  .component('userCard', {
    bindings: { user: '<' },
    template: '<h3>{{ $ctrl.user.name }}</h3>' +
              '<p>{{ $ctrl.user.joined | date }}</p>'
  });

angular.module('app', ['shop']);   // pulls in everything 'shop' registered` },
      { label: 'Angular v22', lang: 'ts', src: `// user-card.ts  (no .component suffix since v20; standalone is the default)
import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { UserBadge } from '../user-badge/user-badge';

@Component({
  selector: 'app-user-card',
  imports: [DatePipe, UserBadge],          // everything this template uses
  template: \`
    <h3>{{ user().name }} <app-user-badge [role]="user().role" /></h3>
    <p>Joined {{ user().joined | date }}</p>
  \`
})
export class UserCard {
  user = input.required<User>();
}` },
      { label: 'Bootstrap', lang: 'ts', src: `// main.ts: no AppModule, the app starts from a component
import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';

bootstrapApplication(App, appConfig);

// app.config.ts: app-wide providers live here, not in a module
export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideHttpClient()]
};` },
      { label: 'Old NgModule code', lang: 'ts', src: `// Still supported. Since v19 a non-standalone component must say so:
@Component({
  selector: 'app-legacy-grid',
  standalone: false,            // declared in an NgModule instead
  templateUrl: './legacy-grid.html'
})
export class LegacyGrid {}

// A standalone component can be used from an NgModule too:
@NgModule({ declarations: [LegacyGrid], imports: [UserCard] })
export class LegacyModule {}` }
    ],

    tips: [
      'Import the smallest thing you use: <code>DatePipe</code> or <code>RouterLink</code>, not <code>CommonModule</code> or <code>RouterModule</code>. <b>Why:</b> the import list then documents the template, and the compiler warns about entries the template never uses (NG8113).',
      'With built-in <code>@if</code> and <code>@for</code> you no longer need <code>NgIf</code> or <code>NgFor</code> in <code>imports</code> at all. <b>Why:</b> control flow is part of the template language, so there is nothing to import or forget.',
      'Put app-wide setup in <code>app.config.ts</code> with <code>provideRouter</code>, <code>provideHttpClient</code> and friends. <b>Why:</b> that file replaces <code>AppModule</code>, and every <code>provide…()</code> call is a single, searchable line.',
      'Migrate an old app with <code>ng generate @angular/core:standalone</code>. <b>Why:</b> it converts declarations, removes empty modules and switches bootstrapping in safe passes, instead of you editing hundreds of files by hand.'
    ],

    gotcha: 'Using a component, directive or pipe in a template without adding it to <code>imports</code> gives "<code>app-user-badge</code> is not a known element" (or a missing pipe error). <b>Why:</b> a standalone template can only see what its own component imports. Nothing leaks in from a parent or a module any more.',

    quiz: [
      { q: 'UserCard\'s template uses the date pipe. Where must DatePipe be listed?', options: ['In AppModule declarations', 'In app.config.ts providers', 'In UserCard\'s own imports array', 'Nowhere; pipes are global'], answer: 2, why: 'A standalone component\'s template sees only what that component imports. Pipes are not global, and providers are for services, not template dependencies.' },
      { q: 'Since which version is a new component standalone without writing standalone: true?', options: ['v19', 'v14', 'v17', 'v22'], answer: 0, why: 'Standalone arrived as a preview in v14 and became stable in v15. Since v19 it is the default, so only NgModule-declared components need standalone: false.' },
      { q: 'What starts a standalone app?', options: ['platformBrowserDynamic().bootstrapModule(AppModule)', 'bootstrapApplication(App, appConfig)', 'angular.bootstrap(document, [\'app\'])', 'ng-app="app"'], answer: 1, why: 'bootstrapApplication takes the root component and an ApplicationConfig with the app-wide providers. bootstrapModule is the NgModule way; the last two are AngularJS.' }
    ]
  });
})();
