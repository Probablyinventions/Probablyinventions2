/* Probably Invention Studio - shared script. Reads content.txt and builds the pages. */
const Studio = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    kids.flat().forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c)));
    return e;
  };

  function parse(txt) {
    const D = {}; let sec = null, key = null;
    txt.split(/\r?\n/).forEach(line => {
      if (/^\s*#/.test(line)) return;
      let m = line.match(/^\[([\w-]+)\]\s*$/);
      if (m) { sec = m[1]; D[sec] = {}; key = null; return; }
      if (!sec) return;
      m = line.match(/^([a-z_0-9]+):(?!\/\/)\s?(.*)$/);
      if (m) { key = m[1]; D[sec][key] = m[2].trim(); return; }
      if (key) D[sec][key] += '\n' + line.trim();
    });
    for (const s in D) for (const k in D[s]) D[s][k] = D[s][k].trim();
    return D;
  }

  async function load() {
    try {
      const r = await fetch('content.txt', { cache: 'no-cache' });
      if (!r.ok) throw 0;
      return parse(await r.text());
    } catch (e) {
      const m = $('main') || document.body;
      m.prepend(h('p', { class: 'notice', text: "Couldn't load content.txt. If you opened this file straight from your computer, use GitHub Pages or a local server (e.g. VS Code Live Server)." }));
      throw e;
    }
  }

  const lines = v => (v || '').split('\n').map(s => s.trim()).filter(Boolean);
  const pair = l => { const i = l.indexOf('|'); return i < 0 ? [l.trim(), ''] : [l.slice(0, i).trim(), l.slice(i + 1).trim()]; };
  const wa = (D, msg) => 'https://wa.me/' + ((D.site.whatsapp || '').replace(/\D/g, '')) + '?text=' + encodeURIComponent(msg);
  const target = (D, t) => !t ? null : /^whatsapp:/i.test(t) ? wa(D, t.slice(9).trim()) : t;
  const pad = n => String(n).padStart(2, '0');
  const ids = D => (D.site.products || '').split(',').map(s => s.trim()).filter(s => D[s]);

  function chrome(D) {
    const S = D.site;
    $('#hdr').replaceChildren(
      h('a', { class: 'brand', href: 'index.html', 'aria-label': D.site.name }, h('img', { src: 'assets/logo.png', alt: '' }), h('span', { text: 'Probably' })),
      h('nav', {}, h('a', { href: 'index.html#products', text: 'Products' }), h('a', { href: wa(D, 'Hi! '), text: 'Contact' }))
    );
    const links = [];
    if (S.instagram) links.push(h('a', { href: S.instagram, target: '_blank', rel: 'noopener', text: 'Instagram' }));
    links.push(h('a', { href: wa(D, 'Hi! '), text: 'Contact' }), h('a', { href: 'index.html#products', text: 'Products' }));
    $('#ftr').replaceChildren(
      h('div', { class: 'ftr-big', text: S.name }),
      h('p', { class: 'ftr-tag', text: '“' + S.tagline + '”' }),
      h('nav', { class: 'ftr-links' }, links),
      h('p', { class: 'ftr-note', text: S.disclaimer })
    );
  }

  const art = id => h('div', { class: 'art art-' + id }, h('i'), h('i'), h('i'));
  const chip = t => t ? h('span', { class: 'chip', text: t }) : null;

  function button(D, label, t, primary) {
    const href = target(D, t);
    if (!href) return h('span', { class: 'btn soon', text: label + ' – coming soon' });
    const ext = /^https?:/.test(href);
    return h('a', { class: 'btn' + (primary ? '' : ' ghost'), href, target: ext ? '_blank' : false, rel: ext ? 'noopener' : false, text: label + ' →' });
  }

  function media(P) {
    const out = [];
    const gone = el => { const m = el.closest('.media'); el.closest('figure').remove(); if (m && !m.children.length) m.remove(); };
    const vids = lines(P.videos), exs = lines(P.examples);
    if (vids.length) out.push(h('div', { class: 'media' }, vids.map(l => {
      const [src, cap] = pair(l);
      const v = h('video', { controls: true, playsinline: true, muted: true, preload: 'metadata', src: src + '#t=0.1' });
      v.addEventListener('error', () => gone(v), true);
      return h('figure', {}, v, h('figcaption', { text: cap }));
    })));
    if (exs.length) out.push(h('div', { class: 'media' }, exs.map(l => {
      const [src, cap] = pair(l);
      const img = h('img', { src, alt: cap, loading: 'lazy' });
      const f = h('figure', {}, img, h('figcaption', { text: cap }));
      img.onerror = () => gone(img);
      return f;
    })));
    return out;
  }

  async function home() {
    const D = await load(); chrome(D);
    const H = D.home, list = ids(D);
    if (H.label) $('#hero-label').textContent = H.label;
    if (H.title) $('#hero-title').textContent = H.title;
    if (H.text) $('#hero-text').textContent = H.text;
    if (H.cta) $('#hero-cta').textContent = H.cta + ' \u2193';
    if (H.products_heading) $('#products-heading').textContent = H.products_heading;

    $('#icons').replaceChildren(...list.map(id => h('a', { class: 'icon', href: '#' + id, title: D[id].title },
      art(id), h('span', { text: D[id].short || D[id].title.split(' ')[0] }))));

    $('#grid').replaceChildren(...list.map((id, i) => {
      const P = D[id];
      return h('a', { class: 'card art-' + id, href: '#' + id },
        art(id),
        h('div', { class: 'card-top' }, h('span', { class: 'num', text: pad(i + 1) }), chip(P.status)),
        h('div', { class: 'card-bot' },
          h('h3', { text: P.title }),
          h('p', { class: 'blurb', text: P.blurb }),
          h('p', { text: P.category }),
          h('span', { class: 'arrow', text: '\u2192' })));
    }));

    /* popup */
    const modal = $('#modal'); let last = null;
    function open(id) {
      const P = D[id];
      last = document.activeElement;
      const x = h('button', { class: 'x', type: 'button', 'aria-label': 'Close', text: '\u00D7' });
      modal.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': P.title },
        x,
        h('div', { class: 'sheet-art' }, art(id)),
        h('div', { class: 'sheet-body' },
          h('div', { class: 'meta' }, h('span', { class: 'num', text: pad(list.indexOf(id) + 1) }), h('span', { text: P.category }), chip(P.status)),
          h('h2', { class: 'mtitle', text: P.title }),
          h('p', { class: 'headline', text: P.headline || P.blurb }),
          h('div', { class: 'about' }, (P.about || '').split(/\n\s*\n/).filter(Boolean).map(t => h('p', { text: t.replace(/\n/g, ' ') }))),
          media(P),
          h('div', { class: 'cta' }, lines(P.buttons).map((l, i) => { const [lab, t] = pair(l); return button(D, lab, t, i === 0); })))));
      modal.hidden = false; document.body.classList.add('lock'); x.focus();
    }
    function close() {
      if (modal.hidden) return;
      modal.hidden = true; document.body.classList.remove('lock');
      if (list.includes(location.hash.slice(1))) history.replaceState(null, '', location.pathname + location.search);
      if (last && last.focus) last.focus();
    }
    const sync = () => { const id = location.hash.slice(1); list.includes(id) ? open(id) : (modal.hidden || (modal.hidden = true, document.body.classList.remove('lock'))); };
    modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('.x')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    window.addEventListener('hashchange', sync); sync();
  }

  return { $, h, load, chrome, wa, home };
})();
