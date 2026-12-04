(function () {
  /* Concept map: each step highlights an AngularJS building block and its Angular home. */
  const OLD = [
    ['a1', 0, "angular.module('app', [])"],
    ['a2', 1, ".config() / .run()"],
    ['a3', 1, ".controller('UserCtrl')"],
    ['a4', 2, '$scope.user = …'],
    ['a5', 1, ".component('userCard')"],
    ['a6', 1, ".service('UserService')"],
    ['a7', 1, ".factory('apiUrl')"],
    ['a8', 1, ".filter('fullName')"],
    ['a9', 1, ".directive('autoFocus')"]
  ];
  const NEW = [
    ['b1', 0, 'bootstrapApplication(App)'],
    ['b2', 1, 'providers: [ … ]'],
    ['b3', 1, '@Component UserPage'],
    ['b4', 2, 'user = signal(…)'],
    ['b5', 1, '@Component UserCard'],
    ['b6', 1, '@Injectable UserService'],
    ['b7', 1, 'InjectionToken API_URL'],
    ['b8', 1, '@Pipe fullName'],
    ['b9', 1, '@Directive autoFocus']
  ];
  const PAIRS = [
    [[], []],
    [['a1', 'a2'], ['b1', 'b2']],
    [['a3', 'a4'], ['b3', 'b4']],
    [['a5'], ['b5']],
    [['a6', 'a7'], ['b6', 'b7']],
    [['a8', 'a9'], ['b8', 'b9']]
  ];
  const lane = (lines, side) => PAIRS.map((p) => ({
    nodes: lines.map(([k, d, label]) => ({ k, d, label, lang: 'ts', s: p[side].length ? (p[side].includes(k) ? 'focus' : 'skip') : '' }))
  }));

  AFG.lesson({
    id: 'mig-concepts',
    lead: 'Every AngularJS building block has a home in Angular. Step through the module and watch each piece find the class that replaces it.',
    why: 'Once you know where each old piece goes, a migration is file-by-file translation, not a redesign. Without the map, teams copy <code>$scope</code> habits into components and end up with code that compiles but re-renders too much or does not update at all.',

    visual: {
      type: 'tree',
      captions: [
        'One AngularJS app hangs everything off a single module object. Angular uses separate TypeScript classes, linked by <code>import</code>.',
        'The module becomes <code>bootstrapApplication()</code>. <code>.config()</code> and <code>.run()</code> become <code>providers</code> such as <code>provideRouter()</code> and <code>provideAppInitializer()</code>. No NgModule is needed.',
        'A controller plus <code>$scope</code> becomes a component class. Fields on the class (usually signals) replace properties on <code>$scope</code>.',
        '<code>.component()</code> is the closest match of all: it becomes <code>@Component</code> with <code>input()</code> and <code>output()</code>.',
        '<code>.service()</code> and <code>.factory()</code> both become an <code>@Injectable</code> class. A plain value or config object becomes an <code>InjectionToken</code>.',
        'Filters become pipes. Attribute directives become <code>@Directive</code>; directives with their own template become components.'
      ],
      lanes: [
        { label: 'AngularJS 1.x', type: 'tree', steps: lane(OLD, 0) },
        { label: 'Angular v22', type: 'tree', steps: lane(NEW, 1) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `angular.module('app', [])
  .service('UserService', function ($http) {
    this.load = (id) => $http.get('/api/users/' + id).then(r => r.data);
  })
  .filter('fullName', function () {
    return (u) => u.first + ' ' + u.last;
  })
  .controller('UserCtrl', function ($scope, UserService) {
    $scope.user = null;
    UserService.load(42).then(u => $scope.user = u);
  });

// <div ng-controller="UserCtrl">{{ user | fullName }}</div>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, Injectable, Pipe, PipeTransform } from '@angular/core';
import { inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class UserService {
  private http = inject(HttpClient);
  load(id: number) { return this.http.get<User>(\`/api/users/\${id}\`); }
}

@Pipe({ name: 'fullName' })
export class FullNamePipe implements PipeTransform {
  transform(u: User) { return u.first + ' ' + u.last; }
}

@Component({
  selector: 'app-user-page',
  imports: [FullNamePipe],
  template: \`@if (user(); as u) { {{ u | fullName }} }\`
})
export class UserPage {
  user = signal<User | null>(null);     // was $scope.user

  constructor() {
    inject(UserService).load(42).subscribe(u => this.user.set(u));
  }
}` },
      { label: 'app.config.ts', lang: 'ts', src: `import { ApplicationConfig, inject } from '@angular/core';
import { provideAppInitializer } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

// replaces .config() and .run() blocks
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
    provideHttpClient(),
    provideAppInitializer(() => inject(Settings).load())
  ]
};

// main.ts: bootstrapApplication(App, appConfig);` }
    ],

    tips: [
      '<code>$scope</code> disappears. State lives on the component class, read in the template without a prefix. <b>Why:</b> there is no prototype chain between scopes any more, so the "dot rule" and child-scope shadowing bugs go away.',
      '<code>.service</code>, <code>.factory</code> and <code>.provider</code> all become one <code>@Injectable({ providedIn: \'root\' })</code> class, pulled in with <code>inject()</code>. <b>Why:</b> one app-wide instance, and a service nobody injects is dropped from the bundle.',
      '<code>$rootScope.$broadcast</code> and <code>$emit</code> have no direct equivalent. Use a shared service that exposes a signal (or an Observable). <b>Why:</b> scope events are untyped strings that travel the whole scope tree, which makes them hard to trace and easy to break.',
      'Every standalone component lists what it uses in <code>imports</code> (pipes, directives, other components). <b>Why:</b> dependencies are visible per file, so the build can lazy-load and tree-shake each part, and a missing component or pipe import is a compile error, not a blank spot on the page.'
    ],

    gotcha: 'Porting <code>$scope.$watch(\'a\', () => $scope.b = …)</code> into an <code>effect()</code> that sets another signal. It works, but it runs late and can trigger extra change-detection cycles. A value derived from other state is a <code>computed()</code>; save <code>effect()</code> for side effects such as logging or writing to <code>localStorage</code>.',

    quiz: [
      { q: 'An AngularJS .factory() returns an object with helper functions. What does it usually become?', options: ['A pipe', 'An @Injectable class provided in root', 'An NgModule', 'A component with no template'], answer: 1, why: 'Factories and services are both singletons in AngularJS. In Angular both become an injectable class that components get with inject().' },
      { q: 'Where do the properties a controller put on $scope live in Angular?', options: ['On $rootScope', 'In a service only', 'In the template', 'As fields (usually signals) on the component class'], answer: 3, why: 'The component class is the view model. The template reads its fields directly, with no $scope and no vm. prefix.' },
      { q: 'What replaces an angular.module(...).run() block that loads settings at start-up?', options: ['provideAppInitializer() in the providers', 'ngOnInit in every component', 'A @Pipe', 'A constructor in main.ts'], answer: 0, why: 'provideAppInitializer runs a function while the app starts, and start-up waits if it returns a Promise or Observable.' }
    ]
  });
})();
