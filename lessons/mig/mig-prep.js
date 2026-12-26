(function () {
  /* The same users screen before and after prep. Each step highlights one prep item in both lanes. */
  const BEFORE = [
    ['b1', 0, 'index.html'],
    ['b2', 1, '<script src="lib/angular.js">'],
    ['b3', 1, '<script src="app/…"> × 40, in order'],
    ['b4', 1, '<div ng-controller="UsersCtrl">'],
    ['b5', 0, 'users.controller.js'],
    ['b6', 1, "app.controller('UsersCtrl', function ($scope, userService) {", 'js'],
    ['b7', 2, '$scope.users = …', 'js']
  ];
  const AFTER = [
    ['a1', 0, 'index.html'],
    ['a2', 1, '<script src="main.js">'],
    ['a3', 1, '<user-list>'],
    ['a4', 0, 'user-list.component.ts'],
    ['a5', 1, "import angular from 'angular';", 'ts'],
    ['a6', 1, 'class UserListController {', 'ts'],
    ['a7', 2, "static $inject = ['userService'];", 'ts'],
    ['a8', 1, "app.component('userList', { controller, template })", 'ts'],
    ['a9', 0, 'main.ts'],
    ['a10', 1, "angular.bootstrap(document.body, ['app'], { strictDi: true })", 'ts']
  ];
  /* [before keys, after keys, meters before, meters after] per step */
  const STEPS = [
    [[], [], { tags: 41, min: '?' }, { tags: 41, min: '?' }],
    [['b2', 'b3'], ['a2', 'a5'], { tags: 41, min: '?' }, { tags: 1, min: '?' }],
    [['b5'], ['a4', 'a9'], { tags: 41, min: '?' }, { tags: 1, min: '?' }],
    [['b4', 'b6', 'b7'], ['a3', 'a6', 'a8'], { tags: 41, min: '?' }, { tags: 1, min: '?' }],
    [['b6'], ['a7', 'a10'], { tags: 41, min: 'breaks', bad: true }, { tags: 1, min: 'works' }],
    [[], [], { tags: 41, min: 'breaks', bad: true }, { tags: 1, min: 'works' }]
  ];
  const lane = (lines, side) => STEPS.map((st, i) => {
    const focus = st[side], m = st[side + 2], last = i === STEPS.length - 1;
    return {
      meters: [
        { label: 'script tags', value: m.tags, tone: m.tags > 1 ? 'warn' : 'good' },
        { label: 'minified build', value: m.min, tone: m.bad ? 'bad' : m.min === 'works' ? 'good' : '' }
      ],
      nodes: lines.map(([k, d, label, lang]) => ({
        k, d, label, lang,
        s: last ? (side === 1 ? 'new' : '') : focus.length ? (focus.includes(k) ? 'focus' : 'skip') : '',
        badge: last && side === 1 && k === 'a1' ? 'ready for ngUpgrade' : ''
      }))
    };
  });

  AFG.lesson({
    id: 'mig-prep',
    lead: 'Before Angular joins the app, make the AngularJS code look like Angular code: ES modules and a bundler instead of script tags, TypeScript, <code>.component()</code> instead of <code>ng-controller</code>, and strict DI.',
    why: 'Each prep step removes a whole class of hybrid-app failures before they happen. Script-tag order breaks once Angular\'s bundle is added, <code>ng-controller</code> screens cannot be upgraded or downgraded at all, and implicit DI breaks as soon as the shared production build minifies parameter names (<code>Unknown provider: eProvider</code>). Every one of these changes also ships on its own, so the app keeps running the whole time.',

    visual: {
      captions: [
        'The same users screen before and after prep. Nothing here needs Angular yet, so each change can ship on its own.',
        '40 hand-ordered <code>&lt;script&gt;</code> tags become one bundle built from ES <code>import</code>s. Angular will later be imported into the same bundle, so there is one build and one load order.',
        'Files move to TypeScript (rename <code>.js</code> to <code>.ts</code> and add <code>@types/angular</code>). Mistyped service calls now fail at build time, and the code is already in the language Angular uses.',
        '<code>ng-controller</code> + <code>$scope</code> becomes a <code>.component()</code> with a controller class and <code>$ctrl</code>. Only components can cross the framework boundary later, and their shape maps one-to-one onto an Angular component.',
        'Implicit DI reads parameter names, which the minifier renames to <code>a</code>, <code>e</code>… <code>static $inject</code> keeps the names as strings, and <code>strictDi: true</code> makes any function you missed fail on first use in development.',
        'Prepared: one bundle, typed components, explicit DI. This is the point where adding <code>@angular/upgrade</code> becomes a small change.'
      ],
      lanes: [
        { label: 'Before prep', type: 'tree', steps: lane(BEFORE, 0) },
        { label: 'After prep', type: 'tree', steps: lane(AFTER, 1) }
      ]
    },

    code: [
      { label: 'AngularJS before', lang: 'js', src: `// index.html: 40 <script> tags that must stay in the right order
// <div ng-controller="UsersCtrl"> … </div>

angular.module('app').controller('UsersCtrl', function ($scope, userService) {
  // implicit DI: AngularJS reads "$scope" and "userService"
  // from the parameter names. Minified, they become (e, t).
  $scope.users = [];
  userService.list().then(function (users) {
    $scope.users = users;
  });
});` },
      { label: 'AngularJS after prep', lang: 'ts', src: `// user-list.component.ts (still AngularJS 1.8.3)
import angular from 'angular';
import { UserService } from './user.service';

class UserListController {
  static $inject = ['userService'];   // survives minification
  users: User[] = [];

  constructor(private userService: UserService) {}

  $onInit() {
    this.userService.list().then((users) => (this.users = users));
  }
}

angular.module('app').component('userList', {
  controller: UserListController,
  template: \`
    <li ng-repeat="u in $ctrl.users track by u.id">{{ u.name }}</li>\`
});

// main.ts
// import './app.module';
// import './users/user-list.component';
// angular.bootstrap(document.body, ['app'], { strictDi: true });` },
      { label: 'Angular v22 (where it leads)', lang: 'ts', src: `// The prepared component maps almost line for line:
import { Component, inject, signal } from '@angular/core';
import { UserService } from './user.service';

@Component({
  selector: 'user-list',
  template: \`
    @for (u of users(); track u.id) {
      <li>{{ u.name }}</li>
    }\`
})
export class UserList {
  private userService = inject(UserService);   // class token, nothing to minify
  users = signal<User[]>([]);

  ngOnInit() {
    this.userService.list().then((users) => this.users.set(users));
  }
}` }
    ],

    commands: [
      { cmd: 'npm install angular@1.8.3 && npm install -D @types/angular typescript', why: 'AngularJS comes from npm and is <code>import</code>ed, not loaded from a script tag. <b>Why:</b> the bundler then owns load order, and the Angular build can later include the same code.' },
      { cmd: 'grep -rn "ng-controller" src/', why: 'Lists every screen still built on <code>ng-controller</code>. <b>Why:</b> each one has to become a <code>.component()</code> before it can be upgraded, so this is your prep backlog.' }
    ],

    tips: [
      'Add <code>ng-strict-di</code> (or <code>{ strictDi: true }</code>) first, in development. <b>Why:</b> it turns every missing annotation into an immediate error on first use, instead of a blank screen in the minified production build.',
      'Turn on <code>allowJs</code> in <code>tsconfig.json</code> and convert one folder at a time. <b>Why:</b> renaming 300 files in one commit hides real type errors in noise; mixed <code>.js</code>/<code>.ts</code> builds fine.',
      'Use <code>$onInit</code> instead of constructor work, and <code>&lt;</code> / <code>&amp;</code> bindings instead of <code>=</code>. <b>Why:</b> they map straight onto <code>ngOnInit</code>, <code>input()</code> and <code>output()</code>; a two-way <code>=</code> crosses the bridge as an input plus a <code>nameChange</code> output, which is more wiring and harder to trace.',
      'Remove <code>$scope.$watch</code> and <code>$scope.$on</code> from components where you can (use <code>$onChanges</code>, or a service). <b>Why:</b> <code>$scope</code> does not exist in Angular, so every use is code you will rewrite twice.',
      'Stop adding features in the old style. <b>Why:</b> every new <code>ng-controller</code> screen grows the migration backlog you are trying to shrink.'
    ],

    gotcha: 'Array annotations written by hand drift: <code>[\'userService\', \'$q\', function ($q, userService) {…}]</code> injects the services into the wrong parameters, and nothing warns you, because both exist. <code>static $inject</code> next to the constructor makes the order easier to check, and TypeScript types catch the mix-up when one service does not have the other\'s methods.',

    quiz: [
      { q: 'The production build shows <code>Unknown provider: eProvider &lt;- e</code>. What is the cause?', options: ['A missing <code>&lt;script&gt;</code> tag', 'Implicit DI: the minifier renamed a parameter AngularJS uses as the service name', 'zone.js is not loaded', 'The service is registered twice'], answer: 1, why: 'Implicit DI reads parameter names at runtime. After minification the name is <code>e</code>, and no service is called that. Use <code>$inject</code> or array annotations, and <code>strictDi</code> to catch misses.' },
      { q: 'Why convert <code>ng-controller</code> screens to <code>.component()</code> before starting the hybrid?', options: ['Components run faster', 'ng-controller is removed in 1.8.3', 'Only component-style directives can be upgraded to or downgraded from Angular', 'TypeScript cannot type controllers'], answer: 2, why: 'ngUpgrade wraps components with bindings and a template. A controller attached to arbitrary DOM has no boundary to wrap.' },
      { q: 'What does <code>strictDi: true</code> do?', options: ['Throws when a function without explicit annotations is invoked', 'Minifies the code safely', 'Converts implicit DI automatically', 'Stops two services sharing a name'], answer: 0, why: 'In strict mode the injector refuses to guess names from parameters, so missing annotations fail in development instead of only after minification.' }
    ]
  });
})();
