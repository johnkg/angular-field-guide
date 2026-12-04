/* Timing model: the route id arrives at 10. switchMap starts poll(id), a timer that fetches every 20 ticks (25, 45, 65, 85).
   The component is destroyed at 50. Struck-out marbles were never produced, because their subscription had ended.
   The engine has no subscribe/unsubscribe markers, so "destroyed at 50" is told by the captions and the complete bars. */
(function () {
  const P = (n, tone) => [{ label: 'polls running', value: n, tone }];

  AFG.lesson({
    id: 'rx-take-until-destroyed',
    lead: '<code>takeUntilDestroyed()</code> completes a stream when the component, directive or service that created it is destroyed. It only protects what comes <b>before</b> it in the <code>pipe</code>, so it belongs last, right before <code>.subscribe()</code>.',
    why: 'Put it too early and it completes only the outer stream: an inner timer, WebSocket or polling request started by <code>switchMap</code> keeps running after the user has left the page, and every visit adds another one. Call it in the wrong place and Angular throws at runtime instead of cleaning up.',

    visual: {
      interval: 2000,
      captions: [
        'Both components watch the route id and poll an endpoint for it with <code>switchMap</code>. The only difference is <b>where</b> <code>takeUntilDestroyed()</code> sits in the pipe.',
        'The id arrives at 10 and the poll starts. Both lanes get the same results; from the outside they look identical.',
        'At 50 the user leaves and the component is destroyed. Left: only the id stream completes. switchMap waits for its inner poll to finish, and a poll never finishes. Right: the whole chain completes and the poll is unsubscribed.',
        'Left keeps fetching every 20 ticks for a page nobody is looking at, and the subscribe callback still runs on a dead component.',
        'The user opens the page again: left now has <b>two</b> polls running, right has one. Rule: <code>takeUntilDestroyed()</code> goes last.'
      ],
      lanes: [
        { label: 'takeUntilDestroyed() first', type: 'marbles', steps: [
          { t: 0, meters: P(0), streams: [
            { label: 'id$', op: 'route.paramMap', items: [{ t: 10, v: 7 }] },
            { label: 'until', op: 'takeUntilDestroyed()', items: [{ t: 10, v: 7 }, { t: 50, k: 'c' }] },
            { label: 'poll', op: 'switchMap(id => poll(id))', items: [{ t: 25, v: 1 }, { t: 45, v: 2 }, { t: 65, v: 3 }, { t: 85, v: 4 }] }
          ] },
          { t: 46, meters: P(1) },
          { t: 55, meters: P(1, 'bad') },
          { t: 90 },
          { t: 100, meters: P(2, 'bad') }
        ] },
        { label: 'takeUntilDestroyed() last', type: 'marbles', steps: [
          { t: 0, meters: P(0), streams: [
            { label: 'id$', op: 'route.paramMap', items: [{ t: 10, v: 7 }] },
            { label: 'poll', op: 'switchMap(id => poll(id))', items: [{ t: 25, v: 1 }, { t: 45, v: 2 }, { t: 65, v: 3, k: 'x' }, { t: 85, v: 4, k: 'x' }] },
            { label: 'until', op: 'takeUntilDestroyed()', items: [{ t: 25, v: 1 }, { t: 45, v: 2 }, { t: 50, k: 'c' }] }
          ] },
          { t: 46, meters: P(1) },
          { t: 55, meters: P(0, 'good') },
          { t: 90 },
          { t: 100, meters: P(1, 'good') }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// the same leak, older API: listeners on $rootScope outlive the controller
function OrdersCtrl($scope, $rootScope, $interval) {
  var off = $rootScope.$on('orders:changed', reload);
  var poll = $interval(reload, 5000);

  // cleanup is your job, and easy to forget
  $scope.$on('$destroy', function () {
    off();
    $interval.cancel(poll);
  });
}` },
      { label: 'Angular before v16', lang: 'ts', src: `// the old pattern: a Subject, takeUntil, and ngOnDestroy, in every component
export class Orders implements OnDestroy {
  private destroy$ = new Subject<void>();

  constructor() {
    this.route.paramMap.pipe(
      switchMap(p => this.api.poll(p.get('id')!)),
      takeUntil(this.destroy$)              // must also be last
    ).subscribe(o => this.orders.set(o));
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }
}` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';

@Component({
  selector: 'app-orders',
  template: \`<p>{{ orders().length }} open orders</p>\`
})
export class Orders {
  private route = inject(ActivatedRoute);
  private api = inject(OrdersApi);
  orders = signal<Order[]>([]);

  constructor() {
    // in the constructor = injection context: no DestroyRef needed
    this.route.paramMap.pipe(
      switchMap(p => this.api.poll(p.get('id')!)),
      takeUntilDestroyed()                  // LAST: also ends the inner poll
    ).subscribe(o => this.orders.set(o));
  }
}` },
      { label: 'Outside the constructor', lang: 'ts', src: `import { DestroyRef, ElementRef, inject } from '@angular/core';

export class Orders implements OnInit {
  private destroyRef = inject(DestroyRef);   // grab it while you can inject
  private host = inject(ElementRef);

  ngOnInit() {
    // no injection context here: takeUntilDestroyed() alone would throw
    this.api.poll(this.id()).pipe(
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(o => this.orders.set(o));

    // non-Rx cleanup goes through the same DestroyRef
    const ro = new ResizeObserver(() => this.measure());
    ro.observe(this.host.nativeElement);
    this.destroyRef.onDestroy(() => ro.disconnect());
  }
}` }
    ],

    tips: [
      'Put <code>takeUntilDestroyed()</code> last in the pipe. <b>Why:</b> it unsubscribes from everything above it; operators below it (<code>switchMap</code>, <code>mergeMap</code>, <code>retry</code>, <code>repeat</code>) can start new subscriptions that it never sees.',
      'Call it with no argument only in an injection context: a field initializer or the constructor. In <code>ngOnInit</code>, event handlers or <code>setTimeout</code>, pass an injected <code>DestroyRef</code>. <b>Why:</b> without one, it has no way to find out which component it belongs to, so Angular throws an error.',
      'In a service, it ends when <b>that injector</b> is destroyed. <b>Why:</b> a <code>providedIn: \'root\'</code> service lives as long as the app, so its streams effectively never end; a service provided in a component ends with that component.',
      'It <b>completes</b> the stream; it does not error. <b>Why:</b> your <code>complete</code> callback and <code>finalize()</code> run on destroy, which is the right place to hide a spinner or close a connection.',
      'If you only display the value, skip it and use <code>toSignal</code> or <code>| async</code>. <b>Why:</b> they already unsubscribe on destroy; <code>takeUntilDestroyed</code> is for <code>.subscribe()</code> calls that do work, like saving or logging.'
    ],

    gotcha: 'A subscribe inside a subscribe: <code>a$.pipe(takeUntilDestroyed()).subscribe(id => this.api.poll(id).subscribe(...))</code>. Only the outer stream is tied to the component; each inner <code>poll</code> is a fresh subscription nobody ends. Flatten it with <code>switchMap</code> and put <code>takeUntilDestroyed()</code> after it.',

    quiz: [
      { q: 'x$.pipe(takeUntilDestroyed(), switchMap(id => interval(1000))).subscribe(). What happens when the component is destroyed?', options: ['Everything stops', 'Angular throws an error', 'The outer stream completes, but the inner interval keeps running', 'The interval pauses until the component is created again'], answer: 2, why: 'takeUntilDestroyed only ends what is above it. switchMap does not complete until its active inner Observable completes, and interval never does.' },
      { q: 'You call takeUntilDestroyed() with no argument inside ngOnInit. What happens?', options: ['Angular throws, because ngOnInit is not an injection context', 'It works the same as in the constructor', 'It unsubscribes immediately', 'It waits for the next change detection'], answer: 0, why: 'Without an argument it injects DestroyRef, and inject() only works in an injection context. Inject DestroyRef in a field and pass it in.' },
      { q: 'A providedIn: \'root\' service uses takeUntilDestroyed() on an interval. When does the interval stop?', options: ['When the component that first used the service is destroyed', 'When the app (root injector) is destroyed', 'After the first value', 'On every navigation'], answer: 1, why: 'takeUntilDestroyed uses the DestroyRef of the injector it runs in. For a root service that is the application itself, so in practice it runs for the life of the app.' }
    ]
  });
})();
