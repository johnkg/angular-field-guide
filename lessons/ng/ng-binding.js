(function () {
  /* Left column = component class, right column = template/DOM. One row per binding syntax. */
  const L = (k, y, label, o) => Object.assign({ k, x: 125, y, w: 150, h: 56, label }, o);
  const R = (k, y, label, o) => Object.assign({ k, x: 435, y, w: 230, h: 56, label, lang: 'html' }, o);
  const nodes = (o) => [
    L('n', 60, 'name', o.n), R('h', 60, '{{ name() }}', o.h),
    L('p', 140, 'photo', o.p), R('img', 140, '[src]="photo()"', o.img),
    L('s', 220, 'save()', o.s), R('b', 220, '(click)="save()"', o.b),
    L('q', 300, 'q', o.q), R('i', 300, '[(ngModel)]="q"', o.i)
  ];
  const edges = (o) => [
    Object.assign({ from: 'n', to: 'h', label: '{{ }}' }, o.nh),
    Object.assign({ from: 'p', to: 'img', label: '[ ]' }, o.pi),
    Object.assign({ from: 'b', to: 's', label: '( )' }, o.bs),
    Object.assign({ from: 'q', to: 'i', label: '[( )]', back: true }, o.qi)
  ];
  const DIM = { s: 'dim' };

  AFG.lesson({
    id: 'ng-binding',
    lead: 'Angular has four binding syntaxes, and the brackets tell you which way data moves: <code>{{ }}</code> and <code>[ ]</code> go from the class into the page, <code>( )</code> comes back out, and <code>[( )]</code> goes both ways.',
    why: 'In AngularJS almost everything looked the same (<code>{{ }}</code>, <code>ng-*</code>) and the digest kept it all in sync, so you could not see where a value was changed from. In Angular you can read the direction straight off the template, which makes "who changed this?" a quick question instead of a debugging session.',

    visual: {
      steps: [
        { caption: 'Signals in the class on the left, bindings in the template on the right. Square brackets point into the page; round brackets carry events back to the class.',
          h: 360, nodes: nodes({ n: { val: 'Ana' }, h: { val: 'Ana' }, p: { val: 'ana.png' }, img: { val: 'ana.png' }, q: { val: "''" }, i: { val: "''" } }), edges: edges({}) },
        { caption: '<code>name.set(\'Bo\')</code>: interpolation turns the value into text. It is one-way, so the page can never change <code>name</code>.',
          nodes: nodes({ n: { val: 'Bo', s: 'hot' }, h: { val: 'Bo', s: 'ok' }, p: DIM, img: DIM, s: DIM, b: DIM, q: Object.assign({ val: "''" }, DIM), i: Object.assign({ val: "''" }, DIM) }),
          edges: edges({ nh: { s: 'pulse' }, pi: DIM, bs: DIM, qi: DIM }) },
        { caption: '<code>[src]</code> is property binding: it writes the DOM property <code>img.src</code> with a real value, not a string attribute.',
          nodes: nodes({ n: Object.assign({ val: 'Bo' }, DIM), h: Object.assign({ val: 'Bo' }, DIM), p: { s: 'hot', val: 'bo.png' }, img: { s: 'ok', val: 'bo.png' }, s: DIM, b: DIM, q: Object.assign({ val: "''" }, DIM), i: Object.assign({ val: "''" }, DIM) }),
          edges: edges({ nh: DIM, pi: { s: 'pulse' }, bs: DIM, qi: DIM }) },
        { caption: 'A click runs <code>(click)="save()"</code>: event binding is the only one-way arrow that starts in the page. <code>$event</code> carries the DOM event if you need it.',
          meters: [{ label: 'save() calls', value: 1, tone: 'good' }],
          nodes: nodes({ n: Object.assign({ val: 'Bo' }, DIM), h: Object.assign({ val: 'Bo' }, DIM), p: Object.assign({ val: 'bo.png' }, DIM), img: Object.assign({ val: 'bo.png' }, DIM), s: { s: 'ok' }, b: { s: 'hot' }, q: Object.assign({ val: "''" }, DIM), i: Object.assign({ val: "''" }, DIM) }),
          edges: edges({ nh: DIM, pi: DIM, bs: { s: 'pulse' }, qi: DIM }) },
        { caption: 'Typing "ng" updates <code>q</code>, and <code>q.set(\'\')</code> clears the box. <code>[(ngModel)]</code> is just <code>[ngModel]</code> plus <code>(ngModelChange)</code> written together.',
          nodes: nodes({ n: Object.assign({ val: 'Bo' }, DIM), h: Object.assign({ val: 'Bo' }, DIM), p: Object.assign({ val: 'bo.png' }, DIM), img: Object.assign({ val: 'bo.png' }, DIM), s: DIM, b: DIM, q: { val: "'ng'", s: 'ok' }, i: { val: "'ng'", s: 'hot' } }),
          edges: edges({ nh: DIM, pi: DIM, bs: DIM, qi: { s: 'flow' } }) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- every binding is kept in sync by the digest loop -->
<h2>{{ vm.name }}</h2>
<img ng-src="{{ vm.photo }}">
<button ng-click="vm.save()">Save</button>
<input ng-model="vm.query">           <!-- two-way -->
<p ng-class="{ active: vm.isActive }">…</p>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-profile',
  imports: [FormsModule],                  // needed for ngModel
  template: \`
    <h2>{{ name() }}</h2>                   <!-- interpolation: class → text -->
    <img [src]="photo()" [alt]="name()">     <!-- property: class → DOM property -->
    <button (click)="save()">Save</button>  <!-- event: DOM → class -->
    <input [(ngModel)]="q">                 <!-- two-way: pass the signal itself -->
  \`
})
export class Profile {
  protected name = signal('Ana');
  protected photo = signal('/img/ana.png');
  protected q = signal('');
  protected save() { /* ... */ }
}` },
      { label: 'Class, style, attr', lang: 'html', src: `<!-- one class / one style / an attribute with no DOM property -->
<li [class.active]="isActive()">…</li>
<div [style.width.px]="width()">…</div>
<li [attr.data-id]="id()">…</li>

<!-- the long form of [(ngModel)] -->
<input [ngModel]="q()" (ngModelChange)="q.set($event)">` }
    ],

    tips: [
      'Read the brackets as arrows: <code>[x]</code> means "into x", <code>(x)</code> means "out of x". <b>Why:</b> you can tell from the template alone which side owns a value, without opening the class.',
      'Use <code>[class.active]</code> and <code>[style.width.px]</code> for a single class or style. <b>Why:</b> the class name and its condition sit together in the template, with no string or object to build in the component.',
      'Use <code>[attr.name]</code> when an HTML attribute has no matching DOM property. <b>Why:</b> a plain <code>[name]</code> binding targets properties, so binding something that only exists as an attribute fails at compile time.',
      'Call the method in event bindings: <code>(click)="save()"</code>, not <code>(click)="save"</code>. <b>Why:</b> without the parentheses nothing runs when the user clicks; the compiler flags this as NG8111.'
    ],

    gotcha: 'It is "banana in a box": <code>[(ngModel)]</code>, square outside and round inside. <code>([ngModel])</code> compiles to an event binding, so typing never reaches your value. <b>Why:</b> the outer brackets decide the direction, and round outer brackets mean "event only". The compiler warns with NG8101.',

    quiz: [
      { q: 'Which binding sends data from the page back to the component class?', options: ['{{ value }}', '[value]="v"', '[attr.value]="v"', '(input)="onInput($event)"'], answer: 3, why: 'Round brackets are event bindings, which start in the DOM. (<code>[( )]</code> does too, because it contains one.) The other three all push class values into the page.' },
      { q: 'q is a signal. What is &lt;input [(ngModel)]="q"> short for?', options: ['&lt;input [ngModel]="q()" (ngModelChange)="q.set($event)">', '&lt;input [value]="q()">', '&lt;input (ngModel)="q">', '&lt;input ng-model="q">'], answer: 0, why: 'Two-way binding is a property binding plus a matching ...Change event. Passing the signal itself lets Angular call set() for you.' },
      { q: 'A template has {{ name }} where name = signal(\'Ana\'). What happens?', options: ['It shows Ana', 'The compiler warns: call the signal with name() to read it', 'It throws at runtime', 'It shows an empty string'], answer: 1, why: 'Signals are read by calling them. Interpolating the signal object shows the signal, not its value, and the extended diagnostic NG8109 catches it.' }
    ]
  });
})();
