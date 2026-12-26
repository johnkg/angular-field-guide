(function () {
  /* <my-tabs> with <my-tab> children that register themselves. Left: AngularJS require. Right: Angular inject(). */
  const tabs = (n, note, s) => ({ k: 'tabs', d: 0, label: '<my-tabs>', badge: 'tabs: ' + n, note: note || '', s: s || '' });
  const tab = (k, note, s) => ({ k, d: 1, label: '<my-tab title="' + k + '">', note: note || '', s: s || '' });

  AFG.lesson({
    id: 'ajs-require',
    lead: '<code>require</code> hands a directive the controller of another one, on the same element or on a parent. It is how <code>&lt;my-tab&gt;</code> joins its <code>&lt;my-tabs&gt;</code>, and how your own field talks to <code>ng-model</code>. In Angular the same job is one line: <code>inject(Tabs)</code>.',
    why: 'Without it, a child and its parent talk through <code>$rootScope</code> events or a shared service. Then two tab groups on one page hear each other, and nothing tells you when the parent is missing. <code>require</code> connects to the nearest parent only, and fails with a clear error when there is none.',

    visual: {
      captions: [
        'The tab is created and its constructor runs: in AngularJS <code>this.tabs</code> is still <code>undefined</code>, while in Angular <code>inject(Tabs)</code> already returned the parent.',
        'AngularJS fills in <code>this.tabs</code> before <code>$onInit</code>, so that is where the tab adds itself; the Angular tab did it in the constructor.',
        '<code>ng-if</code> / <code>@if</code> adds a third tab later, and it finds the same parent and joins by itself.',
        'The third tab is removed again and takes itself off the list in <code>$onDestroy</code> / <code>DestroyRef.onDestroy</code>; skip this and its button stays, with nothing behind it.'
      ],
      lanes: [
        { label: 'AngularJS require', type: 'tree', steps: [
          { nodes: [tabs(0), tab('A', 'constructor: this.tabs is undefined', 'dirty')] },
          { nodes: [tabs(2, '', 'check'), tab('A', '$onInit: tabs.add(this)', 'new'), tab('B', '$onInit: tabs.add(this)', 'new')] },
          { nodes: [tabs(3, '', 'check'), tab('A'), tab('B'), tab('C', 'ng-if: joins by itself', 'new')] },
          { nodes: [tabs(2, '$onDestroy: tabs.remove(tab)', 'check'), tab('A'), tab('B')] }
        ] },
        { label: 'Angular inject()', type: 'tree', steps: [
          { nodes: [tabs(1, '', 'check'), tab('A', 'constructor: parent is ready', 'new')] },
          { nodes: [tabs(2, '', 'check'), tab('A'), tab('B', 'constructor: tabs.add(this)', 'new')] },
          { nodes: [tabs(3, '', 'check'), tab('A'), tab('B'), tab('C', '@if: joins by itself', 'new')] },
          { nodes: [tabs(2, 'onDestroy: tabs.remove(tab)', 'check'), tab('A'), tab('B')] }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app')
  .component('myTabs', {
    transclude: true,
    template:
      '<button ng-repeat="t in $ctrl.tabs" ng-click="$ctrl.select(t)">{{ t.title }}</button>' +
      '<div ng-transclude></div>',
    controller: function () {
      var $ctrl = this;
      $ctrl.tabs = [];
      $ctrl.select = function (t) { $ctrl.active = t; };
      $ctrl.add = function (t) {
        $ctrl.tabs.push(t);
        if (!$ctrl.active) $ctrl.select(t);
      };
      $ctrl.remove = function (t) {
        $ctrl.tabs.splice($ctrl.tabs.indexOf(t), 1);
        if ($ctrl.active === t) $ctrl.active = $ctrl.tabs[0];
      };
    }
  })
  .component('myTab', {
    require: { tabs: '^^myTabs' },   // this.tabs = the parent's controller
    bindings: { title: '@' },
    transclude: true,
    template: '<section ng-if="$ctrl.tabs.active === $ctrl" ng-transclude></section>',
    controller: function () {
      var $ctrl = this;              // $ctrl.tabs is undefined here
      $ctrl.$onInit = function () { $ctrl.tabs.add($ctrl); };
      $ctrl.$onDestroy = function () { $ctrl.tabs.remove($ctrl); };
    }
  });

// where require looks:
//   'x'    same element           '^x'   same element, then parents
//   '^^x'  parents only           '?^^x' parents, or null when not found` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, DestroyRef, inject, input, signal } from '@angular/core';

@Component({
  selector: 'my-tabs',
  template: \`
    @for (t of tabs(); track t) {
      <button type="button" (click)="active.set(t)">{{ t.title() }}</button>
    }
    <ng-content />
  \`
})
export class Tabs {
  tabs = signal<Tab[]>([]);
  active = signal<Tab | null>(null);

  add(t: Tab) {
    this.tabs.update(list => [...list, t]);
    if (!this.active()) this.active.set(t);
  }
  remove(t: Tab) {
    this.tabs.update(list => list.filter(x => x !== t));
    if (this.active() === t) this.active.set(this.tabs()[0] ?? null);
  }
}

@Component({
  selector: 'my-tab',
  template: \`<section [hidden]="tabs.active() !== this"><ng-content /></section>\`
})
export class Tab {
  tabs = inject(Tabs);          // the nearest <my-tabs> above, ready at once
  title = input('');

  constructor() {
    this.tabs.add(this);
    inject(DestroyRef).onDestroy(() => this.tabs.remove(this));
  }
}

// like '?^^x':  inject(Tabs, { optional: true, skipSelf: true })` }
    ],

    tips: [
      'Use the object form, <code>require: { tabs: \'^^myTabs\' }</code>. <b>Why:</b> the parent lands on <code>this.tabs</code>, so you do not need a <code>link</code> function, which <code>.component()</code> does not have.',
      'Read the required controller in <code>$onInit</code>, never in the controller body. <b>Why:</b> AngularJS creates all controllers first and connects them after, so in the body it is still <code>undefined</code>.',
      'Put <code>?</code> in front when the parent is optional, and handle <code>null</code>. <b>Why:</b> without it, a component used outside its parent throws <code>$compile:ctreq</code> and does not render.',
      'To build your own form field, require <code>ngModel</code>: set <code>$render</code> to draw the value and call <code>$setViewValue()</code> when the user changes it. <b>Why:</b> you get <code>required</code>, <code>$dirty</code> and the form\'s <code>$valid</code> for free, instead of rebuilding them.'
    ],

    gotcha: 'One <code>^</code> also looks at the component\'s <b>own</b> element. A nested <code>&lt;tree-node&gt;</code> with <code>require: { parent: \'?^treeNode\' }</code> gets itself as its parent, so a walk up the tree never ends. Use <code>^^</code> to start one level up. In Angular, a component that injects its own type also finds itself first and throws <code>NG0200</code>: add <code>skipSelf: true</code>.',

    quiz: [
      { q: 'A <code>treeNode</code> component has <code>require: { parent: \'?^treeNode\' }</code>. What is <code>this.parent</code> in an inner node?', options: ['The outer node', '<code>null</code>', 'The inner node itself', 'An array of all nodes above'], answer: 2, why: 'One ^ starts on the component\'s own element, where a treeNode controller already exists. ^^ starts at the parent element.' },
      { q: 'Where can a component first use a controller it requires?', options: ['In <code>$onInit</code>', 'In the controller body', 'Only in <code>$postLink</code>', 'In a <code>config</code> block'], answer: 0, why: 'All controllers on the element are created first. Then the required ones are assigned, and then $onInit runs.' },
      { q: 'What replaces <code>require: { tabs: \'^^myTabs\' }</code> in Angular?', options: ['<code>viewChild(Tabs)</code>', 'An <code>&lt;ng-content&gt;</code> slot', 'A <code>$rootScope</code> event', '<code>inject(Tabs)</code>'], answer: 3, why: 'Angular\'s injector walks up from the element, so a child can ask for a parent component by its class. viewChild looks the other way, from parent to child.' }
    ]
  });
})();
