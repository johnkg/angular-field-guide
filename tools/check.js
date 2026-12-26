// Pre-deploy check, no dependencies: node tools/check.js
// 1. every JS file parses   2. every local <script>/<link> in index.html exists
// 3. lessons match the manifest, are loaded, use known visuals, and have a "why" + valid quiz answers
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const rel = (p) => path.relative(root, p).replace(/\\/g, '/');
let failures = 0;
const fail = (msg) => { console.error('✗ ' + msg); failures++; };

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : e.name.endsWith('.js') ? [p] : [];
  });
}

// 1. syntax
const jsFiles = ['js', 'lessons', 'tools'].flatMap((d) => walk(path.join(root, d)));
for (const f of jsFiles) {
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); }
  catch (e) { fail('syntax: ' + rel(f) + '\n' + e.stderr.toString()); }
}

// 2. local assets referenced by index.html
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]).filter((s) => !/^https?:|^\/\//.test(s));
const styles = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]).filter((s) => !/^https?:|^\/\//.test(s));
for (const s of [...scripts, ...styles]) if (!fs.existsSync(path.join(root, s))) fail('index.html references missing file: ' + s);
// draft mode: `node tools/check.js lessons/ajs/x.js ...` also checks lesson files not yet in index.html
const drafts = process.argv.slice(2).map((p) => rel(path.resolve(p)));
for (const d of drafts) if (!fs.existsSync(path.join(root, d))) fail('draft not found: ' + d); else if (!scripts.includes(d)) scripts.push(d);

// 3. run everything except the DOM shell (app.js) in a sandbox and check the data
const ctx = { console, setTimeout, clearTimeout };
ctx.window = ctx;
vm.createContext(ctx);
for (const s of scripts.filter((s) => s !== 'js/app.js')) {
  try { vm.runInContext(fs.readFileSync(path.join(root, s), 'utf8'), ctx, { filename: s }); }
  catch (e) { fail('runtime: ' + s + ': ' + e.message); }
}
const AFG = ctx.AFG;
if (AFG) {
  const byId = new Map(AFG.manifest.map((m) => [m.id, m]));
  if (byId.size !== AFG.manifest.length) fail('manifest has duplicate ids');
  const loaded = new Set(scripts);
  for (const f of walk(path.join(root, 'lessons'))) {
    const r = rel(f);
    if (!drafts.length && /^lessons\/[^/]+\/[^/]+\.js$/.test(r) && !loaded.has(r)) fail('lesson file not loaded in index.html: ' + r);
  }
  for (const [id, c] of Object.entries(AFG.content)) {
    const m = byId.get(id);
    if (!m) { fail('lesson "' + id + '" has no manifest entry'); continue; }
    if (!scripts.includes('lessons/' + m.track + '/' + id + '.js')) fail('lesson "' + id + '" should live at lessons/' + m.track + '/' + id + '.js');
    if (!c.why) fail('lesson "' + id + '" has no why');
    if (c.visual) {
      const lanes = c.visual.lanes || [{ type: c.visual.type || m.visual, steps: c.visual.steps }];
      lanes.forEach((l, n) => {
        if (!AFG.visuals[l.type]) fail('lesson "' + id + '" lane ' + n + ' uses unknown visual "' + l.type + '"');
        if (!Array.isArray(l.steps) || !l.steps.length) fail('lesson "' + id + '" lane ' + n + ' has no steps');
      });
    }
    // HTML fields: a raw "<" that is not one of our inline tags gets swallowed by the browser (write &lt;)
    const ALLOWED = /^<\/?(code|b|i|em|strong|a|br|kbd|small|span)\b[^>]*>/i;
    const htmlFields = [['lead', c.lead], ['why', c.why], ['gotcha', c.gotcha]]
      .concat((c.tips || []).map((t, n) => ['tip ' + (n + 1), t]))
      .concat((c.commands || []).map((x, n) => ['command ' + (n + 1) + ' why', x.why]))
      .concat(((c.visual && c.visual.captions) || []).map((t, n) => ['caption ' + (n + 1), t]))
      .concat(((c.visual && (c.visual.steps || (c.visual.lanes || []).flatMap((l) => l.steps))) || []).filter((s) => s && s.caption).map((s, n) => ['step caption ' + (n + 1), s.caption]))
      .concat((c.quiz || []).flatMap((q, n) => [['quiz ' + (n + 1) + ' q', q.q], ['quiz ' + (n + 1) + ' why', q.why]].concat(q.options.map((o, k) => ['quiz ' + (n + 1) + ' option ' + (k + 1), o]))));
    for (const [name, val] of htmlFields) {
      if (typeof val !== 'string') continue;
      for (let i = val.indexOf('<'); i !== -1; i = val.indexOf('<', i + 1)) {
        if (!ALLOWED.test(val.slice(i))) { fail('lesson "' + id + '" ' + name + ': raw "<" near "' + val.slice(i, i + 24) + '" (escape as &lt;)'); break; }
      }
    }
    (c.quiz || []).forEach((q, n) => {
      if (!(q.answer >= 0 && q.answer < q.options.length)) fail('lesson "' + id + '" quiz ' + (n + 1) + ' answer index out of range');
      if (!q.why) fail('lesson "' + id + '" quiz ' + (n + 1) + ' has no why');
    });
  }
  const bugIds = new Set();
  (AFG.bugs || []).forEach((b) => {
    if (bugIds.has(b.id)) fail('bugs.js: duplicate id "' + b.id + '"');
    bugIds.add(b.id);
    for (const k of ['title', 'task', 'code', 'hint', 'why']) if (!b[k]) fail('bugs.js "' + b.id + '" has no ' + k);
    for (const k of ['task', 'hint', 'why']) if (/<(?!\/?(code|b|i|em|strong)>)/.test(b[k] || '')) fail('bugs.js "' + b.id + '" ' + k + ': raw "<" (escape as &lt;)');
    if (!byId.has(b.lesson)) fail('bugs.js "' + b.id + '" names unknown lesson "' + b.lesson + '"');
    if (!AFG.tracks.some((t) => t.id === b.track)) fail('bugs.js "' + b.id + '": unknown track "' + b.track + '"');
    const l = AFG.bugLines(b);
    if (!l.broken.some((x) => x.bug)) fail('bugs.js "' + b.id + '" marks no bug line (»)');
    if (!l.diff.some((x) => x.mark === '+')) fail('bugs.js "' + b.id + '" has no fix line (+)');
  });
  const errIds = new Set();
  (AFG.errors || []).forEach((e) => {
    if (errIds.has(e.id)) fail('errors.js: duplicate id "' + e.id + '"');
    errIds.add(e.id);
    for (const k of ['title', 'msg', 'match', 'cause', 'fix', 'why']) if (!e[k]) fail('errors.js "' + e.id + '" has no ' + k);
    if (!['ajs', 'ng', 'rx', 'cli'].includes(e.fw)) fail('errors.js "' + e.id + '": unknown fw "' + e.fw + '"');
    if (!byId.has(e.lesson)) fail('errors.js "' + e.id + '" names unknown lesson "' + e.lesson + '"');
    for (const k of ['cause', 'fix', 'why']) if (/<(?!\/?(code|b|i|em|strong)>)/.test(e[k] || '')) fail('errors.js "' + e.id + '" ' + k + ': raw "<" (escape as &lt;)');
  });
  (AFG.changes || []).forEach((c, n) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date || '')) fail('changelog entry ' + (n + 1) + ': date must be YYYY-MM-DD');
    if (n && c.date > AFG.changes[n - 1].date) fail('changelog entry ' + (n + 1) + ' is out of order (newest first)');
    (c.lessons || []).forEach((id) => { if (!byId.has(id)) fail('changelog ' + c.date + ' names unknown lesson "' + id + '"'); });
  });
  console.log('Lessons: ' + Object.keys(AFG.content).length + ' written / ' + AFG.manifest.length + ' planned');
}

console.log(failures ? failures + ' problem(s) found' : '✓ All checks passed (' + jsFiles.length + ' JS files)');
process.exit(failures ? 1 : 0);
