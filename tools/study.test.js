// Tests for js/study.js (review schedule, backup files) and js/bugs.js. Usage: node tools/study.test.js
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const root = path.join(__dirname, '..');
const ctx = { console, setTimeout, clearTimeout };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['js/core.js', 'lessons/manifest.js', 'lessons/ajs/ajs-bootstrap.js', 'lessons/rx/rx-errors.js', 'lessons/bugs.js', 'js/bugs.js', 'js/study.js']) vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), ctx, { filename: f });
const S = ctx.AFG.study, plain = (o) => JSON.parse(JSON.stringify(o));
const now = new Date(2026, 11, 24, 21, 30).getTime(), day = (n) => new Date(2026, 11, 24 + n).getTime();
const K = 'rx-errors#1';
const empty = () => ({ learned: new Set(), stars: new Set(), quiz: {}, notes: {}, review: {}, bugs: new Set() });
const file = (o) => JSON.stringify(Object.assign({ app: 'angular-field-guide', version: 1 }, o));
const tests = {
  'a missed question is due the next morning, not before'() {
    const r = {}; S.miss(r, K, now);
    assert.deepStrictEqual(plain(r), { [K]: { step: 0, due: day(1) } });
    assert.strictEqual(S.due(r, now).length, 0);
    assert.strictEqual(S.due(r, day(1)).length, 1);
  },
  'right answers space out to 3, 7, 14 days, then the question is done'() {
    const r = {}; S.miss(r, K, now);
    let t = day(1);
    for (const gap of [3, 7, 14]) { assert.strictEqual(S.grade(r, K, true, t), 'later'); assert.strictEqual(r[K].due, S.dayFrom(t, gap)); t = r[K].due; }
    assert.strictEqual(S.grade(r, K, true, t), 'done');
    assert.deepStrictEqual(plain(r), {});
  },
  'a wrong answer starts over'() {
    const r = { [K]: { step: 2, due: now } };
    assert.strictEqual(S.grade(r, K, false, now), 'again');
    assert.deepStrictEqual(plain(r[K]), { step: 0, due: day(1) });
  },
  'an early right answer changes nothing'() {
    const r = { [K]: { step: 1, due: day(2) } };
    assert.strictEqual(S.grade(r, K, true, now), 'early');
    assert.deepStrictEqual(plain(r[K]), { step: 1, due: day(2) });
  },
  'questions that no longer exist are ignored'() {
    const r = { 'gone#0': { step: 0, due: 0 }, 'rx-errors#99': { step: 0, due: 0 }, 'rx-errors#01': { step: 0, due: 0 }, constructor: { step: 0, due: 0 }, [K]: { step: 0, due: 5 } };
    assert.deepStrictEqual([...S.due(r, now)], [K]);
    assert.strictEqual(S.nextDue(r), 5);
  },
  'export then import into an empty browser gives the same data'() {
    const a = { learned: new Set(['rx-errors']), stars: new Set(['ajs-bootstrap']), quiz: { 'rx-errors': { right: 2, total: 3 } }, notes: { 'rx-errors': 'a <b> "note"\nline 2 é' }, review: { [K]: { step: 1, due: day(3) }, 'bug#ng-no-token': { step: 0, due: day(1) } }, bugs: new Set(['ajs-lost-query']) };
    const got = S.read(JSON.stringify(S.make(a, now)), now), b = empty();
    assert.strictEqual(got.skipped, 0);
    assert.deepStrictEqual(plain(S.merge(b, got.data)), { learned: 1, stars: 1, quiz: 1, notes: 1, review: 2, bugs: 1 });
    assert.deepStrictEqual(plain(S.make(b, now)), plain(S.make(a, now)));
    assert.deepStrictEqual(plain(S.merge(b, got.data)), { learned: 0, stars: 0, quiz: 0, notes: 0, review: 0, bugs: 0 });
  },
  'a backup from before the bug challenges still loads'() {
    const got = S.read(file({ learned: ['rx-errors'] }), now);
    assert.deepStrictEqual([got.skipped, got.data.learned.length, got.data.bugs.length], [0, 1, 0]);
  },
  'a missed bug goes through the same schedule'() {
    const r = { 'bug#gone': { step: 0, due: 0 } }, k = 'bug#rx-dead-search';
    S.miss(r, k, now);
    assert.deepStrictEqual([...S.due(r, day(1))], [k]);
    assert.strictEqual(S.question(k).m.id, 'rx-inner-errors');
    assert.strictEqual(S.grade(r, k, true, day(1)), 'later');
  },
  'bug code splits into the broken version and the fix'() {
    const { broken, diff } = ctx.AFG.bugLines({ code: '\n a\n»  b\n-  c\n+  d\n\n e\n' });
    assert.deepStrictEqual(plain(broken), [{ text: 'a', bug: false }, { text: '  b', bug: true }, { text: '  c', bug: false }, { text: '', bug: false }, { text: ' e', bug: false }].map((x, n) => (n ? x : { text: ' a', bug: false })));
    assert.strictEqual(diff.map((l) => l.mark).join(''), ' --+  ');
  },
  'merge keeps what is here and joins different notes once'() {
    const cur = Object.assign(empty(), { quiz: { 'rx-errors': { right: 3, total: 3 } }, notes: { 'rx-errors': 'mine' } });
    const inc = S.read(file({ quiz: { 'rx-errors': { right: 0, total: 3 } }, notes: { 'rx-errors': 'theirs' } }), now).data;
    S.merge(cur, inc); S.merge(cur, inc);
    assert.strictEqual(cur.quiz['rx-errors'].right, 3);
    assert.strictEqual(cur.notes['rx-errors'], 'mine\n\n--- From backup ---\ntheirs');
  },
  'bad files are refused with a clear message'() {
    assert.throws(() => S.read('hello', now), /not valid JSON/);
    for (const t of ['null', '[]', '{"app":"other","version":1}']) assert.throws(() => S.read(t, now), /not an Angular Field Guide backup/);
    assert.throws(() => S.read(file({ version: 2 }), now), /newer version/);
    assert.throws(() => S.read(file({ version: undefined }), now), /newer version/);
  },
  'damaged entries are skipped and counted'() {
    const { data, skipped } = S.read('{"app":"angular-field-guide","version":1,"learned":["rx-errors","nope",5],"stars":"x","bugs":["nope"],"quiz":{"rx-errors":{"right":9,"total":3}},'
      + '"notes":{"rx-errors":7,"__proto__":"x"},"review":{"rx-errors#0":{"step":9,"due":1},"rx-errors#1":{"step":0,"due":9e15}}}', now);
    assert.deepStrictEqual([...data.learned], ['rx-errors']);
    assert.deepStrictEqual(plain([data.stars, data.quiz, data.notes]), [[], {}, {}]);
    assert.strictEqual(data.review[K].due, day(14)); // a due date far in the future would hide the question for good
    assert.strictEqual(skipped, 7);
  }
};
let bad = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { fn(); console.log('✓ ' + name); } catch (e) { bad++; console.log('✗ ' + name + '\n  ' + e.message); }
}
console.log(bad ? bad + ' test(s) failed' : 'All ' + Object.keys(tests).length + ' tests passed');
process.exit(bad ? 1 : 0);
