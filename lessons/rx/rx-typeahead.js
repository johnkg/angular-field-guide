/* Timing model: 1 tick = 20 ms, so debounceTime(300) = 15 ticks of silence. A search answers 8 ticks (160 ms) after it is sent.
   The user types c, ca, cat (5, 10, 15), pauses, deletes and retypes the t (ca 40, cat 45), pauses, then changes it to car (ca 70, car 75).
   Struck-out results: requests that were sent and then cancelled by switchMap. */
(function () {
  const keys = { label: 'input', op: 'q.valueChanges', items: [
    { t: 5, v: 'c' }, { t: 10, v: 'ca' }, { t: 15, v: 'cat' }, { t: 40, v: 'ca' }, { t: 45, v: 'cat' }, { t: 70, v: 'ca' }, { t: 75, v: 'car' }] };
  const R = (n, tone) => [{ label: 'requests sent', value: n, tone }];

  AFG.lesson({
    id: 'rx-typeahead',
    lead: 'A search box should ask the server once the user <b>pauses</b>, not on every key. <code>debounceTime</code> waits for the pause, <code>distinctUntilChanged</code> skips a term you just searched, and <code>switchMap</code> throws away an answer that is already out of date.',
    why: 'Without a debounce, typing "angular" sends 7 requests for one search, and on a busy page that is real load on your API. Without <code>switchMap</code>, a slow answer for "ang" can land <b>after</b> the answer for "angular" and overwrite it, so the list no longer matches the box.',

    visual: {
      interval: 2000,
      captions: [
        'Same typing on both sides: c, ca, cat, then a pause; delete and retype the t; then change it to car. Left searches on every value; right waits for a 300 ms pause.',
        'The user types "cat" quickly. Left has already sent <b>3</b> requests, and switchMap cancelled two of them; the server still got them. Right has sent nothing yet: the timer restarts on every key.',
        '300 ms after the last key, right sends its first search, for "cat". Left gets the same "cat" result after doing three times the work.',
        'The user deletes the t and types it again. Left sends two more requests. Right\'s debounce emits "cat" again, and <code>distinctUntilChanged</code> drops it: the list already shows "cat".',
        'Changing to "car": left ends with <b>7</b> requests, right with <b>2</b>, and both screens show the same result.'
      ],
      lanes: [
        { label: 'switchMap only', type: 'marbles', steps: [
          { t: 0, meters: R(0), streams: [
            keys,
            { label: 'results', op: 'switchMap(q => search(q))', items: [
              { t: 10, v: 'c', k: 'x' }, { t: 15, v: 'ca', k: 'x' }, { t: 23, v: 'cat' }, { t: 45, v: 'ca', k: 'x' }, { t: 53, v: 'cat' }, { t: 75, v: 'ca', k: 'x' }, { t: 83, v: 'car' }] }
          ] },
          { t: 20, meters: R(3, 'bad') },
          { t: 38 },
          { t: 65, meters: R(5, 'bad') },
          { t: 100, meters: R(7, 'bad') }
        ] },
        { label: 'debounce + distinct + switchMap', type: 'marbles', steps: [
          { t: 0, meters: R(0), streams: [
            keys,
            { label: 'paused', op: 'debounceTime(300)', items: [{ t: 30, v: 'cat' }, { t: 60, v: 'cat' }, { t: 90, v: 'car' }] },
            { label: 'new', op: 'distinctUntilChanged()', items: [{ t: 30, v: 'cat' }, { t: 60, v: 'cat', k: 'x' }, { t: 90, v: 'car' }] },
            { label: 'results', op: 'switchMap(q => search(q))', items: [{ t: 38, v: 'cat' }, { t: 98, v: 'car' }] }
          ] },
          { t: 20, meters: R(0, 'good') },
          { t: 38, meters: R(1, 'good') },
          { t: 65 },
          { t: 100, meters: R(2, 'good') }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'html', src: `<!-- debounce lives in ngModelOptions: vm.q only changes after a 300 ms pause -->
<input ng-model="vm.q" ng-model-options="{ debounce: 300 }">

<script>
  var canceller;
  // $watch only fires when the value really changed (like distinctUntilChanged)
  $scope.$watch('vm.q', function (q) {
    if (canceller) canceller.resolve();          // first: abort the old request (like switchMap)
    if (!q || q.length < 2) { vm.hits = []; return; }
    canceller = $q.defer();
    $http.get('/api/search', { params: { q: q }, timeout: canceller.promise })
      .then(function (r) { vm.hits = r.data; },
            function (err) { if (err.xhrStatus !== 'abort') vm.failed = true; });
  });
</script>` },
      { label: 'Angular v22', lang: 'ts', src: `import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-city-search',
  imports: [ReactiveFormsModule],
  template: \`
    <input [formControl]="q" placeholder="Search cities">
    <ul>
      @for (c of hits(); track c.id) { <li>{{ c.name }}</li> }
    </ul>\`
})
export class CitySearch {
  private api = inject(CityApi);
  q = new FormControl('', { nonNullable: true });

  hits = toSignal(
    this.q.valueChanges.pipe(
      map(term => term.trim()),
      debounceTime(300),            // wait for a 300 ms pause in typing
      distinctUntilChanged(),       // "cat" -> "ca" -> "cat" sends nothing new
      switchMap(term => term.length < 2
        ? of([])
        // catch INSIDE switchMap: one failed search must not kill the box
        : this.api.search(term).pipe(catchError(() => of([]))))
    ),
    { initialValue: [] as City[] }
  );
}` },
      { label: 'Angular v22: floods the API', lang: 'ts', src: `// every keystroke is a request; switchMap only hides the stale answers
hits = toSignal(
  this.q.valueChanges.pipe(
    switchMap(term => this.api.search(term))
  ),
  { initialValue: [] as City[] }
);` }
    ],

    tips: [
      'Put <code>debounceTime</code> <b>before</b> <code>switchMap</code>. <b>Why:</b> debounce decides whether a request is sent at all; switchMap only cancels one that is already in flight, and a cancelled request has usually reached the server anyway.',
      'Trim (and lower-case, if the API ignores case) before <code>distinctUntilChanged</code>. <b>Why:</b> "cat" and "cat " are different strings, so without it a trailing space sends a duplicate search.',
      'Skip short terms with <code>of([])</code> instead of <code>filter</code>. <b>Why:</b> with <code>filter</code>, clearing the box leaves the old results on screen, because nothing new is emitted.',
      'Put <code>catchError</code> on the inner request, inside <code>switchMap</code>. <b>Why:</b> an error on the outer stream ends it for good, and the box stops searching until the page is reloaded.',
      '300 ms is a common starting point; tune it to your users. <b>Why:</b> too short and fast typists still send several requests, too long and the box feels slow.'
    ],

    gotcha: 'Using <code>mergeMap</code> (or a plain <code>.subscribe()</code> inside <code>.subscribe()</code>) instead of <code>switchMap</code>. Every request completes and every answer is shown, in the order the <b>server</b> finishes them. If "ca" is slow and "cat" is fast, the user types "cat" and sees results for "ca".',

    quiz: [
      { q: 'The user types "rxjs" in 200 ms, with debounceTime(300) in front of the search. How many requests go out?', options: ['Four', 'None', 'Two', 'One, 300 ms after the last key'], answer: 3, why: 'Every key restarts the 300 ms timer. Only after a 300 ms pause does debounceTime emit, once, with the latest value: "rxjs".' },
      { q: 'What does distinctUntilChanged add after debounceTime?', options: ['It cancels slow requests', 'It skips a term equal to the one just emitted, e.g. "cat" → "ca" → "cat" within the pause', 'It sorts the results', 'It removes duplicate results from the list'], answer: 1, why: 'If the user edits and ends up with the same term, debounceTime emits it again. distinctUntilChanged compares with the previous value and drops it, so no repeat request is sent.' },
      { q: 'Why does the search request need catchError inside switchMap?', options: ['Otherwise one failed request errors the outer stream, and the box stops searching for good', 'HttpClient requires it', 'It makes the request faster', 'It retries the request automatically'], answer: 0, why: 'An error that reaches the outer stream terminates it. Catching on the inner Observable turns the failure into a normal value (an empty list), and the next keystroke still works.' }
    ]
  });
})();
