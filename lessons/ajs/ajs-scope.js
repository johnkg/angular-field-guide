(function () {
  // nodes keep their key and position; each step only overrides val / s / label
  const base = {
    root: { k: 'root', x: 110, y: 60, w: 150, label: '$rootScope', s: 'dim' },
    ctrl: { k: 'ctrl', x: 110, y: 270, w: 150, label: 'UserCtrl' },
    scope: { k: 'scope', x: 300, y: 165, w: 150, h: 54, label: '$scope.name' },
    input: { k: 'input', x: 490, y: 65, w: 150, h: 54, label: '<input>', lang: 'html' },
    text: { k: 'text', x: 490, y: 165, w: 150, h: 54, label: '{{ name }}', lang: 'html', shape: 'pill' },
    child: { k: 'child', x: 490, y: 270, w: 150, h: 54, label: 'child scope' }
  };
  const n = (o) => Object.keys(o).map((k) => Object.assign({}, base[k], o[k]));
  const E = {
    inherit: (s) => ({ from: 'root', to: 'scope', label: 'prototype', s: s || 'dim' }),
    fills: (s) => ({ from: 'ctrl', to: 'scope', label: 'fills', s }),
    toInput: (s) => ({ from: 'scope', to: 'input', s }),
    fromInput: (s) => ({ from: 'input', to: 'scope', label: 'ng-model', s }),
    toText: (s) => ({ from: 'scope', to: 'text', s }),
    toChild: (s) => ({ from: 'scope', to: 'child', label: 'prototype', s })
  };
  const S = (v) => [{ label: 'scopes', value: v }];

  AFG.lesson({
    id: 'ajs-scope',
    lead: 'A controller is a constructor function that fills in a <code>$scope</code>. The scope is the view model: the template reads from it, and <code>ng-model</code> writes back to it. The controller never touches the DOM.',
    why: 'Keeping data on the scope and DOM work in directives is what lets AngularJS update the page for you. A controller that reaches into the DOM with jQuery gets out of sync with the scope, cannot be unit tested without a page, and leaks when the element is removed.',

    visual: {
      steps: [
        { h: 330, caption: '<code>ng-controller="UserCtrl"</code> creates a new child scope of <code>$rootScope</code> and calls <code>UserCtrl($scope)</code> with it.',
          meters: S(2), nodes: n({ root: {}, ctrl: { s: 'hot' }, scope: { val: 'undefined' }, input: {}, text: {} }),
          edges: [E.inherit('pulse'), E.fills()] },
        { caption: 'The controller sets <code>$scope.name = \'Ana\'</code> and adds a <code>save()</code> function. It only writes to the scope.',
          nodes: n({ root: {}, ctrl: { s: 'hot' }, scope: { val: "'Ana'", s: 'hot' }, input: {}, text: {} }),
          edges: [E.inherit(), E.fills('pulse')] },
        { caption: 'The digest copies scope values into the view: the input shows <code>Ana</code> and the paragraph reads <code>Hello Ana</code>.',
          nodes: n({ root: {}, ctrl: {}, scope: { val: "'Ana'" }, input: { val: 'Ana', s: 'ok' }, text: { val: 'Hello Ana', s: 'ok' } }),
          edges: [E.inherit(), E.fills('dim'), E.toInput('pulse'), E.toText('pulse')] },
        { caption: 'The user types <code>Anabel</code>. <code>ng-model</code> writes it back to <code>$scope.name</code>, and the paragraph follows. The controller did nothing.',
          nodes: n({ root: {}, ctrl: { s: 'dim' }, scope: { val: "'Anabel'", s: 'hot' }, input: { val: 'Anabel', s: 'hot' }, text: { val: 'Hello Anabel', s: 'ok' } }),
          edges: [E.inherit(), E.fills('dim'), E.fromInput('pulse'), E.toText('pulse')] },
        { caption: 'A nested <code>ng-controller</code> gets its own child scope. It can <b>read</b> <code>name</code> through the prototype chain without copying it.',
          meters: S(3), nodes: n({ root: {}, ctrl: { s: 'dim' }, scope: { val: "'Anabel'" }, input: { val: 'Anabel' }, text: { val: 'Hello Anabel' }, child: { val: "'Anabel'", s: 'new' } }),
          edges: [E.inherit(), E.fills('dim'), E.toInput(), E.toText(), E.toChild('pulse')] }
      ]
    },

    code: [
      { label: 'AngularJS ($scope)', lang: 'html', src: `<div ng-controller="UserCtrl">
  <input ng-model="user.name">
  <p>Hello {{ user.name }}</p>
  <button ng-click="save()">Save</button>
</div>

<script>
  angular.module('app').controller('UserCtrl',
    ['$scope', 'userApi', function ($scope, userApi) {
      // an object, so child scopes can write to it
      $scope.user = { name: 'Ana' };
      // logic lives here; DOM work does not
      $scope.save = function () {
        userApi.save($scope.user);
      };
    }]);
</script>` },
      { label: 'AngularJS (controller as)', lang: 'html', src: `<!-- the controller instance is published on the scope as vm -->
<div ng-controller="UserCtrl as vm">
  <input ng-model="vm.name">
  <p>Hello {{ vm.name }}</p>
  <button ng-click="vm.save()">Save</button>
</div>

<script>
  angular.module('app').controller('UserCtrl',
    ['userApi', function (userApi) {
      var vm = this;
      vm.name = 'Ana';
      vm.save = function () { userApi.save({ name: vm.name }); };
    }]);
</script>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

// the component class is the view model; no separate $scope
@Component({
  selector: 'app-user',
  imports: [FormsModule],
  template: \`
    <input [(ngModel)]="name">
    <p>Hello {{ name() }}</p>
    <button (click)="save()">Save</button>
  \`
})
export class User {
  private userApi = inject(UserApi);
  name = signal('Ana');
  save() { this.userApi.save({ name: this.name() }); }
}` }
    ],

    tips: [
      'Prefer <code>controller as vm</code> over putting everything on <code>$scope</code>. <b>Why:</b> <code>vm.name</code> always has a dot, so a nested scope cannot accidentally create its own copy, and the template shows which controller owns each value.',
      'Keep controllers thin: move HTTP calls and shared state into services. <b>Why:</b> a controller is created again every time its element is compiled, so anything stored only there is lost when the view changes.',
      'Never manipulate the DOM in a controller; write a directive instead. <b>Why:</b> the directive gets the element and a <code>$destroy</code> hook, so listeners are cleaned up in one place; jQuery code in a controller is easy to leak and hard to test.',
      'Always use the array (or <code>$inject</code>) form: <code>[\'$scope\', \'userApi\', function ($scope, userApi) {…}]</code>. <b>Why:</b> minifiers rename function parameters, and AngularJS finds services by those names.'
    ],

    gotcha: 'Child scopes <b>read</b> through the prototype, but a <b>write</b> to a primitive creates a new property on the child. <code>ng-model="name"</code> inside an <code>ng-if</code> or nested controller then edits a copy, and the parent never sees it. Bind to an object property (<code>vm.name</code> or <code>user.name</code>), which is the dot rule.',

    quiz: [
      { q: 'Where should code that adds a jQuery plugin to an element go?', options: ['In the controller', 'In a directive\'s link function', 'In a filter', 'In a run block'], answer: 1, why: 'Directives own DOM work. The link function gets the element and the scope, and can clean up on $destroy. Controllers should only hold logic and state.' },
      { q: 'Two elements on the page each have ng-controller="UserCtrl". How many controller instances and scopes are there?', options: ['One shared instance and one scope', 'One instance, two scopes', 'An error: a controller can only be used once', 'Two instances, each with its own child scope'], answer: 3, why: 'ng-controller creates a new child scope and a new controller instance every time it is compiled. Use a service to share state between them.' },
      { q: 'A nested controller\'s template shows {{ name }}, but its own scope has no name property. What is displayed?', options: ['The parent scope\'s name, found through the prototype chain', 'Nothing; each scope is isolated', 'An error in the console', 'The string "undefined"'], answer: 0, why: 'ng-controller scopes inherit prototypically from their parent, so reads fall through to the nearest ancestor that has the property.' }
    ]
  });
})();
