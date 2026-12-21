/* timeline: waterfall of bars on a shared time axis. Covers bundle loading (eager vs lazy route), @defer triggers,
   SSR + hydration (full vs incremental), HTTP calls in sequence vs forkJoin, build time (webpack vs esbuild).
   state = { total: 1000, unit: 'ms', cursor: 0..total, bars: [{ k, label, start, end, kind: 'js'|'css'|'net'|'render'|'defer'|'hydrate'|'idle'|'bad', note }] } */
AFG.visual('timeline', {
  mount(el) {
    const axis = AFG.h('div', { class: 'tl-axis' });
    const rows = AFG.h('div', { class: 'tl-rows' });
    const cursor = AFG.h('div', { class: 'tl-cursor' });
    const box = AFG.h('div', { class: 'tl-box' }, rows, cursor, axis);
    el.append(box);
    return { box, axis, rows, cursor };
  },
  render(ctx, state, opt) {
    const total = state.total || 1000, unit = state.unit || 'ms';
    ctx.box.classList.toggle('no-anim', !opt.animate);
    ctx.axis.innerHTML = [0, .5, 1].map((f) => '<span style="left:' + f * 100 + '%">' + Math.round(total * f) + unit + '</span>').join('');
    AFG.keyed(ctx.rows, state.bars || [], (b) => b.k,
      () => AFG.h('div', { class: 'tl-row' }, AFG.h('span', { class: 'tl-name' }), AFG.h('div', { class: 'tl-lane' }, AFG.h('span', { class: 'tl-bar' }))),
      (el, b) => {
        el.firstChild.replaceChildren(b.label, AFG.h('small', null,
          +(b.end - b.start).toFixed(2) + unit + (b.note ? ' · ' + b.note : '')));
        el.classList.toggle('current', state.cursor >= b.start && state.cursor < b.end && state.cursor != null);
        const bar = el.lastChild.firstChild;
        bar.className = 'tl-bar k-' + (b.kind || 'js');
        bar.style.left = b.start / total * 100 + '%';
        bar.style.width = Math.max(0.6, (b.end - b.start) / total * 100) + '%';
        bar.title = b.start + '–' + b.end + unit;
      });
    ctx.cursor.hidden = state.cursor == null;
    if (state.cursor != null) ctx.cursor.style.left = 'calc(var(--tl-name) + (100% - var(--tl-name)) * ' + state.cursor / total + ')';
  }
});
