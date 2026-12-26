/* flow: boxes + arrows on a fixed 600 x H canvas (default H 340). Covers data binding direction, digest loop,
   signal dependency graph (signal -> computed -> effect), DI injector hierarchy, router outlets, HTTP interceptor chain.
   state = {
     h: 340,
     nodes: [{ k, x, y, w=120, h=44, label, val, s: ''|'hot'|'dim'|'ok'|'bad', shape: 'box'|'pill'|'round' }],   // x,y = centre
     edges: [{ from, to, label, s: ''|'pulse'|'flow'|'dim'|'bad', back: true }]   // pulse = one dot travels; flow = marching dashes
   }
   Small lanes: below 600px wide the canvas grows taller and labels shrink a little (never under 8.5px) so text stays inside its box.
   Both are worked out from every step at once, so the canvas keeps one size while you step. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  /* clip the centre-to-centre line at each box edge so arrowheads land on the border */
  function clip(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y;
    const ta = Math.min((a.w / 2 + 4) / Math.abs(dx || 1e-9), (a.h / 2 + 4) / Math.abs(dy || 1e-9));
    const tb = Math.min((b.w / 2 + 6) / Math.abs(dx || 1e-9), (b.h / 2 + 6) / Math.abs(dy || 1e-9));
    return [a.x + dx * ta, a.y + dy * ta, b.x - dx * tb, b.y - dy * tb];
  }

  /* how much taller the canvas must be for the longest label to fit at this scale (k = lane width / 600) */
  function stretch(steps, k, fs) {
    let need = 1;
    steps.forEach((st) => (st.nodes || []).forEach((n) => {
      const w = (n.w || 120) * k - 16, len = AFG.h('i', { html: AFG.highlight(n.label, n.lang || 'ts') }).textContent.length;
      const lines = Math.ceil(len * fs * .62 / Math.max(w, 10));
      need = Math.max(need, (lines * fs * 1.2 + (n.val == null ? 0 : fs * 1.35) + 12) / ((n.h || 44) * k));
    }));
    return Math.min(need, 2);
  }

  AFG.visual('flow', {
    mount(el, spec) {
      const box = AFG.h('div', { class: 'fl-box' });
      const svg = svgEl('svg', { class: 'fl-svg', preserveAspectRatio: 'none' });
      const defs = svgEl('defs', {});
      const marker = svgEl('marker', { id: 'fl-arrow-' + Math.random().toString(36).slice(2), viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
      marker.append(svgEl('path', { d: 'M0 0L10 5L0 10z', fill: 'context-stroke', class: 'fl-head' }));
      defs.append(marker); svg.append(defs);
      const edges = svgEl('g', {}); svg.append(edges);
      const nodes = AFG.h('div', { class: 'fl-nodes' });
      box.append(svg, nodes);
      el.append(box);
      const ctx = { box, svg, edges, nodes, marker: marker.id, prevVals: {}, steps: spec.steps };
      AFG.onWidth(box, () => { if (ctx.last) this.render(ctx, ctx.last, { animate: false }); });
      return ctx;
    },
    render(ctx, state, opt) {
      ctx.last = state;
      const W = ctx.box.clientWidth || 600, k = W / 600;
      const fs = Math.min(11.8, Math.max(9.6, 14 * k));
      if (ctx.W !== W) { ctx.W = W; ctx.tall = stretch(ctx.steps, k, fs); }
      const tall = ctx.tall, H = (state.h || 340) * tall;
      ctx.box.style.setProperty('--fl-et', Math.min(17, Math.max(12, 8.5 / k)).toFixed(1) + 'px');
      ctx.box.style.aspectRatio = '600 / ' + H;
      ctx.svg.setAttribute('viewBox', '0 0 600 ' + H);
      ctx.box.classList.toggle('no-anim', !opt.animate);
      const byKey = {};
      (state.nodes || []).forEach((n) => { const b = byKey[n.k] = Object.assign({ w: 120, h: 44 }, n); b.y *= tall; b.h *= tall; });

      AFG.keyed(ctx.nodes, Object.values(byKey), (n) => n.k,
        () => AFG.h('div', { class: 'fl-n' }, AFG.h('span', { class: 'fl-lbl' }), AFG.h('b', { class: 'fl-val' })),
        (el, n) => {
          Object.assign(el.style, { left: (n.x - n.w / 2) / 6 + '%', top: (n.y - n.h / 2) / H * 100 + '%', width: n.w / 6 + '%', height: n.h / H * 100 + '%' });
          el.className = 'fl-n' + (n.s ? ' s-' + n.s : '') + ' sh-' + (n.shape || 'box');
          el.firstChild.innerHTML = AFG.highlight(n.label, n.lang || 'ts');
          const v = n.val == null ? '' : String(n.val);
          const vb = el.lastChild;
          if (vb.textContent !== v) {
            vb.textContent = v;
            if (opt.animate && ctx.prevVals[n.k] !== undefined) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
          }
          ctx.prevVals[n.k] = v;
          for (let f = fs; ; f -= .5) {
            el.style.fontSize = f.toFixed(1) + 'px';
            if (f <= 8.5 || (el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1)) break;
          }
        });

      ctx.key.replaceChildren();
      Object.values(byKey).forEach(n => ctx.key.append(AFG.h('div', null,
        n.label, n.val == null ? '' : ' = ' + n.val)));
      ctx.edges.textContent = '';
      (state.edges || []).forEach((e) => {
        const a = byKey[e.from], b = byKey[e.to];
        if (!a || !b) return;
        ctx.key.append(AFG.h('div', null, a.label, e.back ? ' ↔ ' : ' → ', b.label,
          e.label ? ' (' + e.label + ')' : ''));
        const [x1, y1, x2, y2] = clip(a, b);
        const g = svgEl('g', { class: 'fl-e' + (e.s ? ' s-' + e.s : '') });
        const d = 'M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2;
        g.append(svgEl('path', { d, 'marker-end': 'url(#' + ctx.marker + ')', ...(e.back ? { 'marker-start': 'url(#' + ctx.marker + ')' } : {}) }));
        if (e.label) {
          const t = svgEl('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 6, 'text-anchor': 'middle' });
          t.textContent = e.label; g.append(t);
        }
        if (e.s === 'pulse' && opt.animate) {
          const dot = svgEl('circle', { r: '5', class: 'fl-dot' });
          dot.append(svgEl('animateMotion', { dur: '0.9s', repeatCount: '1', begin: 'indefinite', fill: 'remove', path: d }));
          g.append(dot);
        }
        ctx.edges.append(g);
        // SVG time starts at mount, so restart each new pulse on its own step.
        g.querySelector('animateMotion')?.beginElement();
      });
    }
  });
})();
