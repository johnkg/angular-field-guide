(function () {
  /* Three plans over the same 18 months. Bars grow up to the cursor. Months and percentages are illustrative. */
  const PLANS = {
    rewrite: [
      { k: 'old', label: 'old app', start: 0, end: 15, kind: 'css' },
      { k: 'new', label: 'new app', start: 0, end: 14, kind: 'js' },
      { k: 'fix', label: 'fixes ×2', start: 4, end: 14, kind: 'bad' },
      { k: 'cut', label: 'cutover', start: 14, end: 15, kind: 'render' }
    ],
    hybrid: [
      { k: 'prep', label: 'prep', start: 0, end: 3, kind: 'defer' },
      { k: 'ajs', label: 'AngularJS', start: 0, end: 16, kind: 'css' },
      { k: 'ng', label: 'Angular', start: 3, end: 18, kind: 'js' },
      { k: 'rm', label: 'remove 1.x', start: 16, end: 18, kind: 'render' }
    ],
    strangler: [
      { k: 'old', label: 'old pages', start: 0, end: 17, kind: 'css' },
      { k: 'route', label: 'URL routing', start: 1, end: 18, kind: 'net' },
      { k: 'el', label: 'Elements', start: 2, end: 13, kind: 'defer' },
      { k: 'ng', label: 'Angular app', start: 3, end: 18, kind: 'js' }
    ]
  };
  const CURSORS = [1, 4, 9, 14, 18];
  const DONE = { rewrite: [0, 0, 0, 0, 100], hybrid: [0, 5, 50, 85, 100], strangler: [0, 5, 40, 75, 100] };

  const lane = (id) => CURSORS.map((c, i) => ({
    total: 18, unit: 'mo', cursor: c,
    meters: [{ label: '% on Angular', value: DONE[id][i] + '%', tone: id === 'rewrite' && i < 4 ? 'bad' : '' }],
    bars: PLANS[id].filter((b) => b.start < c).map((b) => Object.assign({}, b, { end: Math.min(b.end, c) }))
  }));

  AFG.lesson({
    id: 'mig-strategy',
    lead: 'There are three ways off AngularJS: rewrite everything and switch over once, run both frameworks in one app (hybrid, with ngUpgrade), or replace the old app page by page from the outside (strangler, often with Angular Elements).',
    why: 'AngularJS support officially ended in January 2022, so every security finding stays open until you leave. The strategy decides whether users get anything during the migration, how long you maintain two codebases, and how much risk lands on a single release day.',

    visual: {
      captions: [
        'Month 1: same team, same 18 months, three plans.',
        'Month 4: the rewrite has shipped nothing. Hybrid has finished its prep and boots both frameworks. The strangler already serves its first Angular page.',
        'Month 9: the rewrite pays twice for every bug. Hybrid and strangler users already run roughly half the app on Angular.',
        'Month 14: the rewrite bets everything on one cutover. The other two only have the hardest screens left.',
        'Month 18: all three can finish, but only two of them delivered value along the way. (Months are illustrative.)'
      ],
      lanes: [
        { label: 'Rewrite', type: 'timeline', steps: lane('rewrite') },
        { label: 'Hybrid (ngUpgrade)', type: 'timeline', steps: lane('hybrid') },
        { label: 'Strangler (Elements)', type: 'timeline', steps: lane('strangler') }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- Strangler: an old AngularJS page hosts a new Angular widget.
     To AngularJS it is just an unknown tag with attributes. -->
<div ng-controller="OrderCtrl as vm">
  <h2>Order {{ vm.order.id }}</h2>

  <user-badge user-id="{{ vm.order.userId }}"></user-badge>
</div>

<script src="legacy-app.js"></script>
<script type="module" src="angular-widgets.js"></script>` },
      { label: 'Angular v22', lang: 'ts', src: `// angular-widgets: one Angular app that only registers custom elements
import { Component, input } from '@angular/core';
import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { provideHttpClient } from '@angular/common/http';

@Component({
  selector: 'app-user-badge',
  template: '<b>User {{ userId() }}</b>'
})
export class UserBadge {
  userId = input('');            // attribute user-id
}

createApplication({ providers: [provideHttpClient()] }).then((app) => {
  const el = createCustomElement(UserBadge, { injector: app.injector });
  customElements.define('user-badge', el);
});` }
    ],

    tips: [
      '<b>Rewrite</b> when the app is small (a handful of screens) or the product is being redesigned anyway. <b>Why:</b> setting up a bridge between two frameworks costs more than retyping a small app, but on a big app a rewrite means months with nothing shipped and every bug fixed twice.',
      '<b>Hybrid</b> (ngUpgrade) when one large single-page app has tangled screens, shared services and one router. <b>Why:</b> you migrate one component or service at a time and ship continuously, but the bundle carries both frameworks and both change detectors until the end.',
      '<b>Strangler</b> with Angular Elements when the old app is a set of pages, or the host is not even AngularJS (server-rendered pages). <b>Why:</b> a custom element is just a DOM tag that any page can host, with no bridge; build all elements from one Angular app so they share one copy of the framework.',
      'Whatever you pick, freeze new AngularJS features first. <b>Why:</b> every new 1.x line is one more line to migrate, on a framework that will never get another security fix.'
    ],

    gotcha: 'Hybrid and strangler plans stall at around 80%. The easy screens move, the hardest ones stay, and the app runs two frameworks for years. Put the removal of AngularJS on the plan with a date, and migrate a hard screen early so the team learns where the pain is.',

    quiz: [
      { q: 'A 6-screen internal tool is getting a new design anyway. Which strategy fits best?', options: ['Hybrid with UpgradeModule', 'Strangler with Angular Elements', 'Rewrite', 'Stay on AngularJS'], answer: 2, why: 'A small app with a redesign planned has little to reuse. A bridge between frameworks would cost more than rebuilding it.' },
      { q: 'What is the biggest cost of a big-bang rewrite of a large app?', options: ['Two frameworks in one bundle', 'Months with nothing shipped, and bugs fixed in both apps', 'Custom elements cannot use services', 'It needs zone.js'], answer: 1, why: 'The old app stays live and needs fixes while the new one is built, and users see no benefit until the single, risky cutover.' },
      { q: 'Legacy server-rendered pages need a new Angular widget dropped in. What is the natural tool?', options: ['Angular Elements (createCustomElement)', 'downgradeModule', '$compile', 'An iframe per widget'], answer: 0, why: 'A custom element is a normal DOM tag, so any page can host it, whether or not AngularJS is running there.' }
    ]
  });
})();
