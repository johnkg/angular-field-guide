(function () {
  /* Two injectors side by side: AngularJS on the left (string names), Angular on the right (class/token keys).
     Each step lights the path one request takes across the bridge. */
  const H = 340;
  const base = {
    aInj: { k: 'aInj', x: 130, y: 45, w: 210, label: 'AngularJS $injector', val: 'keys: strings' },
    nInj: { k: 'nInj', x: 470, y: 45, w: 210, label: 'Angular root injector', val: 'keys: classes' },
    usr: { k: 'usr', x: 130, y: 165, w: 210, label: "'userService'", shape: 'pill' },
    cart: { k: 'cart', x: 470, y: 165, w: 210, label: 'CartService', shape: 'pill' },
    ctrl: { k: 'ctrl', x: 130, y: 290, w: 230, label: "controller($inject: ['cartService'])" },
    cmp: { k: 'cmp', x: 470, y: 290, w: 210, label: 'inject(USER_SERVICE)' }
  };
  const nodes = (o) => Object.keys(base).map((k) => Object.assign({}, base[k], (o || {})[k]));
  const own = [{ from: 'aInj', to: 'usr', s: 'dim' }, { from: 'nInj', to: 'cart', s: 'dim' }];

  AFG.lesson({
    id: 'mig-services',
    lead: 'A hybrid app has two injectors. An AngularJS service reaches Angular through a factory provider that asks <code>$injector</code> for it. An Angular service reaches AngularJS through <code>downgradeInjectable()</code>. Either way there is one instance, shared by both sides.',
    why: 'Shared services are what keep a half-migrated app consistent: the cart, the logged-in user and the cache must be the same object on both sides. Bridge them wrongly and you get two carts that disagree, an <code>Unknown provider</code> error after minification, or a crash at startup because one injector was asked before it existed.',

    visual: {
      type: 'flow',
      steps: [
        { caption: 'Two injectors that know nothing about each other. AngularJS looks services up by string name; Angular by class or <code>InjectionToken</code>.', h: H,
          meters: [{ label: 'CartService instances', value: 1 }, { label: 'bridges', value: 0 }],
          nodes: nodes({ ctrl: { s: 'dim' }, cmp: { s: 'dim' } }), edges: own },
        { caption: 'Upgrade: an Angular component injects <code>USER_SERVICE</code>. Its factory provider asks <code>$injector</code> (provided by <code>UpgradeModule</code>) for <code>\'userService\'</code> and returns the existing AngularJS instance.',
          meters: [{ label: 'CartService instances', value: 1 }, { label: 'bridges', value: 1 }],
          nodes: nodes({ cmp: { s: 'hot' }, usr: { s: 'ok', val: 'same instance' }, ctrl: { s: 'dim' } }),
          edges: own.concat([{ from: 'cmp', to: 'nInj', s: 'pulse' }, { from: 'nInj', to: 'aInj', label: "deps: ['$injector']", s: 'pulse' }, { from: 'aInj', to: 'usr', s: 'pulse' }]) },
        { caption: 'Downgrade: <code>.factory(\'cartService\', downgradeInjectable(CartService))</code> gives AngularJS a name for the Angular singleton. The controller and Angular components now share one cart.',
          meters: [{ label: 'CartService instances', value: 1, tone: 'good' }, { label: 'bridges', value: 2 }],
          nodes: nodes({ ctrl: { s: 'hot' }, cart: { s: 'ok', val: 'same instance' }, cmp: { s: 'dim' } }),
          edges: own.concat([{ from: 'ctrl', to: 'aInj', s: 'pulse' }, { from: 'aInj', to: 'nInj', label: 'downgradeInjectable', s: 'pulse' }, { from: 'nInj', to: 'cart', s: 'pulse' }]) },
        { caption: 'Minified without annotations, the controller asks for <code>a</code>, not <code>cartService</code>: <code>Unknown provider: aProvider &lt;- a</code>. The Angular side is safe, because class tokens are references, not names.',
          meters: [{ label: 'CartService instances', value: 1 }, { label: 'bridges', value: 2 }],
          nodes: nodes({ ctrl: { s: 'bad', label: 'controller(a)', val: 'Unknown provider: aProvider' }, cmp: { s: 'dim' } }),
          edges: own.concat([{ from: 'ctrl', to: 'aInj', label: "'a'?", s: 'bad' }]) },
        { caption: 'Timing: something on the Angular side (an app initializer, an eager service) injects <code>USER_SERVICE</code> before <code>ngDoBootstrap()</code> has booted AngularJS. There is no <code>$injector</code> yet, so it throws.',
          meters: [{ label: 'CartService instances', value: 1 }, { label: 'bridges', value: 2 }],
          nodes: nodes({ cmp: { s: 'hot', label: 'APP_INITIALIZER → inject(USER_SERVICE)', w: 250 }, aInj: { s: 'bad', val: 'not created yet' }, usr: { s: 'dim' }, ctrl: { s: 'dim' } }),
          edges: own.concat([{ from: 'cmp', to: 'nInj', s: 'pulse' }, { from: 'nInj', to: 'aInj', label: 'too early', s: 'bad' }]) },
        { caption: 'Both bridges working: one user service and one cart, reachable from either framework. As each service is rewritten in Angular, flip its bridge direction and delete the AngularJS version.',
          meters: [{ label: 'CartService instances', value: 1, tone: 'good' }, { label: 'bridges', value: 2, tone: 'good' }],
          nodes: nodes({ usr: { s: 'ok' }, cart: { s: 'ok' }, ctrl: { s: 'ok' }, cmp: { s: 'ok' } }),
          edges: [{ from: 'aInj', to: 'usr' }, { from: 'nInj', to: 'cart' }, { from: 'ctrl', to: 'aInj', s: 'flow' }, { from: 'aInj', to: 'nInj', s: 'flow', back: true }, { from: 'cmp', to: 'nInj', s: 'flow' }] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `import angular from 'angular';
import { downgradeInjectable } from '@angular/upgrade/static';
import { CartService } from './cart.service';      // the Angular service

// The AngularJS service Angular wants to use
export class UserService {
  static $inject = ['$http'];
  constructor(private $http: angular.IHttpService) {}
  current() { return this.$http.get<User>('/api/me'); }
}
angular.module('app').service('userService', UserService);

// An AngularJS controller using the downgraded Angular CartService
class CartBadgeController {
  static $inject = ['cartService'];          // explicit: survives minification
  constructor(private cartService: CartService) {}
  get count() { return this.cartService.count(); }
}

// Downgrade: give the Angular singleton an AngularJS name
angular.module('app')
  .factory('cartService', downgradeInjectable(CartService));` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, Injectable, InjectionToken, NgModule, inject, signal } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { UpgradeModule } from '@angular/upgrade/static';

// Upgrade: a token for the AngularJS service, and a provider that fetches it
export const USER_SERVICE = new InjectionToken<UserService>('userService');

export function userServiceFactory(i: any) {
  return i.get('userService');               // the AngularJS instance
}

@NgModule({
  imports: [BrowserModule, UpgradeModule],
  providers: [{ provide: USER_SERVICE, useFactory: userServiceFactory, deps: ['$injector'] }]
})
export class AppModule { /* ngDoBootstrap() boots AngularJS */ }

// Downgrade source: a normal root singleton
@Injectable({ providedIn: 'root' })
export class CartService {
  readonly count = signal(0);
  add() { this.count.update((n) => n + 1); }
}

@Component({ selector: 'app-header', template: 'Hi {{ name() }}' })
export class AppHeader {
  private users = inject(USER_SERVICE);
  name = signal('');
  constructor() {
    this.users.current().then((r) => this.name.set(r.data.name));
  }
}` }
    ],

    tips: [
      'Use an <code>InjectionToken</code> (or the service class when it is already TypeScript) as the Angular key for an upgraded service. <b>Why:</b> a string token like <code>\'userService\'</code> has no type, so every consumer gets <code>any</code> and typos only fail at runtime.',
      'Only root-level Angular services can be downgraded. <b>Why:</b> AngularJS has one global injector, so it can only see services from Angular\'s root injector; a service provided on a component never reaches it.',
      'With <code>downgradeModule</code>, AngularJS code may only use a downgraded service where a downgraded component has already booted Angular. <b>Why:</b> Angular starts lazily, so a run block or an AngularJS-only page that asks too early gets "Trying to get the Angular injector before bootstrapping".',
      'Promises from an upgraded AngularJS service are <code>$q</code> promises. <b>Why:</b> their callbacks run inside a digest, so convert them (<code>from(promise)</code> for an Observable, <code>Promise.resolve(promise)</code> for a native promise, or rewrite the service with <code>HttpClient</code>) before the AngularJS side goes away.',
      'Keep shared state in signals inside the Angular service. <b>Why:</b> OnPush Angular views (the v22 default) refresh when the signal changes, no matter which framework called <code>add()</code>.'
    ],

    gotcha: 'Registering the same service on both sides, for example keeping the AngularJS <code>cartService</code> and adding an Angular <code>CartService</code> "for now", gives two carts. Items added on an Angular page vanish on an AngularJS page. A service lives in exactly one framework at a time and is bridged to the other.',

    quiz: [
      { q: 'How does an Angular component get the AngularJS <code>userService</code>?', options: ['<code>inject(\'userService\')</code> works automatically', 'With <code>downgradeInjectable</code>', 'A factory provider with <code>deps: [\'$injector\']</code> that returns <code>i.get(\'userService\')</code>', 'Copy the service class into Angular'], answer: 2, why: '<code>UpgradeModule</code> makes the AngularJS <code>$injector</code> available to Angular under the token <code>\'$injector\'</code>. Your factory asks it for the existing instance.' },
      { q: 'What does <code>downgradeInjectable(CartService)</code> give you?', options: ['A factory that returns the Angular root singleton to AngularJS', 'A second CartService instance for AngularJS', 'An Angular wrapper around an AngularJS service', 'A lazy-loaded Angular module'], answer: 0, why: 'Registered with <code>.factory(\'cartService\', …)</code>, it looks the service up in Angular\'s root injector, so both sides share one instance.' },
      { q: 'An Angular app initializer injects an upgraded AngularJS service and the app crashes at startup. Why?', options: ['Upgraded services cannot be used in Angular', 'AngularJS boots inside <code>ngDoBootstrap()</code>, after initializers, so its <code>$injector</code> does not exist yet', 'Initializers run outside the zone', 'The service needs <code>providedIn: \'root\'</code>'], answer: 1, why: 'With <code>UpgradeModule</code> Angular boots first. Anything that asks for an AngularJS service before <code>upgrade.bootstrap()</code> runs finds no injector.' }
    ]
  });
})();
