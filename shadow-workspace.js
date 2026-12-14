/* Shadow Projector workspace: front view, upload a B&W image, place it, send to WhatsApp. */
(async () => {
  const { $, load, chrome, wa, h } = Studio;
  const D = await load(); chrome(D);
  const WS = D.workspace || {};
  if (WS.title) { $('#ws-title').textContent = WS.title; }
  $('#ws-help').textContent = WS.help || '';
  if (WS.button) $('#go').textContent = WS.button;

  const W = 1000, cv = $('#cv'), ctx = cv.getContext('2d');
  const S = { src: null, mask: null, tinted: null, sample: false, x: 500, y: 420, scale: 100, rot: 0, thr: 50, inv: false, mode: 'shadow', cube: { x: 500, y: 720, s: 170 } };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- image -> black/white mask ---------- */
  function process() {
    if (!S.src) return;
    const im = S.src, k = Math.min(1, 1000 / Math.max(im.width, im.height));
    const w = Math.round(im.width * k), hh = Math.round(im.height * k);
    const t = document.createElement('canvas'); t.width = w; t.height = hh;
    const c = t.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, w, hh);
    const d = c.getImageData(0, 0, w, hh), p = d.data, T = S.thr * 2.55; let sel = 0, op = 0;
    for (let i = 0; i < p.length; i += 4) {
      const lum = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2];
      let v = clamp((T - lum) / 24 + .5, 0, 1); if (S.inv) v = 1 - v;
      const al = p[i + 3] / 255; if (al > .5) op++; if (v * al > .5) sel++;
      p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = Math.round(255 * v * al);
    }
    c.putImageData(d, 0, 0); S.mask = t; S.stats = { sel: sel / (w * hh), op: op / (w * hh) }; tint();
  }
  function tint() {
    if (!S.mask) return;
    const c = document.createElement('canvas'); c.width = S.mask.width; c.height = S.mask.height;
    const x = c.getContext('2d'); x.drawImage(S.mask, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = S.mode === 'shadow' ? '#101010' : '#fff3d9'; x.fillRect(0, 0, c.width, c.height);
    S.tinted = c; draw();
  }

  /* ---------- drawing ---------- */
  const R = 430;                       /* how far the light reaches from the cube */
  const layer = document.createElement('canvas'); layer.width = layer.height = W;
  const lx = layer.getContext('2d');
  function draw(exp) {
    const light = S.mode === 'light', c = S.cube;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, W);
    ctx.fillStyle = light ? '#0b0b0b' : '#f1f1f1'; ctx.fillRect(0, 0, W, W);
    if (light) {                       /* soft spill of light on the wall */
      const g = ctx.createRadialGradient(c.x, c.y, c.s * .4, c.x, c.y, R);
      g.addColorStop(0, 'rgba(255,196,120,.30)'); g.addColorStop(1, 'rgba(255,196,120,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
    }
    if (S.tinted) {
      const t = S.tinted, b = 600 / Math.max(t.width, t.height) * S.scale / 100, w = t.width * b, hh = t.height * b;
      lx.globalCompositeOperation = 'source-over'; lx.clearRect(0, 0, W, W);
      lx.save(); lx.translate(S.x, S.y); lx.rotate(S.rot * Math.PI / 180); lx.drawImage(t, -w / 2, -hh / 2, w, hh); lx.restore();
      /* realistic fall-off: pattern fades with distance from the cube */
      lx.globalCompositeOperation = 'destination-in';
      const f = lx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
      [[0, 1], [.25, .92], [.5, .65], [.75, .3], [1, 0]].forEach(([o, a]) => f.addColorStop(o, 'rgba(0,0,0,' + a + ')'));
      lx.fillStyle = f; lx.fillRect(0, 0, W, W); lx.globalCompositeOperation = 'source-over';
      ctx.save();
      if (light) { ctx.shadowColor = 'rgba(255,200,130,.8)'; ctx.shadowBlur = 36; }
      ctx.drawImage(layer, 0, 0); ctx.restore();
      if (!exp) {                      /* editor-only guides */
        ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = light ? '#666' : '#999';
        ctx.setLineDash([2, 10]); ctx.beginPath(); ctx.arc(c.x, c.y, R, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([8, 8]); ctx.translate(S.x, S.y); ctx.rotate(S.rot * Math.PI / 180); ctx.strokeRect(-w / 2, -hh / 2, w, hh);
        ctx.restore();
      }
    }
    const s = c.s, x = c.x - s / 2, y = c.y - s / 2;
    ctx.save();
    if (light) {
      ctx.shadowColor = 'rgba(255,214,150,.8)'; ctx.shadowBlur = 40; ctx.fillStyle = '#1b1b1b'; ctx.fillRect(x, y, s, s);
      ctx.shadowBlur = 0; ctx.strokeStyle = '#fff3d9'; ctx.lineWidth = 4; ctx.strokeRect(x, y, s, s);
    } else {
      ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowOffsetX = 14; ctx.shadowOffsetY = 14; ctx.shadowBlur = 18;
      ctx.fillStyle = '#9a9a9a'; ctx.fillRect(x, y, s, s);
      ctx.shadowColor = 'transparent'; ctx.fillStyle = '#b4b4b4'; ctx.fillRect(x + 12, y + 12, s - 24, s - 24);
      ctx.strokeStyle = '#111'; ctx.lineWidth = 3; ctx.strokeRect(x, y, s, s);
    }
    ctx.restore();
  }

  /* ---------- load image ---------- */
  function setImage(src, isSample, label) {
    const im = new Image();
    im.onload = () => {
      S.src = im; S.sample = isSample; $('#up-text').textContent = label; S.inv = false; $('#inv').checked = false; process();
      /* if the background got picked instead of the figure, flip it automatically */
      if (!isSample && S.stats.op > .95 && S.stats.sel > .55) { S.inv = true; $('#inv').checked = true; process(); }
    };
    im.src = src;
  }
  const SAMPLE = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><rect width="800" height="800" fill="#fff"/><circle cx="520" cy="250" r="150"/><circle cx="580" cy="215" r="125" fill="#fff"/><path d="M0 800V560l140-140 100 100 140-190 140 210 100-100 180 160v200z"/><path d="M130 190q20-26 40 0 20-26 40 0M250 130q16-20 32 0 16-20 32 0" stroke="#000" stroke-width="8" fill="none"/></svg>');
  $('#sample').onclick = () => setImage(SAMPLE, true, 'Upload black & white image');
  $('#up').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const r = new FileReader(); r.onload = () => setImage(r.result, false, f.name); r.readAsDataURL(f);
  };

  /* ---------- controls ---------- */
  const sync = () => { $('#scale').value = S.scale; $('#v-scale').textContent = Math.round(S.scale) + '%'; $('#rot').value = S.rot; $('#v-rot').textContent = Math.round(S.rot) + '°'; $('#v-thr').textContent = S.thr + '%'; };
  $('#scale').oninput = e => { S.scale = +e.target.value; sync(); draw(); };
  $('#rot').oninput = e => { S.rot = +e.target.value; sync(); draw(); };
  $('#thr').oninput = e => { S.thr = +e.target.value; sync(); process(); };
  $('#inv').onchange = e => { S.inv = e.target.checked; process(); };
  $('#centre').onclick = () => { S.x = 500; S.y = 420; draw(); };
  for (const m of ['shadow', 'light']) $('#m-' + m).onclick = () => { S.mode = m; $('#m-shadow').classList.toggle('on', m === 'shadow'); $('#m-light').classList.toggle('on', m === 'light'); tint(); };

  /* ---------- drag / pinch / wheel ---------- */
  const pts = new Map(); let drag = null, pinch = null;
  const pos = e => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * W / r.height }; };
  const onCube = p => Math.abs(p.x - S.cube.x) < S.cube.s / 2 && Math.abs(p.y - S.cube.y) < S.cube.s / 2;
  const dist = () => { const a = [...pts.values()]; return Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1; };
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); const p = pos(e); pts.set(e.pointerId, p);
    if (pts.size === 1) drag = onCube(p) ? { o: S.cube, dx: S.cube.x - p.x, dy: S.cube.y - p.y } : { o: S, dx: S.x - p.x, dy: S.y - p.y };
    else if (pts.size === 2) { drag = null; pinch = { d: dist(), s: S.scale }; }
  });
  cv.addEventListener('pointermove', e => {
    const p = pos(e);
    if (!pts.has(e.pointerId)) { cv.style.cursor = onCube(p) ? 'move' : 'grab'; return; }
    pts.set(e.pointerId, p);
    if (pinch && pts.size === 2) { S.scale = clamp(pinch.s * dist() / pinch.d, 15, 140); sync(); }
    else if (drag) { drag.o.x = clamp(p.x + drag.dx, 0, W); drag.o.y = clamp(p.y + drag.dy, 0, W); }
    draw();
  });
  const end = e => { pts.delete(e.pointerId); pinch = null; drag = null; };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  cv.addEventListener('wheel', e => { e.preventDefault(); S.scale = clamp(S.scale * (e.deltaY < 0 ? 1.06 : .94), 15, 140); sync(); draw(); }, { passive: false });

  /* ---------- Get product ---------- */
  const status = (...k) => $('#status').replaceChildren(...k.map(x => x.nodeType ? x : document.createTextNode(x)));
  const toBlob = () => new Promise(r => { draw(true); cv.toBlob(b => { draw(); r(b); }, 'image/png'); });
  const toData = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  const dl = (blob) => { const a = h('a', { href: URL.createObjectURL(blob), download: 'my-shadow-design.png' }); document.body.append(a); a.click(); a.remove(); return a.href; };

  $('#go').onclick = async () => {
    if (!S.src || S.sample) { status('Please upload your own black & white image first.'); return; }
    const btn = $('#go'); btn.disabled = true; status('Preparing your design…');
    try {
      const blob = await toBlob();
      const name = $('#name').value.trim(), note = $('#note').value.trim();
      let link = '';
      if (WS.upload_endpoint) {
        try {
          const ctl = new AbortController(); setTimeout(() => ctl.abort(), 20000);
          const r = await fetch(WS.upload_endpoint, { method: 'POST', body: JSON.stringify({ name, image: await toData(blob) }), signal: ctl.signal });
          link = (await r.json()).url || '';
        } catch (e) { link = ''; }
      }
      const msg = [
        WS.intro_message || "Hi! I'd like to order a Shadow Projector with my own design.",
        name ? 'Name: ' + name : null,
        '',
        'Design (front view):',
        '- Image size: ' + Math.round(S.scale) + '%',
        '- Rotation: ' + Math.round(S.rot) + '°',
        '- Position: ' + Math.round(S.x / 10) + '% across, ' + Math.round(S.y / 10) + '% down the wall',
        '- Projector cube: ' + Math.round(S.cube.x / 10) + '% across, ' + Math.round(S.cube.y / 10) + '% down',
        '- Style: ' + (S.mode === 'shadow' ? 'Shadow' : 'Light') + (S.inv ? ', inverted' : ''),
        note ? 'Notes: ' + note : null,
        '',
        link ? 'My design image: ' + link : "I've saved my design image and will attach it here."
      ].filter(x => x !== null).join('\n');
      let url = wa(D, msg);

      if (!link) {
        const file = new File([blob], 'my-shadow-design.png', { type: 'image/png' });
        if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], text: msg }); status('Shared ✓ Choose WhatsApp to send your design.'); btn.disabled = false; return; }
          catch (e) { if (e.name === 'AbortError') { status('Cancelled.'); btn.disabled = false; return; } }
        }
        dl(blob);
      }
      status(link ? 'Design saved ✓ Opening WhatsApp… ' : 'Design image downloaded ✓ Opening WhatsApp – attach the image there. ',
        h('a', { href: url, target: '_blank', rel: 'noopener', text: 'Open WhatsApp' }));
      location.href = url;
    } catch (e) { status('Something went wrong. Please try again.'); }
    btn.disabled = false;
  };

  sync(); draw(); $('#sample').click();
})();
