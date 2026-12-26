(function () {
  /* One zoneless v22 app, two strategies. Each step is one event; rows show which components get checked. */
  const TREE = [
    ['app', 0, '<app-root>'],
    ['hdr', 1, '<app-header>'],
    ['list', 1, '<product-list [products]="products">'],
    ['c1', 2, '<product-card> #1'],
    ['c2', 2, '<product-card> #2'],
    ['badge', 1, '<cart-badge [count]="cartCount()">']
  ];
  const nodes = (s, def, badges, extra) => TREE.map(([k, d, label]) => ({ k, d, label, s: s[k] !== undefined ? s[k] : def, badge: (badges || {})[k] || '' }))
    .concat(extra || []);
  const M = (n, tone) => [{ label: 'components checked', value: n, tone }];
  const NEW = { k: 'c3', d: 2, label: '<product-card> #3', s: 'new', badge: 'created' };

  const eager = [
    { meters: M(0), nodes: nodes({}, '') },
    { meters: M(6), nodes: nodes({ c2: 'focus' }, 'check', { c2: '(click) add' }) },
    { meters: M(6), nodes: nodes({ badge: 'focus' }, 'check', { badge: 'count 2 → 3' }) },
    { meters: M(7), nodes: nodes({ app: 'focus' }, 'check', { app: 'products.push(p)' }, [{ k: 'c3', d: 2, label: '<product-card> #3', s: 'new', badge: 'works by accident' }]) },
    { meters: M(7), nodes: nodes({ app: 'focus' }, 'check', { app: 'products.update(…)' }, [{ k: 'c3', d: 2, label: '<product-card> #3', badge: '' }]) }
  ];
  const onpush = [
    { meters: M(0), nodes: nodes({}, 'onpush') },
    { meters: M(3, 'good'), nodes: nodes({ app: 'check', list: 'check', c2: 'focus' }, 'skip', { c2: '(click) add', list: 'ancestor', app: 'ancestor' }) },
    { meters: M(2, 'good'), nodes: nodes({ app: 'check', badge: 'focus' }, 'skip', { app: 'reads cartCount()', badge: 'new input' }) },
    { meters: M(1, 'bad'), nodes: nodes({ app: 'check', list: 'dirty' }, 'skip', { app: 'products.push(p)', list: 'same array: skipped' }) },
    { meters: M(3, 'good'), nodes: nodes({ app: 'check', list: 'check' }, 'skip', { app: 'products.update(…)', list: 'new array' }, [NEW]) }
  ];

  AFG.lesson({
    id: 'ng-onpush',
    lead: 'Change detection decides which components re-read their bindings. In v22, <b>OnPush is the default</b>: a component is checked only when something marks it. The old <code>Default</code> strategy is now called <code>Eager</code>, which checks the component every time a pass reaches it.',
    why: 'With Eager, one click re-reads the bindings of every component on the screen. On a page with hundreds of rows that is wasted work on every keystroke. OnPush skips any component whose inputs, events and signals did not change. The price is that code that mutates objects in place, or changes plain fields from timers, stops updating the screen.',

    visual: {
      captions: [
        'The same six components in a zoneless v22 app. Left: every component pinned to <code>Eager</code>. Right: the v22 default, OnPush.',
        'A click in card #2. Eager checks all six. OnPush marks the card and its ancestors, then skips the header, card #1 and the badge.',
        'A signal that <code>app-root</code> reads changes and passes a new <code>[count]</code> to the badge. OnPush checks the root and the one child whose input changed.',
        'A handler in the root does <code>products.push(p)</code> on a plain array. The list gets the <b>same reference</b>, so OnPush skips it and card #3 never appears. Eager re-reads everything and shows it, which hides the bug.',
        'Fix: make <code>products</code> a signal and give the list a new array, <code>products.update(a => [...a, p])</code>. The input changed, so the list is checked and card #3 is created.'
      ],
      lanes: [
        { label: 'Eager (was Default)', type: 'tree', steps: eager },
        { label: 'OnPush (v22 default)', type: 'tree', steps: onpush }
      ]
    },

    code: [
      { label: 'Angular v22', lang: 'ts', src: `import { Component, input, signal } from '@angular/core';
import { ProductCard } from './product-card';

// No changeDetection line: OnPush is the default in v22.
@Component({
  selector: 'product-list',
  imports: [ProductCard],
  template: \`
    @for (p of products(); track p.id) {
      <product-card [product]="p" />
    }
  \`
})
export class ProductList {
  products = input.required<Product[]>();
}

@Component({
  selector: 'app-root',
  imports: [ProductList],
  template: \`
    <button (click)="add(newProduct)">Add</button>
    <product-list [products]="products()" />
  \`
})
export class App {
  products = signal<Product[]>([]);
  newProduct: Product = { id: 3, name: 'Lamp' };

  add(p: Product) {
    // ✗ this.products().push(p): same array, OnPush children skip it
    this.products.update(list => [...list, p]); // ✓ new reference
  }
}` },
      { label: 'Opt out: Eager', lang: 'ts', src: `import { ChangeDetectionStrategy, Component } from '@angular/core';

// Old code that mutates objects or sets plain fields from callbacks
// can stay on the old behaviour while you fix it.
@Component({
  selector: 'legacy-grid',
  templateUrl: './legacy-grid.html',
  changeDetection: ChangeDetectionStrategy.Eager // was ChangeDetectionStrategy.Default (deprecated alias)
})
export class LegacyGrid {}` },
      { label: 'What marks OnPush', lang: 'ts', src: `// An OnPush component is checked when one of these happens:
// 1. an input gets a new value (compared with Object.is)
// 2. an event is handled in its template or a child (it and its ancestors are marked)
// 3. a signal its template reads changes
// 4. markForCheck() is called (the async pipe does this for you)

// Not on this list: mutating an object or array in place,
// or setting a plain field inside setTimeout / subscribe.` }
    ],

    commands: [
      { cmd: 'ng update @angular/core @angular/cli', why: 'The v22 migration adds <code>changeDetection: ChangeDetectionStrategy.Eager</code> to components that had no strategy, and swaps <code>Default</code> for <code>Eager</code>. <b>Why:</b> existing components keep behaving exactly as before, so the upgrade does not silently stop screens updating. Remove the line component by component once each one uses signals or immutable updates.' }
    ],

    tips: [
      'Treat inputs as immutable: replace arrays and objects instead of mutating them. <b>Why:</b> OnPush compares inputs by reference, so a mutated array looks unchanged and the child never re-renders.',
      'Put template state in signals. <b>Why:</b> a changed signal marks exactly the components that read it, so OnPush (and zoneless) refresh them without you calling anything.',
      'After the v22 migration, search for <code>ChangeDetectionStrategy.Eager</code> and remove it one component at a time. <b>Why:</b> an Eager component is re-checked every time a pass reaches it, so the speed gain only arrives as they go.',
      'A component with nothing but signal-driven templates needs no strategy line at all. <b>Why:</b> OnPush is the default, so writing <code>OnPush</code> explicitly in v22 is just noise.'
    ],

    gotcha: 'A test or a demo works, but the screen goes stale once you remove <code>Eager</code>. The usual cause is <code>this.items.push(x)</code> or <code>this.user.name = …</code> on an object that a child receives as an input. <b>Why:</b> Eager re-read every binding, so in-place mutation used to show up anyway. OnPush only notices a new reference.',

    quiz: [
      { q: 'In v22, a component has no <code>changeDetection</code> setting. What strategy does it use?', options: ['Eager', 'Default', 'OnPush', 'It depends on whether zone.js is loaded'], answer: 2, why: 'OnPush is the default from v22. The old Default strategy is renamed Eager and is only used when you write it.' },
      { q: 'A click handler in card #2 runs in an OnPush tree. Which components are checked?', options: ['Card #2 and its ancestors', 'Every component', 'Only card #2', 'Card #2 and all its siblings'], answer: 0, why: 'A handled event marks the component and its ancestors. Siblings and unrelated branches with unchanged inputs are skipped.' },
      { q: 'The parent calls <code>this.rows.push(r)</code> on an array passed to an OnPush child. What happens?', options: ['The child re-renders with the new row', 'An error is thrown', 'The new row is rendered twice', 'Nothing on screen: the input is the same reference, so the child is skipped'], answer: 3, why: 'OnPush compares inputs with Object.is. Pushing into the same array keeps the reference, so nothing marks the child. Pass a new array instead.' }
    ]
  });
})();
