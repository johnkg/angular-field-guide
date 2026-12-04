(function () {
  const M = (scopes, watchers, tone) => [{ label: 'scopes', value: scopes }, { label: 'watchers', value: watchers, tone }];
  const body = { k: 'b', d: 0, label: '<body>' };
  const hdr = (s, note) => ({ k: 'hd', d: 1, label: '<header>{{ year }}</header>', s, note });
  const main = (s, badge) => ({ k: 'm', d: 1, label: '<main ng-app="shop" ng-strict-di>', s, badge });
  const ctrl = (s, badge) => ({ k: 'c', d: 2, label: '<div ng-controller="CartCtrl as cart">', s, badge });
  const para = (s, note) => ({ k: 'p', d: 3, label: '<p>{{ cart.count }} items</p>', s, note });
  const mod = (k, d, label, s, badge, note) => ({ k, d, label, lang: 'ts', s, badge, note });

  AFG.lesson({
    id: 'ajs-bootstrap',
    lead: '<code>ng-app</code> marks where the AngularJS app lives. When the page is ready, AngularJS loads that element\'s module and everything it depends on, builds one injector, then compiles only the DOM inside <code>ng-app</code>.',
    why: 'If a module is missing from the dependency list, its services and directives do not exist, and the app either throws at startup or silently leaves tags uncompiled. Anything outside the <code>ng-app</code> element is never compiled, so its <code>{{ }}</code> braces show up as raw text.',

    visual: {
      captions: [
        'The scripts have run. <code>angular.module(\'shop\', [...])</code> only <b>registered</b> the modules; nothing is compiled yet, so the page shows raw <code>{{ cart.count }}</code>.',
        '<code>DOMContentLoaded</code>: AngularJS finds <code>ng-app="shop"</code> and loads the dependencies first. Their config blocks run before the config blocks of <code>shop</code>.',
        'One <b>injector</b> is created for the whole app, then the run blocks execute. <code>$rootScope</code> is attached to the ng-app element.',
        '<code>$compile</code> walks the DOM from the ng-app element down and collects directives. The &lt;header&gt; sits outside ng-app, so it is skipped.',
        'Linking gives the controller its own child scope and registers a watcher for <code>{{ cart.count }}</code>. The first digest fills it in; the header still shows <code>{{ year }}</code>.'
      ],
      lanes: [
        { label: 'DOM', type: 'tree', steps: [
          { meters: M(0, 0), nodes: [body, hdr('', 'raw text'), main(), ctrl(), para('', 'shows "{{ cart.count }} items"')] },
          { nodes: [body, hdr('', 'raw text'), main('focus', 'ng-app found'), ctrl(), para('', 'shows "{{ cart.count }} items"')] },
          { meters: M(1, 0), nodes: [body, hdr('', 'raw text'), main('focus', '$rootScope'), ctrl(), para('', 'shows "{{ cart.count }} items"')] },
          { nodes: [body, hdr('dim', 'outside ng-app: never compiled'), main('check', '$rootScope'), ctrl('check', 'ngController'), para('check', 'interpolation found')] },
          { meters: M(2, 1), nodes: [body, hdr('dim', 'outside ng-app: never compiled'), main('', '$rootScope'), ctrl('new', 'child scope'), para('new', 'shows "2 items"')] }
        ] },
        { label: 'Modules', type: 'tree', steps: [
          { nodes: [
            mod('s', 0, "'shop'", 'dim', 'registered', "requires ['shop.cart', 'ngRoute']"),
            mod('sc', 1, "'shop.cart'", 'dim', 'registered'),
            mod('nr', 1, "'ngRoute'", 'dim', 'registered')] },
          { nodes: [
            mod('s', 0, "'shop'", 'check', 'config 3rd', 'its own config runs last'),
            mod('sc', 1, "'shop.cart'", 'check', 'config 1st'),
            mod('nr', 1, "'ngRoute'", 'check', 'config 2nd')] },
          { nodes: [
            mod('inj', 0, '$injector', 'new', 'one per app', 'services are created lazily, on first injection'),
            mod('s', 1, "'shop'", 'focus', 'run'),
            mod('sc', 2, "'shop.cart'", '', 'run'),
            mod('nr', 2, "'ngRoute'", '', 'run')] },
          {},
          {}
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- ng-app marks the root to compile;
     ng-strict-di catches missing $inject annotations -->
<main ng-app="shop" ng-strict-di ng-cloak>
  <div ng-controller="CartCtrl as cart">
    <p>{{ cart.count }} items</p>
  </div>
</main>

<script>
  // setter (name + array): creates the module,
  // and overwrites any module with the same name
  angular.module('shop.cart', []);
  angular.module('shop', ['shop.cart', 'ngRoute'])
    .config(['$locationProvider', function ($locationProvider) {
      $locationProvider.hashPrefix('!');
    }])
    .run(['$rootScope', function ($rootScope) {
      $rootScope.year = new Date().getFullYear();
    }]);

  // getter: name only, in every other file
  angular.module('shop.cart')
    .controller('CartCtrl', [function () { this.count = 2; }]);
</script>` },
      { label: 'Manual bootstrap', lang: 'ts', src: `// no ng-app in the HTML: you decide when and where it starts
angular.element(document).ready(function () {
  var root = document.getElementById('shop-root');
  angular.bootstrap(root, ['shop'], { strictDi: true });
});` },
      { label: 'Angular v22', lang: 'ts', src: `// main.ts: there is no ng-app; you bootstrap a root component
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));

// app.config.ts: providers replace module deps and config blocks
export const appConfig: ApplicationConfig = {
  providers: [provideRouter(routes), provideHttpClient()]
};` }
    ],

    tips: [
      'Create a module once with <code>angular.module(\'shop\', [])</code> and fetch it everywhere else with <code>angular.module(\'shop\')</code>. <b>Why:</b> the array form is a setter. Calling it again in a second file creates a new, empty module with the same name and throws away everything registered before it.',
      'Put <code>ng-strict-di</code> next to <code>ng-app</code>. <b>Why:</b> the injector then refuses functions without <code>$inject</code> or array annotations, so code that would break after minification fails in development instead of in production.',
      'Add <code>ng-cloak</code> (and load <code>angular.js</code> in the &lt;head&gt;) so users do not see raw <code>{{ }}</code> before compilation. <b>Why:</b> the browser paints the HTML before AngularJS has compiled it; ng-cloak hides those elements until it has.',
      'Only one app per page is auto-bootstrapped, and apps cannot be nested. Use <code>angular.bootstrap()</code> for a second app or for a delayed start. <b>Why:</b> AngularJS only looks for the first <code>ng-app</code>; any later one is ignored without an error.'
    ],

    gotcha: 'Forgetting to list a module as a dependency (<code>angular.module(\'shop\', [\'shop.cart\'])</code> without <code>\'ngRoute\'</code>). The script file is loaded, but its directives and services are never registered with the injector, so you get an <code>$injector:unpr</code> "unknown provider" error, or a tag such as <code>&lt;ng-view&gt;</code> that simply does nothing.',

    quiz: [
      { q: 'File A calls angular.module(\'shop\', []) and registers CartCtrl. File B, loaded later, also calls angular.module(\'shop\', []). What happens?', options: ['Both files add to the same module', 'File B throws "module already exists"', 'File B replaces the module, so CartCtrl is no longer registered', 'AngularJS merges the two dependency lists'], answer: 2, why: 'Passing the array creates the module and overwrites any existing module with that name. Every other file should use the getter angular.module(\'shop\').' },
      { q: 'shop requires [\'shop.cart\', \'ngRoute\']. Whose config blocks run first?', options: ['shop.cart and ngRoute, then shop', 'shop, then its dependencies', 'All run blocks, then all config blocks', 'Whichever script tag loaded last'], answer: 0, why: 'Dependencies are loaded before the module that requires them, so their config blocks run first. Run blocks only start after the injector has been created.' },
      { q: 'ng-app is on &lt;main&gt;. A &lt;header&gt; above it contains {{ year }}. What does the user see in the header?', options: ['The current year', 'An empty header', 'An $injector error', 'The literal text {{ year }}'], answer: 3, why: 'AngularJS only compiles the ng-app element and its descendants. Elements outside it are plain HTML, so the braces are never replaced.' }
    ]
  });
})();
