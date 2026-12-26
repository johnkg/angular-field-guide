/* timeline: waterfall of bars on a shared axis. Covers bundle loading (eager vs lazy route), @defer triggers,
   SSR + hydration (full vs incremental), HTTP calls in sequence vs forkJoin, build time (webpack vs esbuild), size budgets.
   state = {
     total: 1000, unit: 'ms', cursor: 0..total,
     axis: 'text under the axis, can change per step',
     limits: [{ at, label, tone: 'warn'|'bad'|'good' }],     // fixed dashed lines, e.g. a size budget
     bars: [{ k, label, start, end, kind: 'js'|'css'|'net'|'render'|'defer'|'hydrate'|'idle'|'bad', note,
              segs: [{ k, v, kind }] }]                       // segs: one stacked bar; its end = start + the sum of v
   }
   A note goes after its bar when it fits, else inside the bar, before it, or on a line below, so it never leaves the lane. */
(function () {
  const endOf = (b) => (b.segs ? b.segs.reduce((n, s) => n + s.v, b.start || 0) : b.end);

  function placeNotes(ctx) {
    ctx.rows.querySelectorAll('.tl-row:not(.leaving)').forEach((row) => {
      const lane = row.lastChild, bar = lane.firstChild, note = bar.firstChild, W = lane.clientWidth;
      bar.classList.remove('n-in', 'n-pre', 'n-low');
      row.classList.remove('low');
      note.style.left = '';
      if (!note.textContent || !W) return;
      const tw = note.offsetWidth, x = row._x * W, w = Math.max(row._w * W, 4);
      if (x + w + 6 + tw <= W) return;
      if (w >= tw + 10 && !/k-(idle|stack)/.test(bar.className)) bar.classList.add('n-in');
      else if (x >= tw + 6) bar.classList.add('n-pre');
      else {
        bar.classList.add('n-low'); row.classList.add('low');
        note.style.left = Math.round(Math.max(0, Math.min(x, W - tw)) - x) + 'px';
      }
    });
  }

  AFG.visual('timeline', {
    mount(el) {
      const h = AFG.h;
      const axis = h('div', { class: 'tl-axis' }), rows = h('div', { class: 'tl-rows' });
      const cursor = h('div', { class: 'tl-cursor' }), limits = h('div', { class: 'tl-limits' });
      const box = h('div', { class: 'tl-box' }, limits, rows, cursor, axis);
      const sub = h('p', { class: 'tl-sub' });
      el.append(box, sub);
      const ctx = { box, axis, rows, cursor, limits, sub };
      AFG.onWidth(box, () => placeNotes(ctx));
      return ctx;
    },
    render(ctx, state, opt) {
      const total = state.total || 1000, unit = state.unit || 'ms';
      const limits = state.limits || [];
      ctx.box.classList.toggle('no-anim', !opt.animate);
      ctx.box.classList.toggle('has-limits', !!limits.length);
      ctx.axis.innerHTML = [0, .5, 1].map((f) => '<span style="left:' + f * 100 + '%">' + Math.round(total * f) + unit + '</span>').join('');
      ctx.sub.textContent = state.axis || '';
      AFG.keyed(ctx.limits, limits, (l) => l.k || l.label,
        () => AFG.h('span', { class: 'tl-limit' }, AFG.h('b')),
        (el, l) => {
          el.style.left = l.at / total * 100 + '%';
          el.dataset.tone = l.tone || '';
          el.dataset.end = l.at / total > .75 ? '1' : '';
          el.firstChild.textContent = l.label;
        });
      AFG.keyed(ctx.rows, state.bars || [], (b) => b.k,
        () => AFG.h('div', { class: 'tl-row' }, AFG.h('span', { class: 'tl-name' }), AFG.h('div', { class: 'tl-lane' }, AFG.h('span', { class: 'tl-bar' }, AFG.h('i'), AFG.h('span', { class: 'tl-segs' })))),
        (el, b) => {
          el.firstChild.textContent = b.label;
          const bar = el.lastChild.firstChild, end = endOf(b), size = end - b.start;
          el._x = b.start / total;
          el._w = size / total;
          bar.className = 'tl-bar k-' + (b.segs ? 'stack' : b.kind || 'js');
          bar.style.left = el._x * 100 + '%';
          bar.style.width = Math.max(0.6, el._w * 100) + '%';
          bar.firstChild.textContent = b.note || '';
          AFG.keyed(bar.lastChild, b.segs || [], (s) => s.k, () => AFG.h('span'),
            (s, d) => { s.className = s.className.replace(/\bk-\S+/g, '').trim() + ' k-' + (d.kind || 'js'); s.style.width = d.v / size * 100 + '%'; });
        });
      placeNotes(ctx);
      ctx.cursor.hidden = state.cursor == null;
      if (state.cursor != null) ctx.cursor.style.left = 'calc(var(--tl-name) + (100% - var(--tl-name)) * ' + state.cursor / total + ')';
    }
  });
})();
