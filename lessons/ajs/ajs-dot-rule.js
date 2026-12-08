(function () {
  /* A filter box inside ng-if. ng-if makes a child scope that inherits from the controller's scope
     through the JavaScript prototype chain. Left: ng-model="query". Right: ng-model="vm.query". */
  const node = (k, o) => Object.assign({}, {
    par: { k: 'par', x: 300, y: 55, w: 340, h: 66, label: 'parent scope' },
    kid: { k: 'kid', x: 300, y: 170, w: 340, h: 66, label: 'ng-if child scope' },
    inp: { k: 'inp', x: 300, y: 285, w: 340, h: 66, shape: 'pill', lang: 'html' }
  }[k], o);
  const lane = (par, kid, inp, s) => ({
    nodes: [node('par', par), node('kid', kid), node('inp', inp)],
    edges: [
      { from: 'inp', to: 'kid', s: s[0] },
      { from: 'kid', to: 'par', s: s[1], label: 'prototype' }
    ]
  });
  const M = (parent, input, tone) => [{ label: 'parent has', value: parent, tone }, { label: 'input shows', value: input }];

  const A = { label: 'ng-model="query"' }, B = { label: 'ng-model="vm.query"' };
  const own = { val: '(no own props)' };

  const noDot = [
    Object.assign({ h: 340, meters: M("''", "''") }, lane({ val: "query = ''" }, own, Object.assign({ val: "reads ''" }, A), ['pulse', 'pulse'])),
    Object.assign({ meters: M("''", "'abc'", 'bad') }, lane({ val: "query = ''", s: 'dim' }, { val: "query = 'abc' (own)", s: 'bad' }, Object.assign({ val: "writes 'abc'", s: 'hot' }, A), ['pulse', 'dim'])),
    Object.assign({ meters: M("''", "'abc'", 'bad') }, lane({ val: "search('') runs", s: 'bad' }, { val: "query = 'abc' (own)", s: 'bad' }, Object.assign({ val: "shows 'abc'" }, A), ['dim', 'dim'])),
    Object.assign({ meters: M("''", "'abc'", 'bad') }, lane({ val: "clear(): query = ''", s: 'hot' }, { val: "query = 'abc' (own)", s: 'bad' }, Object.assign({ val: "still 'abc'", s: 'bad' }, A), ['dim', 'dim']))
  ];
  const dot = [
    Object.assign({ h: 340, meters: M("''", "''") }, lane({ val: "vm.query = ''" }, own, Object.assign({ val: "reads ''" }, B), ['pulse', 'pulse'])),
    Object.assign({ meters: M("'abc'", "'abc'", 'good') }, lane({ val: "vm.query = 'abc'", s: 'ok' }, own, Object.assign({ val: "writes 'abc'", s: 'hot' }, B), ['pulse', 'pulse'])),
    Object.assign({ meters: M("'abc'", "'abc'", 'good') }, lane({ val: "search('abc') runs", s: 'ok' }, own, Object.assign({ val: "shows 'abc'" }, B), ['dim', 'pulse'])),
    Object.assign({ meters: M("''", "''", 'good') }, lane({ val: "clear(): vm.query = ''", s: 'ok' }, own, Object.assign({ val: "shows ''", s: 'ok' }, B), ['pulse', 'pulse']))
  ];

  AFG.lesson({
    id: 'ajs-dot-rule',
    lead: '<code>ng-if</code>, <code>ng-repeat</code>, <code>ng-include</code>, <code>ng-switch</code> and <code>ng-controller</code> create a child scope that inherits from its parent through the JavaScript prototype chain. Reading <code>query</code> walks up the chain, but <b>writing</b> <code>query</code> creates a new property on the child that hides the parent\'s. Bind to a property of an object (<code>vm.query</code>), always with a dot, and the write goes to the shared object instead.',
    why: 'Without the dot, the input looks like it works, because it shows what you typed, but the controller never gets the value: the search runs with an empty string, the Save button sends the old data, and "Clear" stops clearing that field. It only breaks when the input sits inside one of those directives, so it appears after an innocent template change and is hard to trace.',

    visual: {
      captions: [
        'Before typing, the input inside <code>ng-if</code> reads <code>query</code>: the child scope has no such property, so the lookup walks up the prototype chain to the parent, in both lanes.',
        'The user types <code>abc</code>: <code>ng-model="query"</code> assigns <code>childScope.query</code>, creating an own property that shadows the parent, while <code>ng-model="vm.query"</code> first reads <code>vm</code> (found on the parent) and sets <code>query</code> on that one shared object.',
        'The controller runs the search: on the left it still sees <code>\'\'</code> and searches for nothing, while on the right it sees <code>\'abc\'</code>.',
        'The controller clears the filter: on the left the child\'s own <code>query</code> keeps hiding the parent, so the box still shows <code>abc</code>; on the right the box empties.'
      ],
      lanes: [
        { label: 'No dot', type: 'flow', steps: noDot },
        { label: 'With a dot (controllerAs)', type: 'flow', steps: dot }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- BAD: $scope.query, written from inside ng-if -->
<div ng-controller="FilterCtrl">
  <div ng-if="showFilter">
    <input ng-model="query">      <!-- creates query on the ng-if scope -->
  </div>
  <button ng-click="search(query)">Search</button>   <!-- always '' -->
</div>

<!-- GOOD: controllerAs puts the model on an object, so there is a dot -->
<div ng-controller="FilterCtrl as vm">
  <div ng-if="vm.showFilter">
    <input ng-model="vm.query">   <!-- sets query on the vm object -->
  </div>
  <button ng-click="vm.search()">Search</button>
</div>

<!-- same trap in ng-repeat: each row has its own child scope -->
<li ng-repeat="opt in vm.options">
  <input type="radio" ng-model="vm.choice" ng-value="opt">   <!-- not ng-model="choice" -->
</li>

<!-- components default to controllerAs '$ctrl', so bindings always have a dot -->` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

// No prototypal scopes in Angular: @if and @for read and write
// the component instance, so there is nothing to shadow.
@Component({
  selector: 'app-filter',
  imports: [FormsModule],
  template: \`
    @if (showFilter()) {
      <input [(ngModel)]="query" />
    }
    <button (click)="query.set('')">Clear</button>
    <p>Searching for: {{ query() }}</p>
  \`
})
export class Filter {
  showFilter = signal(true);
  query = signal('');
}` }
    ],

    tips: [
      'Use <code>controller as</code> (<code>ng-controller="FilterCtrl as vm"</code>, or <code>.component()</code>, which gives you <code>$ctrl</code>). <b>Why:</b> every binding then starts with <code>vm.</code> or <code>$ctrl.</code>, so writes always land on the controller object and no child scope can shadow them.',
      'On an old <code>$scope</code> controller you cannot convert yet, put form state in an object: <code>$scope.filter = { query: \'\' }</code> and <code>ng-model="filter.query"</code>. <b>Why:</b> the child scope reads <code>filter</code> through the prototype chain and changes a property of that shared object, instead of creating its own <code>query</code>.',
      'Avoid <code>$parent.query</code> as a fix. <b>Why:</b> it depends on the exact number of scopes in between, so wrapping the input in one more <code>ng-if</code> or <code>ng-repeat</code> silently points it at the wrong scope.',
      'Primitives are the problem, not objects: replacing a whole object from a child (<code>ng-model="vm"</code>, or <code>vm = {}</code> in an <code>ng-click</code>) shadows it just the same. <b>Why:</b> any plain assignment to a name on a child scope creates an own property; only assigning through a dot reaches the parent\'s object.'
    ],

    gotcha: 'The bug can sit hidden for months. <code>ng-model="query"</code> works fine while the input is directly inside the controller\'s element; then someone wraps it in <code>ng-if="vm.advanced"</code> or moves it into an <code>ng-include</code> partial, and the controller silently stops seeing what the user types. No error is thrown. That is why the rule is "always a dot", not "a dot when there is a child scope".',

    quiz: [
      { q: 'Inside an <code>ng-if</code>, an input has <code>ng-model="name"</code> and the controller set <code>$scope.name = \'Ana\'</code>. The user changes it to <code>Bo</code>. What is <code>$scope.name</code> in the controller?', options: ['Bo', '<code>undefined</code>', 'Ana: the write created <code>name</code> on the ng-if child scope', 'It throws an error'], answer: 2, why: 'The child scope inherits name for reading, but ng-model assigns name on the scope it is on, the child. That new own property shadows the parent, which keeps Ana.' },
      { q: 'Why does <code>ng-model="vm.name"</code> work inside the same <code>ng-if</code>?', options: ['It reads <code>vm</code> through the prototype chain, gets the parent\'s object, and sets <code>name</code> on that shared object', 'ng-if skips creating a child scope when there is a dot', 'The dot makes ng-model use $parent', 'controllerAs disables scope inheritance'], answer: 0, why: 'Only the first segment (vm) is looked up; it is found on the parent scope. The assignment then sets a property on that object, so the child never gets its own vm and both scopes see the change.' },
      { q: 'Which of these does <b>not</b> create a child scope that can shadow a primitive?', options: ['ng-repeat', 'ng-include', 'ng-if', 'ng-show'], answer: 3, why: 'ng-show only toggles a CSS class on the element and keeps the current scope. ng-repeat, ng-include and ng-if each create a new child scope that inherits from the parent through the prototype chain.' }
    ]
  });
})();
