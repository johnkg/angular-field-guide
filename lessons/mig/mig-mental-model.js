(function () {
  /* Same component tree in three eras. Each step is one event; rows show who gets checked. */
  const TREE = [
    ['app', 0, '<app-root>'],
    ['hdr', 1, '<app-header>'],
    ['list', 1, '<user-list>'],
    ['r1', 2, '<user-row> #1'],
    ['r2', 2, '<user-row> #2'],
    ['ftr', 1, '<app-footer>']
  ];
  // watcher counts per scope are illustrative: 16 in total. Pass 2 stops at the last watcher that was dirty,
  // so a digest runs 16 plus the watchers up to that one: header 5, row #2 15, footer 16

  /* s: { key: state }, default for unlisted rows; badges: { key: text } */
  const nodes = (s, def, badges) => TREE.map(([k, d, label]) => ({ k, d, label, s: s[k] !== undefined ? s[k] : def, badge: (badges || {})[k] || '' }));
  const ALL = {};

  const ajs = [
    { meters: [{ label: 'watcher runs', value: 0 }], nodes: nodes(ALL, '', { app: '3 watchers', hdr: '2 watchers', list: '2 watchers', r1: '4 watchers', r2: '4 watchers', ftr: '1 watcher' }) },
    { meters: [{ label: 'watcher runs', value: 31 }], nodes: nodes({ r2: 'focus' }, 'check', { r2: 'click', app: '$digest ×2' }) },
    { meters: [{ label: 'watcher runs', value: 21 }], nodes: nodes({ hdr: 'focus' }, 'check', { hdr: '$http done', app: '$digest ×2' }) },
    { meters: [{ label: 'watcher runs', value: 0, tone: 'bad' }], nodes: nodes({ ftr: 'dirty' }, '', { ftr: 'stale' }) },
    { meters: [{ label: 'watcher runs', value: 32 }], nodes: nodes({ ftr: 'focus' }, 'check', { ftr: '$timeout', app: '$digest ×2' }) }
  ];
  const zone = [
    { meters: [{ label: 'components checked', value: 0 }], nodes: nodes(ALL, '') },
    { meters: [{ label: 'components checked', value: 6 }], nodes: nodes({ r2: 'focus' }, 'check', { r2: 'click' }) },
    { meters: [{ label: 'components checked', value: 6 }], nodes: nodes({ hdr: 'focus' }, 'check', { hdr: 'XHR done' }) },
    { meters: [{ label: 'components checked', value: 6 }], nodes: nodes({ ftr: 'focus' }, 'check', { ftr: 'setTimeout' }) },
    { meters: [{ label: 'components checked', value: 6 }], nodes: nodes({ ftr: 'focus' }, 'check', { ftr: 'no change needed' }) }
  ];
  const sig = [
    { meters: [{ label: 'components checked', value: 0 }], nodes: nodes(ALL, 'onpush') },
    { meters: [{ label: 'components checked', value: 3 }], nodes: nodes({ app: 'check', list: 'check', r2: 'focus' }, 'skip', { r2: 'click', list: 'ancestor', app: 'ancestor' }) },
    { meters: [{ label: 'components checked', value: 1 }], nodes: nodes({ hdr: 'focus' }, 'skip', { hdr: 'signal read here' }) },
    { meters: [{ label: 'components checked', value: 0, tone: 'bad' }], nodes: nodes({ ftr: 'dirty' }, 'skip', { ftr: 'stale' }) },
    { meters: [{ label: 'components checked', value: 1 }], nodes: nodes({ ftr: 'focus' }, 'skip', { ftr: 'count.update()' }) }
  ];

  AFG.lesson({
    id: 'mig-mental-model',
    lead: 'AngularJS re-checks every watcher after anything happens. Angular with zone.js re-checks every component. Zoneless Angular with signals checks only the components whose data changed.',
    why: 'This is why migrated code sometimes stops updating. Each generation learns about changes in a different way: AngularJS needs the digest, zone.js patches the browser so it notices everything, and zoneless Angular (the default for new apps since v21) only reacts to signals, template events and <code>markForCheck()</code>. Code that relied on the old trigger shows stale data under the new one.',

    visual: {
      captions: [
        'The same six-component screen in three eras. In v22, new components are OnPush by default.',
        'A click in row #2. AngularJS checks every watcher, then runs a second pass, up to the last one that had changed. zone.js checks all six components. Zoneless + OnPush checks the row and its ancestors only.',
        'An HTTP response updates the unread count in the header. AngularJS checks every watcher again, and zone.js every component. With signals, only the component that reads the changed signal refreshes.',
        'A plain <code>setTimeout</code> changes a plain field in the footer. zone.js patched the timer, so it works. AngularJS never starts a digest and zoneless Angular never hears about it: both screens go stale.',
        'The fixes: <code>$timeout</code> runs a digest in AngularJS, and a signal (<code>count.update(…)</code>) tells zoneless Angular exactly which component to refresh.'
      ],
      lanes: [
        { label: 'AngularJS digest', type: 'tree', steps: ajs },
        { label: 'zone.js + Eager (was Default)', type: 'tree', steps: zone },
        { label: 'Zoneless + signals (v22)', type: 'tree', steps: sig }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `angular.module('app').component('appFooter', {
  template: '<p>Saved {{ $ctrl.count }} times</p>',
  controller: function ($timeout) {
    this.count = 0;

    // ✗ outside the digest: the view never updates
    setTimeout(() => { this.count++; }, 1000);

    // ✓ $timeout wraps the callback in $apply, which runs a digest
    $timeout(() => { this.count++; }, 1000);
  }
});` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-footer',
  template: '<p>Saved {{ count() }} times</p>'
  // OnPush is the default in v22; no changeDetection line needed
})
export class AppFooter {
  count = signal(0);
  plain = 0;

  constructor() {
    // ✗ zoneless: a plain field change schedules nothing
    setTimeout(() => { this.plain++; }, 1000);

    // ✓ the signal notifies Angular, and only this view refreshes
    setTimeout(() => this.count.update(c => c + 1), 1000);
  }
}` },
      { label: 'app.config.ts', lang: 'ts', src: `import { ApplicationConfig } from '@angular/core';
import { provideZoneChangeDetection } from '@angular/core';

// New v21+ apps: zoneless by default, nothing to add.

// An older app that still runs on zone.js keeps this provider
// and 'zone.js' in the polyfills until it is ready to switch:
export const appConfig: ApplicationConfig = {
  providers: [provideZoneChangeDetection({ eventCoalescing: true })]
};` }
    ],

    tips: [
      'In AngularJS, wrap outside callbacks (third-party widgets, <code>addEventListener</code>, plain timers) in <code>$scope.$apply()</code>, or use <code>$timeout</code> / <code>$interval</code>. <b>Why:</b> the digest only runs when AngularJS knows something happened; otherwise the screen waits for the next unrelated click.',
      'zone.js made Angular feel like magic by patching <code>setTimeout</code>, promises and XHR. <b>Why:</b> any async callback triggers a check of the whole tree, which hid missing notifications but cost time on every event.',
      'Going zoneless, put template state in signals (or use the <code>async</code> pipe, which calls <code>markForCheck()</code>). <b>Why:</b> those are the notifications Angular listens for; a plain field changed in a timer or a subscribe callback is invisible.',
      'With OnPush, a template event marks the component <i>and its ancestors</i> for checking, while siblings are skipped. <b>Why:</b> a click in one row should not re-check the header and footer, which is where the speed comes from.'
    ],

    gotcha: 'Porting <code>$timeout</code> to a plain <code>setTimeout</code> that assigns a field works only while the app has zone.js <b>and</b> the component is <code>Eager</code>. With OnPush (the v22 default) or without zone.js, the screen silently stays old. Update a signal instead, and the code works everywhere.',

    quiz: [
      { q: 'A third-party callback sets $scope.count in AngularJS and nothing updates. Why?', options: ['count needs a dot', 'Watchers were destroyed', 'No digest ran, because AngularJS did not know the callback happened', 'AngularJS only supports $http callbacks'], answer: 2, why: 'Only code inside $apply (ng-click, $http, $timeout…) triggers a digest. Wrap the callback in $scope.$apply() or use the AngularJS wrapper service.' },
      { q: 'Which of these does NOT tell zoneless Angular to refresh a view?', options: ['Setting a signal the template reads', 'A (click) handler in the template', 'Calling markForCheck()', 'Assigning a plain field inside setTimeout'], answer: 3, why: 'Without zone.js nobody watches timers. Signals, template listeners and markForCheck() are the notifications Angular uses.' },
      { q: 'A signal read only by the header changes. In a zoneless OnPush app, which components are checked?', options: ['The header', 'Every component', 'The root only', 'The header and all its siblings'], answer: 0, why: 'Signals know exactly which views read them, so Angular refreshes that view and skips the rest of the tree.' }
    ]
  });
})();
