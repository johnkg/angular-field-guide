/* Timing model: prices$ is a live feed that never completes; once connected it sends a value every 10 ticks.
   Subscriber A joins at 5 (the feed connects, values at 15, 25, 35, 45). B joins at 30. A and B both leave at 50. C joins at 80.
   Replayed values arrive the instant someone subscribes (B at 30, C at 80). With refCount: true the feed reconnects for C
   and starts again from 1. Struck-out marbles were never produced, because the feed was disconnected. */
(function () {
  const S = (subs, conn, tone) => [{ label: 'subscribers', value: subs }, { label: 'feed connections', value: conn, tone }];
  const A = { label: 'sub A', items: [{ t: 5, k: 's' }, { t: 15, v: 1 }, { t: 25, v: 2 }, { t: 35, v: 3 }, { t: 45, v: 4 }, { t: 50, k: 'u' }] };
  const B = { label: 'sub B', items: [{ t: 30, k: 's' }, { t: 30, v: 2 }, { t: 35, v: 3 }, { t: 45, v: 4 }, { t: 50, k: 'u' }] };

  AFG.lesson({
    id: 'rx-share-replay',
    lead: '<code>shareReplay</code> runs the source <b>once</b> for all subscribers and replays the latest value(s) to anyone who joins later. Its <code>refCount</code> setting decides what happens when the last subscriber leaves: keep the source running (<code>false</code>, the default) or disconnect it (<code>true</code>).',
    why: 'Without sharing, every component that subscribes to a cold source opens its own request or socket. With <code>shareReplay(1)</code> on a source that never completes, the default <code>refCount: false</code> keeps it running after every component has gone: a WebSocket nobody reads, a poll hitting your API every few seconds, for the life of the tab.',

    visual: {
      interval: 2100,
      captions: [
        '<code>prices$</code> is a live feed that never completes, shared with <code>shareReplay</code>. Subscribers A, B and C come and go. Left uses <code>refCount: false</code>, right <code>refCount: true</code>.',
        'A subscribes at 5. The feed connects once and A gets 1 at 15.',
        'B joins at 30 and immediately gets <b>2</b> from the replay buffer. No second connection: one feed, two subscribers.',
        'A and B both leave at 50. Left: the feed is <b>still connected</b> and keeps producing for nobody. Right: the subscriber count hit zero, so the feed was disconnected and 5, 6, 7 never happen.',
        'C joins at 80. Left: it gets 7 at once from the buffer, but the feed ran the whole time. Right: the feed reconnects, the old buffer is gone, and C waits for a fresh value. That is the trade: a reconnect versus a connection that never closes.'
      ],
      lanes: [
        { label: 'refCount: false (default)', type: 'marbles', steps: [
          { t: 0, meters: S(0, 0), streams: [
            { label: 'feed', op: 'prices$.pipe(shareReplay({ bufferSize: 1, refCount: false }))', items: [
              { t: 15, v: 1 }, { t: 25, v: 2 }, { t: 35, v: 3 }, { t: 45, v: 4 }, { t: 55, v: 5 }, { t: 65, v: 6 }, { t: 75, v: 7 }, { t: 85, v: 8 }, { t: 95, v: 9 }] },
            A, B,
            { label: 'sub C', items: [{ t: 80, k: 's' }, { t: 80, v: 7 }, { t: 85, v: 8 }, { t: 95, v: 9 }] }
          ] },
          { t: 20, meters: S(1, 1) },
          { t: 40, meters: S(2, 1, 'good') },
          { t: 60, meters: S(0, 1, 'bad') },
          { t: 100, meters: S(1, 1, 'bad') }
        ] },
        { label: 'refCount: true', type: 'marbles', steps: [
          { t: 0, meters: S(0, 0), streams: [
            { label: 'feed', op: 'prices$.pipe(shareReplay({ bufferSize: 1, refCount: true }))', items: [
              { t: 15, v: 1 }, { t: 25, v: 2 }, { t: 35, v: 3 }, { t: 45, v: 4 }, { t: 55, v: 5, k: 'x' }, { t: 65, v: 6, k: 'x' }, { t: 75, v: 7, k: 'x' }, { t: 90, v: 1 }, { t: 5, k: 's' }, { t: 50, k: 'u' }, { t: 80, k: 's' }] },
            A, B,
            { label: 'sub C', items: [{ t: 80, k: 's' }, { t: 90, v: 1 }] }
          ] },
          { t: 20, meters: S(1, 1) },
          { t: 40, meters: S(2, 1, 'good') },
          { t: 60, meters: S(0, 0, 'good') },
          { t: 100, meters: S(1, 1, 'good') }
        ] }
      ]
    },

    code: [
      { label: 'AngularJS 1.x', lang: 'js', src: `// $http has sharing built in: with cache: true, identical GETs made
// before the first answer arrives share ONE request, and later ones
// are served from $cacheFactory('$http')
app.factory('config', function ($http) {
  return {
    get: function () { return $http.get('/api/config', { cache: true }); }
  };
});` },
      { label: 'Angular v22: cache a request', lang: 'ts', src: `import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { shareReplay } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ConfigService {
  private http = inject(HttpClient);

  // a FIELD, created once: one request for the whole app.
  // HTTP completes, so refCount does not matter here: the value stays cached
  readonly config$ = this.http.get<Config>('/api/config').pipe(shareReplay(1));
}` },
      { label: 'Angular v22: share a live feed', lang: 'ts', src: `import { Injectable } from '@angular/core';
import { shareReplay } from 'rxjs';
import { webSocket } from 'rxjs/webSocket';

@Injectable({ providedIn: 'root' })
export class Prices {
  // never completes: refCount: true closes the socket when the last
  // component unsubscribes, and reopens it when one comes back
  readonly prices$ = webSocket<Price>('wss://example.com/prices').pipe(
    shareReplay({ bufferSize: 1, refCount: true })
  );
}` },
      { label: 'Not shared at all', lang: 'ts', src: `// ✗ a method builds a NEW Observable (and a new cache) on every call,
// so every caller still sends its own request
getConfig() {
  return this.http.get<Config>('/api/config').pipe(shareReplay(1));
}` }
    ],

    tips: [
      'Use the object form, <code>shareReplay({ bufferSize: 1, refCount: true })</code>, for anything that never completes. <b>Why:</b> the shorthand <code>shareReplay(1)</code> means <code>refCount: false</code>, so the source keeps running after every subscriber has left.',
      'For an HTTP call, <code>shareReplay(1)</code> is fine. <b>Why:</b> the request completes, nothing keeps running, and the cached response stays for every later subscriber, whatever <code>refCount</code> says.',
      'Put the shared Observable in a field of a service, created once. <b>Why:</b> the cache lives inside that one Observable; a method or getter that builds a new pipe each call gives each caller its own cache, so nothing is shared.',
      'An error is not cached. <b>Why:</b> shareReplay resets on error, so the next subscriber tries the request again, which is usually what you want for a failed load.',
      'A cached response is never refreshed on its own. <b>Why:</b> it stays until the page reloads; add a refresh trigger (a Subject and <code>switchMap</code> above <code>shareReplay</code>) if the data goes stale. <code>windowTime</code> does not help: once the request has completed, late subscribers get no value and no new request, only the complete.'
    ],

    gotcha: 'Putting operators <b>after</b> <code>shareReplay</code> and expecting them to be shared. In <code>src$.pipe(shareReplay(1), map(heavy))</code>, <code>map(heavy)</code> runs once per subscriber, and a <code>switchMap(http.get)</code> placed there sends one request per subscriber again. Put the expensive work, and the request, <b>above</b> <code>shareReplay</code>.',

    quiz: [
      { q: 'feed$.pipe(shareReplay(1)) on a WebSocket. Every component using it is destroyed. What happens to the socket?', options: ['It closes when the last subscriber leaves', 'It errors', 'It closes after one minute', 'It stays open, because shareReplay(1) means refCount: false'], answer: 3, why: 'With refCount: false (the default), shareReplay never unsubscribes from its source when subscribers leave. Use { bufferSize: 1, refCount: true } to disconnect at zero subscribers.' },
      { q: 'config$ = http.get(url).pipe(shareReplay(1)) in a root service. Three components subscribe at different times. How many requests?', options: ['Three', 'One', 'One per route change', 'Two'], answer: 1, why: 'The first subscriber triggers the request; later subscribers get the replayed response from the buffer. Because the request completed, the cached value stays even if all subscribers leave.' },
      { q: 'With shareReplay({ bufferSize: 1, refCount: true }) on a live feed, all subscribers leave and a new one arrives later. What does it get first?', options: ['A fresh value from a new connection, because the buffer was reset', 'The last value from before, immediately', 'An error', 'Nothing, ever'], answer: 0, why: 'At zero subscribers, refCount: true unsubscribes from the source and resets the buffer. The next subscriber starts a new connection and waits for its first value.' }
    ]
  });
})();
