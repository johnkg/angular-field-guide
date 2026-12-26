/* terminal: CLI playback. Steps append lines; going forward types the command, going back re-renders instantly.
   step = { add: [{ t: 'cmd'|'out'|'ok'|'warn'|'err'|'dim'|'add'|'del', text }], clear: true, title: 'my-app' }
     add / del are diff lines: the + or - sign is drawn for you, so leave it out of the text.
   Also has a file panel: step.files = ['src/app/user/user.ts', ...], step.filesLabel = 'shop/'.
     Prefixes: '+ ' = created, '~ ' = updated, '- ' = deleted (struck out; leave it out of the next step). */
(function () {
  const SIGN = { cmd: '$ ', add: '+ ', del: '- ' };
  const FILE = { '+': 'new', '~': 'upd', '-': 'del' };
  const bare = (f) => f.replace(/^[+~-] /, '');

  AFG.visual('terminal', {
    init: () => ({ lines: [], files: null, title: 'terminal' }),
    reduce(prev, step) {
      const lines = step.clear ? [] : prev.lines.slice();
      if (step.add) lines.push(...step.add);
      return Object.assign({}, prev, step, { lines, add: undefined });
    },
    mount(el) {
      const title = AFG.h('div', { class: 'tm-title' });
      const out = AFG.h('div', { class: 'tm-out', role: 'log' });
      const files = AFG.h('ul', { class: 'tm-files' });
      el.append(AFG.h('div', { class: 'tm-win' }, AFG.h('div', { class: 'tm-bar' }, AFG.h('i'), AFG.h('i'), AFG.h('i'), title), out), files);
      return { out, files, title, shown: [], token: 0 };
    },
    render(ctx, state, opt) {
      ctx.title.textContent = state.title;
      const token = ++ctx.token;
      const extends_ = state.lines.length >= ctx.shown.length && ctx.shown.every((l, n) => l === state.lines[n]);
      if (!extends_ || !opt.animate) {
        ctx.out.textContent = '';
        state.lines.forEach((l) => ctx.out.append(line(l, l.text)));
      } else {
        (async () => {
          for (const l of state.lines.slice(ctx.shown.length)) {
            if (token !== ctx.token) return;
            if (l.t === 'cmd') {
              const row = line(l, ''), span = row.lastChild;
              ctx.out.append(row);
              for (const ch of l.text) { if (token !== ctx.token) return; span.textContent += ch; await AFG.sleep(18); }
              await AFG.sleep(160);
            } else { ctx.out.append(line(l, l.text)); await AFG.sleep(60); }
            ctx.out.scrollTop = ctx.out.scrollHeight;
          }
        })();
      }
      ctx.shown = state.lines.slice();
      ctx.out.scrollTop = ctx.out.scrollHeight;
      ctx.files.hidden = !state.files;
      ctx.files.dataset.label = state.filesLabel || '';
      if (state.files) AFG.keyed(ctx.files, state.files, bare,
        () => AFG.h('li'),
        (el, f) => { el.textContent = bare(f); for (const p in FILE) el.classList.toggle(FILE[p], f.startsWith(p + ' ')); });

      function line(l, text) {
        const row = AFG.h('div', { class: 'tm-l tm-' + (l.t || 'out') });
        if (SIGN[l.t]) row.append(AFG.h('span', { class: 'tm-ps' }, SIGN[l.t]));
        row.append(AFG.h('span', null, text));
        return row;
      }
    }
  });
})();
