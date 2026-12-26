/* marbles: RxJS marble diagram. Time runs 0..100; each step moves the playhead (state.t).
   state = { t, streams: [{ label, op, items: [{ t, v, k }], spans: [{ from, to, label }] }] }
     op     operator box drawn above this stream (e.g. 'switchMap(id => http.get(id))')
     k      'n' = next (default), 'e' = error, 'c' = complete, 'x' = cancelled (struck out, e.g. switchMap dropping an inner),
            's' = subscribe, 'u' = unsubscribe (dashed line with a small tag under the lane)
     spans  a marked stretch of waiting: retry backoff, a debounce window, a request in flight
   Items with the same t are stacked, first emitted on top: of(1, 2, 3), a replayed buffer.
   Marbles at or before the playhead are shown; later ones stay faint. Covers map/filter, switchMap vs mergeMap vs
   concatMap vs exhaustMap, debounceTime, combineLatest vs withLatestFrom, async pipe / unsubscribe. */
(function () {
  const MARK = { s: ['sub', 'subscribe'], u: ['unsub', 'unsubscribe'] };
  const PITCH = 25; // px between stacked marbles

  function buildLine(s) {
    const h = AFG.h, items = s.items || [], spans = s.spans || [];
    const line = h('div', { class: 'mb-line' });
    const at = (el, t) => { el.dataset.t = t; line.append(el); };
    spans.forEach((p) => at(h('span', { class: 'mb-span', style: { left: p.from + '%', width: p.to - p.from + '%' } }, h('b', null, p.label || '')), p.from));
    const same = {};
    items.forEach((m) => { if (!m.k || 'nxe'.includes(m.k)) (same[m.t] = same[m.t] || []).push(m); });
    const deepest = Math.max(1, ...Object.values(same).map((g) => g.length));
    if (deepest > 1) line.style.height = deepest * PITCH + 8 + 'px';
    if (spans.length) line.classList.add('has-spans');
    if (items.some((m) => MARK[m.k])) line.classList.add('has-marks');
    items.forEach((m) => {
      const k = m.k || 'n';
      if (MARK[k]) { at(h('span', { class: 'mb-mark mb-' + k, style: { left: m.t + '%' }, title: MARK[k][1] }, h('b', null, MARK[k][0])), m.t); return; }
      const dot = h('span', { class: 'mb-m mb-' + k, style: { left: m.t + '%' }, title: k === 'n' ? String(m.v) : '' },
        k === 'c' ? '' : k === 'e' ? '✕' : String(m.v ?? ''));
      const g = same[m.t];
      if (g && g.length > 1 && k !== 'c') { dot.classList.add('mb-st'); dot.style.marginTop = (g.indexOf(m) - (g.length - 1) / 2) * PITCH - 12 + 'px'; }
      at(dot, m.t);
    });
    return line;
  }

  AFG.visual('marbles', {
    mount(el) {
      const wrap = AFG.h('div', { class: 'mb-wrap' });
      const head = AFG.h('div', { class: 'mb-head' });
      el.append(wrap);
      wrap.append(head);
      return { wrap, head, rows: [] };
    },
    render(ctx, state, opt) {
      ctx.wrap.classList.toggle('no-anim', !opt.animate);
      const streams = state.streams || [], t = state.t ?? 100;
      if (ctx.sig !== streams) {               // rebuild only when the stream set changes
        ctx.sig = streams;
        ctx.rows.forEach((r) => r.remove());
        ctx.rows = streams.map((s) => {
          const row = AFG.h('div', { class: 'mb-row' },
            s.op ? AFG.h('div', { class: 'mb-op' }, AFG.h('code', { html: AFG.highlight(s.op, 'ts') })) : null,
            AFG.h('div', { class: 'mb-track' }, AFG.h('span', { class: 'mb-name' }, s.label || ''), buildLine(s)));
          ctx.wrap.append(row);
          return row;
        });
      }
      ctx.wrap.style.setProperty('--t', t + '%');
      ctx.wrap.querySelectorAll('.mb-line [data-t]').forEach((m) => m.classList.toggle('on', +m.dataset.t <= t));
    }
  });
})();
