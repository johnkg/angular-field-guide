/* Timing model: each subject is pushed 1 at 10, 2 at 30 and 3 at 70 with next(). A late subscriber joins at 50.
   The three lower lanes show only what that LATE subscriber receives. Replayed values arrive instantly at 50,
   so the two from ReplaySubject(2) are stacked at the same tick. */
AFG.lesson({
  id: 'rx-subjects',
  lead: 'A Subject is an Observable you can push values into with <code>next()</code>, and every subscriber shares it. The three common kinds differ in one thing: what a subscriber gets when it <b>joins late</b>.',
  why: 'Pick plain <code>Subject</code> for state and a component that subscribes a moment too late sees nothing, so the screen stays empty until the next change. Pick <code>ReplaySubject</code> with no limit for events and every new subscriber gets the whole history, so old "saved!" toasts pop up again and memory grows forever.',

  visual: {
    interval: 1900,
    steps: [
      { t: 0, meters: [{ label: 'Subject gave', value: 0 }, { label: 'Behavior gave', value: 0 }, { label: 'Replay(2) gave', value: 0 }],
        caption: 'The top lane is what is pushed with <code>next()</code>. The lanes below show what a subscriber that joins <b>late, at 50</b> receives from each kind.',
        streams: [
          { label: 'next()', op: 'subject.next(n)', items: [{ t: 10, v: 1 }, { t: 30, v: 2 }, { t: 70, v: 3 }] },
          { label: 'Subject', op: 'new Subject<number>()', items: [{ t: 50, k: 's' }, { t: 70, v: 3 }] },
          { label: 'Behavior', op: 'new BehaviorSubject(0)', items: [{ t: 50, k: 's' }, { t: 50, v: 2 }, { t: 70, v: 3 }] },
          { label: 'Replay(2)', op: 'new ReplaySubject<number>(2)', items: [{ t: 50, k: 's' }, { t: 50, v: 1 }, { t: 50, v: 2 }, { t: 70, v: 3 }] }
        ] },
      { t: 40, caption: '1 and 2 are pushed. Our subscriber has not joined yet, so the lower lanes are still empty.' },
      { t: 60, meters: [{ label: 'Subject gave', value: 0, tone: 'bad' }, { label: 'Behavior gave', value: 1 }, { label: 'Replay(2) gave', value: 2 }],
        caption: 'It subscribes at 50. <b>Subject</b> gives nothing: 1 and 2 are gone. <b>BehaviorSubject</b> hands over its current value, 2, at once. <b>ReplaySubject(2)</b> replays the last two, 1 then 2.' },
      { t: 80, meters: [{ label: 'Subject gave', value: 1 }, { label: 'Behavior gave', value: 2 }, { label: 'Replay(2) gave', value: 3 }],
        caption: '<code>next(3)</code>: from now on all three behave the same and deliver every new value to every subscriber.' },
      { t: 100, caption: 'Rule of thumb: <b>Subject</b> for events (only the future matters), <b>BehaviorSubject</b> for current state, <b>ReplaySubject(n)</b> when a late joiner needs the last n values.' }
    ]
  },

  code: [
    { label: 'AngularJS 1.x', lang: 'ts', src: `// $broadcast is like a Subject: a listener added later misses it
$rootScope.$broadcast('user:saved', user);

// "current state" lived on a service object that anyone could read
app.factory('session', function () {
  return { user: null };          // like a BehaviorSubject's value
});` },
    { label: 'Angular v22: state', lang: 'ts', src: `import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class Session {
  // private: only this service may call next()
  private readonly user = new BehaviorSubject<User | null>(null);
  readonly user$ = this.user.asObservable();   // late subscribers get the current user

  login(u: User) { this.user.next(u); }
  logout() { this.user.next(null); }
}` },
    { label: 'Angular v22: events', lang: 'ts', src: `import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class Toasts {
  private readonly saved = new Subject<string>();
  // events: a component that subscribes later must NOT see old toasts
  readonly saved$ = this.saved.asObservable();

  notify(msg: string) { this.saved.next(msg); }
}` },
    { label: 'Signal alternative', lang: 'ts', src: `import { Injectable, signal } from '@angular/core';

// for plain current state, a signal does the BehaviorSubject job with less code:
// there is always a value, and templates read it without a pipe
@Injectable({ providedIn: 'root' })
export class Session {
  private readonly _user = signal<User | null>(null);
  readonly user = this._user.asReadonly();

  login(u: User) { this._user.set(u); }
}` }
  ],

  tips: [
    'Keep the Subject <code>private</code> and expose <code>subject.asObservable()</code>. <b>Why:</b> otherwise any component can call <code>next()</code> on shared state, and you cannot find who changed it.',
    '<code>BehaviorSubject</code> needs an initial value and always has a current one (<code>.value</code>). <b>Why:</b> a late subscriber never waits for the next change to draw the screen; it gets the current state immediately.',
    'Always give <code>ReplaySubject</code> a buffer size, usually 1. <b>Why:</b> <code>new ReplaySubject()</code> with no size keeps <b>every</b> value forever and replays all of them to each new subscriber.',
    'In v22, plain component or service state is often simpler as a <code>signal()</code>. <b>Why:</b> it always has a value, needs no subscription and cannot leak; keep Subjects for event streams you want to <code>pipe()</code> through operators.'
  ],

  gotcha: 'A service calls <code>next()</code> on a plain <code>Subject</code> while the app starts, and the component subscribes in its constructor or <code>ngOnInit</code> a moment <b>later</b>. The value is already gone, so the component shows nothing until the next push. If the value is state, use <code>BehaviorSubject</code> or <code>ReplaySubject(1)</code>.',

  quiz: [
    { q: 'A BehaviorSubject was created with 0, then next(5) and next(9) were called. What does a new subscriber receive immediately?', options: ['0', '5 and 9', 'Nothing until the next value', '9'], answer: 3, why: 'A BehaviorSubject keeps its current value and gives it to every new subscriber at once. After next(9), the current value is 9.' },
    { q: 'A plain Subject emitted "a" and "b" before you subscribed. What do you get?', options: ['Nothing until the next next() call', '"b" only', '"a" and "b"', 'An error'], answer: 0, why: 'A plain Subject keeps no history. Subscribers only receive values pushed after they subscribed.' },
    { q: 'new ReplaySubject&lt;number>(2) received 1, 2, 3. What does a late subscriber get immediately?', options: ['1, 2, 3', '2, 3', '3', 'Nothing'], answer: 1, why: 'The buffer size is 2, so it replays the last two values, in order: 2 then 3.' }
  ]
});
