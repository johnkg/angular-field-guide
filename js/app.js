/* App shell: hash router (#/, #/lesson/<id>, #/lab, #/errors, #/bugs, #/practice, #/review, #/backup, #/new), side nav with level filter + full-text search, lesson renderer,
   quiz scores, progress, bookmarks, notes, error lookup, bug challenges, interview practice, review of missed questions, backup, changelog, theme. */
(function () {
  'use strict';
  const { h, LEVELS } = AFG;
  const $ = (s) => document.querySelector(s);
  const main = $('#main'), nav = $('#nav'), search = $('#search'), menu = $('#menu');
  const learned = new Set(AFG.store.get('learned', []));
  const scores = AFG.store.get('quiz', {}); // id -> { right, total } of the last finished attempt
  const stars = new Set(AFG.store.get('stars', []));
  const notes = AFG.store.get('notes', {}); // id -> the reader's own notes
  const review = AFG.store.get('review', {}); // missed quiz questions and bugs, see js/study.js
  const found = new Set(AFG.store.get('bugs', [])); // bug challenges the reader solved
  const dueNow = () => AFG.study.due(review, Date.now());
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
  function lessonParts(m) {
    const c = AFG.content[m.id] || {}, v = c.visual || {};
    const steps = (v.lanes || [v]).map((l) => (l.steps || []).map((s) => s.caption));
    const prose = [m.title, m.what, m.since, m.idea, c.lead, c.why, c.gotcha, c.tips, (c.commands || []).map((x) => x.why), v.captions, steps,
      (c.quiz || []).map((q) => [q.q, q.options, q.why])].flat(Infinity).map(strip).join(' ');
    const code = [(c.commands || []).map((x) => x.cmd), (c.code || []).map((x) => x.src)].flat().join('\n');
    return { prose, code };
  }
  function lessonText(m) { const p = lessonParts(m); return (p.prose + ' ' + p.code).replace(/\s+/g, ' '); }
  // rough reading time: prose at 200 words a minute, code at 25 lines a minute
  const minutes = {};
  function readMin(m) {
    if (!(m.id in minutes)) {
      const p = lessonParts(m);
      minutes[m.id] = isReady(m) ? Math.max(1, Math.round(p.prose.split(/\s+/).filter(Boolean).length / 200 + p.code.split('\n').length / 25)) : 0;
    }
    return minutes[m.id];
  }
  function searchText(id) {
    if (!index) index = new Map(AFG.manifest.map((m) => { const t = lessonText(m); return [m.id, { t, l: t.toLowerCase() }]; }));
    return index.get(id);
  }
  const words = () => query.split(/\s+/).filter(Boolean);
  function matches(m) {
    if (level !== 'all' && m.level !== level) return false;
    if (!query) return true;
    const s = searchText(m.id).l + ' ' + (notes[m.id] || '').toLowerCase(); // your own notes are searchable too
    return words().every((w) => s.includes(w));
  }
  // context line when the hit is in the lesson body, not the title
  function snippet(m) {
    const title = m.title.toLowerCase(), w = words().find((x) => !title.includes(x));
    if (!w) return null;
    let { t, l } = searchText(m.id), at = l.indexOf(w);
    if (at < 0) { t = 'Note: ' + (notes[m.id] || ''); l = t.toLowerCase(); at = l.indexOf(w); }
    const from = Math.max(0, at - 28), to = Math.min(t.length, at + w.length + 40);
    return h('small', { class: 'nv-hit' }, from ? '…' : '', t.slice(from, at), h('mark', null, t.slice(at, at + w.length)), t.slice(at + w.length, to), to < t.length ? '…' : '');
  }

  /* ---------- nav ---------- */
  function buildNav(currentId) {
    nav.textContent = '';
    const n = dueNow().length;
    $('#due').textContent = n || '';
    $('#due-sr').textContent = n ? ' due' : '';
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
          }, m.title, stars.has(m.id) ? [h('span', { class: 'nv-star', 'aria-hidden': 'true' }, '★'), h('span', { class: 'sr-only' }, ' (saved)')] : null,
          query ? snippet(m) : null)))));
      });
      nav.append(det);
    });
    if (!shown) nav.append(h('p', { class: 'nv-empty' }, 'No lessons match.'));
    const err = query ? AFG.findErrors(query) : null, errs = err && err.exact ? err.hits.slice(0, 3) : [];
    if (errs.length) nav.prepend(h('div', { class: 'nv-err' }, h('b', null, 'Error lookup'), h('ul', null, errs.map((e) => h('li', null, h('a', { href: errHref(e) }, e.id + ': ' + e.title))))));
    status.textContent = query ? (shown ? shown + (shown === 1 ? ' lesson matches' : ' lessons match') : 'No lessons match') + (errs.length ? '. ' + errs.length + (errs.length === 1 ? ' error' : ' errors') + ' found in Error lookup' : '') : '';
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
    const hasProgress = done || sc.length || found.size || AFG.study.waiting(review).length, dueCount = dueNow().length;
    const latest = (AFG.changes || [])[0];
    main.append(
      h('header', { class: 'hero' },
        h('p', { class: 'eyebrow' }, 'Tips · tricks · commands · techniques'),
        h('h1', null, 'Angular ', h('span', { class: 'amp' }, '&'), ' AngularJS ', h('br'), 'Field Guide'),
        h('p', { class: 'lede' }, 'From your first binding to zoneless signals. Every lesson shows the difference with a step-through animation, then the code for both frameworks side by side.'),
        bindingDemo(),
        h('div', { class: 'stats' },
          stat(total, 'lessons'), stat(done, 'learned'), stat(asked ? right + '/' + asked : '—', 'quiz answers right'),
          stat(AFG.tracks.length, 'tracks'), stat(Object.keys(AFG.visuals).length, 'visual types')),
        h('p', { class: 'hero-links' }, dueCount ? h('a', { href: '#/review' }, 'Review ' + dueCount + ' missed ' + (dueCount === 1 ? 'question' : 'questions') + ' →') : null,
          h('a', { href: '#/errors' }, 'Look up an error →'),
          h('a', { href: '#/bugs' }, 'Spot the bug →'),
          h('a', { href: '#/practice' }, 'Interview practice →'),
          latest ? h('a', { href: '#/new' }, 'What’s new: ' + latest.title + ' →') : null)),
      stars.size ? h('section', { class: 'sec' }, h('h2', null, 'My list'),
        h('ul', { class: 'mylist' }, AFG.manifest.filter((m) => stars.has(m.id)).map((m) => h('li', null, h('a', { href: '#/lesson/' + m.id }, m.title),
          h('small', null, trackOf(m.track).name + ' · ' + LEVELS[m.level] + (notes[m.id] ? ' · has notes' : '')))))) : null,
      h('section', { class: 'sec' }, h('h2', null, 'Roadmap'),
        h('p', { class: 'muted' }, 'Each track runs beginner to advanced. Green dots are lessons you marked learned. Progress, quiz scores and notes stay in this browser: ', h('a', { href: '#/backup' }, 'make a backup'), ' to keep them safe.'),
        board(),
        hasProgress ? h('button', { type: 'button', class: 'chip reset', onclick: () => {
          if (!confirm('Clear your learned marks, quiz scores, found bugs and review questions in this browser? Saved lessons and notes stay.')) return;
          learned.clear(); found.clear(); [scores, review].forEach((o) => Object.keys(o).forEach((k) => delete o[k]));
          AFG.store.set('learned', []); AFG.store.set('quiz', {}); AFG.store.set('review', {}); AFG.store.set('bugs', []);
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
              m.title, learned.has(m.id) ? h('span', { class: 'sr-only' }, ' (learned)') : null,
              readMin(m) ? h('small', { class: 'bd-min' }, readMin(m) + ' min') : null)))));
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
      ['Check', 'Three quick questions with the reason behind each answer. Questions you miss come back in Review.']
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
      h('div', { class: 'badges' }, lvlBadge(m.level), verBadge(m.since), m.visual ? h('span', { class: 'vis' }, m.visual) : null,
        readMin(m) ? h('span', { class: 'vis' }, '~' + readMin(m) + ' min read') : null));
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
      const errs = (AFG.errors || []).filter((e) => e.lesson === id), bugs = (AFG.bugs || []).filter((b) => b.lesson === id);
      if (errs.length || bugs.length) art.append(h('div', { class: 'block' }, h('h2', null, 'Errors and bugs on this topic'), h('ul', { class: 'mylist' },
        errs.map((e) => h('li', null, h('a', { href: errHref(e) }, e.id + ': ' + e.title))),
        bugs.map((b) => h('li', null, h('a', { href: '#/bugs/' + b.id }, 'Spot the bug: ' + b.title))))));
      if (c.quiz && c.quiz.length) art.append(quiz(c.quiz, id));
      const btn = h('button', { type: 'button', class: 'learn' + (learned.has(id) ? ' on' : ''), 'aria-pressed': String(learned.has(id)), onclick: () => {
        learned.has(id) ? learned.delete(id) : learned.add(id);
        AFG.store.set('learned', [...learned]);
        btn.classList.toggle('on'); btn.setAttribute('aria-pressed', String(learned.has(id)));
        btn.textContent = learned.has(id) ? '✓ Learned' : 'Mark learned';
        buildNav(id);
      } }, learned.has(id) ? '✓ Learned' : 'Mark learned');
      const starBtn = h('button', { type: 'button', class: 'learn star' + (stars.has(id) ? ' on' : ''), 'aria-pressed': String(stars.has(id)), onclick: () => {
        stars.has(id) ? stars.delete(id) : stars.add(id);
        AFG.store.set('stars', [...stars]);
        starBtn.classList.toggle('on'); starBtn.setAttribute('aria-pressed', String(stars.has(id)));
        starBtn.textContent = stars.has(id) ? '★ Saved' : '☆ Save to my list';
        buildNav(id);
      } }, stars.has(id) ? '★ Saved' : '☆ Save to my list');
      art.append(h('div', { class: 'actions' }, btn, starBtn), noteBox(id));
    }
    const idx = AFG.manifest.indexOf(m), prev = AFG.manifest[idx - 1], next = AFG.manifest[idx + 1];
    art.append(h('nav', { class: 'pager', 'aria-label': 'Previous and next lesson' },
      prev ? h('a', { href: '#/lesson/' + prev.id }, '← ', prev.title) : h('span'),
      next ? h('a', { href: '#/lesson/' + next.id }, next.title, ' →') : h('span')));
    buildNav(id);
  }

  function noteBox(id) {
    const st = h('small', { class: 'note-st', 'aria-live': 'polite' });
    let t;
    const ta = h('textarea', { id: 'note-' + id, rows: '4', placeholder: 'Saved in this browser only.', oninput: () => {
      clearTimeout(t);
      t = setTimeout(() => {
        if (ta.value.trim()) notes[id] = ta.value; else delete notes[id];
        AFG.store.set('notes', notes);
        st.textContent = 'Saved';
        setTimeout(() => (st.textContent = ''), 1500);
      }, 400);
    } });
    ta.value = notes[id] || '';
    return h('details', { class: 'notes', open: !!notes[id] }, h('summary', null, 'My notes'),
      h('label', { class: 'sr-only', for: 'note-' + id }, 'My notes for this lesson'), ta, st);
  }

  function shuffle(a) { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; }
  function viewPractice(track) {
    clear();
    document.title = 'Interview practice · Angular Field Guide';
    const deck = shuffle(AFG.manifest.filter((m) => isReady(m) && AFG.content[m.id].why && (!track || m.track === track)));
    let i = 0;
    const cur = track || '';
    const chips = h('nav', { class: 'chips', 'aria-label': 'Practice track' }, [{ id: '', name: 'All tracks' }].concat(AFG.tracks).map((t) =>
      h('a', { href: '#/practice' + (t.id ? '/' + t.id : ''), class: 'chip' + (cur === t.id ? ' on' : ''), 'aria-current': cur === t.id ? 'page' : null }, t.name)));
    const card = h('section', { class: 'card-q', 'aria-label': 'Practice topic' });
    main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Interview practice'), h('h1', null, 'Explain it out loud'),
      h('p', { class: 'lede' }, 'Read the topic and say why it matters before you look. The answer is the lesson’s own Why and Gotcha.')), chips, card);
    function show() {
      const m = deck[i], c = AFG.content[m.id];
      const ans = h('div', { class: 'ans', id: 'ans', tabindex: '-1', hidden: true },
        h('p', { class: 'why', html: '<b>Why</b>' + c.why }), c.gotcha ? h('aside', { class: 'gotcha', html: '<b>Gotcha</b>' + c.gotcha }) : null,
        h('p', null, h('a', { href: '#/lesson/' + m.id }, 'Open the full lesson →')));
      const reveal = h('button', { type: 'button', class: 'chip', 'aria-expanded': 'false', 'aria-controls': 'ans', onclick: () => {
        ans.hidden = false; reveal.setAttribute('aria-expanded', 'true'); reveal.hidden = true; ans.focus();
      } }, 'Show answer');
      const next = h('button', { type: 'button', class: 'chip', onclick: () => {
        i = (i + 1) % deck.length; if (!i) shuffle(deck);
        show(); card.querySelector('h2').focus();
      } }, 'Next topic →');
      card.textContent = '';
      card.append(h('p', { class: 'muted' }, (i + 1) + ' of ' + deck.length + ' · ' + trackOf(m.track).name + ' · ' + LEVELS[m.level]),
        h('h2', { tabindex: '-1' }, 'Explain: ', m.title), m.what ? h('p', { class: 'lede' }, m.what) : null,
        h('div', { class: 'actions' }, reveal, next), ans);
    }
    if (deck.length) show(); else card.append(h('p', null, 'No lessons in this track yet.'));
    buildNav();
  }

  const showDate = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const nQuestions = (n) => n + (n === 1 ? ' question' : ' questions');
  function whenText(t) {
    const days = Math.round((AFG.study.dayFrom(t, 0) - AFG.study.dayFrom(Date.now(), 0)) / 864e5);
    return days <= 0 ? 'today' : days === 1 ? 'tomorrow' : 'on ' + showDate(t);
  }

  function viewReview() {
    clear();
    document.title = 'Review · Angular Field Guide';
    const card = h('section', { class: 'card-q', 'aria-label': 'Review' });
    main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Review'), h('h1', null, 'Questions you missed'),
      h('p', { class: 'lede' }, 'A quiz question or bug you get wrong comes back here the next day. Get it right and it waits 3, 7, then 14 days before it asks again. After that it is done. Get it wrong and it starts over.'),
      h('p', { class: 'muted' }, h('b', null, 'Why wait? '), 'Answering again right away only shows you remember the last minute. Answering after a few days shows you learned it.')), card);
    const start = dueNow();
    if (start.length) run(shuffle(start)); else idle();
    buildNav();

    function idle() {
      const all = AFG.study.waiting(review);
      card.textContent = '';
      if (!all.length) {
        card.append(h('h2', { tabindex: '-1' }, 'Nothing to review'),
          h('p', null, 'Answer the Check questions at the end of a lesson, or try ', h('a', { href: '#/bugs' }, 'Spot the bug'), '. What you miss shows up here the next day.'),
          h('p', null, h('a', { href: '#/' }, 'Go to the roadmap →')));
        return;
      }
      const lessons = [...new Set(all.map((k) => AFG.study.question(k).m))];
      card.append(h('h2', { tabindex: '-1' }, 'Nothing due right now'),
        h('p', null, nQuestions(all.length) + ' waiting. The next one is due ' + whenText(AFG.study.nextDue(review)) + '.'),
        h('ul', { class: 'mylist' }, lessons.map((m) => h('li', null, h('a', { href: '#/lesson/' + m.id }, m.title),
          h('small', null, nQuestions(all.filter((k) => AFG.study.question(k).m === m).length))))),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'chip', onclick: () => { run(shuffle(all)); focusCard(); } }, 'Practise now anyway')),
        h('p', { class: 'muted' }, 'Early practice does not move the dates forward. A wrong answer still starts that question over.'));
    }
    function focusCard() { card.querySelector('h2').focus(); }
    function run(deck) {
      let i = 0, right = 0;
      show();
      function show() {
        const { key, id, m, q, bug } = AFG.study.question(deck[i]);
        const next = h('button', { type: 'button', class: 'chip', hidden: true, onclick: () => { i++; if (i < deck.length) show(); else finish(); focusCard(); } }, i + 1 < deck.length ? 'Next question →' : 'Finish →');
        const link = h('a', { href: '#/lesson/' + id, hidden: true }, 'Open the lesson');
        card.textContent = '';
        card.append(h('p', { class: 'muted' }, (i + 1) + ' of ' + deck.length + ' · ' + trackOf(m.track).name + ' · ' + m.title),
          bug ? h('h2', { tabindex: '-1' }, bug.title) : h('h2', { class: 'qz-q', tabindex: '-1', html: q.q }),
          ...(bug ? bugCard(bug, 'h3', record, reveal) : answers(q, 'Answers', true, (ok, res) => { res.textContent += record(ok); reveal(); })),
          h('div', { class: 'actions' }, next, link));
        function record(ok) {
          const what = AFG.study.grade(review, key, ok, Date.now());
          AFG.store.set('review', review);
          if (ok) right++;
          buildNav();
          return { again: ' It comes back tomorrow.', done: ' That was the last round: this question is done.', early: '', later: review[key] ? ' It comes back ' + whenText(review[key].due) + '.' : '' }[what];
        }
        function reveal() { next.hidden = link.hidden = false; }
      }
      function finish() {
        const t = AFG.study.nextDue(review);
        card.textContent = '';
        card.append(h('h2', { tabindex: '-1' }, 'You got ' + right + ' of ' + deck.length),
          h('p', null, t ? nQuestions(AFG.study.waiting(review).length) + ' waiting. The next one is due ' + whenText(t) + '.' : 'No questions left to review.'),
          h('p', null, h('a', { href: '#/' }, 'Back to the roadmap →')));
      }
    }
  }

  /* One challenge: code with clickable lines, hint, answer.
     first(ok) runs once, on the first click or when the answer is shown unsolved, and returns text to add. done(solved) runs when the answer is out. */
  function bugCard(b, level, first, done) {
    const { broken, diff } = AFG.bugLines(b);
    let tries = 0, over = false, note = '';
    const res = h('p', { class: 'qz-res', role: 'status' });
    const hint = h('p', { class: 'why', hidden: true, html: '<b>Hint</b>' + b.hint });
    const result = h('div', { class: 'bg-result' });
    const hintBtn = h('button', { type: 'button', class: 'chip', onclick: () => { hint.hidden = false; hintBtn.hidden = true; giveUp.focus(); } }, 'Show a hint');
    const giveUp = h('button', { type: 'button', class: 'chip', onclick: () => end(false) }, 'Show the answer');
    const btns = broken.map((l, n) => l.text.trim() ? h('button', { type: 'button', class: 'bg-line', onclick: () => {
      if (over || btns[n].classList.contains('wrong')) return;
      if (!tries++) note = first(l.bug);
      if (l.bug) return end(true);
      btns[n].classList.add('wrong'); btns[n].setAttribute('aria-disabled', 'true');
      res.className = 'qz-res no';
      res.textContent = '✗ Line ' + (n + 1) + ' is not the problem. Look again.' + (tries === 1 ? note : '');
    } }, h('span', { class: 'bg-n' }, h('span', { class: 'sr-only' }, 'Line '), n + 1), h('code', { html: AFG.highlight(l.text, b.lang) })) : null);
    function end(solved) {
      if (over) return;
      over = true;
      if (!tries) note = first(false);
      btns.forEach((x, n) => { if (!x) return; x.setAttribute('aria-disabled', 'true'); x.classList.toggle('right', broken[n].bug); });
      const at = broken.map((l, n) => (l.bug ? n + 1 : 0)).filter(Boolean);
      res.className = 'qz-res ' + (solved ? 'ok' : 'no');
      res.textContent = (solved ? '✓ Found it: ' : 'The bug: ') + (at.length > 1 ? 'lines ' : 'line ') + at.join(' and ') + '.' + (solved && tries > 1 ? '' : note);
      hint.hidden = hintBtn.hidden = giveUp.hidden = true;
      result.append(h('p', { class: 'why', tabindex: '-1', html: '<b>Why</b>' + b.why }), h(level, { class: 'bg-h' }, 'The fix'),
        h('div', { class: 'bg-diff', tabindex: '0', role: 'group', 'aria-label': 'The fix, as removed and added lines' }, diff.map((l) => h('div', { class: { '-': 'del', '+': 'add', ' ': '' }[l.mark] },
          h('span', { class: 'bg-n' }, l.mark === ' ' ? '' : [h('span', { 'aria-hidden': 'true' }, l.mark), h('span', { class: 'sr-only' }, l.mark === '-' ? 'Removed: ' : 'Added: ')]), h('code', { html: AFG.highlight(l.text, b.lang) })))));
      if (!solved) result.firstChild.focus(); // the button that had focus is gone
      done(solved);
    }
    return [h('p', { html: b.task }), h('p', { class: 'muted' }, 'Click the line that causes it.'),
      h('div', { class: 'bg-code', role: 'group', 'aria-label': 'Code: choose the line with the bug' }, btns.map((x) => x || h('div', { class: 'bg-gap' }))),
      res, hint, h('div', { class: 'actions' }, hintBtn, giveUp), result];
  }
  function viewBugs(id) {
    const b = id ? AFG.bugs.find((x) => x.id === id) : null;
    if (id && !b) return notFound();
    clear();
    document.title = (b ? b.title + ' · ' : '') + 'Spot the bug · Angular Field Guide';
    const solvedN = AFG.bugs.filter((x) => found.has(x.id)).length;
    if (!b) {
      main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Spot the bug'), h('h1', null, 'Find the broken line'),
        h('p', { class: 'lede' }, 'Each one starts with what the user sees. Read the code, click the line that causes it, then see the fix and why it works.'),
        h('p', { class: 'muted' }, h('b', null, 'Why practise this? '), 'At work, errors do not come with four answers to choose from. If your first click is wrong, the bug comes back in ', h('a', { href: '#/review' }, 'Review'), '.')),
        h('p', { class: 'muted' }, solvedN + ' of ' + AFG.bugs.length + ' found.'));
      AFG.tracks.forEach((t) => {
        const list = AFG.bugs.filter((x) => x.track === t.id);
        if (list.length) main.append(h('section', { class: 'sec' }, h('h2', null, t.name), h('ul', { class: 'mylist' }, list.map((x) => h('li', null, h('a', { href: '#/bugs/' + x.id }, x.title),
          found.has(x.id) ? h('small', { class: 'bg-found' }, '✓ found') : null)))));
      });
      buildNav();
      return;
    }
    const at = AFG.bugs.indexOf(b), order = AFG.bugs.slice(at + 1).concat(AFG.bugs.slice(0, at));
    const after = h('div', { class: 'actions' });
    main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, h('a', { href: '#/bugs' }, 'Spot the bug'), ' · ' + trackOf(b.track).name + ' · ' + (at + 1) + ' of ' + AFG.bugs.length), h('h1', null, b.title)),
      h('section', { class: 'card-q', 'aria-label': 'Challenge' }, ...bugCard(b, 'h2', (ok) => {
        if (ok) return '';
        AFG.study.miss(review, 'bug#' + b.id, Date.now()); AFG.store.set('review', review);
        return ' This one comes back in Review tomorrow.';
      }, (solved) => {
        if (solved) { found.add(b.id); AFG.store.set('bugs', [...found]); }
        const next = order.find((x) => !found.has(x.id)), m = AFG.manifest.find((x) => x.id === b.lesson);
        after.append(next ? h('a', { class: 'chip', href: '#/bugs/' + next.id }, 'Next bug →') : h('a', { class: 'chip', href: '#/bugs' }, 'All found! Back to the list'),
          h('a', { href: '#/lesson/' + m.id }, 'Related lesson: ' + m.title));
        buildNav();
      }), after));
    buildNav();
  }

  function viewBackup() {
    clear();
    document.title = 'Backup · Angular Field Guide';
    const counts = () => [[learned.size, 'learned mark'], [stars.size, 'saved lesson'], [Object.keys(notes).length, 'note'], [Object.keys(scores).length, 'quiz score'], [AFG.study.waiting(review).length, 'review question'], [found.size, 'found bug']].map(([n, l]) => [n, l + (n === 1 ? '' : 's')]);
    const stats = h('div', { class: 'stats' });
    const last = h('p', { class: 'muted' });
    const refresh = () => {
      stats.textContent = ''; stats.append(...counts().map(([n, l]) => stat(n, l)));
      const t = AFG.store.get('backup', null);
      last.textContent = t ? 'Last backup from this browser: ' + showDate(t) + '.' : 'No backup made from this browser yet.';
    };
    const out = h('p', { class: 'bk-msg', role: 'status' });
    const say = (text, bad) => { out.className = 'bk-msg ' + (bad ? 'no' : 'ok'); out.textContent = text; };
    const file = h('input', { type: 'file', id: 'bk-file', accept: '.json,application/json', onchange: async () => {
      const f = file.files[0];
      if (!f) return;
      try {
        if (f.size > 5e6) throw new Error('This file is too large to be a backup.');
        const got = AFG.study.read(await f.text(), Date.now());
        const n = AFG.study.merge({ learned, stars, quiz: scores, notes, review, bugs: found }, got.data);
        const saved = [['learned', [...learned]], ['stars', [...stars]], ['quiz', scores], ['notes', notes], ['review', review], ['bugs', [...found]]].map(([k, v]) => AFG.store.set(k, v)).every(Boolean);
        const parts = [[n.learned, 'learned mark'], [n.stars, 'saved lesson'], [n.notes, 'note'], [n.quiz, 'quiz score'], [n.review, 'review question'], [n.bugs, 'found bug']].filter(([c]) => c).map(([c, l]) => c + ' ' + l + (c === 1 ? '' : 's'));
        refresh(); buildNav();
        const skipped = got.skipped ? ' ' + got.skipped + (got.skipped === 1 ? ' entry was' : ' entries were') + ' skipped: damaged, or for a lesson this site does not have.' : '';
        if (!saved) say('The backup was read, but this browser refused to store it. Private windows and full storage do that.', true);
        else say((parts.length ? 'Added ' + parts.join(', ') + '.' : 'Everything in this file is already here. Nothing changed.') + skipped);
      } catch (e) { say(e.message, true); }
      file.value = ''; // so choosing the same file again still runs
    } });
    main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Backup'), h('h1', null, 'Keep your study data'),
      h('p', { class: 'lede' }, 'Your notes, saved lessons, learned marks, quiz scores, found bugs and review questions live only in this browser. Clear its data and they are gone. A backup file keeps them safe and moves them to another computer.'), stats),
      h('section', { class: 'sec' }, h('h2', null, 'Export'),
        h('p', null, 'Saves one small file to your downloads. It holds your notes as plain text, so store it somewhere private.'), last,
        h('button', { type: 'button', class: 'learn', onclick: () => {
          const now = Date.now(), d = new Date(now), p = (x) => String(x).padStart(2, '0');
          const url = URL.createObjectURL(new Blob([JSON.stringify(AFG.study.make({ learned, stars, quiz: scores, notes, review, bugs: found }, now), null, 2)], { type: 'application/json' }));
          const a = h('a', { href: url, download: 'angular-field-guide-backup-' + d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '.json' });
          document.body.append(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 10000);
          AFG.store.set('backup', now); refresh();
        } }, 'Download backup')),
      h('section', { class: 'sec' }, h('h2', null, 'Import'),
        h('p', null, 'Adds the file to what is already here. Nothing is deleted: if both have a score for the same lesson, this browser’s stays, and two different notes are joined.'),
        h('label', { class: 'bk-file', for: 'bk-file' }, h('span', null, 'Choose a backup file'), file), out));
    refresh();
    buildNav();
  }

  const errHref = (e) => '#/errors/' + encodeURIComponent(e.id);
  const ERR_GROUPS = [['ajs', 'AngularJS'], ['ng', 'Angular'], ['rx', 'RxJS'], ['cli', 'CLI']];
  function errCard(e, open, level) {
    const m = AFG.manifest.find((x) => x.id === e.lesson);
    const body = h('div', { class: 'er-body' });
    // filled on first open: 49 highlighted code blocks would slow the page for nothing
    const fill = () => {
      if (body.children.length) return;
      body.append(h('p', { class: 'er-msg' }, e.msg), h('p', { html: '<b>What happened</b>' + e.cause }), h('p', { html: '<b>Fix</b>' + e.fix }));
      if (e.code) body.append(AFG.codeBlock(e.code.src, e.code.lang));
      body.append(h('p', { class: 'why', html: '<b>Why</b>' + e.why }),
        h('p', { class: 'er-links' }, m ? h('a', { href: '#/lesson/' + m.id }, 'Related lesson: ' + m.title) : null,
          e.doc ? h('a', { href: e.doc, target: '_blank', rel: 'noopener' }, 'Official page', h('span', { class: 'sr-only' }, ' for ' + e.id + ' (opens in a new tab)')) : null,
          h('a', { href: errHref(e) }, 'Link to this error', h('span', { class: 'sr-only' }, ': ' + e.id))));
    };
    if (open) fill();
    return h('details', { class: 'er', open: !!open, ontoggle: fill },
      h('summary', null, h('code', null, e.id), ' ', h(level, null, e.title), (e.alias || []).length ? h('small', null, 'also ' + e.alias.join(', ')) : null), body);
  }
  function viewErrors(id) {
    clear();
    document.title = 'Error lookup · Angular Field Guide';
    const picked = id ? AFG.errors.find((e) => e.id === id) : null;
    const list = h('div', { class: 'er-list' });
    const st = h('p', { class: 'muted', role: 'status' });
    const box = h('textarea', { id: 'er-q', rows: '3', spellcheck: 'false', autocomplete: 'off', placeholder: 'NG0100, $injector:unpr, or the whole message', oninput: () => show(box.value) });
    main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Error lookup'), h('h1', null, 'What does this error mean?'),
      h('p', { class: 'lede' }, 'Paste the message from your console, stack trace and all, or type a code. You get the cause, the fix and a lesson that explains it. What you paste stays in your browser.')),
      h('div', { class: 'er-find' }, h('label', { for: 'er-q' }, 'Error message or code'), box), st, list);
    if (picked) box.value = picked.id;
    show(box.value);
    buildNav();

    function show(text) {
      list.textContent = '';
      if (!text.trim()) {
        st.textContent = AFG.errors.length + ' common errors. Open one, or paste yours above.';
        ERR_GROUPS.forEach(([fw, name]) => list.append(h('section', { class: 'sec' }, h('h2', null, name), AFG.errors.filter((e) => e.fw === fw).map((e) => errCard(e, false, 'h3')))));
        return;
      }
      const { hits, exact, unknown } = AFG.findErrors(text);
      const n = hits.length + (hits.length === 1 ? ' error' : ' errors');
      if (!hits.length) {
        st.textContent = (unknown ? unknown + ' is' : 'This one is') + ' not in the list.';
        list.append(h('p', null, 'Check the official lists: ', h('a', { href: 'https://angular.dev/errors', target: '_blank', rel: 'noopener' }, 'Angular', h('span', { class: 'sr-only' }, ' errors (opens in a new tab)')), ' or ',
          h('a', { href: 'https://docs.angularjs.org/error', target: '_blank', rel: 'noopener' }, 'AngularJS', h('span', { class: 'sr-only' }, ' errors (opens in a new tab)')), '. Or try one word from the message, such as “provider”.'));
        return;
      }
      st.textContent = exact ? 'Found ' + n + (hits.length > 1 ? '. Start with the first.' : '.') + (unknown ? ' ' + unknown + ' is not in the list.' : '') : n + ' mention' + (hits.length === 1 ? 's' : '') + ' this. Paste the full message for an exact match.';
      hits.forEach((e, n) => list.append(errCard(e, n === 0 && (exact || hits.length === 1), 'h2')));
    }
  }

  function viewNew() {
    clear();
    document.title = 'What’s new · Angular Field Guide';
    const fmt = (d) => showDate(d + 'T00:00:00');
    main.append(h('header', { class: 'hero small' }, h('p', { class: 'eyebrow' }, 'Changelog'), h('h1', null, 'What’s new'),
      h('p', { class: 'lede' }, 'Lessons and features added to the guide, newest first.')),
      h('ol', { class: 'changes' }, (AFG.changes || []).map((c) => {
        const ls = (c.lessons || []).map((id) => AFG.manifest.find((m) => m.id === id)).filter(Boolean);
        return h('li', null, h('time', { datetime: c.date }, fmt(c.date)), h('h2', null, c.title),
          c.items ? h('ul', null, c.items.map((x) => h('li', null, x))) : null,
          ls.length ? h('details', null, h('summary', null, ls.length + (ls.length === 1 ? ' lesson' : ' lessons')),
            h('ul', { class: 'chg-lessons' }, ls.map((m) => h('li', null, h('a', { href: '#/lesson/' + m.id }, m.title),
              h('small', null, trackOf(m.track).name + ' · ' + LEVELS[m.level]))))) : null);
      })));
    buildNav();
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

  /* Answer buttons for one question, then right/wrong and the reason. mix: shuffle, so review tests the idea and not the position. */
  function answers(q, label, mix, done) {
    const res = h('p', { class: 'qz-res', 'aria-live': 'polite' });
    const why = h('p', { class: 'qz-why', hidden: true, html: '<b>Why</b>' + q.why });
    const order = q.options.map((o, oi) => oi);
    if (mix) shuffle(order);
    let answered = false;
    const opts = order.map((oi) => h('button', { type: 'button', class: 'qz-opt', onclick: () => {
      if (answered) return;
      answered = true;
      const ok = oi === q.answer;
      // aria-disabled, not disabled: keeps keyboard focus on the chosen answer
      opts.forEach((b, k) => { b.setAttribute('aria-disabled', 'true'); b.classList.toggle('right', order[k] === q.answer); b.classList.toggle('wrong', order[k] === oi && !ok); });
      res.className = 'qz-res ' + (ok ? 'ok' : 'no');
      res.textContent = ok ? '✓ Correct.' : '✗ Not quite. The right answer is marked in green.';
      why.hidden = false;
      done(ok, res);
    }, html: q.options[oi] }));
    return [h('div', { class: 'qz-opts', role: 'group', 'aria-label': label }, opts), res, why];
  }

  function quiz(qs, id) {
    const last = scores[id];
    const box = h('div', { class: 'block quiz' }, h('div', { class: 'qz-head' }, h('h2', null, 'Check'),
      last ? h('small', null, 'Last time: ' + last.right + ' of ' + last.total) : null));
    const got = [];
    const score = h('p', { class: 'qz-score', role: 'status' });
    qs.forEach((q, qi) => box.append(h('div', { class: 'qz' }, h('p', { class: 'qz-q', html: (qi + 1) + '. ' + q.q }),
      answers(q, 'Answers to question ' + (qi + 1), false, (ok) => {
        got[qi] = ok;
        if (!ok) { AFG.study.miss(review, id + '#' + qi, Date.now()); AFG.store.set('review', review); }
        if (got.filter(() => true).length === qs.length) finish();
      }))));
    function finish() {
      const right = got.filter(Boolean).length;
      scores[id] = { right, total: qs.length };
      AFG.store.set('quiz', scores);
      const missed = qs.length - right;
      score.textContent = 'You got ' + right + ' of ' + qs.length + '. ' + (missed ? (missed === 1 ? 'The one you missed comes' : 'The ' + missed + ' you missed come') + ' back in Review tomorrow. ' : '');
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

  const safeDecode = (s) => { try { return decodeURIComponent(s); } catch (e) { return s; } };
  function route() {
    const parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    if (parts[0] === 'lesson' && parts[1]) viewLesson(decodeURIComponent(parts[1]));
    else if (parts[0] === 'lab') viewLab(parts[1]);
    else if (parts[0] === 'practice') viewPractice(parts[1]);
    else if (parts[0] === 'errors') viewErrors(safeDecode(parts.slice(1).join('/')));
    else if (parts[0] === 'bugs') viewBugs(parts[1]);
    else if (parts[0] === 'review') viewReview();
    else if (parts[0] === 'backup') viewBackup();
    else if (parts[0] === 'new') viewNew();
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
