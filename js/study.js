/* Study data without any DOM, so tools/study.test.js can run it in Node:
   - review schedule for missed quiz questions and bugs. review = { '<lesson id>#<question index>' or 'bug#<bug id>': { step, due } }, due = ms timestamp
   - backup files: make, read (checks everything, the file may be damaged or hand-edited) and merge */
(function () {
  const APP = 'angular-field-guide', VERSION = 1;
  const DAYS = [1, 3, 7, 14]; // a missed question comes back after 1 day, then 3, 7 and 14 while you keep getting it right
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

  // start of the day n days from now, local time: "tomorrow" means tomorrow morning, not 24 hours later
  function dayFrom(now, n) { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime(); }

  // -> { key, id: lesson id, m: its manifest entry, and q: the quiz question or bug: the challenge }, or null when it no longer exists
  function question(key) {
    if (key.startsWith('bug#')) {
      const bug = (AFG.bugs || []).find((b) => 'bug#' + b.id === key);
      return bug ? { key, id: bug.lesson, m: AFG.manifest.find((x) => x.id === bug.lesson), bug } : null;
    }
    const at = key.lastIndexOf('#'), id = key.slice(0, at), qi = +key.slice(at + 1);
    const m = AFG.manifest.find((x) => x.id === id);
    const q = m && own(AFG.content, id) && (AFG.content[id].quiz || [])[qi];
    return q && key === id + '#' + qi ? { key, id, qi, m, q } : null;
  }

  function miss(review, key, now) { review[key] = { step: 0, due: dayFrom(now, DAYS[0]) }; }
  /* Returns 'again' | 'later' | 'done' | 'early'. A right answer before the due day changes nothing: it proves little. */
  function grade(review, key, ok, now) {
    if (!ok) { miss(review, key, now); return 'again'; }
    const r = review[key];
    if (!r || r.due > now) return 'early';
    if (r.step + 1 >= DAYS.length) { delete review[key]; return 'done'; }
    review[key] = { step: r.step + 1, due: dayFrom(now, DAYS[r.step + 1]) };
    return 'later';
  }
  const waiting = (review) => Object.keys(review).filter(question);
  const due = (review, now) => waiting(review).filter((k) => review[k].due <= now);
  const nextDue = (review) => { const t = waiting(review).map((k) => review[k].due); return t.length ? Math.min(...t) : null; };

  const make = (d, now) => ({ app: APP, version: VERSION, exported: new Date(now).toISOString(),
    learned: [...d.learned], stars: [...d.stars], quiz: d.quiz, notes: d.notes, review: d.review, bugs: [...d.bugs] });

  /* Parses a backup and keeps only entries this site knows. Throws an Error with a message for the reader. */
  function read(text, now) {
    let f;
    try { f = JSON.parse(text); } catch (e) { throw new Error('This file is not a backup: it is not valid JSON.'); }
    if (!isObj(f) || f.app !== APP) throw new Error('This file is not an Angular Field Guide backup.');
    if (!(f.version <= VERSION)) throw new Error('This backup comes from a newer version of the site. Update this copy first.');
    const ids = new Set(AFG.manifest.map((m) => m.id));
    let skipped = 0;
    const list = (a, known) => (Array.isArray(a) ? a : []).filter((x) => known.has(x) || (skipped++, false));
    const map = (o, ok) => {
      const out = {};
      if (isObj(o)) Object.keys(o).forEach((k) => { if (ok(k, o[k])) out[k] = o[k]; else skipped++; });
      return out;
    };
    const data = {
      learned: list(f.learned, ids), stars: list(f.stars, ids), bugs: list(f.bugs, new Set((AFG.bugs || []).map((b) => b.id))),
      quiz: map(f.quiz, (k, s) => ids.has(k) && isObj(s) && Number.isInteger(s.right) && Number.isInteger(s.total) && s.right >= 0 && s.total > 0 && s.right <= s.total),
      notes: map(f.notes, (k, s) => ids.has(k) && typeof s === 'string' && !!s.trim()),
      review: map(f.review, (k, r) => !!question(k) && isObj(r) && Number.isInteger(r.step) && r.step >= 0 && r.step < DAYS.length && Number.isFinite(r.due))
    };
    const latest = dayFrom(now, DAYS[DAYS.length - 1]);
    Object.keys(data.review).forEach((k) => { const r = data.review[k]; data.review[k] = { step: r.step, due: Math.min(r.due, latest) }; });
    return { data, skipped, exported: typeof f.exported === 'string' ? f.exported : null };
  }

  /* Adds a backup to the current data in place. Never removes or overwrites: this browser wins, two different notes are joined. */
  function merge(cur, inc) {
    const n = { learned: 0, stars: 0, quiz: 0, notes: 0, review: 0, bugs: 0 };
    ['learned', 'stars', 'bugs'].forEach((k) => inc[k].forEach((id) => { if (!cur[k].has(id)) { cur[k].add(id); n[k]++; } }));
    ['quiz', 'review'].forEach((k) => Object.keys(inc[k]).forEach((id) => { if (!own(cur[k], id)) { cur[k][id] = inc[k][id]; n[k]++; } }));
    Object.keys(inc.notes).forEach((id) => {
      const a = own(cur.notes, id) ? cur.notes[id] : '', b = inc.notes[id];
      if (a.includes(b)) return;
      cur.notes[id] = !a || b.includes(a) ? b : a + '\n\n--- From backup ---\n' + b;
      n.notes++;
    });
    return n;
  }

  AFG.study = { DAYS, dayFrom, question, miss, grade, waiting, due, nextDue, make, read, merge };
})();
