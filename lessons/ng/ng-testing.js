(function () {
  /* Sample output from `ng test` (Vitest, watch mode) in a zoneless OnPush v22 app.
     Two specs fail for the two classic reasons, get fixed, then the DOM queries are replaced by a harness. */
  const F = ['src/app/cart/cart.ts', 'src/app/cart/cart.spec.ts', 'src/app/cart/cart-store.ts'];
  const M = (pass, total, tone) => [{ label: 'tests passing', value: pass + ' / ' + total, tone }];

  AFG.lesson({
    id: 'ng-testing',
    lead: 'In v22 <code>ng test</code> runs Vitest, and <code>TestBed</code> runs <b>zoneless</b> with OnPush by default, like the app. Tests that click and then read the DOM must <code>await fixture.whenStable()</code>, and component <b>harnesses</b> from <code>@angular/cdk/testing</code> do that waiting for you.',
    why: 'Tests written for zone.js and Eager change detection assumed the DOM updated straight after a click, and that <code>detectChanges()</code> refreshed everything. Under zoneless OnPush neither is true, so those tests fail or, worse, pass only because they force updates the real app never gets. Tests that run the way the app runs catch the real bug: a component that does not notify Angular when its data changes.',

    visual: {
      interval: 2600,
      steps: [
        { caption: 'Sample output. The first spec clicks "Add" and reads the total on the next line. Under zoneless the DOM update is <b>scheduled</b>, not done yet, so the text is still 0.',
          title: 'shop', meters: M(1, 2, 'bad'), files: F,
          add: [{ t: 'cmd', text: 'ng test' },
            { t: 'ok', text: 'Application bundle generation complete. [1.2 seconds]' },
            { t: 'err', text: ' ❯ src/app/cart/cart.spec.ts (2 tests | 1 failed)' },
            { t: 'err', text: '   × Cart > shows the new total after Add' },
            { t: 'err', text: " AssertionError: expected 'Total: 0' to contain 'Total: 1'" }] },
        { caption: 'Fix the test, not the app: <code>await fixture.whenStable()</code> after the click lets Angular finish rendering. Watch mode re-runs the file on save.',
          meters: M(2, 2, 'good'),
          add: [{ t: 'dim', text: '// cart.spec.ts: click(); await fixture.whenStable(); expect(...)' },
            { t: 'dim', text: ' RERUN  src/app/cart/cart.spec.ts' },
            { t: 'ok', text: ' ✓ src/app/cart/cart.spec.ts (2 tests) 41ms' }] },
        { caption: 'A new spec adds an item through <code>CartStore</code> and awaits <code>whenStable()</code>. The store keeps a plain array, so nothing tells Angular, nothing re-renders, and the total stays 0.',
          meters: M(2, 3, 'bad'),
          add: [{ t: 'err', text: '   × Cart > updates when the store changes' },
            { t: 'err', text: " AssertionError: expected 'Total: 0' to contain 'Total: 1'" },
            { t: 'warn', text: ' (forcing it with detectChanges() can throw NG0100 instead)' }] },
        { caption: 'This one is a real bug: in production the badge would stay at 0. Fix the app: the store holds a <code>signal</code> and updates it with <code>update()</code>. The test passes unchanged.',
          meters: M(3, 3, 'good'),
          add: [{ t: 'dim', text: '// cart-store.ts: items = signal<Item[]>([]); add(i) { this.items.update(a => [...a, i]); }' },
            { t: 'dim', text: ' RERUN  src/app/cart/cart-store.ts' },
            { t: 'ok', text: ' ✓ src/app/cart/cart.spec.ts (3 tests) 52ms' }] },
        { caption: 'Swap <code>querySelector</code> for a <code>CartHarness</code>. Harness actions wait for stability themselves, and a markup change means editing one harness, not every spec.',
          meters: M(3, 3, 'good'), files: F.concat(['+ src/app/cart/testing/cart-harness.ts']),
          add: [{ t: 'cmd', text: 'ng test --no-watch' },
            { t: 'ok', text: ' ✓ src/app/cart/cart.spec.ts (3 tests) 47ms' },
            { t: 'ok', text: ' Test Files  1 passed (1)' },
            { t: 'ok', text: '      Tests  3 passed (3)' }] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// ngMock: you drive the digest yourself, every time.
describe('cart', () => {
  beforeEach(module('shop'));

  it('shows the new total after Add', inject(($compile, $rootScope) => {
    const el = $compile('<cart></cart>')($rootScope.$new());
    $rootScope.$digest();
    el.find('button')[0].click();   // ng-click runs inside $apply
    expect(el.find('p').text()).toContain('Total: 1');
  }));
});` },
      { label: 'Angular v22', lang: 'ts', src: `import { TestBed } from '@angular/core/testing';
import { Cart } from './cart';
import { CartStore } from './cart-store';

describe('Cart', () => {
  it('shows the new total after Add', async () => {
    const fixture = TestBed.createComponent(Cart);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;

    el.querySelector<HTMLButtonElement>('button.add')!.click();
    await fixture.whenStable();             // ✓ wait for the scheduled render

    expect(el.querySelector('.total')!.textContent).toContain('Total: 1');
  });

  it('updates when the store changes', async () => {
    const fixture = TestBed.createComponent(Cart);
    await fixture.whenStable();

    TestBed.inject(CartStore).add({ id: 1, name: 'Lamp' });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('Total: 1');
  });
});` },
      { label: 'Component & store', lang: 'ts', src: `import { Component, Injectable, computed, inject, signal } from '@angular/core';

export interface Item { id: number; name: string }

@Injectable({ providedIn: 'root' })
export class CartStore {
  // ✗ items: Item[] = [];  push() changes nothing Angular can see
  readonly items = signal<Item[]>([]);
  add(item: Item) { this.items.update(list => [...list, item]); }
}

@Component({
  selector: 'app-cart',
  template: \`
    <button class="add" (click)="add()">Add</button>
    <p class="total">Total: {{ count() }}</p>
  \`
})
export class Cart {
  private store = inject(CartStore);
  count = computed(() => this.store.items().length);
  add() { this.store.add({ id: Date.now(), name: 'Lamp' }); }
}` },
      { label: 'Harness', lang: 'ts', src: `import { ComponentHarness } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { Cart } from '../cart';

export class CartHarness extends ComponentHarness {
  static hostSelector = 'app-cart';
  private addButton = this.locatorFor('button.add');
  private totalEl = this.locatorFor('.total');

  async add() { await (await this.addButton()).click(); }   // waits for stability
  async total() { return (await this.totalEl()).text(); }
}

// in a spec:
it('adds via the harness', async () => {
  const fixture = TestBed.createComponent(Cart);
  const cart = await TestbedHarnessEnvironment.harnessForFixture(fixture, CartHarness);
  await cart.add();
  expect(await cart.total()).toBe('Total: 1');
});` }
    ],

    commands: [
      { cmd: 'ng test', why: 'Runs Vitest in watch mode and re-runs only the specs affected by the file you saved. <b>Why:</b> feedback in about a second, so you see a broken test while the change is still in your head.' },
      { cmd: 'ng test --no-watch', why: 'One run, exit code 0 or 1. <b>Why:</b> CI needs the process to end and fail the build on a red test; watch mode would hang the job.' }
    ],

    tips: [
      'Prefer <code>await fixture.whenStable()</code> over <code>fixture.detectChanges()</code> in new tests. <b>Why:</b> it lets Angular render the way the app does, so a component that forgot to notify Angular fails the test instead of being rescued by a forced check.',
      'Set inputs with <code>fixture.componentRef.setInput(\'name\', value)</code>, or pass <code>bindings: [inputBinding(\'name\', sig)]</code> to <code>createComponent</code>. <b>Why:</b> signal inputs are read-only from outside, and these go through the same path as a parent template, so OnPush marks the component.',
      'Write one harness per reusable component, next to it. <b>Why:</b> when the markup changes you fix one harness instead of every spec that used <code>querySelector(\'.total\')</code>.',
      'Use Vitest fake timers (<code>vi.useFakeTimers()</code>, <code>await vi.runAllTimersAsync()</code>) for code with <code>setTimeout</code>. <b>Why:</b> <code>fakeAsync</code> and <code>tick</code> need zone.js, which a zoneless test setup does not load.'
    ],

    gotcha: 'After upgrading, old specs fail with NG0100 or stale text, and the quick "fix" is <code>provideZoneChangeDetection()</code> or <code>Eager</code> in the test. <b>Why:</b> that makes the test pass by giving it change detection the production app does not have, so the real OnPush bug ships. Fix the component (signals, new references), then the test passes as written.',

    quiz: [
      { q: 'A zoneless test clicks a button and on the next line expects the new text. It fails. What is missing?', options: ['await fixture.whenStable() after the click', 'provideZoneChangeDetection()', 'A second click', 'fakeAsync()'], answer: 0, why: 'Without zone.js the click schedules a render instead of running it synchronously. whenStable() waits until rendering has finished.' },
      { q: 'A test changes a plain array in a service, calls <code>detectChanges()</code>, and gets NG0100. What does this most likely mean?', options: ['The test runner is misconfigured', 'Vitest does not support OnPush', 'The component reads data that changes without notifying Angular, so it would also go stale in production', 'detectChanges() must be called twice'], answer: 2, why: 'TestBed checks that the component is OnPush-compatible. A value that changed with no signal, input or event behind it is exactly what fails to render in the real app.' },
      { q: 'What is the main benefit of a component harness over <code>querySelector</code>?', options: ['It runs tests in a real browser', 'It replaces TestBed', 'It makes tests faster than any other approach', 'Its actions wait for stability, and markup details live in one class'], answer: 3, why: 'Harness actions such as click() wait for Angular to settle, and the selectors live in the harness, so specs survive markup changes.' }
    ]
  });
})();
