/* tree: DOM tree / component tree.
   state.nodes = [{ k, d, label, s, note, badge }]
     k     unique key (keeps the row alive between steps so it animates instead of re-appearing)
     d     depth (indent level)
     s     '' | 'new' | 'hide' | 'dirty' | 'check' | 'skip' | 'onpush' | 'focus'
   Rows missing from the next state animate out (removed from the DOM); rows that appear animate in.
   Covers: ng-if vs ng-show, @for track, change detection (check / skip / OnPush), content projection, @defer swap. */
AFG.visual('tree', {
  mount(el) {
    const list = AFG.h('ul', { class: 'tv-list', role: 'tree' });
    el.append(list);
    return { list };
  },
  render(ctx, state, opt) {
    ctx.list.classList.toggle('no-anim', !opt.animate);
    AFG.keyed(ctx.list, state.nodes || [], (n) => n.k,
      (n) => AFG.h('li', { role: 'treeitem' }, AFG.h('span', { class: 'tv-label' }), AFG.h('span', { class: 'tv-badge' }), AFG.h('span', { class: 'tv-note' })),
      (el, n) => {
        el.style.setProperty('--d', n.d || 0);
        el.className = el.className.replace(/\bs-\S+/g, '').trim() + (n.s ? ' s-' + n.s : '');
        el.setAttribute('aria-level', (n.d || 0) + 1);
        const [label, badge, note] = el.children;
        label.innerHTML = AFG.highlight(n.label, n.lang || 'html');
        badge.textContent = n.badge || ({ dirty: 'Dirty', check: 'Checking', skip: 'Skipped', hide: 'Hidden', new: 'New', onpush: 'OnPush' }[n.s] || '');
        note.textContent = n.note || '';
      });
  }
});
