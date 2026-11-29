/* R-OUT startskærm: logo, valg af rute med fotopanorering og pakkeguide. */
(function () {
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const W = window.ROUTES || {};
  const CUR = new URLSearchParams(location.search).get('route') || 'west-highland-way';
  const LIST = [
    { id: 'west-highland-way', country: 'Skotland', km: 154, legs: (W['west-highland-way']?.stages || []).length || 11, legWord: 'etaper', from: 'Milngavie', to: 'Fort William', ready: true },
    { id: 'oehavsstien', name: 'Øhavsstien', country: 'Danmark', km: 220, legs: 7, legWord: 'strækninger', from: 'Sydfyn', to: 'Langeland og Ærø', ready: false }
  ];
  const timers = [];
  // danske billedtekster til forsidefotos (nøgle: begyndelsen af filnavnet på Commons)
  const CAPS = [
    [/^Loch Lomond from Conic Hill/, 'Loch Lomond set fra Conic Hill'], [/^View of loch lomond/i, 'Aftenlys over Loch Lomond'],
    [/^The jetty at Millarochy/, 'Ben Lomond spejlet i søen ved Millarochy'], [/^Loch Lomond, looking west from Ben Lomond/, 'Udsigt fra toppen af Ben Lomond'],
    [/^Falls of Falloch/, 'Falls of Falloch'], [/^Ben More from the Crianlarich/, 'Ben More ved Crianlarich'], [/^Beinn Dorain/, 'Beinn Dòrain'],
    [/^Bridge of Orchy Bridge/, 'Broen ved Bridge of Orchy'], [/^Loch Bà/, 'Loch Bà på Rannoch Moor'], [/^Blackrock Cottage/, 'Blackrock Cottage og Buachaille Etive Mòr'],
    [/Buachaille Etive Mor/, 'Buachaille Etive Mòr ved indgangen til Glen Coe'], [/^Kinlochleven/, 'Kinlochleven og Loch Leven'], [/^Peaks of Mamores/, 'Mamores-bjergene'], [/^BenNevis/, 'Ben Nevis']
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

  // fotopanorering: kårede billeder i rutens rækkefølge, langsom zoom/glid og blød overgang
  async function startShow(r) {
    const box = document.getElementById(`rcp-${r.id}`); if (!box) return;
    let shots = [];
    try { const res = await fetch(`pkg/${r.id}/hero/hero.json`, { cache: 'no-cache' }); if (res.ok) shots = await res.json(); } catch (e) {}
    if (!shots.length) return;
    const base = `pkg/${r.id}/hero/`;
    let i = 0, layer = 0;
    const imgs = [0, 1].map(() => { const im = document.createElement('img'); im.className = 'rc-img'; im.alt = ''; im.decoding = 'async'; box.appendChild(im); return im; });
    const pin = document.getElementById(`rcpin-${r.id}`), cap = document.getElementById(`rccap-${r.id}`), cred = document.getElementById(`rccred-${r.id}`);
    const pre = new Image();
    function show(k) {
      const s = shots[k], im = imgs[layer], other = imgs[1 - layer];
      im.onload = () => {
        im.classList.remove('kb0', 'kb1', 'kb2', 'kb3'); void im.offsetWidth; im.classList.add(`kb${k % 4}`, 'on'); other.classList.remove('on');
        if (pin) pin.style.left = `${Math.min(100, Math.max(0, s.km / r.km * 100))}%`;
        if (cap) cap.innerHTML = `<b>km ${Math.round(s.km)}</b> · ${esc(nice(s.title))}`;
        if (cred) cred.innerHTML = `Foto: <a href="${esc(s.page)}" target="_blank" rel="noopener">${esc(trim(s.author, 40))}</a> · ${esc(s.license)}`;
        layer = 1 - layer;
        pre.src = base + shots[(k + 1) % shots.length].file; // hent det næste i forvejen
      };
      im.src = base + s.file;
    }
    show(0);
    timers.push(setInterval(() => { if ($('#home').hidden || document.hidden) return; i = (i + 1) % shots.length; show(i); }, 7000));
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
    const go = e.target.closest('[data-go]');
    if (go) { if (go.dataset.go === CUR) { close(); window.dispatchEvent(new CustomEvent('r-out:start')); } else location.href = `?route=${encodeURIComponent(go.dataset.go)}`; }
    if (e.target.closest('#homePack')) openPack();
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
