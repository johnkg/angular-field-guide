/* Engine self-test (browser only, not deployed): every lesson's steps must render identically whether reached
   step by step, by a jump from the last step, or by stepping back. Results also land in window.selftest. */
(async function () {
  'use strict';
  const sum = document.getElementById('sum'), out = document.getElementById('out'), host = document.getElementById('stage');
  const load = (src) => new Promise((res, rej) => {
    const el = document.createElement('script');
    el.src = '../' + src + '?v=' + Date.now(); el.onload = res; el.onerror = () => rej(new Error('could not load ' + src));
    document.head.append(el);
  });
  try {
    const html = await (await fetch('../index.html', { cache: 'no-store' })).text();
    const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((s) => !/^https?:|^\/\//.test(s) && s !== 'js/app.js');
    for (const s of srcs) await load(s);
  } catch (e) { sum.textContent = 'Setup failed: ' + e.message; sum.className = 'bad'; return; }

  AFG.reduced = () => true; // no timers: leaving rows are removed at once and terminals print without typing
  // transient animation classes are not state
  const snap = (p) => p.el.querySelector('.pl-stage').innerHTML.replace(/\s*\b(entering|leaving|bump)\b/g, '').replace(/ class=""/g, '') + '|' + p.el.querySelector('.pl-cap').innerHTML;

  const results = [];
  for (const m of AFG.manifest) {
    const c = AFG.content[m.id];
    if (!c || !c.visual) continue;
    const spec = c.visual.lanes || c.visual.type ? c.visual : Object.assign({ type: m.visual }, c.visual);
    host.textContent = '';
    let p;
    try { p = AFG.Player(host, spec); } catch (e) { results.push({ id: m.id, problems: ['build: ' + e.message] }); continue; }
    const n = p.el.querySelectorAll('.pl-dot').length, seq = [], problems = [];
    try {
      for (let k = 0; k < n; k++) { p.go(k); seq.push(snap(p)); }
      for (let k = 0; k < n - 1; k++) {
        p.go(n - 1); p.go(k);
        if (snap(p) !== seq[k]) problems.push('step ' + (k + 1) + ' differs after a jump from the last step');
        p.go(k + 1); p.go(k);
        if (snap(p) !== seq[k]) problems.push('step ' + (k + 1) + ' differs after stepping back');
      }
    } catch (e) { problems.push('render: ' + e.message); }
    p.destroy();
    results.push({ id: m.id, steps: n, problems });
  }

  const bad = results.filter((r) => r.problems.length);
  window.selftest = { checked: results.length, failed: bad.map((r) => ({ id: r.id, problems: r.problems })) };
  sum.textContent = bad.length ? bad.length + ' of ' + results.length + ' lesson animations failed.' : 'All ' + results.length + ' lesson animations render the same every way.';
  sum.className = bad.length ? 'bad' : 'ok';
  for (const r of bad) {
    const li = document.createElement('li');
    li.innerHTML = '<a href="../index.html#/lesson/' + r.id + '">' + r.id + '</a>: ' + r.problems.map(AFG.esc).join('; ');
    out.append(li);
  }
})();
