(function () {
  /* Simplified injector chain (platform injector left out): element injectors first, then environment, then NullInjector. */
  const X = 215, W = 220;
  const chain = (o) => [
    Object.assign({ k: 'nul', x: X, y: 45, w: W, label: 'NullInjector' }, o.nul),
    Object.assign({ k: 'root', x: X, y: 120, w: W, h: 48, label: 'root injector' }, o.root),
    Object.assign({ k: 'cart', x: X, y: 195, w: W, h: 48, label: '<app-cart> providers', lang: 'html' }, o.cart),
    Object.assign({ k: 'line', x: X, y: 270, w: W, label: '<app-cart-line>', lang: 'html' }, o.line),
    Object.assign({ k: 'req', x: 470, y: 270, w: 170, h: 48, label: 'inject(Logger)', shape: 'pill' }, o.req)
  ];
  const links = (o) => [
    Object.assign({ from: 'req', to: 'line' }, o.req),
    Object.assign({ from: 'line', to: 'cart' }, o.lc),
    Object.assign({ from: 'cart', to: 'root' }, o.cr),
    Object.assign({ from: 'root', to: 'nul' }, o.rn)
  ];
  const D = { s: 'dim' };
  const M = (asked, tone) => [{ label: 'injectors asked', value: asked, tone }];

  AFG.lesson({
    id: 'ng-inject',
    lead: '<code>inject(Token)</code> asks Angular for a dependency. The search starts at the component that asks and climbs toward the root, and the first injector that has a provider for the token answers.',
    why: 'Where you register a service decides how many copies exist and how long they live. Register it in <code>root</code> and the whole app shares one. Put it in a component\'s <code>providers</code> and every instance of that component gets its own, which is destroyed with it. Get this wrong and two screens share state they should not, or one screen loses state it should keep.',

    visual: {
      steps: [
        { caption: '<code>&lt;app-cart-line&gt;</code> calls <code>inject(Logger)</code>. Angular first checks the element injector of the component itself: no Logger there.',
          h: 320, meters: M(1),
          nodes: chain({ req: { s: 'hot' }, line: { s: 'bad', val: 'no' }, cart: D, root: D, nul: D }),
          edges: links({ req: { s: 'pulse' }, lc: D, cr: D, rn: D }) },
        { caption: 'It climbs to the parent <code>&lt;app-cart&gt;</code>. That component provides <code>CartStore</code>, but not Logger, so the search goes on.',
          meters: M(2),
          nodes: chain({ req: { s: 'hot' }, line: D, cart: { s: 'bad', val: 'CartStore only' }, root: D, nul: D }),
          edges: links({ req: D, lc: { s: 'pulse' }, cr: D, rn: D }) },
        { caption: 'Element injectors are used up, so Angular tries the environment. <code>Logger</code> is <code>providedIn: \'root\'</code>: found. Every component in the app gets this same instance.',
          meters: M(3),
          nodes: chain({ req: { s: 'ok', val: 'Logger #1' }, line: D, cart: D, root: { s: 'ok', val: 'Logger #1' }, nul: D }),
          edges: links({ req: D, lc: D, cr: { s: 'pulse' }, rn: D }) },
        { caption: 'Now it asks for <code>CartStore</code>. The search stops one level up, at <code>&lt;app-cart&gt;</code>. Two carts on the page would mean two separate stores.',
          meters: M(2, 'good'),
          nodes: chain({ req: { s: 'ok', label: 'inject(CartStore)', val: 'store of this cart' }, line: D, cart: { s: 'ok', val: 'CartStore #1' }, root: D, nul: D }),
          edges: links({ req: { s: 'pulse' }, lc: { s: 'pulse' }, cr: D, rn: D }) },
        { caption: '<code>inject(Payments)</code> with no provider anywhere climbs all the way to the <code>NullInjector</code>, which throws NG0201: no provider found.',
          meters: M(4, 'bad'),
          nodes: chain({ req: { s: 'bad', label: 'inject(Payments)', val: 'NG0201' }, line: D, cart: D, root: D, nul: { s: 'bad', val: 'throws' } }),
          edges: links({ req: D, lc: D, cr: D, rn: { s: 'bad' } }) }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'ts', src: `// One flat $injector for the whole app: every service is a singleton.
angular.module('shop', [])
  .service('logger', function () {
    this.log = function (msg) { console.log(msg); };
  })
  .controller('CartCtrl', ['logger', function (logger) {   // names listed for minification
    logger.log('cart opened');
  }]);` },
      { label: 'Angular v22', lang: 'ts', src: `// logger.ts: one shared instance, dropped from the bundle if nobody injects it
@Injectable({ providedIn: 'root' })
export class Logger {
  log(msg: string) { console.log(msg); }
}

// cart-store.ts: no providedIn, so someone must list it in providers
@Injectable()
export class CartStore {
  readonly lines = signal<Line[]>([]);
}

// cart.ts: each <app-cart> gets its own CartStore
@Component({ selector: 'app-cart', providers: [CartStore], templateUrl: './cart.html' })
export class Cart {
  private store = inject(CartStore);
}

// cart-line.ts: inside an <app-cart>, so it finds that cart's store
export class CartLine {
  private store = inject(CartStore);                       // from <app-cart>
  private logger = inject(Logger);                         // from root
  private promo = inject(PromoBanner, { optional: true }); // null if none
}` },
      { label: 'Injection context', lang: 'ts', src: `export class Report {
  private http = inject(HttpClient);            // ✓ field initializer

  constructor() {
    const route = inject(ActivatedRoute);        // ✓ constructor
  }

  ngOnInit() {
    const logger = inject(Logger);               // ✗ NG0203: not an injection context
  }
}

// functions work too when the router or DI calls them
export const authGuard: CanActivateFn = () => inject(Auth).isLoggedIn();` }
    ],

    tips: [
      'Use <code>@Injectable({ providedIn: \'root\' })</code> for app-wide services. <b>Why:</b> you get one shared instance without registering it anywhere, and the build drops it if nothing injects it.',
      'List a service in a component\'s <code>providers</code> when each instance needs its own state, such as a form wizard or a cart. <b>Why:</b> the service is created with the component and destroyed with it, so its state never leaks into the next screen.',
      'Prefer <code>inject()</code> to constructor parameters. <b>Why:</b> it also works in functional guards, resolvers and interceptors, and subclasses no longer have to pass every dependency through <code>super(...)</code>.',
      'Use <code>inject(X, { optional: true })</code> for dependencies that may not exist. <b>Why:</b> you get <code>null</code> instead of an NG0201 crash, and the type tells you to handle it.'
    ],

    gotcha: 'Calling <code>inject()</code> inside a method, <code>ngOnInit</code>, a <code>subscribe</code> callback or a <code>setTimeout</code> throws NG0203. <b>Why:</b> <code>inject()</code> only works while Angular is creating the class (constructor, field initializers, provider factories) or calling a function for you, such as a guard or an interceptor. Inject into a field first, then use the field anywhere.',

    quiz: [
      { q: 'CartStore is listed in providers of &lt;app-cart>. The page shows two carts. How many CartStore instances exist?', options: ['One, shared', 'Two, one per &lt;app-cart>', 'None until you add providedIn: \'root\'', 'One per &lt;app-cart-line>'], answer: 1, why: 'Component providers create one instance per component instance. Children of each cart find their own cart\'s store first.' },
      { q: 'Where does the search for a token start?', options: ['At the root injector', 'At the NullInjector', 'At the platform injector', 'At the element injector of the component that called inject()'], answer: 3, why: 'Angular checks the requesting component first, climbs its ancestors, then the environment injectors (root, platform), and finally the NullInjector, which throws.' },
      { q: 'Which call throws NG0203?', options: ['inject(Logger) inside ngOnInit()', 'logger = inject(Logger) as a class field', 'inject(Logger) in the constructor', 'inject(Auth) inside a functional route guard'], answer: 0, why: 'ngOnInit runs after construction, outside the injection context. Fields, constructors and router-called functions such as guards all run inside one.' }
    ]
  });
})();
