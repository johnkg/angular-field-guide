/* marbles: RxJS marble diagram. Time runs 0..100; each step moves the playhead (state.t).
   state = { t, streams: [{ label, op, items: [{ t, v, k: 'n'|'e'|'c'|'x' }] }] }
     op  operator box drawn above this stream (e.g. 'switchMap(id => http.get(id))')
     k   n = next (default), e = error, c = complete, x = cancelled (struck out, e.g. switchMap dropping an inner)
   Marbles at or before the playhead are shown; later ones stay faint. Covers map/filter, switchMap vs mergeMap vs
   concatMap vs exhaustMap, debounceTime, combineLatest vs withLatestFrom, async pipe / unsubscribe. */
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
    const streams = state.streams || [];
    if (ctx.sig !== streams) {               // rebuild only when the stream set changes
      ctx.sig = streams;
      ctx.rows.forEach((r) => r.remove());
      ctx.rows = streams.map((s) => {
        const line = AFG.h('div', { class: 'mb-line' });
        (s.items || []).forEach((m) => {
          const k = m.k || 'n';
          const dot = AFG.h('span', { class: 'mb-m mb-' + k, style: { left: m.t + '%' }, title: k === 'n' ? String(m.v) : '' },
            k === 'c' ? '' : k === 'e' ? '✕' : String(m.v ?? ''));
          dot.dataset.t = m.t;
          line.append(dot);
        });
        const row = AFG.h('div', { class: 'mb-row' },
          s.op ? AFG.h('div', { class: 'mb-op' }, AFG.h('code', { html: AFG.highlight(s.op, 'ts') })) : null,
          AFG.h('div', { class: 'mb-track' }, AFG.h('span', { class: 'mb-name' }, s.label || ''), line));
        ctx.wrap.append(row);
        return row;
      });
    }
    ctx.wrap.style.setProperty('--t', (state.t ?? 100) + '%');
    ctx.wrap.querySelectorAll('.mb-m').forEach((m) => m.classList.toggle('on', +m.dataset.t <= (state.t ?? 100)));
  }
});
