/* Angular Field Guide: registry + helpers. Loaded first; lessons and visuals register into window.AFG. */
(function () {
  'use strict';
  const AFG = (window.AFG = window.AFG || {});

  AFG.tracks = [];      // [{ id, name, short, blurb }]
  AFG.manifest = [];    // planned lessons, in reading order: [{ id, track, level, title, what, since, visual }]
  AFG.content = {};     // written lessons by id (see PLAN.md "Lesson schema")
  AFG.visuals = {};     // animation primitives by name
  AFG.LEVELS = { b: 'Beginner', i: 'Intermediate', a: 'Advanced' };

  AFG.plan = function (p) {
    AFG.tracks = p.tracks || [];
    AFG.manifest = p.lessons || [];
  };
  AFG.lesson = function (o) { AFG.content[o.id] = o; };
  AFG.visual = function (name, impl) { AFG.visuals[name] = impl; };

  /* tiny DOM builder: h('div', {class:'x', onclick: fn}, child, 'text') */
  AFG.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
    return el;
  };

  AFG.esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  AFG.reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  AFG.sleep = (ms) => new Promise((r) => setTimeout(r, AFG.reduced() ? 0 : ms));

  /* localStorage can throw (private mode, blocked storage): never let it break the page */
  AFG.store = {
    get(k, d) { try { const v = localStorage.getItem('afg.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('afg.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  };

  /* Syntax highlighter: one regex per language, named groups become t-<group> classes */
  const RULES = {
    ts: /(?<com>\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<str>`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(?<dec>@[A-Za-z]+)|(?<kw>\b(?:import|from|export|default|const|let|var|function|return|class|extends|implements|new|this|if|else|for|of|in|async|await|readonly|private|public|protected|constructor|type|interface|true|false|null|undefined|void|as)\b)|(?<num>\b\d+(?:\.\d+)?\b)|(?<type>\b[A-Z][A-Za-z0-9_]*\b)/g,
    html: /(?<com><!--[\s\S]*?-->)|(?<ctl>@(?:if|else|for|switch|case|default|defer|placeholder|loading|error|empty|let)\b)|(?<interp>\{\{[\s\S]*?\}\})|(?<tag><\/?[A-Za-z][\w-]*|\/?>)|(?<ng>\*[\w]+|\[\(?[\w.-]+\)?\]|\([\w.-]+\)|ng-[\w-]+|#\w+)|(?<attr>[A-Za-z_:][\w:.-]*(?==))|(?<str>"[^"]*"|'[^']*')/g,
    sh: /(?<com>#[^\n]*)|(?<prompt>^[$>] )|(?<str>"[^"]*"|'[^']*')|(?<flag>--?[A-Za-z][\w-]*(?:=\S+)?)|(?<cmd>\b(?:ng|npm|npx|node|pnpm|yarn)\b)/gm
  };
  RULES.json = /(?<attr>"(?:\\.|[^"\\])*"(?=\s*:))|(?<str>"(?:\\.|[^"\\])*")|(?<kw>\b(?:true|false|null)\b)|(?<num>-?\b\d+(?:\.\d+)?\b)/g;
  RULES.js = RULES.ts;
  AFG.highlight = function (src, lang) {
    const re = RULES[lang];
    if (!re) return AFG.esc(src);
    let out = '', i = 0;
    src.replace(re, (m, ...args) => {
      const groups = args[args.length - 1], at = args[args.length - 3];
      const kind = Object.keys(groups).find((k) => groups[k] !== undefined);
      out += AFG.esc(src.slice(i, at)) + '<span class="t-' + kind + '">' + AFG.esc(m) + '</span>';
      i = at + m.length;
      return m;
    });
    return out + AFG.esc(src.slice(i));
  };

  /* <pre> with highlight + copy button */
  AFG.codeBlock = function (src, lang) {
    const code = AFG.h('code', { class: 'lang-' + lang, html: AFG.highlight(src.replace(/^\n+|\s+$/g, ''), lang) });
    const btn = AFG.h('button', { class: 'copy', type: 'button', 'aria-live': 'polite' }, 'Copy');
    btn.addEventListener('click', () => {
      const done = () => { btn.textContent = 'Copied'; setTimeout(() => (btn.textContent = 'Copy'), 1200); };
      if (navigator.clipboard) navigator.clipboard.writeText(code.textContent).then(done, () => {});
    });
    return AFG.h('div', { class: 'codewrap' }, btn, AFG.h('pre', null, code));
  };
})();
