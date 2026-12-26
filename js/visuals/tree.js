/* tree: DOM tree / component tree.
   state.nodes = [{ k, d, label, s, note, badge, owner }]
     k     unique key (keeps the row alive between steps so it animates instead of re-appearing)
     d     depth (indent level)
     s     '' | 'new' | 'hide' | 'dirty' | 'check' | 'skip' | 'onpush' | 'focus'
     owner 'ajs' | 'ng'  hybrid trees: coloured left edge (dashed = AngularJS, solid = Angular) plus a legend; independent of s
   Rows missing from the next state animate out (removed from the DOM); rows that appear animate in; rows that change order slide.
   Covers: ng-if vs ng-show, @for track, change detection (check / skip / OnPush), content projection, @defer swap. */
AFG.visual('tree', {
  mount(el) {
    const OWN = { ajs: 'AngularJS', ng: 'Angular' };
    const legend = AFG.h('div', { class: 'tv-legend', hidden: true }, Object.keys(OWN).map((o) => AFG.h('span', { 'data-own': o }, OWN[o])));
    const list = AFG.h('ul', { class: 'tv-list', role: 'tree' });
    el.append(legend, list);
    return { list, legend, OWN, order: [] };
  },
  render(ctx, state, opt) {
    const nodes = state.nodes || [], keys = nodes.map((n) => n.k);
    ctx.list.classList.toggle('no-anim', !opt.animate);
    ctx.legend.hidden = !nodes.some((n) => n.owner);
    // rows that stay but swap places: remember where they were, then slide them from there
    const stay = ctx.order.filter((k) => keys.includes(k)), moved = stay.join('\n') !== keys.filter((k) => stay.includes(k)).join('\n');
    const map = ctx.list._keyed, from = opt.animate && moved && map ? new Map(stay.map((k) => [k, map.get(k).offsetTop])) : null;
    ctx.order = keys;
    AFG.keyed(ctx.list, nodes, (n) => n.k,
      (n) => AFG.h('li', { role: 'treeitem' }, AFG.h('span', { class: 'sr-only' }), AFG.h('span', { class: 'tv-label' }), AFG.h('span', { class: 'tv-badge' }), AFG.h('span', { class: 'tv-note' })),
      (el, n) => {
        el.style.setProperty('--d', n.d || 0);
        el.className = el.className.replace(/\bs-\S+/g, '').trim() + (n.s ? ' s-' + n.s : '');
        el.dataset.own = n.owner || '';
        const [own, label, badge, note] = el.children;
        own.textContent = n.owner ? ctx.OWN[n.owner] + ': ' : '';
        label.innerHTML = AFG.highlight(n.label, n.lang || 'html');
        badge.textContent = n.badge || ({ dirty: 'Dirty', check: 'Checking', skip: 'Skipped', hide: 'Hidden', new: 'New', onpush: 'OnPush' }[n.s] || '');
        note.textContent = n.note || '';
      });
    if (from) from.forEach((top, k) => {
      const el = map.get(k), dy = top - el.offsetTop;
      if (dy) el.animate([{ transform: 'translateY(' + dy + 'px)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.7,.2,1)' });
    });
  }
});
