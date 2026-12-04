(function () {
  /* Parent on top, child at the bottom, one port per binding type in between.
     Each step is one event; the port it travels through lights up, the others dim. */
  const PORTS = {
    at: { x: 85, label: "title: '@'", val: 'string ↓' },
    lt: { x: 228, label: "user: '<'", val: 'one-way ↓' },
    eq: { x: 372, label: "query: '='", val: 'two-way ↕' },
    amp: { x: 515, label: "onSave: '&'", val: 'callback ↑' }
  };
  const ORDER = ['at', 'lt', 'eq', 'amp'];

  /* p, c: parent / child values; hot: { port: 'ok' | 'bad' | 'hot' }; pS, cS: node states */
  function step(caption, p, c, hot, pS, cS, meters) {
    const anyHot = Object.keys(hot).length > 0;
    const nodes = [
      { k: 'p', x: 300, y: 50, w: 460, h: 58, label: 'parent  vm', val: p, s: pS || '' },
      { k: 'c', x: 300, y: 300, w: 460, h: 58, label: 'child  $ctrl', val: c, s: cS || '' }
    ];
    const edges = [];
    ORDER.forEach((id) => {
      const port = PORTS[id], h = hot[id];
      nodes.push({ k: id, x: port.x, y: 175, w: 132, h: 62, label: port.label, val: port.val, s: h || (anyHot ? 'dim' : '') });
      const s = h === 'bad' ? 'bad' : h ? 'pulse' : anyHot ? 'dim' : '';
      if (id === 'amp') edges.push({ from: 'c', to: id, s }, { from: id, to: 'p', s });
      else if (id === 'eq') edges.push({ from: 'p', to: id, s, back: true }, { from: id, to: 'c', s, back: true });
      else edges.push({ from: 'p', to: id, s }, { from: id, to: 'c', s });
    });
    return { caption, h: 350, nodes, edges, meters };
  }
  const M = (parentName, childName, tone) => [
    { label: 'parent user.name', value: parentName, tone },
    { label: 'child user.name', value: childName }
  ];

  AFG.lesson({
    id: 'ajs-bindings',
    lead: 'A directive or component with an isolate scope talks to its parent through four binding symbols: <code>@</code> passes a string down, <code>&lt;</code> passes a value down, <code>=</code> syncs a value both ways, and <code>&amp;</code> lets the child call back up. The symbol decides which way each change is allowed to travel.',
    why: 'Pick the wrong symbol and changes either vanish or leak. A child edit through <code>&lt;</code> never reaches the parent; a child edit through <code>=</code> rewrites parent state from deep in the tree where nobody expects it; and an object passed with <code>&lt;</code> is the <b>same object</b>, so editing its fields changes the parent\'s data without any binding noticing.',

    visual: {
      steps: [
        step('<code>&lt;user-card title="{{ vm.mode }}" user="vm.user" query="vm.query" on-save="vm.save(user)"&gt;</code>: each arrow shows which way that binding carries changes.',
          "user Ann · query ''", "user Ann · query ''", {}, '', '', M("'Ann'", "'Ann'")),
        step('The parent assigns <code>vm.user = { name: \'Bea\' }</code>, a new object, so the <code>&lt;</code> binding passes it down on the next digest and <code>$onChanges</code> fires.',
          "user Bea · query ''", "user Bea · query ''", { lt: 'hot' }, 'hot', 'ok', M("'Bea'", "'Bea'")),
        step('The child sets <code>$ctrl.query = \'tax\'</code>, and the <code>=</code> binding copies it back up to <code>vm.query</code>, so the parent\'s state changes from inside the child.',
          "user Bea · query 'tax'", "user Bea · query 'tax'", { eq: 'hot' }, 'ok', 'hot', M("'Bea'", "'Bea'")),
        step('The child runs <code>$ctrl.user.name = \'Dee\'</code>: no binding fires, yet the parent shows Dee too, because <code>&lt;</code> shares the <b>same object</b> instead of copying it.',
          "user Dee · query 'tax'", "user Dee · query 'tax'", { lt: 'bad' }, 'bad', 'hot', M("'Dee'", "'Dee'", 'bad')),
        step('The child assigns <code>$ctrl.user = { name: \'Cy\' }</code>, and <code>&lt;</code> carries nothing up, so the parent keeps Dee and will overwrite Cy the next time it passes a new user.',
          "user Dee · query 'tax'", "user Cy · query 'tax'", { lt: 'bad' }, '', 'hot', M("'Dee'", "'Cy'")),
        step('The child calls <code>$ctrl.onSave({ user: $ctrl.user })</code>, and the <code>&amp;</code> binding runs <code>vm.save(user)</code> in the parent\'s scope, with <code>user</code> set to the child\'s Cy object.',
          'vm.save(user) runs', "user Cy · query 'tax'", { amp: 'hot' }, 'ok', '', M("'Dee'", "'Cy'"))
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `angular.module('app').component('userCard', {
  bindings: {
    title: '@',      // string from the attribute; title="{{ vm.mode }}" works
    user: '<',       // one-way, parent → child; same object reference
    query: '=',      // two-way; avoid unless the child really owns it
    onSave: '&',     // callback into the parent's scope
    hint: '@?'       // optional: no attribute, no property
  },
  template:
    '<h3>{{ $ctrl.title }}</h3>' +
    '<input ng-model="$ctrl.draft.name">' +
    '<button ng-click="$ctrl.save()">Save</button>',
  controller: function () {
    var $ctrl = this;

    $ctrl.$onChanges = function (changes) {
      if (changes.user) {
        // edit a copy, so the parent's object only changes on Save
        $ctrl.draft = angular.copy(changes.user.currentValue);
      }
    };

    $ctrl.save = function () {
      // the keys become local names in the parent's expression
      $ctrl.onSave({ user: $ctrl.draft });
    };
  }
});

// parent template:
// <user-card title="{{ vm.mode }} user" user="vm.user"
//            query="vm.query" on-save="vm.save(user)"></user-card>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, input, linkedSignal, model, output } from '@angular/core';

interface User { id: number; name: string; }

@Component({
  selector: 'user-card',
  template: \`
    <h3>{{ title() }}</h3>
    <p>{{ draft().name }}</p>
    <button (click)="save.emit(draft())">Save</button>\`
})
export class UserCard {
  title = input('');               // was '@'
  user = input.required<User>();   // was '<' (still the same object reference)
  query = model('');               // was '='; parent binds [(query)]
  save = output<User>();           // was '&'; parent listens (save)="…"

  // a local copy that resets whenever the parent passes a new user,
  // like the angular.copy in $onChanges
  draft = linkedSignal(() => ({ ...this.user() }));
}` }
    ],

    tips: [
      'Prefer <code>&lt;</code> plus <code>&amp;</code> over <code>=</code>: data goes down, events come up. <b>Why:</b> with <code>=</code> any child can rewrite parent state on any digest, so when a value is wrong you have to search the whole tree to find who changed it.',
      '<code>@</code> always gives a <b>string</b>. With <code>count="{{ vm.n }}"</code>, <code>$ctrl.count + 1</code> is <code>"51"</code>, not <code>6</code>. <b>Why:</b> DOM attributes are strings; use <code>&lt;</code> for numbers, booleans and objects.',
      'In <code>&amp;</code> callbacks, pass an object: <code>$ctrl.onSave({ user: u })</code> matches <code>on-save="vm.save(user)"</code>. <b>Why:</b> the keys become variable names in the parent\'s expression; a misspelled key does not throw, the parent just receives <code>undefined</code>.',
      'Only bind <code>=</code> to something assignable, like <code>vm.query</code>. <b>Why:</b> with <code>query="vm.a + vm.b"</code> or a literal, the first time the child writes to it AngularJS throws <code>$compile:nonassign</code>.'
    ],

    gotcha: 'The docs warn that <code>&lt;</code> "does not copy the value from the parent". Mutating <code>$ctrl.user.name</code> changes the parent\'s object, yet <code>$onChanges</code> does <b>not</b> fire, because the binding only watches the reference. Copy in <code>$onChanges</code> before editing, and have the parent assign a new object when it wants the child to see a change.',

    quiz: [
      { q: 'A component has <code>user: \'&lt;\'</code>. Inside it, <code>$ctrl.user = { name: \'Cy\' }</code> runs. What happens to the parent\'s <code>vm.user</code>?', options: ['It becomes Cy on the next digest', 'Nothing: one-way bindings do not carry assignments back up', 'AngularJS throws $compile:nonassign', 'It becomes undefined'], answer: 1, why: '&lt; only watches the parent expression and passes new values down. Reassigning the child property just changes the child\'s local reference.' },
      { q: 'Same component. The child runs <code>$ctrl.user.name = \'Dee\'</code> without reassigning. What does the parent see?', options: ['"Dee", because both hold the same object', 'The old name, because one-way bindings copy the value', 'The old name until $onChanges fires', 'An error, because one-way bindings are read-only'], answer: 0, why: 'A one-way binding hands over the same reference. Changing a field changes the shared object, and no watcher fires, because the reference did not change.' },
      { q: 'A component declares <code>count: \'@\'</code> and is used as <code>count="{{ vm.n }}"</code> with <code>vm.n = 5</code>. What is <code>$ctrl.count + 1</code>?', options: ['6', 'NaN', 'undefined', '"51"'], answer: 3, why: '@ reads the interpolated attribute, and attributes are always strings, so "5" + 1 is the string "51". Use \'&lt;\' to pass the number itself.' }
    ]
  });
})();
