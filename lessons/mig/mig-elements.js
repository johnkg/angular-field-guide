(function () {
  /* Two host pages get the same Angular custom element. `owner` colours the left edge of rows that belong to a framework.
     Left: an AngularJS template binds with ng-prop-* / ng-on-*. Right: a server-rendered page uses attributes and plain JS. */
  const ng = (k, d, label, o) => Object.assign({ k, d, label, owner: 'ng', badge: 'Angular view' }, o || {});
  const view = (pre, o) => [
    ng(pre + 'h', 2, '<h3>Order {{ orderId() }}</h3>', o && o.h),
    ng(pre + 'p', 2, '<p>{{ o.total | currency: currency() }}</p>', o && o.p),
    ng(pre + 'b', 2, '<button (click)="checkout.emit(o)">Pay</button>', o && o.b)
  ];
  const m = (inst, other, otherVal, tone) => [{ label: 'Angular instances', value: inst }, { label: other, value: otherVal, tone }];

  /* Lane A: AngularJS page, no ngUpgrade */
  const pageA = [
    { k: 'a0', d: 0, label: '<order-page>', owner: 'ajs', badge: 'AngularJS' },
    { k: 'a1', d: 1, label: '<h2>Order {{ $ctrl.order.id }}</h2>', owner: 'ajs', badge: 'AngularJS' }
  ];
  const hostA = (o) => Object.assign({ k: 'a2', d: 1, label: '<order-summary ng-prop-order="$ctrl.order" ng-on-checkout="$ctrl.pay($event.detail)">', owner: 'ajs', badge: 'host: AngularJS' }, o);
  const ajs = [
    { meters: m(0, 'digests', 0), nodes: pageA.concat([hostA({ s: 'dim', badge: 'unknown tag', note: 'script not loaded: an empty HTMLElement' })]) },
    { meters: m(1, 'digests', 0), nodes: pageA.concat([hostA({ s: 'focus', badge: 'upgraded' })], view('a', { h: { s: 'new' }, p: { s: 'new' }, b: { s: 'new' } })) },
    { meters: m(1, 'digests', 1), nodes: pageA.concat([hostA({ note: 'ng-prop sets el.order = new object' })], view('a', { p: { s: 'check', badge: 'setInput → refreshed' } })) },
    { meters: m(1, 'digests', 2, 'good'), nodes: [pageA[0], Object.assign({}, pageA[1], { s: 'check', badge: 'digest: Paid' })].concat([hostA({ badge: 'CustomEvent checkout', note: 'ng-on runs the handler in $apply' })], view('a', { b: { s: 'focus' } })) },
    { meters: m(1, 'digests', 3), nodes: pageA.concat([hostA({ s: 'new', badge: 'new instance', note: 'ng-if false → true: new element, ng-prop binds again' })], view('a', { h: { s: 'new' }, p: { s: 'new', note: 'local state reset' }, b: { s: 'new' } })) }
  ];

  /* Lane B: server-rendered page, plain JS */
  const pageB = [{ k: 'b0', d: 0, label: '<div id="cart">', badge: 'server HTML' }];
  const hostB = (o) => Object.assign({ k: 'b1', d: 1, label: '<order-summary order-id="42" currency="EUR">', badge: 'host: page' }, o);
  const plain = [
    { meters: m(0, 'order input', 'unset'), nodes: pageB.concat([hostB({ s: 'dim', badge: 'unknown tag', note: 'attributes wait on the element' })]) },
    { meters: m(1, 'order input', 'unset', 'warn'), nodes: pageB.concat([hostB({ s: 'focus', badge: 'upgraded', note: "orderId = '42' (always a string)" })], view('b', { h: { s: 'new' }, p: { s: 'dim', note: 'no order yet: @if hides it' }, b: { s: 'dim', note: 'inside the same @if' } })) },
    { meters: m(1, 'order input', 'object', 'good'), nodes: pageB.concat([hostB({ note: 'el.order = { id, total }: objects go through properties' })], view('b', { p: { s: 'check', badge: 'setInput → refreshed' } })) },
    { meters: m(1, 'order input', 'object', 'good'), nodes: pageB.concat([hostB({ badge: 'CustomEvent checkout', note: "el.addEventListener('checkout', e => pay(e.detail))" })], view('b', { b: { s: 'focus' } })) },
    { meters: m(1, 'order input', 'lost', 'bad'), nodes: pageB.concat([hostB({ s: 'dirty', badge: 'inputs lost', note: 'removed, re-appended 1 s later: fresh component' })], view('b', { h: { s: 'new' }, p: { s: 'dirty', note: 'el.order not re-applied: hidden' }, b: { s: 'dim', note: 'inside the same @if' } })) }
  ];

  AFG.lesson({
    id: 'mig-elements',
    lead: '<code>@angular/elements</code> wraps an Angular component in a browser custom element. Register it with <code>customElements.define()</code>, and any page can use the tag: an AngularJS template, a server-rendered page, a jQuery widget. Inputs become attributes and properties; outputs become DOM <code>CustomEvent</code>s.',
    why: 'Not every legacy page is an AngularJS app you can turn into an ngUpgrade hybrid. A custom element needs no shared injector and no digest bridge: the host only sets properties and listens for events, so the same Angular widget works on the AngularJS screens, the server-rendered ones and the CMS pages. The cost is that you own the wiring: get attributes, properties or events wrong and the widget silently shows nothing.',

    visual: {
      captions: [
        'Two host pages before the element\'s script has loaded. The browser keeps <code>&lt;order-summary&gt;</code> as an empty unknown element and stores its attributes and properties.',
        '<code>customElements.define()</code> runs: every existing tag upgrades, and Angular renders its view inside. Attributes arrive as strings: <code>order-id="42"</code> sets <code>orderId</code> to <code>\'42\'</code>.',
        'Objects go through properties. AngularJS uses <code>ng-prop-order</code>; plain JS assigns <code>el.order</code>. Either way the element calls <code>setInput()</code> and schedules change detection, so no zone.js is needed.',
        'The output fires a <code>checkout</code> <code>CustomEvent</code> with the value in <code>event.detail</code>. <code>ng-on-checkout</code> runs its handler inside <code>$apply</code>, so the AngularJS view updates too.',
        'Removing the element destroys the component 10 ms later. <code>ng-if</code> builds a new element and <code>ng-prop</code> binds it again; a detached element re-appended later gets a fresh component without its old property inputs.'
      ],
      lanes: [
        { label: 'AngularJS template (ng-prop / ng-on)', type: 'tree', steps: ajs },
        { label: 'Server page + plain JS', type: 'tree', steps: plain }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- order-page.html: no ngUpgrade. To AngularJS this is a plain DOM element. -->
<order-summary ng-if="$ctrl.showSummary"
               order-id="{{ $ctrl.order.id }}"
               ng-prop-order="$ctrl.order"
               ng-on-checkout="$ctrl.pay($event.detail)">
</order-summary>

<!-- camelCase names: ng-prop-show_total sets showTotal (an underscore marks a capital) -->

<!-- Server-rendered page, no framework -->
<order-summary id="sum" order-id="42" currency="EUR"></order-summary>
<script>
  const el = document.getElementById('sum');
  el.order = { id: '42', total: 99.5 };       // objects: property, not attribute
  el.addEventListener('checkout', (e) => pay(e.detail));
</script>` },
      { label: 'Angular v22: component', lang: 'ts', src: `import { Component, input, output } from '@angular/core';
import { CurrencyPipe } from '@angular/common';

export interface Order { id: string; total: number; }

@Component({
  selector: 'app-order-summary',   // not the custom element's tag name
  imports: [CurrencyPipe],
  template: \`
    <h3>Order {{ orderId() }}</h3>
    @if (order(); as o) {
      <p>{{ o.total | currency: currency() }}</p>
      <button (click)="checkout.emit(o)">Pay</button>
    }\`
})
export class OrderSummary {
  orderId = input('');                    // attribute order-id="42" → '42'
  currency = input('EUR');
  order = input<Order | null>(null);      // set as a property
  checkout = output<Order>();             // CustomEvent 'checkout', value in event.detail
}` },
      { label: 'Angular v22: main.ts', lang: 'ts', src: `import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { OrderSummary } from './order-summary';

// No root component: an injector and change detection for the elements.
// Zoneless by default since v21, so no zone.js on the legacy page.
createApplication({ providers: [] }).then((app) => {
  const tags: [string, CustomElementConstructor][] = [
    ['order-summary', createCustomElement(OrderSummary, { injector: app.injector })]
    // more elements here: one bundle, one Angular runtime
  ];
  for (const [tag, ctor] of tags) {
    if (!customElements.get(tag)) customElements.define(tag, ctor);
  }
});` }
    ],

    commands: [
      { cmd: 'npm install @angular/elements', why: 'Adds <code>createCustomElement()</code>. <b>Why:</b> it is a separate package; Angular itself has no custom element support built in.' }
    ],

    tips: [
      'Use Elements instead of an ngUpgrade hybrid when the host page is not AngularJS, or when you only need a few widgets. <b>Why:</b> there is no shared injector and no digest bridge, so nothing in the old app slows down or needs <code>UpgradeModule</code>; the price is that the host passes data in by hand.',
      'Register every element from one bundle and one <code>createApplication()</code>. <b>Why:</b> each separately built bundle carries its own copy of the Angular runtime, so three widgets built apart download Angular three times.',
      'Guard <code>customElements.define()</code> with <code>customElements.get()</code>. <b>Why:</b> defining the same tag twice throws a <code>NotSupportedError</code>, for example when the script is included by two templates.',
      'Listen on the element itself. <b>Why:</b> the element dispatches <code>new CustomEvent(name, { detail })</code> without <code>bubbles</code> (v22 source), so a delegated listener such as <code>$(document).on(\'checkout\', …)</code> never fires.',
      'Pass objects and arrays as properties (<code>ng-prop-*</code> or <code>el.prop = …</code>), not attributes. <b>Why:</b> attributes are always strings, so <code>order="{{ $ctrl.order }}"</code> hands the component the text <code>[object Object]</code> or JSON, not the object.',
      'Write the component zoneless-ready: inputs, signals, <code>output()</code>. <b>Why:</b> the app is zoneless by default; a plain field changed in a <code>setTimeout</code> inside the element never renders.'
    ],

    gotcha: 'Detaching an element and attaching it again more than 10 ms later is not a move. The v22 element destroys the component 10 ms after removal; on re-attach it creates a fresh one, and property inputs you set before are not re-applied (attributes do not fire again either). The Angular docs warn about this for <code>ng-if</code>/<code>ng-repeat</code> and manual detach. Prefer hiding (<code>ng-show</code>) to removing, or set the properties again after re-attaching.',

    quiz: [
      { q: 'An AngularJS template must pass the object <code>$ctrl.order</code> to the <code>order</code> input of an Angular custom element. Which binding works?', options: ['<code>order="{{ $ctrl.order }}"</code>', '<code>[order]="$ctrl.order"</code>', '<code>ng-prop-order="$ctrl.order"</code>', '<code>ng-model="$ctrl.order"</code>'], answer: 2, why: '<code>ng-prop-*</code> (AngularJS 1.7.3+) sets a DOM property, which the element turns into <code>setInput()</code>. Attributes are strings, and <code>[order]</code> is Angular template syntax that AngularJS does not understand.' },
      { q: 'The component has <code>checkout = output&lt;Order&gt;()</code>. How does the host page read the emitted order?', options: ['<code>el.checkout.subscribe(…)</code>', '<code>el.addEventListener(\'checkout\', e =&gt; e.detail)</code>', '<code>el.onCheckout = fn</code>', 'From a <code>$scope</code> event'], answer: 1, why: 'Each output is dispatched as a <code>CustomEvent</code> named after the output (or its alias), with the value in <code>detail</code>.' },
      { q: 'Why can the element work on a page without zone.js?', options: ['<code>createApplication()</code> is zoneless by default in v21+, and setting an input notifies the change detection scheduler', 'Custom elements cannot use change detection', 'The browser runs change detection for custom elements', 'It cannot: zone.js is required'], answer: 0, why: 'Setting an input calls <code>setInput()</code>, marks the view and schedules a tick. Templates that read signals and inputs need nothing else.' }
    ]
  });
})();
