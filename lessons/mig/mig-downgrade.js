(function () {
  /* Mixed DOM trees. Every row is badged with the framework that owns it; Angular-owned rows get the violet border.
     The host element belongs to the framework whose template created it; the view inside belongs to the other one. */
  const row = (k, d, label, owner, o) => {
    o = o || {};
    return { k, d, label, owner, note: o.note || '', s: o.s || (owner === 'ng' ? 'onpush' : ''), badge: o.badge || (owner === 'ng' ? 'Angular' : 'AngularJS') };
  };
  const step = (rows) => ({
    meters: [
      { label: 'AngularJS rows', value: rows.filter((r) => r.owner === 'ajs' && r.s !== 'dirty').length },
      { label: 'Angular rows', value: rows.filter((r) => r.owner === 'ng' && r.s !== 'dirty').length },
      { label: 'renders', value: rows.some((r) => r.s === 'dirty') ? 'no' : 'yes', tone: rows.some((r) => r.s === 'dirty') ? 'bad' : 'good' }
    ],
    nodes: rows
  });

  /* Lane A: an Angular component used inside an AngularJS template */
  const pageA = [row('a0', 0, '<order-page>', 'ajs'), row('a1', 1, '<h2>Order {{ $ctrl.order.id }}</h2>', 'ajs')];
  const down = [
    step(pageA.concat([row('a2', 1, '<user-badge user="$ctrl.user">', 'ajs', { note: 'the old AngularJS badge, about to be replaced' }), row('a3', 2, '<span>{{ $ctrl.user.name }}</span>', 'ajs')])),
    step(pageA.concat([row('a2', 1, '<user-badge user="$ctrl.user">', 'ajs', { s: 'focus', badge: 'host: AngularJS' }), row('a4', 2, '<img [src]="user().avatar">', 'ng', { s: 'new', badge: 'view: Angular' }), row('a5', 2, '<span>{{ user().name }}</span>', 'ng', { s: 'new', badge: 'view: Angular' })])),
    step(pageA.concat([row('a2', 1, '<user-badge [user]="$ctrl.user" (selected)="$ctrl.pick($event)">', 'ajs', { s: 'focus', badge: 'host: AngularJS', note: 'Angular binding syntax, written in an AngularJS template' }), row('a4', 2, '<img [src]="user().avatar">', 'ng'), row('a5', 2, '<span>{{ user().name }}</span>', 'ng')])),
    step(pageA.concat([row('a2', 1, '<user-badge [user]="$ctrl.user" (selected)="$ctrl.pick($event)">', 'ajs', { badge: 'host: AngularJS' }), row('a4', 2, '<img [src]="user().avatar">', 'ng'), row('a5', 2, '<span>{{ user().name }}</span>', 'ng'), row('a6', 2, '<ng-content>', 'ng', { s: 'focus' }), row('a7', 3, '<em ng-if="$ctrl.vip">VIP</em>', 'ajs', { s: 'new', badge: 'projected, still AngularJS' })])),
    step(pageA.concat([row('a2', 1, '<user-badge [user]="$ctrl.user">', 'ajs', { s: 'dirty', badge: 'unknown tag', note: 'directive never registered: AngularJS ignores the tag, no error' })]))
  ];

  /* Lane B: an AngularJS component used inside an Angular template */
  const pageB = [row('b0', 0, '<app-order>', 'ng'), row('b1', 1, '@for (h of heroes(); track h.id) {', 'ng')];
  const up = [
    step(pageB.concat([row('b2', 2, '<hero-row [hero]="h">', 'ng', { note: 'the AngularJS ng1Hero card is not usable here yet' })])),
    step(pageB.concat([row('b2', 2, '<ng1-hero [hero]="h">', 'ng', { s: 'focus', badge: 'host: Angular' }), row('b3', 3, '<h3>{{ $ctrl.hero.name }}</h3>', 'ajs', { s: 'new', badge: 'view: AngularJS' })])),
    step(pageB.concat([row('b2', 2, '<ng1-hero [hero]="h" (onRemove)="remove(h)">', 'ng', { s: 'focus', badge: 'host: Angular', note: "'<' became input(), '&' became output(), same names" }), row('b3', 3, '<h3>{{ $ctrl.hero.name }}</h3>', 'ajs')])),
    step(pageB.concat([row('b2', 2, '<ng1-hero [hero]="h" (onRemove)="remove(h)">', 'ng', { badge: 'host: Angular' }), row('b3', 3, '<h3>{{ $ctrl.hero.name }}</h3>', 'ajs'), row('b4', 3, '<ng-transclude>', 'ajs', { s: 'focus' }), row('b5', 4, '<b>{{ h.rank }}</b>', 'ng', { s: 'new', badge: 'projected, still Angular' })])),
    step(pageB.concat([row('b2', 2, '<ng1-hero [hero]="h">', 'ng', { s: 'dirty', badge: 'build error', note: 'wrapper directive not imported: NG8001, the build stops' })]))
  ];

  AFG.lesson({
    id: 'mig-downgrade',
    lead: '<code>downgradeComponent()</code> lets an AngularJS template use an Angular component. <code>UpgradeComponent</code> lets an Angular template use an AngularJS component. In both, the framework that wrote the tag owns the host element, and the other framework owns everything inside it.',
    why: 'This is what lets you migrate one component at a time instead of one page at a time: a leaf component moves to Angular and every old page keeps using it. Get the ownership rules wrong and you see the symptoms: bindings written in the wrong syntax silently stay empty, and a component that was never registered just renders nothing.',

    visual: {
      captions: [
        'Two mixed trees. Left: an AngularJS page about to host an Angular component. Right: an Angular page that needs an old AngularJS component. Violet rows belong to Angular.',
        'Wrapped. The host tag belongs to the framework whose template wrote it; the view inside belongs to the other framework, which also runs its change detection.',
        'Bindings. In an AngularJS template, a downgraded component still takes Angular syntax: <code>[user]</code> and <code>(selected)</code>. An upgraded component\'s <code>\'&lt;\'</code> and <code>\'&amp;\'</code> bindings become <code>input()</code> and <code>output()</code> with the same names.',
        'Projection. Children of the tag are projected (<code>&lt;ng-content&gt;</code> on the left, <code>ng-transclude</code> on the right), but they stay owned by the framework that compiled them.',
        'When the wiring is missing, AngularJS treats the tag as unknown HTML and shows nothing, with no error. Angular refuses to build with NG8001, so the right-hand mistake never reaches users.'
      ],
      lanes: [
        { label: 'downgradeComponent (Angular in AngularJS)', type: 'tree', steps: down },
        { label: 'UpgradeComponent (AngularJS in Angular)', type: 'tree', steps: up }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// The AngularJS component we want to reuse from Angular
angular.module('app').component('ng1Hero', {
  bindings: { hero: '<', onRemove: '&' },
  transclude: true,
  template: \`
    <h3>{{ $ctrl.hero.name }}</h3>
    <ng-transclude></ng-transclude>
    <button ng-click="$ctrl.onRemove()">Remove</button>\`
});

// order-page.html (AngularJS) using the Angular component.
// Angular syntax, multi-word names in kebab-case:
// <user-badge [user]="$ctrl.user"
//             [show-avatar]="true"
//             (selected)="$ctrl.pick($event)">
//   <em ng-if="$ctrl.vip">VIP</em>
// </user-badge>` },
      { label: 'Angular v22: downgrade', lang: 'ts', src: `import { Component, input, output } from '@angular/core';
import { downgradeComponent } from '@angular/upgrade/static';
import angular from 'angular';

@Component({
  selector: 'user-badge',
  template: \`
    <img [src]="user().avatar">
    <span>{{ user().name }}</span>
    <ng-content />\`
})
export class UserBadge {
  user = input.required<User>();
  showAvatar = input(false);
  selected = output<User>();
}

// Register under the camelCase directive name; AngularJS matches <user-badge>
angular.module('app')
  .directive('userBadge', downgradeComponent({ component: UserBadge }) as angular.IDirectiveFactory);` },
      { label: 'Angular v22: upgrade', lang: 'ts', src: `import { Component, Directive, ElementRef, Injector, input, output, signal } from '@angular/core';
import { UpgradeComponent } from '@angular/upgrade/static';

@Directive({ selector: 'ng1-hero' })
export class Ng1Hero extends UpgradeComponent {
  hero = input.required<Hero>();      // matches hero: '<'
  onRemove = output<void>();          // matches onRemove: '&'

  constructor(elementRef: ElementRef, injector: Injector) {
    super('ng1Hero', elementRef, injector);   // the AngularJS name
  }
}

@Component({
  selector: 'app-order',
  imports: [Ng1Hero],                 // forget this and the build fails (NG8001)
  template: \`
    @for (h of heroes(); track h.id) {
      <ng1-hero [hero]="h" (onRemove)="remove(h)">
        <b>{{ h.rank }}</b>
      </ng1-hero>
    }\`
})
export class AppOrder {
  heroes = signal<Hero[]>([]);
  remove(h: Hero) { this.heroes.update((list) => list.filter((x) => x !== h)); }
}` }
    ],

    tips: [
      'Downgrade leaf components first (badges, pickers, cards), and upgrade AngularJS components only when an Angular page cannot wait for them. <b>Why:</b> a downgraded leaf is reused on every old page at once, and each upgraded component is a wrapper you delete later.',
      'In AngularJS templates, bind downgraded inputs with <code>[name]</code> and kebab-case: <code>[show-avatar]</code> for <code>showAvatar</code>. <b>Why:</b> AngularJS normalises attribute names, so <code>[showAvatar]</code> leaves the input at its default without any error, and a plain <code>show-avatar="false"</code> passes the string <code>\'false\'</code>, which is truthy.',
      'Upgraded AngularJS components must be component-style: no <code>compile</code>, <code>replace: true</code> or <code>terminal</code>. <b>Why:</b> <code>UpgradeComponent</code> throws "contains unsupported feature" for those, because Angular cannot hand that much DOM control to another compiler.',
      'Pass new objects or arrays into downgraded inputs instead of mutating them in place. <b>Why:</b> in v22 components are OnPush by default, and an in-place <code>push()</code> does not change the input reference, so the Angular view stays stale.'
    ],

    gotcha: 'Projected content keeps its owner. <code>&lt;em ng-if="$ctrl.vip"&gt;</code> projected into a downgraded component is still compiled and updated by AngularJS, so it reads <code>$ctrl</code> from the AngularJS page, not from the Angular component it appears inside. Code that expects the Angular component\'s fields there gets <code>undefined</code>.',

    quiz: [
      { q: 'An AngularJS page renders <code>&lt;user-badge&gt;</code>, a downgraded Angular component. Who owns the <code>&lt;user-badge&gt;</code> element and who owns its template?', options: ['Angular owns both', 'AngularJS owns both', 'Whichever framework booted first', 'AngularJS owns the host element; Angular owns the view inside'], answer: 3, why: 'The framework that compiled the tag owns the host element. The component behind it renders and change-detects its own view.' },
      { q: 'How do you bind the input <code>showAvatar</code> of a downgraded component in an AngularJS template?', options: ['<code>show-avatar="true"</code>', '<code>[show-avatar]="true"</code>', '<code>ng-show-avatar="true"</code>', '<code>[showAvatar]="true"</code>'], answer: 1, why: 'Bindings use Angular syntax (square brackets), and multi-word names are written in kebab-case in AngularJS templates.' },
      { q: 'An Angular template uses <code>&lt;ng1-hero&gt;</code>, but the <code>Ng1Hero</code> wrapper is not in the component\'s <code>imports</code>. What happens?', options: ['The build fails with an unknown-element error', 'The tag renders empty at runtime', 'AngularJS takes over the element', 'Angular falls back to the AngularJS directive automatically'], answer: 0, why: 'Angular compiles templates and checks every element against what is imported, so the mistake is caught before the app runs.' }
    ]
  });
})();
