/* App shell: hash router (#/, #/lesson/<id>, #/lab), side nav with level filter + search, lesson renderer, theme, learned state. */
(function () {
  'use strict';
  const { h, LEVELS } = AFG;
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), nav = $('#nav'), search = $('#search');
  const learned = new Set(AFG.store.get('learned', []));
  let level = AFG.store.get('level', 'all');
  let query = '';
  let players = [];

  const trackOf = (id) => AFG.tracks.find((t) => t.id === id) || { name: id, short: id };
  const isReady = (m) => !!AFG.content[m.id];
  const lvlBadge = (l) => h('span', { class: 'lvl lvl-' + l }, LEVELS[l]);
  const verBadge = (v) => (v ? h('span', { class: 'ver' }, v) : null);

  /* ---------- nav ---------- */
  function matches(m) {
    if (level !== 'all' && m.level !== level) return false;
    if (!query) return true;
    return (m.title + ' ' + (m.what || '') + ' ' + (m.since || '')).toLowerCase().includes(query);
  }
  function buildNav(currentId) {
    nav.textContent = '';
    const cur = AFG.manifest.find((m) => m.id === currentId);
    AFG.tracks.forEach((t) => {
      const items = AFG.manifest.filter((m) => m.track === t.id && matches(m));
      if (!items.length) return;
      const det = h('details', { class: 'nv-track', open: !!query || (cur ? cur.track === t.id : false) },
        h('summary', null, h('span', null, t.name), h('small', null, items.filter(isReady).length + '/' + items.length)));
      ['b', 'i', 'a'].forEach((l) => {
        const lv = items.filter((m) => m.level === l);
        if (!lv.length) return;
        det.append(h('div', { class: 'nv-lvl' }, LEVELS[l]),
          h('ul', null, lv.map((m) => h('li', null, h('a', {
            href: '#/lesson/' + m.id,
            class: (m.id === currentId ? 'on ' : '') + (isReady(m) ? 'ready' : 'planned') + (learned.has(m.id) ? ' done' : '')
          }, m.title)))));
      });
      nav.append(det);
    });
    if (!nav.children.length) nav.append(h('p', { class: 'nv-empty' }, 'No lessons match.'));
  }

  /* ---------- views ---------- */
  function clear() { players.forEach((p) => p.destroy()); players = []; main.textContent = ''; window.scrollTo(0, 0); }
  function player(host, spec) { try { players.push(AFG.Player(host, spec)); } catch (e) { host.append(h('p', { class: 'err' }, String(e.message))); } }

  function viewHome() {
    clear();
    document.title = 'Angular Field Guide';
    const total = AFG.manifest.length, ready = AFG.manifest.filter(isReady).length;
    main.append(
      h('header', { class: 'hero' },
        h('p', { class: 'eyebrow' }, 'Tips · tricks · commands · techniques'),
        h('h1', null, 'Angular ', h('span', { class: 'amp' }, '&'), ' AngularJS ', h('br'), 'Field Guide'),
        h('p', { class: 'lede' }, 'From your first binding to zoneless signals. Every lesson shows the difference with a step-through animation, then the code for both frameworks side by side.'),
        h('div', { class: 'stats' },
          stat(total, 'lessons planned'), stat(ready, 'written'), stat(AFG.tracks.length, 'tracks'), stat(Object.keys(AFG.visuals).length, 'visual types'))),
      h('section', { class: 'sec' }, h('h2', null, 'Roadmap'),
        h('p', { class: 'muted' }, 'Each track runs beginner to advanced. Solid dots are written; hollow ones are planned.'),
        board()),
      h('section', { class: 'sec' }, h('h2', null, 'How a lesson is built'), anatomy()),
      h('section', { class: 'sec' }, h('h2', null, 'Visual types'),
        h('p', { class: 'muted' }, 'Lessons reuse a small set of animation primitives. Try them in the ', h('a', { href: '#/lab' }, 'Visual Lab'), '.'),
        h('div', { class: 'prims' }, (AFG.labDemos || []).map((d) => h('a', { class: 'prim', href: '#/lab/' + d.type },
          h('b', null, d.name), h('span', null, d.blurb), h('small', null, AFG.manifest.filter((m) => m.visual === d.type).length + ' lessons'))),
        h('a', { class: 'prim', href: '#/lab/compare' }, h('b', null, 'Code compare'), h('span', null, 'AngularJS vs Angular tabs, or side by side. Used alone for map-style lessons.'),
          h('small', null, AFG.manifest.filter((m) => m.visual === 'compare').length + ' lessons')))));
    buildNav();
  }
  function stat(n, l) { return h('div', { class: 'stat' }, h('b', null, n), h('span', null, l)); }
  function board() {
    return h('div', { class: 'board' }, AFG.tracks.map((t) => h('article', { class: 'bd-track' },
      h('header', null, h('h3', null, t.name), h('p', null, t.blurb)),
      h('div', { class: 'bd-cols' }, ['b', 'i', 'a'].map((l) => {
        const ls = AFG.manifest.filter((m) => m.track === t.id && m.level === l);
        return h('div', { class: 'bd-col' }, h('h4', null, LEVELS[l], h('small', null, ls.length)),
          h('ul', null, ls.map((m) => h('li', null, h('a', { href: '#/lesson/' + m.id, class: isReady(m) ? 'ready' : 'planned' }, m.title)))));
      })))));
  }
  function anatomy() {
    const parts = [
      ['Why', 'One plain-language reason it matters: what breaks, slows down or leaks without it.'],
      ['Live model', 'Step-through animation. Play, pause, step back. Two lanes when comparing A vs B.'],
      ['Code', 'AngularJS and modern Angular tabs, or side by side. Copy button on every block.'],
      ['Tips & commands', 'Short tricks and CLI commands, each with its own why.'],
      ['Gotcha', 'The mistake people actually make in real codebases.'],
      ['Check', 'Three quick questions with the reason behind each answer.']
    ];
    return h('ol', { class: 'anat' }, parts.map(([a, b], n) => h('li', null, h('span', null, String(n + 1).padStart(2, '0')), h('b', null, a), h('p', null, b))));
  }

  function viewLesson(id) {
    const m = AFG.manifest.find((x) => x.id === id);
    if (!m) return notFound();
    clear();
    document.title = m.title + ' · Angular Field Guide';
    const c = AFG.content[id];
    const t = trackOf(m.track);
    const art = h('article', { class: 'lesson' },
      h('p', { class: 'crumb' }, h('a', { href: '#/' }, 'Roadmap'), ' / ', t.name, ' / ', LEVELS[m.level]),
      h('h1', null, m.title),
      h('div', { class: 'badges' }, lvlBadge(m.level), verBadge(m.since), m.visual ? h('span', { class: 'vis' }, m.visual) : null));
    main.append(art);

    if (!c) {
      art.append(h('div', { class: 'planned-card' },
        h('p', { class: 'eyebrow' }, 'Planned'),
        h('p', { class: 'lede' }, m.what || ''),
        h('p', { class: 'muted' }, 'Visual idea: ', m.idea || '—')));
      const demo = (AFG.labDemos || []).find((d) => d.type === m.visual);
      if (demo) {
        const box = h('div', { class: 'block' }, h('h2', null, 'Preview of the ', h('code', null, m.visual), ' visual'), h('p', { class: 'muted' }, 'Placeholder data from the Visual Lab, not this lesson.'));
        art.append(box); player(box, demo.spec);
      } else if (m.visual === 'compare') {
        art.append(h('div', { class: 'block' }, h('h2', null, 'Preview of the code compare'), h('p', { class: 'muted' }, 'Placeholder code from the Visual Lab, not this lesson.'), codeCompare(AFG.labCode || [])));
      }
    } else {
      if (c.lead) art.append(h('p', { class: 'lede', html: c.lead }));
      if (c.why) art.append(h('p', { class: 'why', html: '<b>Why</b>' + c.why }));
      if (c.visual) {
        const box = h('div', { class: 'block' }, h('h2', null, 'Live model')); art.append(box);
        player(box, c.visual.lanes || c.visual.type ? c.visual : Object.assign({ type: m.visual }, c.visual)); // single lane defaults to the manifest's visual
      }
      if (c.code && c.code.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Code'), codeCompare(c.code)));
      if (c.tips && c.tips.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Tips'), h('ul', { class: 'tips' }, c.tips.map((x) => h('li', { html: x })))));
      if (c.commands && c.commands.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Commands'),
        h('dl', { class: 'cmds' }, c.commands.map((x) => [h('dt', null, AFG.codeBlock(x.cmd, 'sh')), h('dd', { html: '<b>Why</b>' + x.why })]))));
      if (c.gotcha) art.append(h('aside', { class: 'gotcha', html: '<b>Gotcha</b>' + c.gotcha }));
      if (c.quiz && c.quiz.length) art.append(quiz(c.quiz, id));
      const btn = h('button', { type: 'button', class: 'learn' + (learned.has(id) ? ' on' : ''), onclick: () => {
        learned.has(id) ? learned.delete(id) : learned.add(id);
        AFG.store.set('learned', [...learned]);
        btn.classList.toggle('on'); btn.textContent = learned.has(id) ? '✓ Learned' : 'Mark learned';
        buildNav(id);
      } }, learned.has(id) ? '✓ Learned' : 'Mark learned');
      art.append(btn);
    }
    const idx = AFG.manifest.indexOf(m), prev = AFG.manifest[idx - 1], next = AFG.manifest[idx + 1];
    art.append(h('nav', { class: 'pager' },
      prev ? h('a', { href: '#/lesson/' + prev.id }, '← ', prev.title) : h('span'),
      next ? h('a', { href: '#/lesson/' + next.id }, next.title, ' →') : h('span')));
    buildNav(id);
  }

  function codeCompare(list) {
    if (list.length === 1) return AFG.codeBlock(list[0].src, list[0].lang);
    const panes = list.map((x, n) => h('div', { class: 'cmp-pane', hidden: n > 0 }, h('div', { class: 'cmp-h' }, x.label), AFG.codeBlock(x.src, x.lang)));
    const tabs = list.map((x, n) => h('button', { type: 'button', role: 'tab', class: n ? '' : 'on', onclick: () => {
      tabs.forEach((b, k) => b.classList.toggle('on', k === n)); panes.forEach((p, k) => (p.hidden = k !== n && !wrap.classList.contains('side')));
    } }, x.label));
    const side = h('label', { class: 'cmp-side' }, h('input', { type: 'checkbox', onchange: (e) => {
      wrap.classList.toggle('side', e.target.checked);
      panes.forEach((p, k) => (p.hidden = !e.target.checked && !tabs[k].classList.contains('on')));
    } }), ' Side by side');
    const wrap = h('div', { class: 'cmp' }, h('div', { class: 'cmp-tabs', role: 'tablist' }, tabs, side), h('div', { class: 'cmp-panes' }, panes));
    return wrap;
  }

  function quiz(qs, id) {
    const box = h('div', { class: 'block quiz' }, h('h2', null, 'Check'));
    qs.forEach((q, qi) => {
      const why = h('p', { class: 'qz-why', hidden: true, html: '<b>Why</b>' + q.why });
      const opts = q.options.map((o, oi) => h('button', { type: 'button', class: 'qz-opt', onclick: () => {
        opts.forEach((b, k) => { b.disabled = true; b.classList.toggle('right', k === q.answer); b.classList.toggle('wrong', k === oi && oi !== q.answer); });
        why.hidden = false;
      }, html: o }));
      box.append(h('div', { class: 'qz' }, h('p', { class: 'qz-q', html: (qi + 1) + '. ' + q.q }), h('div', { class: 'qz-opts' }, opts), why));
    });
    return box;
  }

  function viewLab(focus) {
    clear();
    document.title = 'Visual Lab · Angular Field Guide';
    main.append(h('header', { class: 'hero small' },
      h('p', { class: 'eyebrow' }, 'Visual Lab'),
      h('h1', null, 'Animation primitives'),
      h('p', { class: 'lede' }, 'Every lesson visual is built from one of these. Placeholder data, real engine. Use ← → or Space when a player is focused.')));
    (AFG.labDemos || []).forEach((d) => {
      const sec = h('section', { class: 'sec', id: 'lab-' + d.type }, h('h2', null, d.name, ' ', h('code', null, d.type)), h('p', { class: 'muted' }, d.blurb));
      main.append(sec); player(sec, d.spec);
    });
    main.append(h('section', { class: 'sec', id: 'lab-compare' }, h('h2', null, 'Code compare'), h('p', { class: 'muted' }, 'Tabs, or side by side on wide screens.'), codeCompare(AFG.labCode || [])));
    buildNav();
    if (focus) { const el = document.getElementById('lab-' + focus); if (el) el.scrollIntoView(); }
  }

  function notFound() { clear(); main.append(h('div', { class: 'hero small' }, h('h1', null, 'Not found'), h('p', null, h('a', { href: '#/' }, 'Back to the roadmap')))); buildNav(); }

  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    if (parts[0] === 'lesson' && parts[1]) viewLesson(decodeURIComponent(parts[1]));
    else if (parts[0] === 'lab') viewLab(parts[1]);
    else viewHome();
    document.body.classList.remove('nav-open');
  }

  /* ---------- chrome ---------- */
  document.querySelectorAll('[data-level]').forEach((b) => {
    b.classList.toggle('on', b.dataset.level === level);
    b.addEventListener('click', () => {
      level = b.dataset.level; AFG.store.set('level', level);
      document.querySelectorAll('[data-level]').forEach((x) => x.classList.toggle('on', x === b));
      buildNav((location.hash.match(/lesson\/([^/]+)/) || [])[1]);
    });
  });
  search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); buildNav((location.hash.match(/lesson\/([^/]+)/) || [])[1]); });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); document.body.classList.add('nav-open'); search.focus(); }
    if (e.key === 'Escape') document.body.classList.remove('nav-open');
  });
  $('#menu').addEventListener('click', () => document.body.classList.toggle('nav-open'));

  const themes = ['auto', 'light', 'dark'];
  let theme = AFG.store.get('theme', 'auto');
  const themeBtn = $('#theme');
  function applyTheme() {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = theme;
    themeBtn.textContent = { auto: '◐ Auto', light: '☀ Light', dark: '☾ Dark' }[theme];
  }
  themeBtn.addEventListener('click', () => { theme = themes[(themes.indexOf(theme) + 1) % 3]; AFG.store.set('theme', theme); applyTheme(); });
  applyTheme();

  window.addEventListener('hashchange', route);
  route();
})();
