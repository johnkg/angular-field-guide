(function () {
  /* Parent template on the left, child class on the right. One row per API. */
  const P = (k, y, label, o) => Object.assign({ k, x: 135, y, w: 200, h: 50, label, lang: 'html' }, o);
  const C = (k, y, label, o) => Object.assign({ k, x: 455, y, w: 200, h: 50, label }, o);
  const HEAD = [
    { k: 'hp', x: 135, y: 35, w: 200, h: 34, label: 'cart.html (parent)', lang: 'html', shape: 'pill', s: 'dim' },
    { k: 'hc', x: 455, y: 35, w: 200, h: 34, label: 'cart-line.ts (child)', lang: 'html', shape: 'pill', s: 'dim' }
  ];
  const nodes = (o) => HEAD.concat([
    P('pi', 110, '[qty]="qty()"', o.pi), C('ci', 110, 'qty = input(1)', o.ci),
    P('po', 195, '(remove)="drop($event)"', o.po), C('co', 195, 'remove = output<string>()', o.co),
    P('pm', 280, '[(open)]="open"', o.pm), C('cm', 280, 'open = model(false)', o.cm)
  ]);
  const edges = (o) => [
    Object.assign({ from: 'pi', to: 'ci', label: 'input' }, o.i),
    Object.assign({ from: 'co', to: 'po', label: 'output' }, o.o),
    Object.assign({ from: 'pm', to: 'cm', label: 'model', back: true }, o.m)
  ];
  const D = { s: 'dim' };
  const d = (val) => ({ s: 'dim', val });

  AFG.lesson({
    id: 'ng-io',
    lead: '<code>input()</code> brings a value down from the parent, <code>output()</code> sends an event back up, and <code>model()</code> is a two-way value that either side can change. The inputs are signals, so the child just reads them like any other signal.',
    why: 'With the old <code>@Input()</code> decorator, a child had to copy values in <code>ngOnChanges</code> to react to them, and those copies drifted out of sync. A signal input always holds the current value, so <code>computed</code> can derive from it directly. The parent stays the single owner of the data, and the child cannot quietly overwrite it.',

    visual: {
      steps: [
        { caption: 'The parent binds <code>[qty]="qty()"</code>. The child\'s <code>qty</code> becomes a read-only signal holding 2, and its template and computeds react to it.',
          h: 340, nodes: nodes({ pi: { s: 'hot', val: 2 }, ci: { s: 'ok', val: 2 }, po: D, co: D, pm: d('false'), cm: d('false') }),
          edges: edges({ i: { s: 'pulse' }, o: D, m: D }) },
        { caption: 'The child tries <code>this.qty.set(5)</code>. That does not compile: an input belongs to the parent, so the child derives with <code>computed</code> or uses <code>model()</code> instead.',
          nodes: nodes({ pi: { val: 2 }, ci: { s: 'bad', val: 'read-only' }, po: D, co: D, pm: d('false'), cm: d('false') }),
          edges: edges({ i: { s: 'bad' }, o: D, m: D }) },
        { caption: 'The user clicks remove. The child calls <code>this.remove.emit(\'sku-7\')</code>, and the parent\'s <code>drop($event)</code> receives the id.',
          meters: [{ label: 'events emitted', value: 1 }],
          nodes: nodes({ pi: d(2), ci: d(2), po: { s: 'ok', val: "'sku-7'" }, co: { s: 'hot' }, pm: d('false'), cm: d('false') }),
          edges: edges({ i: D, o: { s: 'pulse' }, m: D }) },
        { caption: 'The child opens its details panel with <code>this.open.set(true)</code>. Because <code>open</code> is a <code>model()</code>, the parent\'s <code>open</code> signal changes too.',
          nodes: nodes({ pi: d(2), ci: d(2), po: D, co: D, pm: { s: 'ok', val: 'true' }, cm: { s: 'hot', val: 'true' } }),
          edges: edges({ i: D, o: D, m: { s: 'flow' } }) },
        { caption: 'The parent closes it with <code>open.set(false)</code> and the child follows. One value, two writers, always in sync.',
          nodes: nodes({ pi: d(2), ci: d(2), po: D, co: D, pm: { s: 'hot', val: 'false' }, cm: { s: 'ok', val: 'false' } }),
          edges: edges({ i: D, o: D, m: { s: 'pulse' } }) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// @ text, < one-way in, & callback out, = two-way (watched every digest)
angular.module('shop').component('cartLine', {
  bindings: { sku: '@', qty: '<', onRemove: '&', open: '=' },
  template: '<span>{{ $ctrl.qty }}</span>' +
            '<button ng-click="$ctrl.onRemove({ sku: $ctrl.sku })">x</button>' +
            '<button ng-click="$ctrl.open = !$ctrl.open">details</button>'
});

// parent template:
// <cart-line sku="sku-7" qty="vm.qty" on-remove="vm.drop(sku)" open="vm.open"></cart-line>` },
      { label: 'Angular v22', lang: 'ts', src: `// cart-line.ts
import { Component, computed, input, model, output } from '@angular/core';

@Component({
  selector: 'app-cart-line',
  template: \`
    <span>{{ qty() }} × {{ price() }} = {{ total() }}</span>
    <button (click)="remove.emit(sku())">x</button>
    <button (click)="open.set(!open())">details</button>
  \`
})
export class CartLine {
  sku = input.required<string>();
  qty = input(1);                         // InputSignal<number>, read-only
  price = input.required<number>();
  remove = output<string>();              // parent listens with (remove)
  open = model(false);                    // parent binds with [(open)]

  protected total = computed(() => this.qty() * this.price());
}` },
      { label: 'Parent', lang: 'html', src: `<!-- cart.html: qty and open are signals in Cart -->
<app-cart-line
  sku="sku-7"
  [qty]="qty()"
  [price]="9.5"
  (remove)="drop($event)"
  [(open)]="open" />     <!-- pass the signal itself, no () -->` },
      { label: 'Options', lang: 'ts', src: `import { booleanAttribute, input } from '@angular/core';

// <app-toggle disabled> passes '' : transform turns it into true
disabled = input(false, { transform: booleanAttribute });

// public name in templates differs from the class field
label = input('', { alias: 'ariaLabel' });` }
    ],

    tips: [
      'Use <code>input.required&lt;T&gt;()</code> for values the child cannot work without. <b>Why:</b> the build fails when a parent forgets to pass it, instead of the child quietly rendering <code>undefined</code>.',
      'Derive from inputs with <code>computed</code>, not by copying them in <code>ngOnChanges</code>. <b>Why:</b> a computed is always in step with its input, so there is no second copy that can go stale.',
      'Add <code>transform: booleanAttribute</code> to boolean inputs. <b>Why:</b> a bare attribute like <code>&lt;app-toggle disabled&gt;</code> passes an empty string. Without the transform the build fails with a type error, or the input is falsy when strict templates are off.',
      'Reach for <code>model()</code> only when the child really owns part of the state, like an open flag or a picked value. <b>Why:</b> every two-way binding is a second writer, and plain input plus output keeps the data flow easier to trace.'
    ],

    gotcha: 'Reading a required input in the constructor or a field initializer, such as <code>name = this.sku().toUpperCase()</code>, throws NG0950. <b>Why:</b> the parent has not bound a value yet when the class is created. Use <code>computed(() => this.sku().toUpperCase())</code>, which reads it later, when it is needed.',

    quiz: [
      { q: 'A child has qty = input(1). How does it change qty to 5?', options: ['this.qty.set(5)', 'this.qty = 5', 'It cannot; the parent owns it. Use model() if the child must write it', 'this.qty.update(() => 5)'], answer: 2, why: 'input() returns a read-only InputSignal with no set or update. A value both sides write is what model() is for.' },
      { q: 'How does the parent listen to remove = output&lt;string&gt;()?', options: ['(remove)="drop($event)"', '[remove]="drop"', '[(remove)]="drop"', 'remove.subscribe(drop) in the parent template'], answer: 0, why: 'Outputs are event bindings, written with round brackets. $event holds the value passed to emit().' },
      { q: 'Which AngularJS binding matches Angular\'s output()?', options: ['&lt;', '=', '@', '&amp;'], answer: 3, why: '&amp; passes a callback the child calls to notify the parent, like an output. &lt; is one-way in (input), = is two-way (model), and @ is a plain string attribute.' }
    ]
  });
})();
