/* terminal: CLI playback. Steps append lines; going forward types the command, going back re-renders instantly.
   step = { add: [{ t: 'cmd'|'out'|'ok'|'warn'|'err'|'dim', text }], clear: true, title: 'my-app' }
   Also has a file panel: step.files = ['src/app/user/user.ts', ...] marks generated files ('+ ' prefix = new). */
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
    // Finish interrupted typing before appending the next step.
    if (ctx.typing) {
      ctx.typing.span.textContent = ctx.typing.text;
      ctx.typing = null;
    }
    const token = ++ctx.token;
    const extends_ = ctx.out.childElementCount === ctx.shown.length && state.lines.length >= ctx.shown.length && ctx.shown.every((l, n) => l === state.lines[n]);
    if (!extends_ || !opt.animate) {
      ctx.out.textContent = '';
      state.lines.forEach((l) => ctx.out.append(line(l, l.text)));
    } else {
      (async () => {
        for (const l of state.lines.slice(ctx.shown.length)) {
          if (token !== ctx.token) return;
          if (l.t === 'cmd') {
            const row = line(l, ''), span = row.lastChild;
            ctx.typing = { span, text: l.text };
            ctx.out.append(row);
            for (const ch of l.text) { if (token !== ctx.token) return; span.textContent += ch; await AFG.sleep(18); }
            if (token !== ctx.token) return;
            ctx.typing = null;
            await AFG.sleep(160);
          } else { ctx.out.append(line(l, l.text)); await AFG.sleep(60); }
          ctx.out.scrollTop = ctx.out.scrollHeight;
        }
      })();
    }
    ctx.shown = state.lines.slice();
    ctx.out.scrollTop = ctx.out.scrollHeight;
    ctx.files.hidden = !state.files;
    if (state.files) AFG.keyed(ctx.files, state.files, (f) => f.replace(/^\+ /, ''),
      () => AFG.h('li'),
      (el, f) => { el.textContent = f.replace(/^\+ /, ''); el.classList.toggle('new', f.startsWith('+ ')); });

    function line(l, text) {
      const row = AFG.h('div', { class: 'tm-l tm-' + (l.t || 'out') });
      if (l.t === 'cmd') row.append(AFG.h('span', { class: 'tm-ps' }, '$ '));
      row.append(AFG.h('span', null, text));
      return row;
    }
  }
});
