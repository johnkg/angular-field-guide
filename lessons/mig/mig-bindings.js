(function () {
  /* Parent on top, child at the bottom, one "port" per binding in between.
     Each step converts one port from its AngularJS symbol to the Angular API; the arrows never change direction. */
  const PORTS = {
    at:  { x: 90,  old: "'@' title",  neu: 'input()',  kind: 'string' },
    lt:  { x: 230, old: "'<' user",   neu: 'input()',  kind: 'one-way' },
    eq:  { x: 370, old: "'=' query",  neu: 'model()',  kind: 'two-way' },
    amp: { x: 510, old: "'&' onSave", neu: 'output()', kind: 'event' }
  };
  const ORDER = ['at', 'lt', 'eq', 'amp'];

  /* done: ports already converted; hot: the port this step is about (null = none) */
  function step(caption, done, hot) {
    const nodes = [
      { k: 'p', x: 300, y: 60, w: 260, label: 'parent page' },
      { k: 'c', x: 300, y: 280, w: 260, label: 'child: user-card' }
    ];
    const edges = [];
    ORDER.forEach((id) => {
      const p = PORTS[id], isDone = done.includes(id), isHot = hot === id;
      nodes.push({ k: id, x: p.x, y: 170, w: 124, h: 52, label: isDone ? p.neu : p.old, val: isDone ? 'was ' + p.old.split(' ')[0] : p.kind,
        s: isHot ? 'hot' : hot && !isDone ? 'dim' : isDone ? 'ok' : '' });
      const s = isHot ? 'pulse' : hot ? 'dim' : done.length === ORDER.length ? 'flow' : '';
      if (id === 'amp') {
        edges.push({ from: 'c', to: id, s }, { from: id, to: 'p', s });
      } else {
        const back = id === 'eq';
        edges.push({ from: 'p', to: id, s, back }, { from: id, to: 'c', s, back });
      }
    });
    return { caption, h: 330, nodes, edges };
  }

  AFG.lesson({
    id: 'mig-bindings',
    lead: 'The four AngularJS binding symbols map onto three Angular functions: <code>@</code> and <code>&lt;</code> become <code>input()</code>, <code>=</code> becomes <code>model()</code>, and <code>&amp;</code> becomes <code>output()</code>. The arrows point the same way.',
    why: 'Binding direction decides who is allowed to change a value. Get the map wrong and you either lose updates (a child edits a copy the parent never sees) or create hidden two-way links that make it impossible to tell who changed the data.',

    visual: {
      type: 'flow',
      steps: [
        step('An AngularJS <code>.component()</code> declares its bindings with a symbol. The arrows show which way data travels between parent and child.', [], null),
        step('<code>\'@\'</code> passes a string attribute down. It becomes <code>input()</code>: <code>title="Profile"</code> without brackets still passes a plain string.', ['at'], 'at'),
        step('<code>\'&lt;\'</code> is one-way: the parent\'s value flows down. It also becomes <code>input()</code>, bound with <code>[user]="user()"</code>.', ['at', 'lt'], 'lt'),
        step('<code>\'=\'</code> is two-way: either side can change it. It becomes <code>model()</code>, and the parent binds with <code>[(query)]</code>.', ['at', 'lt', 'eq'], 'eq'),
        step('<code>\'&amp;\'</code> lets the child call back into the parent. It becomes <code>output()</code>, and the parent listens with <code>(save)="…"</code>.', ['at', 'lt', 'eq', 'amp'], 'amp'),
        step('Same arrows, new names. With strict templates (the CLI default) Angular type-checks bindings at build time, so a mistyped bound input or a wrong type is a build error, not a silent <code>undefined</code>.', ['at', 'lt', 'eq', 'amp'], null)
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `angular.module('app').component('userCard', {
  bindings: {
    title: '@',      // string attribute
    user: '<',       // one-way
    query: '=',      // two-way
    onSave: '&'      // callback
  },
  template: \`
    <h3>{{ $ctrl.title }}: {{ $ctrl.user.name }}</h3>
    <input ng-model="$ctrl.query">
    <button ng-click="$ctrl.onSave({ user: $ctrl.user })">Save</button>\`
});

// parent template
// <user-card title="Profile" user="vm.user"
//            query="vm.query" on-save="vm.save(user)"></user-card>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, input, model, output } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'user-card',
  imports: [FormsModule],
  template: \`
    <h3>{{ title() }}: {{ user().name }}</h3>
    <input [(ngModel)]="query">
    <button (click)="save.emit(user())">Save</button>\`
})
export class UserCard {
  title = input('');                // was '@'
  user = input.required<User>();    // was '<'
  query = model('');                // was '='
  save = output<User>();            // was '&'
}

// parent template
// <user-card title="Profile" [user]="user()"
//            [(query)]="query" (save)="onSave($event)" />` }
    ],

    tips: [
      'Use <code>input.required()</code> for anything the child cannot work without. <b>Why:</b> a parent that forgets the binding gets a build error instead of a card that renders <code>undefined</code>.',
      'Name outputs after the event, without an <code>on</code> prefix: <code>save = output()</code>, used as <code>(save)</code>. <b>Why:</b> the parentheses already mean "on", and the payload arrives as <code>$event</code> instead of the <code>{ user: … }</code> locals object <code>&amp;</code> needed.',
      '<code>$onChanges</code> logic usually becomes a <code>computed()</code> that reads the input. <b>Why:</b> input signals already know when they change, so there is no <code>changesObj</code> to inspect and nothing runs when the value is the same.',
      'AngularJS already advised against <code>=</code> in components. Use <code>model()</code> only for real two-way controls (a slider, a date picker). <b>Why:</b> one-way in, events out keeps one owner for each value, so you can always find who changed it.'
    ],

    gotcha: '<code>&lt;</code> and <code>input()</code> pass the <i>same object reference</i>. If the child writes <code>this.user().name = \'x\'</code>, it quietly edits the parent\'s object too, and with OnPush (the v22 default) the parent may not re-render because the reference did not change. Treat inputs as read-only: emit an <code>output()</code> and let the owner make a new object.',

    quiz: [
      { q: 'An AngularJS component has onDelete: \'&\'. What is the Angular equivalent?', options: ['onDelete = input()', 'onDelete = model()', 'delete = output()', 'delete = signal()'], answer: 2, why: '& is a callback from child to parent, which is exactly what output() is. Drop the "on" prefix; the parent writes (delete)="…".' },
      { q: 'Which AngularJS binding becomes model()?', options: ['=', '@', '&lt;', '&amp;'], answer: 0, why: '= is two-way. model() is an input that the child can also write, and the parent binds it with [( )].' },
      { q: 'A child receives user = input.required&lt;User&gt;() and sets user().name directly. What can go wrong?', options: ['Nothing, inputs are copies', 'It edits the parent\'s object, and the parent may not re-render because the reference is unchanged', 'Angular throws at runtime', 'The input is reset to undefined'], answer: 1, why: 'Inputs pass references, not copies. Mutating them hides the change from OnPush and signal checks. Emit an event and let the owner create a new object.' }
    ]
  });
})();
