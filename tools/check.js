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
    if (/^lessons\/[^/]+\/[^/]+\.js$/.test(r) && !loaded.has(r)) fail('lesson file not loaded in index.html: ' + r);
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
    (c.quiz || []).forEach((q, n) => {
      if (!(q.answer >= 0 && q.answer < q.options.length)) fail('lesson "' + id + '" quiz ' + (n + 1) + ' answer index out of range');
      if (!q.why) fail('lesson "' + id + '" quiz ' + (n + 1) + ' has no why');
    });
  }
  console.log('Lessons: ' + Object.keys(AFG.content).length + ' written / ' + AFG.manifest.length + ' planned');
}

console.log(failures ? failures + ' problem(s) found' : '✓ All checks passed (' + jsFiles.length + ' JS files)');
process.exit(failures ? 1 : 0);
