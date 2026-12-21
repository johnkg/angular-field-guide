/* App shell: hash router (#/, #/lesson/<id>, #/lab), side nav with level filter + full-text search, lesson renderer, quiz scores, progress, theme. */
(function () {
  'use strict';
  const { h, LEVELS } = AFG;
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), nav = $('#nav'), search = $('#search'), menu = $('#menu');
  const learned = new Set(AFG.store.get('learned', []));
  const scores = AFG.store.get('quiz', {}); // id -> { right, total } of the last finished attempt
  let level = AFG.store.get('level', 'all');
  let query = '';
  let players = [];
  let firstRoute = true;

  const trackOf = (id) => AFG.tracks.find((t) => t.id === id) || { name: id, short: id };
  const isReady = (m) => !!AFG.content[m.id];
  const lvlBadge = (l) => h('span', { class: 'lvl lvl-' + l }, LEVELS[l]);
  const verBadge = (v) => (v ? h('span', { class: 'ver' }, v) : null);
  const status = h('p', { class: 'sr-only', role: 'status' });
  search.after(status);

  /* ---------- search: titles plus the full text of every lesson (prose, captions, quiz, code) ---------- */
  const strip = (s) => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  let index = null;
  function lessonText(m) {
    const c = AFG.content[m.id] || {}, v = c.visual || {};
    const steps = (v.lanes || [v]).map((l) => (l.steps || []).map((s) => s.caption));
    return [m.title, m.what, m.since, m.idea, c.lead, c.why, c.gotcha, c.tips, (c.commands || []).map((x) => [x.cmd, x.why]), v.captions, steps,
      (c.quiz || []).map((q) => [q.q, q.options, q.why]), (c.code || []).map((x) => x.src)].flat(Infinity).map(strip).join(' ').replace(/\s+/g, ' ');
  }
  function searchText(id) {
    if (!index) index = new Map(AFG.manifest.map((m) => { const t = lessonText(m); return [m.id, { t, l: t.toLowerCase() }]; }));
    return index.get(id);
  }
  const words = () => query.split(/\s+/).filter(Boolean);
  function matches(m) {
    if (level !== 'all' && m.level !== level) return false;
    if (!query) return true;
    const s = searchText(m.id).l;
    return words().every((w) => s.includes(w));
  }
  // context line when the hit is in the lesson body, not the title
  function snippet(m) {
    const title = m.title.toLowerCase(), w = words().find((x) => !title.includes(x));
    if (!w) return null;
    const { t, l } = searchText(m.id), at = l.indexOf(w);
    const from = Math.max(0, at - 28), to = Math.min(t.length, at + w.length + 40);
    return h('small', { class: 'nv-hit' }, from ? '…' : '', t.slice(from, at), h('mark', null, t.slice(at, at + w.length)), t.slice(at + w.length, to), to < t.length ? '…' : '');
  }

  /* ---------- nav ---------- */
  function buildNav(currentId) {
    nav.textContent = '';
    const cur = AFG.manifest.find((m) => m.id === currentId);
    let shown = 0;
    AFG.tracks.forEach((t) => {
      const items = AFG.manifest.filter((m) => m.track === t.id && matches(m));
      if (!items.length) return;
      shown += items.length;
      const done = items.filter((m) => learned.has(m.id)).length;
      const det = h('details', { class: 'nv-track', open: !!query || (cur ? cur.track === t.id : false) },
        h('summary', null, h('span', null, t.name), h('small', null, h('span', { 'aria-hidden': 'true' }, done + '/' + items.length), h('span', { class: 'sr-only' }, done + ' of ' + items.length + ' learned'))));
      ['b', 'i', 'a'].forEach((l) => {
        const lv = items.filter((m) => m.level === l);
        if (!lv.length) return;
        det.append(h('div', { class: 'nv-lvl' }, LEVELS[l]),
          h('ul', null, lv.map((m) => h('li', null, h('a', {
            href: '#/lesson/' + m.id,
            'aria-current': m.id === currentId ? 'page' : null,
            class: (m.id === currentId ? 'on ' : '') + (isReady(m) ? 'ready' : 'planned') + (learned.has(m.id) ? ' done' : '')
          }, m.title, query ? snippet(m) : null)))));
      });
      nav.append(det);
    });
    if (!nav.children.length) nav.append(h('p', { class: 'nv-empty' }, 'No lessons match.'));
    status.textContent = query ? (shown ? shown + (shown === 1 ? ' lesson matches' : ' lessons match') : 'No lessons match') : '';
  }
  const currentId = () => (location.hash.match(/lesson\/([^/]+)/) || [])[1];

  /* ---------- views ---------- */
  function clear() { players.forEach((p) => p.destroy()); players = []; main.textContent = ''; window.scrollTo(0, 0); }
  function player(host, spec) { try { players.push(AFG.Player(host, spec)); } catch (e) { host.append(h('p', { class: 'err' }, String(e.message))); } }

  function viewHome() {
    clear();
    document.title = 'Angular Field Guide';
    const total = AFG.manifest.length;
    const done = AFG.manifest.filter((m) => learned.has(m.id)).length;
    const sc = Object.values(scores), right = sc.reduce((a, s) => a + s.right, 0), asked = sc.reduce((a, s) => a + s.total, 0);
    const hasProgress = done || sc.length;
    main.append(
      h('header', { class: 'hero' },
        h('p', { class: 'eyebrow' }, 'Tips · tricks · commands · techniques'),
        h('h1', null, 'Angular ', h('span', { class: 'amp' }, '&'), ' AngularJS ', h('br'), 'Field Guide'),
        h('p', { class: 'lede' }, 'From your first binding to zoneless signals. Every lesson shows the difference with a step-through animation, then the code for both frameworks side by side.'),
        bindingDemo(),
        h('div', { class: 'stats' },
          stat(total, 'lessons'), stat(done, 'learned'), stat(asked ? right + '/' + asked : '—', 'quiz answers right'),
          stat(AFG.tracks.length, 'tracks'), stat(Object.keys(AFG.visuals).length, 'visual types'))),
      h('section', { class: 'sec' }, h('h2', null, 'Roadmap'),
        h('p', { class: 'muted' }, 'Each track runs beginner to advanced. Green dots are lessons you marked learned. Progress and quiz scores stay in this browser.'),
        board(),
        hasProgress ? h('button', { type: 'button', class: 'chip reset', onclick: () => {
          if (!confirm('Clear your learned marks and quiz scores in this browser?')) return;
          learned.clear(); Object.keys(scores).forEach((k) => delete scores[k]);
          AFG.store.set('learned', []); AFG.store.set('quiz', {});
          viewHome();
        } }, 'Reset progress') : null),
      h('section', { class: 'sec' }, h('h2', null, 'How a lesson is built'), anatomy()),
      h('section', { class: 'sec' }, h('h2', null, 'Visual types'),
        h('p', { class: 'muted' }, 'Lessons reuse a small set of animation primitives. Try them in the ', h('a', { href: '#/lab' }, 'Visual Lab'), '.'),
        h('div', { class: 'prims' }, (AFG.labDemos || []).map((d) => h('a', { class: 'prim', href: '#/lab/' + d.type },
          h('b', null, d.name), h('span', null, d.blurb), h('small', null, AFG.manifest.filter((m) => m.visual === d.type).length + ' lessons'))),
        h('a', { class: 'prim', href: '#/lab/compare' }, h('b', null, 'Code compare'), h('span', null, 'AngularJS vs Angular tabs, or side by side. Every lesson shows its code this way.'),
          h('small', null, 'all lessons')))));
    buildNav();
  }
  // A working example of interpolation before the first lesson.
  function bindingDemo() {
    const h = AFG.h;
    let count = 1;
    const value = h('code', null, 'count = 1');
    const result = h('strong', { 'aria-live': 'polite' }, '1');
    const demo = h('div', { class: 'binding-demo' },
      h('div', null, h('small', null, 'Component'), value),
      h('div', null, h('small', null, 'Template'), h('code', null, '{{ count }}')),
      h('div', null, h('small', null, 'Page'), result),
      h('button', { type: 'button', onclick() {
        value.textContent = 'count = ' + ++count;
        result.textContent = count;
        demo.classList.remove('run');
        void demo.offsetWidth;
        demo.classList.add('run');
      } }, '+ Increase count'));
    return demo;
  }
  function stat(n, l) { return h('div', { class: 'stat' }, h('b', null, n), h('span', null, l)); }
  function board() {
    return h('div', { class: 'board' }, AFG.tracks.map((t) => {
      const all = AFG.manifest.filter((m) => m.track === t.id), done = all.filter((m) => learned.has(m.id)).length;
      return h('article', { class: 'bd-track' },
        h('header', null, h('h3', null, t.name), h('p', null, t.blurb),
          h('div', { class: 'bd-prog' }, h('progress', { max: all.length, value: done, 'aria-label': t.name + ': ' + done + ' of ' + all.length + ' learned' }),
            h('small', null, done + '/' + all.length + ' learned'))),
        h('div', { class: 'bd-cols' }, ['b', 'i', 'a'].map((l) => {
          const ls = all.filter((m) => m.level === l);
          return h('div', { class: 'bd-col' }, h('h4', null, LEVELS[l], h('small', null, ls.length)),
            h('ul', null, ls.map((m) => h('li', null, h('a', { href: '#/lesson/' + m.id, class: (isReady(m) ? 'ready' : 'planned') + (learned.has(m.id) ? ' done' : '') },
              m.title, learned.has(m.id) ? h('span', { class: 'sr-only' }, ' (learned)') : null)))));
        })));
    }));
  }
  function anatomy() {
    const parts = [
      ['Why', 'One plain-language reason it matters: what breaks, slows down or leaks without it.'],
      ['Live model', 'Step-through animation. Play, pause, step back. Two lanes when comparing A vs B.'],
      ['Code', 'AngularJS and modern Angular tabs, or side by side. Copy button on every block.'],
      ['Tips & commands', 'Short tricks and CLI commands, each with its own why.'],
      ['Gotcha', 'The mistake people actually make in real codebases.'],
      ['Check', 'Three quick questions with the reason behind each answer. Your last score is kept.']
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
      const terms = AFG.gloss ? AFG.gloss(art.querySelectorAll('.lede,.why,.tips,.cmds dd,.gotcha'), m.track) : null;
      if (terms) art.append(terms);
      if (c.quiz && c.quiz.length) art.append(quiz(c.quiz, id));
      const btn = h('button', { type: 'button', class: 'learn' + (learned.has(id) ? ' on' : ''), 'aria-pressed': String(learned.has(id)), onclick: () => {
        learned.has(id) ? learned.delete(id) : learned.add(id);
        AFG.store.set('learned', [...learned]);
        btn.classList.toggle('on'); btn.setAttribute('aria-pressed', String(learned.has(id)));
        btn.textContent = learned.has(id) ? '✓ Learned' : 'Mark learned';
        buildNav(id);
      } }, learned.has(id) ? '✓ Learned' : 'Mark learned');
      art.append(btn);
    }
    const idx = AFG.manifest.indexOf(m), prev = AFG.manifest[idx - 1], next = AFG.manifest[idx + 1];
    art.append(h('nav', { class: 'pager', 'aria-label': 'Previous and next lesson' },
      prev ? h('a', { href: '#/lesson/' + prev.id }, '← ', prev.title) : h('span'),
      next ? h('a', { href: '#/lesson/' + next.id }, next.title, ' →') : h('span')));
    buildNav(id);
  }

  let uid = 0;
  function codeCompare(list) {
    if (list.length === 1) return AFG.codeBlock(list[0].src, list[0].lang);
    const base = 'cmp' + ++uid;
    const panes = list.map((x, n) => h('div', { class: 'cmp-pane', role: 'tabpanel', id: base + 'p' + n, 'aria-labelledby': base + 't' + n, hidden: n > 0 },
      h('div', { class: 'cmp-h' }, x.label), AFG.codeBlock(x.src, x.lang)));
    const select = (n, focus) => {
      tabs.forEach((b, k) => { b.classList.toggle('on', k === n); b.setAttribute('aria-selected', String(k === n)); b.tabIndex = k === n ? 0 : -1; });
      panes.forEach((p, k) => (p.hidden = k !== n && !wrap.classList.contains('side')));
      if (focus) tabs[n].focus();
    };
    const tabs = list.map((x, n) => h('button', {
      type: 'button', role: 'tab', id: base + 't' + n, 'aria-controls': base + 'p' + n, 'aria-selected': String(!n), tabindex: n ? '-1' : '0', class: n ? '' : 'on',
      onclick: () => select(n),
      onkeydown: (e) => {
        const k = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: list.length - 1 }[e.key];
        if (k === undefined) return;
        e.preventDefault(); select((k + list.length) % list.length, true);
      }
    }, x.label));
    const side = h('label', { class: 'cmp-side' }, h('input', { type: 'checkbox', onchange: (e) => {
      wrap.classList.toggle('side', e.target.checked);
      panes.forEach((p, k) => (p.hidden = !e.target.checked && !tabs[k].classList.contains('on')));
    } }), ' Side by side');
    const wrap = h('div', { class: 'cmp' }, h('div', { class: 'cmp-tabs' }, h('div', { class: 'cmp-tl', role: 'tablist', 'aria-label': 'Code versions' }, tabs), side), h('div', { class: 'cmp-panes' }, panes));
    return wrap;
  }

  function quiz(qs, id) {
    const last = scores[id];
    const box = h('div', { class: 'block quiz' }, h('div', { class: 'qz-head' }, h('h2', null, 'Check'),
      last ? h('small', null, 'Last time: ' + last.right + ' of ' + last.total) : null));
    const got = [];
    const score = h('p', { class: 'qz-score', role: 'status' });
    qs.forEach((q, qi) => {
      const res = h('p', { class: 'qz-res', 'aria-live': 'polite' });
      const why = h('p', { class: 'qz-why', hidden: true, html: '<b>Why</b>' + q.why });
      const opts = q.options.map((o, oi) => h('button', { type: 'button', class: 'qz-opt', onclick: () => {
        if (got[qi] !== undefined) return;
        got[qi] = oi === q.answer;
        // aria-disabled, not disabled: keeps keyboard focus on the chosen answer
        opts.forEach((b, k) => { b.setAttribute('aria-disabled', 'true'); b.classList.toggle('right', k === q.answer); b.classList.toggle('wrong', k === oi && oi !== q.answer); });
        res.className = 'qz-res ' + (got[qi] ? 'ok' : 'no');
        res.textContent = got[qi] ? '✓ Correct.' : '✗ Not quite. The right answer is marked in green.';
        why.hidden = false;
        if (got.filter(() => true).length === qs.length) finish();
      }, html: o }));
      box.append(h('div', { class: 'qz' }, h('p', { class: 'qz-q', html: (qi + 1) + '. ' + q.q }),
        h('div', { class: 'qz-opts', role: 'group', 'aria-label': 'Answers to question ' + (qi + 1) }, opts), res, why));
    });
    function finish() {
      const right = got.filter(Boolean).length;
      scores[id] = { right, total: qs.length };
      AFG.store.set('quiz', scores);
      score.textContent = 'You got ' + right + ' of ' + qs.length + '. ';
      score.append(h('button', { type: 'button', class: 'chip', onclick: () => {
        const fresh = quiz(qs, id); box.replaceWith(fresh); fresh.querySelector('.qz-opt').focus();
      } }, 'Try again'));
    }
    box.append(score);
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
    setNav(false);
    // move focus to the new page so screen readers and keyboard users start at its top
    if (!firstRoute && !(parts[0] === 'lab' && parts[1])) main.focus({ preventScroll: true });
    firstRoute = false;
  }

  /* ---------- chrome ---------- */
  function setNav(open) {
    document.body.classList.toggle('nav-open', open);
    menu.setAttribute('aria-expanded', String(open));
  }
  document.querySelectorAll('[data-level]').forEach((b) => {
    const mark = () => document.querySelectorAll('[data-level]').forEach((x) => { x.classList.toggle('on', x.dataset.level === level); x.setAttribute('aria-pressed', String(x.dataset.level === level)); });
    b.addEventListener('click', () => { level = b.dataset.level; AFG.store.set('level', level); mark(); buildNav(currentId()); });
    mark();
  });
  search.addEventListener('input', () => { query = search.value.trim().toLowerCase(); buildNav(currentId()); });
  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) { e.preventDefault(); setNav(true); search.focus(); }
    if (e.key === 'Escape' && document.body.classList.contains('nav-open')) {
      const inRail = document.activeElement.closest && document.activeElement.closest('.rail');
      setNav(false);
      if (inRail && getComputedStyle(menu).display !== 'none') menu.focus();
    }
  });
  menu.addEventListener('click', () => setNav(!document.body.classList.contains('nav-open')));
  $('#scrim').addEventListener('click', () => setNav(false));

  const themes = ['auto', 'light', 'dark'];
  let theme = AFG.store.get('theme', 'auto');
  const themeBtn = $('#theme');
  function applyTheme() {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = theme;
    themeBtn.textContent = { auto: '◐ Auto', light: '☀ Light', dark: '☾ Dark' }[theme];
    themeBtn.setAttribute('aria-label', 'Theme: ' + theme + '. Change theme');
  }
  themeBtn.addEventListener('click', () => { theme = themes[(themes.indexOf(theme) + 1) % 3]; AFG.store.set('theme', theme); applyTheme(); });
  applyTheme();

  window.addEventListener('hashchange', route);
  route();
})();
