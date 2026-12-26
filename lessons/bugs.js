/* "Spot the bug" challenges, shown at #/bugs. Logic lives in js/bugs.js.
   { id, track, title: what the user sees (never names the cause), lang, lesson: related lesson id, task, code, hint, why }
   code holds the broken and the fixed version in one: the first character of a line can be
     »  the bug: clicking this line is right, and the fix removes it (several lines may be right)
     -  also removed by the fix, but not the answer
     +  added by the fix, hidden until the answer
   task, hint and why are HTML: write &lt; for <. title and code are plain text. Easier ones first within each track.
   Keep ids stable: solved marks and review dates are saved under them. */
AFG.bugs = [
  /* ---------- AngularJS ---------- */
  { id: 'ajs-lost-query', track: 'ajs', lesson: 'ajs-dot-rule', lang: 'html', title: 'Search ignores what you type',
    task: 'You tick Advanced, type a word and press Search. <code>vm.search()</code> gets <code>undefined</code> every time, and the console shows no error.',
    code: `
<div ng-controller="SearchCtrl as vm">
  <label>
    <input type="checkbox" ng-model="vm.advanced"> Advanced
  </label>
  <div ng-if="vm.advanced">
»    <input ng-model="query" placeholder="Search">
+    <input ng-model="vm.query" placeholder="Search">
  </div>
  <button ng-click="vm.search(vm.query)">Search</button>
</div>`,
    hint: '<code>ng-if</code> makes a scope of its own. Where does each <code>ng-model</code> store its value?',
    why: 'Without a dot, <code>ng-model</code> writes a new property on the nearest scope, and that is the one <code>ng-if</code> made. The controller never sees it. With <code>vm.query</code>, AngularJS finds the existing <code>vm</code> first and writes on that.' },
  { id: 'ajs-wrong-service', track: 'ajs', lesson: 'ajs-di', lang: 'js', title: '"UserApi.list is not a function"',
    task: 'The page fails with "UserApi.list is not a function". The service file is loaded, and other pages call <code>UserApi.list()</code> without trouble.',
    code: `
angular.module('shop').controller('UsersCtrl', UsersCtrl);

»UsersCtrl.$inject = ['$log', 'UserApi', '$q'];
+UsersCtrl.$inject = ['$log', '$q', 'UserApi'];
function UsersCtrl($log, $q, UserApi) {
  const vm = this;
  vm.users = [];
  UserApi.list()
    .then(users => { vm.users = users; })
    .catch(err => $log.error(err));
}`,
    hint: 'Which object really arrives in the parameter called <code>UserApi</code>?',
    why: 'AngularJS fills the parameters by position, from the <code>$inject</code> list. Here <code>UserApi</code> receives <code>$q</code>. Nothing complains at start-up, because both services exist.' },
  { id: 'ajs-stuck-status', track: 'ajs', lesson: 'ajs-apply', lang: 'js', title: 'Status stays on "uploading"',
    task: 'The upload finishes, but the page keeps showing "uploading". Click anything else and it jumps to "done". <code>uploader</code> is a plain JavaScript library.',
    code: `
function UploadCtrl($scope, uploader) {
  const vm = this;
  vm.status = 'idle';
  vm.start = file => {
    vm.status = 'uploading';
    uploader.send(file);
  };
»  uploader.on('done', () => { vm.status = 'done'; });
+  uploader.on('done', () => {
+    $scope.$evalAsync(() => { vm.status = 'done'; });
+  });
}`,
    hint: 'Who tells AngularJS to look at the values again?',
    why: 'AngularJS updates the page during a digest. A callback from an outside library does not start one, so the new value waits until something else does. <code>$evalAsync</code> runs the change inside a digest.' },
  { id: 'ajs-false-success', track: 'ajs', lesson: 'ajs-http', lang: 'js', title: 'Failed saves say "Saved"',
    task: 'The server answers 500, the error is logged, and the page still shows "Saved". It started when this interceptor was added.',
    code: `
function errorLogger($q, $log) {
  return {
    request(config) {
      config.headers['X-App'] = 'shop';
      return config;
    },
    responseError(res) {
      $log.error(res.status, res.config.url);
»      return res;
+      return $q.reject(res);
    }
  };
}`,
    hint: 'What does the next <code>.then()</code> see after <code>responseError</code> returns a normal value?',
    why: 'Returning a normal value from an error handler means "handled, carry on", so every caller\'s success code runs. <code>$q.reject(res)</code> passes the failure on.' },
  { id: 'ajs-endless-digest', track: 'ajs', lesson: 'ajs-infdig', lang: 'js', title: '"10 $digest() iterations reached"',
    task: 'As soon as the users arrive, the console shows "10 $digest() iterations reached. Aborting!".',
    code: `
// template: <li ng-repeat="row in vm.rows()">{{ row.label }}</li>
function UsersCtrl(UserApi) {
  const vm = this;
  vm.users = [];
»  vm.rows = () => vm.users.map(u => ({ label: u.name + ' (' + u.role + ')' }));
+  const toRow = u => ({ label: u.name + ' (' + u.role + ')' });
+  let rows = [];
+  vm.rows = () => rows;
  UserApi.list().then(users => {
    vm.users = users;
+    rows = users.map(toRow);
  });
}`,
    hint: 'AngularJS calls <code>vm.rows()</code> again and again until the answer stops changing. When does it?',
    why: 'Every call builds new row objects. To AngularJS each one is a changed row, so it checks again, gets new objects again, and gives up after 10 rounds. Build the rows once, when the data arrives.' },

  /* ---------- Angular ---------- */
  { id: 'ng-stuck-count', track: 'ng', lesson: 'ng-signals', lang: 'ts', title: 'The counter stays at 0',
    task: 'Press Add: a new todo appears in the list, but the text still says "0 todos".',
    code: `
@Component({
  selector: 'app-todos',
  template: \`
    <p>{{ count() }} todos</p>
    @for (t of items(); track t.id) { <p>{{ t.text }}</p> }
    <button (click)="add()">Add</button>\`
})
export class Todos {
  items = signal<Todo[]>([]);
  count = computed(() => this.items().length);

  add() {
    const todo = { id: crypto.randomUUID(), text: 'New todo' };
»    this.items().push(todo);
+    this.items.update(list => [...list, todo]);
  }
}`,
    hint: '<code>computed()</code> runs again only when a signal says it changed. Which line should say so?',
    why: '<code>push</code> changes the array inside the signal, but the signal still holds the same array, so it tells nobody. The list looks right only because the click redraws this component. Give the signal a new array with <code>update()</code>.' },
  { id: 'ng-jumping-row', track: 'ng', lesson: 'ng-control-flow', lang: 'html', title: 'The wrong order is open',
    task: 'Each row remembers if its details are open. Open the second order, then remove the first one: now a different order is open.',
    code: `
<h2>Orders</h2>
»@for (order of orders(); track $index) {
+@for (order of orders(); track order.id) {
  <app-order-row [order]="order" />
  <button (click)="remove(order.id)">Remove</button>
} @empty {
  <p>No orders yet.</p>
}`,
    hint: 'After the first row is gone, how does Angular know which row belongs to which order?',
    why: 'With <code>$index</code>, a row belongs to a position. After the removal, the row in position 2 stays open and simply gets the next order. With <code>order.id</code>, the row belongs to the order and moves with it.' },
  { id: 'ng-silent-socket', track: 'ng', lesson: 'ng-zoneless', lang: 'ts', title: 'The live price is frozen',
    task: 'The app is zoneless. Prices arrive in the Network tab every second, but the page keeps showing 0.',
    code: `
@Component({
  selector: 'app-ticker',
-  template: \`<strong>{{ price }}</strong>\`
+  template: \`<strong>{{ price() }}</strong>\`
})
export class Ticker {
»  price = 0;
+  price = signal(0);

  constructor() {
    const ws = new WebSocket('wss://example.com/ticks');
»    ws.onmessage = e => { this.price = JSON.parse(e.data).price; };
+    ws.onmessage = e => this.price.set(JSON.parse(e.data).price);
    inject(DestroyRef).onDestroy(() => ws.close());
  }
}`,
    hint: 'Without zone.js, what tells Angular that something changed?',
    why: 'A zoneless app redraws when a signal changes or a template event runs. A plain field set in a WebSocket callback is neither, so Angular never hears about it.' },
  { id: 'ng-no-token', track: 'ng', lesson: 'ng-guards', lang: 'ts', title: 'Every request gets a 401',
    task: 'After moving to standalone, every API call fails with 401. A breakpoint in <code>AuthInterceptor</code>, a class, is never hit.',
    code: `
export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(routes),
»    provideHttpClient(),
+    provideHttpClient(withInterceptorsFromDi()),
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true
    }
  ]
};`,
    hint: 'The interceptor is registered correctly. Does <code>HttpClient</code> know it should look there?',
    why: '<code>provideHttpClient()</code> on its own only runs functional interceptors. Classes registered with <code>HTTP_INTERCEPTORS</code> are ignored, without a warning, until you add <code>withInterceptorsFromDi()</code>.' },
  { id: 'ng-deaf-effect', track: 'ng', lesson: 'ng-effect-linked', lang: 'ts', title: 'Changing the currency does nothing',
    task: 'Pick another product and the price updates. Pick another currency and the old price stays.',
    code: `
export class PriceTag {
  sku = input.required<string>();
  currency = input('AUD');
  price = signal<number | null>(null);
  private api = inject(PriceApi);

  constructor() {
    effect(async () => {
+      const currency = this.currency();
      const base = await this.api.load(this.sku());
»      this.price.set(this.api.convert(base, this.currency()));
+      this.price.set(this.api.convert(base, currency));
    });
  }
}`,
    hint: 'An effect remembers the signals it reads. Until when is it watching?',
    why: 'An effect only notices signals read before the first <code>await</code>. After it, the effect has already returned, so reading <code>currency()</code> there gives the value but no connection. Read every signal first, then wait.' },
  { id: 'ng-heavy-defer', track: 'ng', lesson: 'ng-defer', lang: 'ts', title: '@defer saves nothing',
    task: 'The chart sits in a <code>@defer</code> block and works, but the first download is as large as before and there is no separate chunk.',
    code: `
import { PriceChart } from './price-chart';

@Component({
  selector: 'app-product-page',
  imports: [PriceChart],
  template: \`
    @defer (on viewport) {
-      <app-price-chart [data]="prices()" />
+      <app-price-chart #chart [data]="prices()" />
    } @placeholder { <p>Chart</p> }\`
})
export class ProductPage {
  prices = input.required<number[]>();
»  chart = viewChild(PriceChart);
+  chart = viewChild<PriceChart>('chart');
}`,
    hint: 'Does anything outside the <code>@defer</code> block need the real <code>PriceChart</code> class?',
    why: '<code>viewChild(PriceChart)</code> uses the class itself, so it must be loaded with the page and Angular cannot split it off. With a name in the template, <code>PriceChart</code> is only a type here, and types disappear in the build.' },

  /* ---------- RxJS ---------- */
  { id: 'rx-endless-requests', track: 'rx', lesson: 'rx-cold-http', lang: 'ts', title: 'The same request, over and over',
    task: 'Open the profile page and the Network tab fills with <code>/api/me</code> requests that never stop.',
    code: `
@Component({
  selector: 'app-profile',
  imports: [AsyncPipe],
»  template: \`<h2>{{ (user() | async)?.name }}</h2>\`
+  template: \`<h2>{{ (user$ | async)?.name }}</h2>\`
})
export class Profile {
  private http = inject(HttpClient);

»  user() { return this.http.get<User>('/api/me'); }
+  user$ = this.http.get<User>('/api/me');
}`,
    hint: 'How many Observables does this component create?',
    why: 'Each time Angular checks the template, the method returns a new Observable, so the async pipe drops the old one and sends a new request. The answer causes another check, and it starts again. A field creates the Observable once.' },
  { id: 'rx-late-destroy', track: 'rx', lesson: 'rx-take-until-destroyed', lang: 'ts', title: 'Refresh throws NG0203',
    task: 'Press Refresh and the console shows <code>NG0203</code>: takeUntilDestroyed() can only be used within an injection context.',
    code: `
export class OrderPage {
  private api = inject(OrderApi);
+  private destroyRef = inject(DestroyRef);
  order = signal<Order | null>(null);

  refresh() {
    this.api.load()
»      .pipe(takeUntilDestroyed())
+      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(order => this.order.set(order));
  }
}`,
    hint: 'What does <code>takeUntilDestroyed()</code> need to look up, and when is that allowed?',
    why: 'Without an argument it calls <code>inject(DestroyRef)</code> for you, and that only works while the class is being created. A click comes much later. Inject <code>DestroyRef</code> in a field and pass it in.' },
  { id: 'rx-wrong-user', track: 'rx', lesson: 'rx-flattening', lang: 'ts', title: 'Sometimes the previous user shows',
    task: 'Click quickly from user 1 to user 2. The address says 2, but now and then the page ends up showing user 1.',
    code: `
user$ = this.route.paramMap.pipe(
  map(params => params.get('id')),
  distinctUntilChanged(),
»  mergeMap(id => this.http.get<User>('/api/users/' + id)),
+  switchMap(id => this.http.get<User>('/api/users/' + id)),
  shareReplay({ bufferSize: 1, refCount: true })
);`,
    hint: 'Two requests are running. Which answer should win, and which one does?',
    why: '<code>mergeMap</code> keeps both requests alive, so the slowest answer comes last and wins. <code>switchMap</code> cancels the old request when a new id arrives.' },
  { id: 'rx-dead-search', track: 'rx', lesson: 'rx-inner-errors', lang: 'ts', title: 'Search dies after one error',
    task: 'One search fails with a 500, and the list goes empty as planned. After that, typing does nothing at all: no requests, no errors.',
    code: `
results$ = this.query$.pipe(
  debounceTime(300),
  distinctUntilChanged(),
-  switchMap(q => this.http.get<Item[]>('/api/search', { params: { q } })),
»  catchError(() => of([]))
+  switchMap(q => this.http.get<Item[]>('/api/search', { params: { q } }).pipe(
+    catchError(() => of([]))
+  ))
);`,
    hint: 'After <code>catchError</code> has replaced the failed stream, what is left to listen to the keyboard?',
    why: 'An error ends the whole stream. <code>catchError</code> swaps in <code>of([])</code>, which sends one empty list and completes, so the search is over. Inside <code>switchMap</code>, only that one request is replaced.' },
  { id: 'rx-silent-join', track: 'rx', lesson: 'rx-combining', lang: 'ts', title: 'The page never leaves "Loading"',
    task: 'Both requests succeed in the Network tab, but <code>vm$</code> never sends anything. There is no error.',
    code: `
filter$ = new BehaviorSubject('open');

»vm$ = forkJoin({
+vm$ = combineLatest({
  user: this.http.get<User>('/api/me'),
  orders: this.http.get<Order[]>('/api/orders'),
»  filter: this.filter$
+  filter: this.filter$                 // now it also reacts to a new filter
}).pipe(
  map(({ user, orders, filter }) => ({
    user, orders: orders.filter(o => o.status === filter)
  }))
);`,
    hint: '<code>forkJoin</code> waits for something from every source. What?',
    why: '<code>forkJoin</code> sends its result when every source has completed, and a <code>BehaviorSubject</code> stays open. <code>combineLatest</code> only needs one value from each, and sends again when the filter changes.' },

  /* ---------- CLI ---------- */
  { id: 'cli-wrong-target', track: 'cli', lesson: 'cli-config', lang: 'json', title: 'Staging talks to the wrong API',
    task: '<code>ng build -c staging</code> is correct, but <code>ng serve -c staging</code> calls the development API. This is the serve part of <code>angular.json</code>.',
    code: `
"serve": {
  "builder": "@angular/build:dev-server",
  "configurations": {
    "production": { "buildTarget": "shop:build:production" },
»    "staging": { "buildTarget": "shop:build:development" },
+    "staging": { "buildTarget": "shop:build:staging" },
    "development": { "buildTarget": "shop:build:development" }
  },
  "defaultConfiguration": "development"
}`,
    hint: '<code>ng serve</code> does not build by itself. Which build does it ask for?',
    why: 'Each serve configuration points to a build configuration. The name <code>staging</code> on the left means nothing on its own: what counts is the last part of <code>buildTarget</code>.' },
  { id: 'cli-real-call', track: 'cli', lesson: 'cli-vitest-migrate', lang: 'ts', title: 'The test creates real orders',
    task: 'This spec moved from Jasmine to Vitest. It passes, but every run adds an order on the test server.',
    code: `
it('saves the order', () => {
  const api = TestBed.inject(OrderApi);
»  const save = vi.spyOn(api, 'save');
+  const save = vi.spyOn(api, 'save').mockReturnValue(of(undefined));

  TestBed.inject(Checkout).submit();

  expect(save).toHaveBeenCalledOnce();
});`,
    hint: 'In Jasmine, <code>spyOn</code> replaces the method. Does <code>vi.spyOn</code>?',
    why: '<code>vi.spyOn</code> watches the method but still runs the real one. The check only asks if it was called, so the test passes and the request goes out. Add a fake answer to stop the real call.' },

  /* ---------- Migration ---------- */
  { id: 'mig-zombie-user', track: 'mig', lesson: 'mig-http', lang: 'ts', title: 'Deleted users come back',
    task: 'This was moved from <code>$http.delete()</code>. The row disappears, but after a reload the user is there again. The Network tab shows no request.',
    code: `
export class UserList {
  private http = inject(HttpClient);
  users = signal<User[]>([]);

  remove(id: string) {
»    this.http.delete('/api/users/' + id);
-    this.users.update(list => list.filter(u => u.id !== id));
+    this.http.delete('/api/users/' + id).subscribe(() => {
+      this.users.update(list => list.filter(u => u.id !== id));
+    });
  }
}`,
    hint: '<code>$http</code> sent the request as soon as you called it. Does <code>HttpClient</code>?',
    why: '<code>HttpClient</code> returns an Observable that does nothing until someone subscribes. Removing the row inside <code>subscribe</code> also means the page changes only when the server agreed.' },
  { id: 'mig-stale-price', track: 'mig', lesson: 'mig-digest-zone', lang: 'ts', title: 'The AngularJS header shows an old price',
    task: 'In a hybrid app, this change made scrolling smooth again. Since then the price in the AngularJS header updates only after a click.',
    code: `
export class PriceFeed {
  private zone = inject(NgZone);
  private shared = inject(SharedPrices);   // read by an AngularJS template

  connect(socket: Socket) {
    this.zone.runOutsideAngular(() => {
      socket.on('price', price => {
        this.drawChart(price);
»        this.shared.current = price;
+        this.zone.run(() => { this.shared.current = price; });
      });
    });
  }
}`,
    hint: 'In a hybrid app, what makes AngularJS run a digest?',
    why: 'The bridge starts a digest when work inside the Angular zone finishes. Outside the zone nothing starts one, so the new value waits for the next click. Keep the drawing outside, and bring only the shared value back in.' }
];
