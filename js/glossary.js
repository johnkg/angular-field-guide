/* Glossary: plain-language terms marked once per lesson in prose (never in code), with a hover/focus tooltip and a "Terms" list that screen readers get through aria-describedby. */
(function () {
  'use strict';
  const { h } = AFG;

  // [key, label, pattern (regex source, no capture groups), definition, flags (default 'i'), tracks (default all)]
  AFG.glossary = [
    ['digest', 'digest', 'digest(?: cycle| loop)?', 'AngularJS’s check loop: it re-runs every watcher until no value changes, then the page shows the new values.'],
    ['watcher', 'watcher', 'watchers?', 'An AngularJS function that re-reads one expression on every digest. More watchers make every digest slower.', 'i', ['ajs', 'mig']],
    ['scope', 'scope', '(?:isolate|child|parent|root) scopes?', 'An AngularJS object holding the data a template binds to. Child scopes inherit from their parent like JavaScript prototypes.'],
    ['directive', 'directive', 'directives?', 'Code that adds behaviour to an element. A component is a directive with its own template.'],
    ['transclusion', 'content projection', 'content projection|transclusion', 'Passing markup from a parent into a slot in a child’s template: ng-transclude in AngularJS, ng-content in Angular.'],
    ['zonejs', 'zone.js', 'zone\\.js', 'A library that patches browser async APIs (events, timers, promises) so Angular knows when to run change detection.'],
    ['cd', 'change detection', 'change detection', 'Angular’s pass that compares template bindings with current values and updates the DOM where they differ.'],
    ['onpush', 'OnPush', 'OnPush', 'A change-detection strategy: a component is checked only when an input changes, an event fires in it or a signal it reads changes. The default in v22.', ''],
    ['zoneless', 'zoneless', 'zoneless', 'Running Angular without zone.js: signals, events and markForCheck tell Angular when to re-render. The default for new apps since v21.'],
    ['signal', 'signal', '(?<!as a )signals?','A value wrapper that remembers who reads it, so Angular updates only what depends on it when it changes.'],
    ['standalone', 'standalone', 'standalone', 'A component, directive or pipe that lists its own imports instead of belonging to an NgModule. The default since v19.'],
    ['ngmodule', 'NgModule', 'NgModules?', 'Angular’s older way to group components and providers. Standalone components replace it in new code.', ''],
    ['injector', 'injector', 'injectors?', 'The object that creates services and hands them out. Angular has a tree of injectors; AngularJS has one per app.'],
    ['di', 'dependency injection', 'dependency injection', 'Asking for what a class needs instead of creating it, so the framework supplies it and tests can swap it.'],
    ['interceptor', 'interceptor', 'interceptors?', 'Code that sees every HTTP request and response in one place, for auth headers, logging or error handling.'],
    ['guard', 'guard', '(?:route |router |functional )guards?|guards?(?= (?:and|or) (?:resolvers|pipes|interceptors))', 'A router function that decides whether navigation may enter or leave a route.'],
    ['lazy', 'lazy loading', 'lazy[- ]load(?:ing|ed)?', 'Downloading a route or block only when it is needed, so the first download stays small.'],
    ['treeshake', 'tree-shaking', 'tree[- ]shak(?:ing|able|en)', 'The bundler dropping code that nothing imports, so unused features never reach the browser.'],
    ['ssr', 'SSR', 'SSR', 'Server-side rendering: the server builds each page’s HTML, so users and crawlers see content before the JavaScript loads.', ''],
    ['prerender', 'prerendering', 'prerender(?:ing|ed|s)?', 'Rendering pages to static HTML at build time, so the server only hands out files.'],
    ['hydration', 'hydration', 'hydration', 'The browser reusing the server-rendered HTML and attaching Angular to it, instead of rebuilding the page from scratch.'],
    ['replay', 'event replay', 'event replay', 'Recording clicks that happen before hydration finishes and replaying them once the code is ready.'],
    ['hmr', 'HMR', 'HMR', 'Hot module replacement: the dev server swaps changed code into the running page without a full reload.', ''],
    ['schematic', 'schematic', 'schematics?', 'A CLI code generator or migration script. ng generate, ng add and ng update run them.'],
    ['builder', 'builder', 'builders?', 'The CLI plugin behind a target such as ng build, ng serve or ng test, set in angular.json.'],
    ['vitest', 'Vitest', 'Vitest', 'A fast test runner built on Vite. The Angular CLI default since v21.', ''],
    ['karma', 'Karma', 'Karma', 'The browser-based test runner older Angular CLI projects used.', ''],
    ['observable', 'Observable', 'Observables?', 'An RxJS stream of values over time. Nothing runs until something subscribes.', ''],
    ['subject', 'Subject', 'Subjects?', 'An Observable you push values into by hand; every current subscriber receives them.', ''],
    ['operator', 'operator', 'operators?', 'An RxJS function such as map or switchMap that takes an Observable and returns a new one.', 'i', ['rx']],
    ['marble', 'marble diagram', 'marble(?: diagram| test)?s?', 'A drawing of a stream over time: each marble is a value, a bar is completion, an X is an error.'],
    ['debounce', 'debounce', 'debounc(?:e|ed|ing)', 'Waiting until input pauses for a set time, then using only the last value.'],
    ['hybrid', 'hybrid app', 'hybrid(?: apps?)?', 'An app running AngularJS and Angular side by side with ngUpgrade during a migration.'],
    ['xss', 'XSS', 'XSS', 'Cross-site scripting: an attacker’s script running in your page, usually through unescaped user input.', ''],
    ['csp', 'CSP', 'CSP', 'Content Security Policy: a response header that limits which scripts and styles may run, blocking many XSS attacks.', '']
  ];

  const SKIP = 'code,pre,a,button,b,mark,.gl';
  const rules = AFG.glossary.map(([k, label, src, def, flags, tracks]) => ({ k, label, def, tracks, re: new RegExp('(?<![\\w$.-])(?:' + src + ')(?![\\w-])', flags === undefined ? 'i' : flags) }));

  // marks the first use of each term inside roots (in document order); returns the "Terms" block or null
  AFG.gloss = function (roots, track) {
    const used = [];
    const seen = new Set();
    Array.from(roots).forEach((root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach((node) => {
        let cur = node;
        while (cur && cur.data) {
          let best = null;
          for (const r of rules) {
            if (seen.has(r.k) || (r.tracks && !r.tracks.includes(track))) continue;
            const m = r.re.exec(cur.data);
            if (m && (!best || m.index < best.m.index)) best = { r, m };
          }
          if (!best) break;
          const word = cur.splitText(best.m.index);
          cur = word.splitText(best.m[0].length);
          word.replaceWith(h('span', { class: 'gl', tabindex: '0', 'aria-describedby': 'gl-' + best.r.k }, word.data));
          seen.add(best.r.k); used.push(best.r);
        }
      });
    });
    if (!used.length) return null;
    return h('div', { class: 'block terms' }, h('h2', null, 'Terms'),
      h('dl', null, used.map((r) => [h('dt', null, r.label), h('dd', { id: 'gl-' + r.k }, r.def)])));
  };

  if (typeof document === 'undefined') return; // tools/check.js loads this file without a DOM

  /* one floating tooltip, clamped to the viewport so it never widens the page */
  let tip = null;
  function show(el) {
    const dd = document.getElementById(el.getAttribute('aria-describedby'));
    if (!dd) return;
    tip = tip || document.body.appendChild(h('div', { class: 'gl-tip', 'aria-hidden': 'true', hidden: true }));
    tip.textContent = dd.textContent;
    tip.hidden = false;
    const r = el.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    const left = Math.max(8, Math.min(r.left, vw - tip.offsetWidth - 8));
    const top = r.bottom + 6 + tip.offsetHeight > window.innerHeight ? r.top - tip.offsetHeight - 6 : r.bottom + 6;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function hide() { if (tip) tip.hidden = true; }
  const gl = (e) => e.target.closest && e.target.closest('.gl');
  document.addEventListener('mouseover', (e) => { const g = gl(e); if (g) show(g); });
  document.addEventListener('mouseout', (e) => { const g = gl(e); if (g && g !== document.activeElement) hide(); });
  document.addEventListener('focusin', (e) => { const g = gl(e); g ? show(g) : hide(); });
  document.addEventListener('focusout', (e) => { if (gl(e)) hide(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, { passive: true });
  window.addEventListener('hashchange', hide);
})();
