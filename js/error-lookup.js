/* Finds entries of AFG.errors for pasted text. No DOM, so tools/error-lookup.test.js can run it in Node.
   AFG.findErrors(text) -> { hits: [entry], exact: found by code or message, unknown: a code we have no entry for, or null } */
(function () {
  const plain = (s) => s.replace(/<[^>]*>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  let codes = null, ajs = null, hay = null;
  const ngKey = (digits) => 'ng' + +digits; // NG0100, NG100 and ng0100 are the same code
  const NG = /\bNG-?(\d{3,5})\b/gi;
  function prepare() {
    codes = new Map(); hay = new Map();
    const names = [];
    AFG.errors.forEach((e) => {
      [e.id].concat(e.alias || []).forEach((c) => {
        const m = /^NG(\d+)$/.exec(c);
        codes.set(m ? ngKey(m[1]) : c.toLowerCase(), e);
        if (e.fw === 'ajs') names.push(c.replace('$', '\\$').replace(':', '[:/]')); // "/" is how errors.angularjs.org links write it
      });
      hay.set(e, plain([e.id, (e.alias || []).join(' '), e.title, e.msg, e.cause, e.fix].join(' ')).toLowerCase());
    });
    ajs = new RegExp('(?<![\\w$])(' + names.join('|') + ')(?!\\w)', 'gi');
  }
  // production AngularJS prints a link with the details %-encoded
  const decode = (s) => s.replace(/(%[0-9a-f]{2})+/gi, (x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });

  AFG.findErrors = function (input) {
    if (!codes) prepare();
    const text = decode(String(input)).replace(/[‘’]/g, "'").trim();
    if (!text) return { hits: [], exact: false, unknown: null };
    const found = [];
    let unknown = null;
    for (const m of text.matchAll(NG)) { const e = codes.get(ngKey(m[1])); if (e) found.push([m.index, e]); else unknown = unknown || 'NG' + m[1]; }
    for (const m of text.matchAll(ajs)) found.push([m.index, codes.get(m[1].toLowerCase().replace('/', ':'))]);
    if (!found.length) AFG.errors.forEach((e) => { const at = text.search(e.match); if (at >= 0) found.push([at, e]); });
    if (found.length) {
      let hits = [...new Set(found.sort((a, b) => a[0] - b[0]).map((x) => x[1]))];
      if (hits[0].id === '$injector:modulerr') hits.reverse(); // modulerr wraps the real error, so the innermost one goes first
      return { hits, exact: true, unknown };
    }
    if (unknown) return { hits: [], exact: false, unknown };
    const words = text.toLowerCase().split(/\s+/);
    return { hits: AFG.errors.filter((e) => words.every((w) => hay.get(e).includes(w))), exact: false, unknown: null };
  };
})();
