/* The marble strings, frames and subscription marbles below were run against rxjs 7.8.2's TestScheduler and pass.
   Terminal output (test counts, durations, the Vitest diff) is a sample, abridged. */
(function () {
  const files = ['src/app/search/search-results.ts', '+ src/app/search/search-results.spec.ts'];
  const M = (frames, tone) => [{ label: 'virtual time', value: frames }, { label: 'real waiting', value: '0 ms', tone }];

  AFG.lesson({
    id: 'rx-marble-tests',
    lead: '<code>TestScheduler.run()</code> runs a test in <b>virtual time</b>: <code>debounceTime(300)</code> passes 300 frames instantly, and you describe input and expected output as marble strings. One character is one frame (1 ms in run mode), and <code>300ms</code> jumps ahead.',
    why: 'Testing timing with real timers makes a suite slow and flaky: every 300 ms debounce is 300 ms of waiting, and a busy CI agent misses the window and fails at random. Marble tests take a few milliseconds, give the same result every run, and also check <b>when</b> subscriptions open and close, which is how leaks and missed cancellations get caught.',

    visual: {
      interval: 2600,
      captions: [
        'Read the input marble (the test output in later steps is a sample). A value takes one frame, spaces take none, and <code>100ms</code> moves time forward. So <code>a</code> is at 0, <code>b</code> at 101 (not 100), <code>c</code> at 502, complete at 553.',
        'Work out the expected output. <code>debounceTime(300)</code> drops <code>a</code>, emits <code>b</code> at 401, and flushes <code>c</code> early when the input completes at 553. Each search takes 20 frames.',
        'Run it (sample output). The whole 574 frames of virtual time take a few milliseconds, and the subscription assertions pass too: each search was subscribed and unsubscribed exactly when expected.',
        'A classic slip: writing <code>420ms r</code> because "b is at 100, plus 300, plus 20". The diff shows frame 420 against 421: the frame taken by <code>a</code> itself was forgotten.',
        'Fixed. Rule of thumb: after each value or <code>-</code>, add one frame; after <code>Nms</code>, add N; group <code>(ab)</code> emits both on one frame but uses up four characters.'
      ],
      steps: [
        { title: 'search-results.spec.ts', files, meters: M('0'), add: [
          { t: 'dim', text: "terms = hot('a 100ms b 400ms c 50ms |')" },
          { t: 'out', text: 'frame   0   a' },
          { t: 'out', text: 'frame 101   b      a took frame 0, then 100ms' },
          { t: 'out', text: 'frame 502   c      b took frame 101, then 400ms' },
          { t: 'out', text: 'frame 553   |      complete' }
        ] },
        { add: [
          { t: 'dim', text: "response = cold('20ms r|')   per search" },
          { t: 'out', text: 'frame 401   debounce emits b, search starts' },
          { t: 'out', text: 'frame 421   r' },
          { t: 'out', text: 'frame 553   input completes, c flushed, search starts' },
          { t: 'out', text: 'frame 573   r' },
          { t: 'out', text: 'frame 574   |      waits for the inner search' },
          { t: 'ok', text: "expected   '421ms r 151ms r|'" }
        ] },
        { meters: M('574 ms', 'good'), add: [
          { t: 'cmd', text: 'ng test --no-watch' },
          { t: 'ok', text: ' ✓ src/app/search/search-results.spec.ts (3 tests) 9ms' },
          { t: 'ok', text: '      Tests  3 passed (3)' }
        ] },
        { add: [
          { t: 'cmd', text: 'ng test --no-watch' },
          { t: 'err', text: ' × searchResults > debounces, then switches' },
          { t: 'err', text: ' AssertionError: expected [ …(2) ] to deeply equal [ …(2) ]' },
          { t: 'err', text: '-     "frame": 420,' },
          { t: 'ok', text: '+     "frame": 421,' },
          { t: 'err', text: '      Tests  1 failed | 2 passed (3)' }
        ] },
        { add: [
          { t: 'cmd', text: 'ng test --no-watch' },
          { t: 'ok', text: '      Tests  3 passed (3)' },
          { t: 'dim', text: "'(ab)-c|'   a and b at 0, c at 5, | at 6" }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x (ngMock)', lang: 'js', src: `// ngMock fakes $timeout: nothing waits, you move time by hand
it('debounces the search', inject(function ($flushPendingTasks) {
  ctrl.onType('a');
  ctrl.onType('ab');                 // restarts a 300 ms $timeout
  $flushPendingTasks(299);
  expect(api.search).not.toHaveBeenCalled();
  $flushPendingTasks(1);
  expect(api.search).toHaveBeenCalledWith('ab');
}));` },
      { label: 'Angular v22 spec (Vitest)', lang: 'ts', src: `// search-results.ts
import { debounceTime, Observable, switchMap } from 'rxjs';

export interface Hit { id: number }

export function searchResults(terms$: Observable<string>, search: (q: string) => Observable<Hit[]>) {
  return terms$.pipe(debounceTime(300), switchMap(q => search(q)));
}

// search-results.spec.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { TestScheduler } from 'rxjs/testing';
import { searchResults } from './search-results';

describe('searchResults', () => {
  let scheduler: TestScheduler;
  const hits = [{ id: 1 }];

  beforeEach(() => {
    // the assert function: TestScheduler compares frame arrays with it
    scheduler = new TestScheduler((actual, expected) => expect(actual).toEqual(expected));
  });

  it('debounces, then switches', () => {
    scheduler.run(({ hot, cold, expectObservable, expectSubscriptions }) => {
      const terms    = hot('a 100ms b 400ms c 50ms |');
      const response = cold('20ms r|', { r: hits });

      const result = searchResults(terms, () => response);

      expectObservable(result).toBe('421ms r 151ms r|', { r: hits });
      expectSubscriptions(terms.subscriptions).toBe('^ 552ms !');
      expectSubscriptions(response.subscriptions).toBe(['401ms ^ 20ms !', '553ms ^ 20ms !']);
    });
  });
});` },
      { label: 'Marble syntax', lang: 'ts', src: `// run mode: 1 frame = 1 ms; spaces are ignored (use them to line things up)
'-'        // one frame passes
'a'        // a value; also takes one frame
'|'        // complete
'#'        // error (third argument of cold/hot/toBe sets the error value)
'(ab)'     // a and b on the SAME frame; the group still uses 4 frames
'10ms'     // time jump (also 1s, 1m): space after it, and before it unless first
'^'        // hot(): the moment the test subscribes (frame 0)
'!'        // subscription marbles: the moment of unsubscribe

hot('-a-^-b-|')    // a is at frame -2 (before subscribing, so missed); b at 2
cold('--a--#')     // a at 2, error at 5
time('---|')       // 3: counts characters before |, ignores "10ms"

// cut a never-ending stream short: subscribe at 0, unsubscribe at 100
expectObservable(ticks$, '^ 99ms !').toBe(expected);` }
    ],

    tips: [
      'Subscribe inside <code>scheduler.run(...)</code>. <b>Why:</b> virtual time is switched on only while <code>run()</code> executes; a <code>delay</code> or <code>debounceTime</code> timer scheduled before it (say, by a component created in <code>beforeEach</code>) is a real timer and fires after the assertions.',
      'Always check <code>expectSubscriptions</code> on the inner cold Observable. <b>Why:</b> it proves the old request was unsubscribed (<code>switchMap</code>) or never started (<code>exhaustMap</code>), which the output values alone cannot show.',
      'Give the third argument to <code>toBe</code> when you expect <code>#</code>, like <code>toBe(\'--#\', undefined, err)</code>. <b>Why:</b> the default error value is the string <code>\'error\'</code>, so comparing against a real <code>HttpErrorResponse</code> otherwise fails.',
      'Fake the boundary, not RxJS: pass a <code>cold()</code> response instead of <code>HttpClient</code>. <b>Why:</b> virtual time does not cover real <code>setTimeout</code>, Promises or the network, so a real request would finish outside the test.',
      'Never use <code>time(\'300ms |\')</code>. <b>Why:</b> in rxjs 7.8 <code>time()</code> just counts the characters before <code>|</code>, so it returns 6, not 300; write <code>time(\'---|\')</code> or a plain number.'
    ],

    gotcha: 'Counting <code>a 100ms b</code> as "b at 100". Every value takes a frame of its own, so b is at 101, and an expected string written by intuition is off by one for every value before it. When a marble test fails by a frame or two, count the characters first, then suspect the code.',

    quiz: [
      { q: 'In run mode, at which frame does b arrive in <code>cold(\'a 100ms b\')</code>?', options: ['100', '101', '102', '99'], answer: 1, why: 'a occupies frame 0 and moves time to 1; 100ms then jumps to 101, where b is emitted.' },
      { q: 'What does the function passed to <code>new TestScheduler(fn)</code> do?', options: ['It runs the test', 'It creates the virtual clock', 'It compares actual and expected frame arrays, so with Vitest it is <code>expect(actual).toEqual(expected)</code>', 'It formats the marble diagram'], answer: 2, why: 'TestScheduler is framework-agnostic. It builds arrays of { frame, notification } for actual and expected, and calls your function to compare them.' },
      { q: 'In run mode, at which frame is c emitted in <code>cold(\'(ab)-c|\')</code>?', options: ['2', '3', '4', '5'], answer: 3, why: 'a and b are both emitted at frame 0, but the group (ab) uses up four characters, so time moves to 4. The dash takes frame 4, and c lands on 5.' }
    ]
  });
})();
