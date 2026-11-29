/* R-OUT startskærm: logo, valg af rute med fotopanorering og pakkeguide. */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = window.ROUTES || {};
  const CUR = new URLSearchParams(location.search).get('route') || 'west-highland-way';
  const LIST = [
    { id: 'west-highland-way', country: 'Skotland', km: 154, legs: (W['west-highland-way']?.stages || []).length || 11, legWord: 'etaper', from: 'Milngavie', to: 'Fort William', ready: true },
    { id: 'oehavsstien', name: 'Øhavsstien', country: 'Danmark', km: 212, legs: 7, legWord: 'etaper', from: 'Faldsled', to: 'Søby', ready: true }
  ];
  const timers = [];
  // danske billedtekster til forsidefotos (nøgle: begyndelsen af filnavnet på Commons)
  const CAPS = [
    [/^Loch Lomond from Conic Hill/, 'Loch Lomond set fra Conic Hill'], [/^View of loch lomond/i, 'Aftenlys over Loch Lomond'],
    [/^The jetty at Millarochy/, 'Ben Lomond spejlet i søen ved Millarochy'], [/^Loch Lomond, looking west from Ben Lomond/, 'Udsigt fra toppen af Ben Lomond'],
    [/^Falls of Falloch/, 'Falls of Falloch'], [/^Ben More from the Crianlarich/, 'Ben More ved Crianlarich'], [/^Beinn Dorain/, 'Beinn Dòrain'],
    [/^Bridge of Orchy Bridge/, 'Broen ved Bridge of Orchy'], [/^Loch Bà/, 'Loch Bà på Rannoch Moor'], [/^Blackrock Cottage/, 'Blackrock Cottage og Buachaille Etive Mòr'],
    [/Buachaille Etive Mor/, 'Buachaille Etive Mòr ved indgangen til Glen Coe'], [/^Kinlochleven/, 'Kinlochleven og Loch Leven'], [/^Peaks of Mamores/, 'Mamores-bjergene'], [/^BenNevis/, 'Ben Nevis'],
    // Øhavsstien
    [/^Svanninge Bakker/, 'Svanninge Bakker, Fyns alper'], [/^Nakkebølle Fjord/, 'Nakkebølle Fjord'], [/^Fjællebroen/, 'Havnen ved Fjællebroen'],
    [/^Hvidkilde/, 'Herregården Hvidkilde'], [/^Svendborgsund Bridge/, 'Svendborgsund-broen mod Tåsinge'], [/^Broholm/, 'Broholm Slot'],
    [/^Vindeby on Tåsinge/, 'Vindeby på Tåsinge set fra broen'], [/^Valdemars slot/i, 'Valdemars Slot'], [/^Tranekær Slot/, 'Tranekær Slot på Langeland'],
    [/^Langelandsbroen/, 'Langelandsbroen ved Rudkøbing'], [/^Marstal/, 'Stræde i Marstal'], [/^Ærøskøbing 2015/, 'Brostensgader i Ærøskøbing'],
    [/^Ærøskøbing færge/, 'Aftenlys over færgehavnen i Ærøskøbing'], [/^Voderup Klint/, 'Voderup Klint på Ærø'], [/^Søby beach/, 'Stranden ved Søby']
  ];

  function card(r) {
    const name = r.name || W[r.id]?.name || r.id;
    return `<article class="rcard${r.ready ? '' : ' soon'}" data-id="${r.id}">
      <div class="rc-photos" id="rcp-${r.id}">${r.ready ? '' : `<svg class="rc-soon-art" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b5168"/><stop offset="1" stop-color="#16303f"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#sea)"/><path d="M-10 120 C60 90 110 130 170 110 S280 70 410 100 L410 160 C320 140 260 175 190 160 S60 175 -10 150Z" fill="#3e6b4d"/>
        <path d="M60 220 C110 200 150 215 200 205 S270 190 300 210 C260 235 200 230 140 240 S80 238 60 220Z" fill="#4a7a56"/><path d="M290 250 C320 238 350 245 380 236 L384 256 C350 266 320 262 290 250Z" fill="#4a7a56"/>
        <g stroke="#8fd18a" stroke-width="3" fill="none" stroke-dasharray="2 7" stroke-linecap="round"><path d="M20 140 C80 120 120 140 180 128 S270 100 390 122"/><path d="M80 224 C130 210 170 222 210 214 S260 205 290 214"/></g></svg>`}</div>
      <div class="rc-shade"></div>
      <div class="rc-meta"><span>${esc(r.country)} · ${r.km} km · ${r.legs} ${r.legWord}</span>${r.ready ? '' : '<b class="rc-badge">Kommer snart</b>'}</div>
      <div class="rc-foot">
        <h3>${esc(name)}</h3>
        <p class="rc-ft">${esc(r.from)} → ${esc(r.to)}</p>
        ${r.ready ? `<div class="rc-track"><div class="rc-line"></div><div class="rc-pin" id="rcpin-${r.id}"></div></div>
        <p class="rc-cap" id="rccap-${r.id}"></p>
        <button class="rc-go" data-go="${r.id}">${r.id === CUR ? 'Gå i gang' : 'Åbn ruten'} <span aria-hidden="true">→</span></button>` : '<p class="rc-cap">Næste rute i R-OUT: rundt om Det Sydfynske Øhav.</p>'}
        <p class="rc-credit" id="rccred-${r.id}"></p>
      </div>
    </article>`;
  }

  function render() {
    $('#homeCards').innerHTML = LIST.map(card).join('');
    for (const r of LIST) if (r.ready) startShow(r);
  }

  // fotopanorering i rutens rækkefølge: kører af sig selv, men man kan selv stryge frem og tilbage,
  // trykke i siderne eller trække langs rutelinjen. Billederne er mørklagt og farvet til en "magisk" stemning.
  async function startShow(r) {
    const box = document.getElementById(`rcp-${r.id}`); if (!box) return;
    let shots = [];
    try { const res = await fetch(`pkg/${r.id}/hero/hero.json`, { cache: 'no-cache' }); if (res.ok) shots = await res.json(); } catch (e) {}
    if (!shots.length) return;
    const base = `pkg/${r.id}/hero/`, N = shots.length;
    // to "slides", der skiftes imellem
    const slides = [0, 1].map(() => { const w = document.createElement('div'); w.className = 'rc-slide'; const im = document.createElement('img'); im.className = 'rc-img'; im.alt = ''; im.decoding = 'async'; w.appendChild(im); box.appendChild(w); return w; });
    box.insertAdjacentHTML('beforeend', `<div class="rc-grade"></div><div class="rc-glow"></div><div class="rc-mist"><i></i><i></i></div><div class="rc-motes">${Array.from({ length: 16 }, () => `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(20 + Math.random() * 70).toFixed(1)}%;animation-delay:${(-Math.random() * 14).toFixed(1)}s;animation-duration:${(10 + Math.random() * 8).toFixed(1)}s;--s:${(1.5 + Math.random() * 2.2).toFixed(1)}px"></i>`).join('')}</div>`);
    const pin = document.getElementById(`rcpin-${r.id}`), cap = document.getElementById(`rccap-${r.id}`), cred = document.getElementById(`rccred-${r.id}`);
    const track = pin && pin.parentElement;
    if (track) track.insertAdjacentHTML('beforeend', shots.map((s, k) => `<span class="rc-tick" data-k="${k}" style="left:${Math.min(100, s.km / r.km * 100)}%"></span>`).join(''));
    const cache = new Map();
    const pre = (k) => { k = (k + N) % N; if (!cache.has(k)) { const im = new Image(); im.src = base + shots[k].file; cache.set(k, im); } };
    let i = 0, cur = 0, busy = false, lastTouch = 0;
    const W = () => box.getBoundingClientRect().width;
    function info(k) {
      const s = shots[k];
      if (pin) pin.style.left = `${Math.min(100, Math.max(0, s.km / r.km * 100))}%`;
      if (cap) cap.innerHTML = `<b>km ${Math.round(s.km)}</b> · ${esc(nice(s.title))} <small>${k + 1}/${N}</small>`;
      if (cred) cred.innerHTML = `Foto: <a href="${esc(s.page)}" target="_blank" rel="noopener">${esc(trim(s.author, 40))}</a> · ${esc(s.license)}`;
      track && track.querySelectorAll('.rc-tick').forEach((t) => t.classList.toggle('on', +t.dataset.k === k));
      pre(k + 1); pre(k - 1);
    }
    function load(slide, k, cb) { const im = slide.firstChild; if (im.dataset.k === String(k) && im.complete) return cb(); im.onload = () => { im.dataset.k = k; cb(); }; im.src = base + shots[k].file; }
    function kb(slide, k) { const im = slide.firstChild; im.classList.remove('kb0', 'kb1', 'kb2', 'kb3'); void im.offsetWidth; im.classList.add(`kb${k % 4}`); }
    // blød overtoning (når den kører af sig selv, eller man trækker langs rutelinjen)
    function fadeTo(k) {
      if (busy || k === i) return; busy = true; const nxt = slides[1 - cur];
      load(nxt, k, () => {
        nxt.style.transition = 'none'; nxt.style.transform = 'translateX(0)'; kb(nxt, k);
        nxt.classList.add('on'); slides[cur].classList.remove('on'); cur = 1 - cur; i = k; info(k); setTimeout(() => (busy = false), 400);
      });
    }
    // glid til næste/forrige (når man stryger eller trykker)
    function slideTo(k, dir, fromDx = 0) {
      const a = slides[cur], b = slides[1 - cur], w = W();
      load(b, k, () => {
        b.style.transition = 'none'; b.style.transform = `translateX(${dir * w + fromDx}px)`; b.classList.add('on', 'now'); kb(b, k); void b.offsetWidth;
        a.style.transition = b.style.transition = 'transform .42s cubic-bezier(.2,.8,.2,1)';
        a.style.transform = `translateX(${-dir * w}px)`; b.style.transform = 'translateX(0)';
        setTimeout(() => { a.classList.remove('on', 'now'); a.style.transition = 'none'; a.style.transform = 'translateX(0)'; b.classList.remove('now'); busy = false; }, 440);
        cur = 1 - cur; i = k; info(k);
      });
    }
    // stryg med fingeren: billedet følger fingeren, og det næste glider ind
    let drag = null;
    box.addEventListener('pointerdown', (e) => { if (busy) return; drag = { x: e.clientX, y: e.clientY, dx: 0, t: Date.now(), id: e.pointerId, dir: 0 }; lastTouch = Date.now(); });
    box.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.dir) { if (Math.abs(dx) < 8 || Math.abs(dy) > Math.abs(dx)) return; drag.dir = 1; box.setPointerCapture(e.pointerId); }
      drag.dx = dx; const a = slides[cur], b = slides[1 - cur], dir = dx < 0 ? 1 : -1, k = (i + dir + N) % N, w = W();
      if (drag.k !== k) { drag.k = k; drag.ready = false; load(b, k, () => { drag && (drag.ready = true); kb(b, k); }); }
      a.style.transition = b.style.transition = 'none'; a.style.transform = `translateX(${dx}px)`;
      if (drag.ready) { b.classList.add('on', 'now'); b.style.transform = `translateX(${dir * w + dx}px)`; }
    });
    const end = (e) => {
      if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; lastTouch = Date.now();
      if (!d.dir) { // et tryk: venstre/højre side bladrer
        const rr = box.getBoundingClientRect(), fx = (e.clientX - rr.left) / rr.width;
        if (fx < 0.3) { busy = true; slideTo((i - 1 + N) % N, -1); } else if (fx > 0.7) { busy = true; slideTo((i + 1) % N, 1); }
        return;
      }
      const w = W(), v = Math.abs(d.dx) / Math.max(1, Date.now() - d.t), dir = d.dx < 0 ? 1 : -1;
      if ((Math.abs(d.dx) > w * 0.18 || v > 0.5) && d.ready) { busy = true; slideTo((i + dir + N) % N, dir, d.dx); }
      else { const a = slides[cur], b = slides[1 - cur]; a.style.transition = b.style.transition = 'transform .3s ease'; a.style.transform = 'translateX(0)'; b.style.transform = `translateX(${dir * w}px)`; setTimeout(() => b.classList.remove('on', 'now'), 300); }
    };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    // træk langs rutelinjen for at springe til billedet nærmest det sted
    if (track) {
      const scrub = (e) => { const rr = track.getBoundingClientRect(), km = Math.max(0, Math.min(1, (e.clientX - rr.left) / rr.width)) * r.km; let best = 0; shots.forEach((s, k) => { if (Math.abs(s.km - km) < Math.abs(shots[best].km - km)) best = k; }); lastTouch = Date.now(); fadeTo(best); };
      track.addEventListener('pointerdown', (e) => { track.setPointerCapture(e.pointerId); track.dataset.drag = 1; scrub(e); });
      track.addEventListener('pointermove', (e) => { if (track.dataset.drag) scrub(e); });
      track.addEventListener('pointerup', () => delete track.dataset.drag); track.addEventListener('pointercancel', () => delete track.dataset.drag);
    }
    load(slides[0], 0, () => { slides[0].classList.add('on'); kb(slides[0], 0); info(0); });
    // automatisk videre hvert 7. sekund – men holder pause i 12 sekunder, efter man selv har bladret
    timers.push(setInterval(() => { if ($('#home').hidden || document.hidden || drag || busy || Date.now() - lastTouch < 12000) return; fadeTo((i + 1) % N); }, 7000));
  }
  const trim = (s, n) => (s && s.length > n ? s.slice(0, n - 1) + '…' : s || 'Ukendt');
  const nice = (t) => (CAPS.find(([re]) => re.test(t)) || [])[1] || trim(String(t).replace(/\s*[-–(]\s*geograph.*$/i, '').replace(/_/g, ' ').replace(/\s*\(\d+\)$/, ''), 70);

  function open() { $('#home').hidden = false; document.body.classList.add('home-open'); }
  function close() { $('#home').hidden = true; document.body.classList.remove('home-open'); }

  let pack = null;
  async function openPack() {
    const host = $('#pack'); host.hidden = false; host.innerHTML = '<div class="pk-loading">Henter 3D-rygsækken …</div>';
    try {
      const mod = await import('./pack.js');
      pack = await mod.openPack(host, { onClose: () => { host.hidden = true; host.innerHTML = ''; pack = null; } });
    } catch (e) {
      host.innerHTML = `<div class="pk-loading">Pakkeguiden kunne ikke starte (${esc(e.message)}). <button class="pk-tool" id="pkErrBack">Tilbage</button></div>`;
      $('#pkErrBack').addEventListener('click', () => { host.hidden = true; });
    }
  }

  document.addEventListener('click', (e) => {
    const go = e.target.closest('.rc-go[data-go]');
    if (go) { if (go.dataset.go === CUR) { close(); window.dispatchEvent(new CustomEvent('r-out:start')); } else location.href = `?route=${encodeURIComponent(go.dataset.go)}`; }
    if (e.target.closest('#homePack')) openPack();
    const soon = e.target.closest('.rcard.soon'); if (soon) soon.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    if (e.target.closest('#homeShare')) share();
  });
  // del linket til R-OUT (telefonens delemenu; ellers kopieres linket)
  async function share() {
    const url = location.origin + location.pathname.replace(/index\.html$/, '');
    const data = { title: 'R-OUT', text: 'R-OUT – vandreruter med kort, transport, overnatning og pakkeguide samlet ét sted.', url };
    try { if (navigator.share) { await navigator.share(data); return; } } catch (e) { if (e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Linket er kopieret'); }
    catch (e) { prompt('Kopiér linket til R-OUT:', url); }
  }
  function toast(t) { const d = document.createElement('div'); d.className = 'home-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
  window.RHOME = { open, close, openPack };
  if (!/[?&]export/.test(location.search)) { render(); open(); }
})();
