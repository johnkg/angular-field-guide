// Tests for js/error-lookup.js and the entries in lessons/errors.js. Usage: node tools/error-lookup.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
const ctx = { console, setTimeout, clearTimeout };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['js/core.js', 'lessons/errors.js', 'js/error-lookup.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const { errors, findErrors } = ctx.AFG;
const ids = (t) => [...findErrors(t).hits].map((e) => e.id);
const first = (t) => { const r = findErrors(t); return r.exact ? r.hits[0].id : null; };
const tests = {
  'every sample message finds its own entry, and only that one'() { errors.forEach((e) => assert.deepStrictEqual(ids(e.msg), [e.id])); },
  'also without the code'() { errors.forEach((e) => assert.deepStrictEqual(ids(e.msg.replace(/^\[[^\]]+\]\s*|^NG\d+:\s*/, '')), [e.id])); },
  'every code and alias works on its own, in any case'() { errors.forEach((e) => [e.id].concat(e.alias || []).filter((c) => !/ /.test(c)).forEach((c) => [c, c.toLowerCase(), ' ' + c + '\n'].forEach((x) => assert.strictEqual(ids(x)[0], e.id, x)))); },
  'missing zeros and a minus sign are fine'() { ['NG100', 'ng0100', 'NG-0100', 'NG0100:'].forEach((x) => assert.strictEqual(first(x), 'NG0100')); assert.strictEqual(first('NG4002'), 'NG04002'); },
  'a console paste with a stack trace'() {
    assert.deepStrictEqual(ids('ERROR RuntimeError: NG0201: No provider found for `Cart`. Path: ShopPage -> Cart.\n    at createError (core.mjs:1187:12)\n    at NG_NOT_A_CODE (main.ts:100:4)'), ['NG0201']);
  },
  'modulerr puts the inner error first'() {
    assert.deepStrictEqual(ids("[$injector:modulerr] Failed to instantiate module app due to:\nError: [$injector:nomod] Module 'ngRoute' is not available!"), ['$injector:nomod', '$injector:modulerr']);
  },
  'the links production AngularJS prints'() {
    assert.deepStrictEqual(ids('Error: [$injector:unpr] https://errors.angularjs.org/1.8.3/$injector/unpr?p0=eProvider%20%3C-%20e'), ['$injector:unpr']);
    assert.deepStrictEqual(ids('https://errors.angularjs.org/1.8.3/$injector/modulerr?p0=app&p1=Error%3A%20%5B%24injector%3Anomod%5D%20x%'), ['$injector:nomod', '$injector:modulerr']);
  },
  'separate errors keep the order of the console'() { assert.deepStrictEqual(ids('NG0955: a\nNG0100: b\nNG0955: c'), ['NG0955', 'NG0100']); },
  'an unknown code is named and does not fall back to a guess'() {
    const r = findErrors('NG0750: @defer dependencies failed to load');
    assert.deepStrictEqual([r.hits.length, r.exact, r.unknown], [0, false, 'NG0750']);
  },
  'plain words search the text'() {
    assert(ids('duplicate').includes('ngRepeat:dupes') && ids('duplicate').includes('NG0955'));
    assert.strictEqual(findErrors('duplicate').exact, false);
    assert.deepStrictEqual(ids('zzz nothing'), []);
    assert.deepStrictEqual(ids('  '), []);
    assert.deepStrictEqual(ids('( [ \\'), []);
  }
};
let bad = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { fn(); console.log('✓ ' + name); } catch (e) { bad++; console.log('✗ ' + name + '\n  ' + e.message); }
}
console.log(bad ? bad + ' test(s) failed' : 'All ' + Object.keys(tests).length + ' tests passed (' + errors.length + ' errors in the list)');
process.exit(bad ? 1 : 0);
