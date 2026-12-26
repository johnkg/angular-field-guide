(function () {
  const N = (s) => ({
    p: Object.assign({ k: 'p', x: 100, y: 70, label: 'price', w: 110 }, s.p),
    q: Object.assign({ k: 'q', x: 100, y: 230, label: 'qty', w: 110 }, s.q),
    t: Object.assign({ k: 't', x: 315, y: 150, label: 'total = computed(…)', w: 180 }, s.t),
    v: Object.assign({ k: 'v', x: 515, y: 150, label: '{{ total() }}', lang: 'html', w: 130, shape: 'pill' }, s.v)
  });
  const step = (caption, s, e) => {
    const n = N(s);
    return { caption, h: 300, meters: [{ label: 'recomputes', value: s.rc }],
      nodes: [n.p, n.q, n.t, n.v],
      edges: [Object.assign({ from: 'p', to: 't' }, e.pt), Object.assign({ from: 'q', to: 't' }, e.qt), Object.assign({ from: 't', to: 'v', label: 'reads' }, e.tv)] };
  };

  AFG.lesson({
    id: 'ng-signals',
    lead: 'A <code>signal</code> is a value that knows who reads it. A <code>computed</code> is derived from other signals, and it recalculates only when one of them really changes.',
    why: 'In AngularJS, a function in a template ran on every digest, whether or not anything had changed. Signals tell Angular exactly what changed, so it does the minimum work. That is also what makes OnPush and zoneless apps work without extra effort.',

    visual: {
      steps: [
        step('<code>price</code> and <code>qty</code> are signals. <code>total</code> reads both, and the template reads <code>total()</code>.',
          { p: { val: 10 }, q: { val: 2 }, t: { val: 20 }, v: { val: 20 }, rc: 1 }, {}),
        step('<code>qty.set(3)</code>. Only things that depend on qty are marked stale. Nothing recalculates yet, because computed is <b>lazy</b>.',
          { p: { val: 10, s: 'dim' }, q: { val: 3, s: 'hot' }, t: { val: 20, s: 'bad' }, v: { val: 20 }, rc: 1 }, { pt: { s: 'dim' }, qt: { s: 'pulse' } }),
        step('The template renders and reads <code>total()</code>, so it recalculates once. <code>price</code> is read but did not change.',
          { p: { val: 10, s: 'dim' }, q: { val: 3 }, t: { val: 30, s: 'ok' }, v: { val: 30, s: 'ok' }, rc: 2 }, { pt: { s: 'dim' }, tv: { s: 'pulse' } }),
        step('<code>price.set(10)</code>: the same value. Signals compare with <code>Object.is</code>, so nobody is notified and nothing re-renders.',
          { p: { val: 10, s: 'hot' }, q: { val: 3, s: 'dim' }, t: { val: 30 }, v: { val: 30 }, rc: 2 }, { pt: { s: 'dim' }, qt: { s: 'dim' }, tv: { s: 'dim' } }),
        step('<code>items().push(x)</code> mutates the array in place. It is the same reference, so it is the same value as far as the signal can tell, and the screen does not update. Use <code>items.update(a => [...a, x])</code>.',
          { p: { label: 'items', val: '[3]', s: 'bad' }, q: { val: 3, s: 'dim' }, t: { label: 'count = computed(…)', val: 2 }, v: { label: '{{ count() }}', val: 2, s: 'bad' }, rc: 2 }, { pt: { s: 'bad' }, qt: { s: 'dim' }, tv: { s: 'dim' } })
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- vm.total() runs on EVERY digest, changed or not -->
<p>Total: {{ vm.total() }}</p>

<script>
  vm.total = function () {
    return vm.price * vm.qty;
  };
</script>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, computed, signal } from '@angular/core';

@Component({
  selector: 'app-cart-line',
  template: \`
    <p>Total: {{ total() }}</p>
    <button (click)="qty.update(q => q + 1)">+1</button>
  \`
})
export class CartLine {
  price = signal(10);
  qty = signal(2);
  total = computed(() => this.price() * this.qty()); // cached until price or qty changes
}` },
      { label: 'Arrays & objects', lang: 'ts', src: `items = signal<string[]>([]);

// ✗ same reference: nobody is notified
this.items().push('apple');

// ✓ new reference: dependents update
this.items.update(list => [...list, 'apple']);
this.user.update(u => ({ ...u, name: 'Ana' }));` }
    ],

    tips: [
      'Read a signal by <b>calling</b> it: <code>count()</code>. <b>Why:</b> the call is how Angular records that this template or computed depends on it.',
      'Use <code>set(v)</code> to replace a value and <code>update(fn)</code> to derive the new value from the old one. <b>Why:</b> these are the only ways a signal knows it changed.',
      'Use <code>computed</code> for anything derived, such as totals, filtered lists and flags. <b>Why:</b> it is cached and lazy, so it costs nothing until someone reads it, and it runs once per real change.',
      'Expose read-only state from services with <code>asReadonly()</code>. <b>Why:</b> components can read it but cannot <code>set</code> it, so every change goes through one place.'
    ],

    gotcha: 'Do not copy one signal into another with <code>effect</code> (<code>effect(() => this.total.set(...))</code>). Use <code>computed</code>, or <code>linkedSignal</code> when the value must also be writable. <b>Why:</b> effects run later, cause an extra change-detection pass, and are easy to turn into loops.',

    quiz: [
      { q: 'qty.set(3) is called, but nothing reads total() yet. How many times has total recalculated?', options: ['Once', 'Zero; computed is lazy until it is read', 'Twice', 'Once for every dependency'], answer: 1, why: 'A computed is only marked stale. It recalculates the next time something reads it.' },
      { q: 'A computed reads items(), which holds an array. Which line makes it recalculate?', options: ['items().push(x)', 'items().length++', 'items.update(a => [...a, x])', 'items.set(items())'], answer: 2, why: 'Signals compare by reference. Only a new array tells dependents that something changed; mutating in place or setting the same reference does not.' },
      { q: 'You need a value derived from two signals. What should you use?', options: ['computed()', 'effect() that calls set()', 'A getter called from the template', 'setInterval'], answer: 0, why: 'computed is cached, lazy and tracks its dependencies. An effect that copies values causes extra passes and can loop.' }
    ]
  });
})();
