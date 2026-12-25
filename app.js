'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const fmt = (n) => String(n).replace('-', '−').replace('.', ',');
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const MAXP = 12, MAXR = 99;

/* ---------- Juegos ---------- */
const dot = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const ICON = {
  uno: 'M14 10L36 4L50 54L28 60ZM23 18L35 15L42 46L30 49Z',
  stop: 'M20 3h24l17 17v24l-17 17h-24l-17-17v-24ZM22 20v24h7v-24ZM35 20v24h7v-24Z',
  chinchon: dot(32, 32, 28) + dot(32, 32, 19) + dot(32, 32, 10),
  continental: 'M4 14h16v36h-16ZM24 8h16v48h-16ZM44 14h16v36h-16Z',
  domino: 'M16 2h32v60h-32ZM20 30h24v4h-24Z' + dot(32, 16, 5) + dot(24, 42, 4) + dot(40, 54, 4),
  parchis: dot(32, 16, 12) + 'M24 30h16l10 30h-36Z',
  catan: 'M32 2L58 17V47L32 62L6 47V17ZM32 16L46 24V40L32 48L18 40V24Z',
  rummikub: 'M12 4h40v56h-40Z' + dot(32, 24, 11) + 'M22 44h20v5h-20Z',
  scrabble: 'M4 4h26v26h-26ZM34 4h26v26h-26ZM4 34h26v26h-26ZM40 40h14v14h-14Z',
  dardos: dot(32, 32, 29) + dot(32, 32, 22) + dot(32, 32, 14) + dot(32, 32, 6),
  dados: 'M6 6h52v52h-52Z' + dot(19, 19, 5) + dot(45, 19, 5) + dot(32, 32, 5) + dot(19, 45, 5) + dot(45, 45, 5),
  mas: 'M27 8h10v19h19v10h-19v19h-10v-19h-19v-10h19Z',
  propio: 'M32 3L41 23L62 25L46 39L51 60L32 49L13 60L18 39L2 25L23 23Z',
  copa: 'M16 6h32v6h12v8c0 9-6 14-14 15c-2 5-5 8-9 9v8h11v8h-32v-8h11v-8c-4-1-7-4-9-9c-8-1-14-6-14-15v-8h12ZM10 18v2c0 4 2 7 6 8v-10ZM54 18v2c0 4-2 7-6 8v-10Z'
};
// low: valor inicial. El usuario puede cambiarlo antes de cada partida y se recuerda.
const GAMES = [
  { id: 'uno', n: 'UNO', c: '#C4202F', low: true, main: true },
  { id: 'stop', n: 'Quick Stop', c: '#1D4FB8', low: true, main: true },
  { id: 'chinchon', n: 'Chinchón', c: '#A84B00', low: true, limit: 100 },
  { id: 'continental', n: 'Continental', c: '#1D4FB8', low: true },
  { id: 'domino', n: 'Dominó', c: '#0B7048', low: false },
  { id: 'parchis', n: 'Parchís', c: '#C4202F', low: false },
  { id: 'catan', n: 'Catan', c: '#A84B00', low: false },
  { id: 'rummikub', n: 'Rummikub', c: '#1D4FB8', low: false },
  { id: 'scrabble', n: 'Scrabble', c: '#0B7048', low: false },
  { id: 'dardos', n: 'Dardos', c: '#7A2A9C', low: false },
  { id: 'dados', n: 'Dados', c: '#C4202F', low: false }
];
const COLORS = ['#C4202F', '#1D4FB8', '#7A2A9C', '#A84B00', '#0B7048', '#0B6B7A', '#B01E68', '#4A3FB5', '#6B4A12', '#3F5A14', '#17332A', '#8A2D2D'];
const SVG = {
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg>',
  more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/></svg>',
  mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.5" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3.5"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};
const glyph = (k) => `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${ICON[k] || ICON.propio}"/></svg>`;

/* ---------- Datos ---------- */
const KEY = 'tapete-v1';
const blank = () => ({ v: 1, custom: [], prefs: {}, names: [], lastNames: [], active: null, history: [] });
let db = blank();
try { db = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* primera vez */ }
let warned = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { if (!warned) { warned = true; toast('No se puede guardar. ¿Estás en navegación privada?'); } }
}
const allGames = () => GAMES.concat(db.custom);
const gameOf = (id) => allGames().find((g) => g.id === id) || { id, n: 'Juego quitado', c: '#17332A', low: false };

/* ---------- Cálculos ---------- */
const totals = (g) => g.players.map((_, i) => g.rounds.reduce((s, r) => s + (r[i] || 0), 0));
function standing(g) {
  const t = totals(g);
  const list = g.players.map((name, i) => ({ name, i, total: t[i] })).sort((a, b) => (g.low ? a.total - b.total : b.total - a.total) || a.i - b.i);
  list.forEach((p, k) => { p.pos = k && list[k - 1].total === p.total ? list[k - 1].pos : k + 1; });
  return list;
}
function ranking(gameId) {
  const m = new Map();
  for (const g of db.history) {
    if (g.game !== gameId) continue;
    for (const p of standing(g)) {
      const k = norm(p.name);
      const e = m.get(k) || { name: p.name, played: 0, wins: 0, low: { s: 0, r: 0 }, high: { s: 0, r: 0 } };
      e.played++; if (p.pos === 1) e.wins++;
      const b = g.low ? e.low : e.high; b.s += p.total; b.r += g.rounds.length;
      m.set(k, e);
    }
  }
  return [...m.values()];
}
function placed(list, cmp) {
  const l = list.slice().sort((a, b) => cmp(a, b) || a.name.localeCompare(b.name, 'es'));
  l.forEach((p, i) => { p.pos = i && cmp(l[i - 1], p) === 0 ? l[i - 1].pos : i + 1; });
  return l;
}

/* ---------- Voz: texto a nombres y puntos ---------- */
const NUM = { cero: 0, un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintiuna: 21, veintidos: 22, veintitres: 23, veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90, cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 };
// Devuelve [{at, n}] con la posición (en palabras) de cada número.
function numbersIn(words) {
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const at = i; let neg = false;
    if (words[i] === 'menos' && i + 1 < words.length) { neg = true; i++; }
    let w = words[i];
    if (/^[-−]?\d+$/.test(w)) { const n = parseInt(w.replace('−', '-'), 10); out.push({ at, n: neg ? -Math.abs(n) : n }); continue; }
    if (!(w in NUM)) { if (neg) i--; continue; }
    let n = NUM[w];
    if (n >= 100 && NUM[words[i + 1]] < 100 && NUM[words[i + 1]] > 0) n += NUM[words[++i]];
    if (n % 100 >= 30 && n % 10 === 0 && words[i + 1] === 'y' && NUM[words[i + 2]] > 0 && NUM[words[i + 2]] < 10) { n += NUM[words[i + 2]]; i += 2; }
    out.push({ at, n: neg ? -n : n });
  }
  return out;
}
function parseScores(text, players, from) {
  let words = norm(text).replace(/[.,;:]/g, ' ').split(/\s+/).filter(Boolean);
  const res = {}, found = [], used = new Set();
  const order = players.map((p, i) => ({ i, w: norm(p).split(' ') })).sort((a, b) => b.w.length - a.w.length);
  for (const p of order) {
    for (let k = 0; k + p.w.length <= words.length; k++) {
      if (p.w.every((x, j) => words[k + j] === x && !used.has(k + j))) {
        p.w.forEach((_, j) => used.add(k + j)); found.push({ i: p.i, at: k }); break;
      }
    }
  }
  words = words.map((w, k) => (used.has(k) ? '\u0000' : w));
  const nums = numbersIn(words);
  if (found.length) {
    found.sort((a, b) => a.at - b.at);
    found.forEach((f, k) => {
      const end = k + 1 < found.length ? found[k + 1].at : Infinity;
      const n = nums.find((x) => x.at > f.at && x.at < end);
      if (n) res[f.i] = n.n;
    });
  } else nums.slice(0, players.length - from).forEach((x, k) => { res[from + k] = x.n; });
  return res;
}
const cap = (s) => s.trim().replace(/\s+/g, ' ').slice(0, 20).replace(/^\p{L}/u, (c) => c.toUpperCase());
function parseNames(text, count) {
  let parts = text.replace(/[.;]/g, ',').split(/,|\s+[ye]\s+/i).map(cap).filter(Boolean);
  if (parts.length < count) {
    const w = parts.join(' ').split(' ').filter(Boolean);
    if (w.length === count) parts = w.map(cap);
  }
  return parts.slice(0, count);
}

/* ---------- Diálogos y avisos ---------- */
let toastT;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
const dlg = $('#dlg');
let dlgResolve = null;
function dialog(html, onOpen) {
  return new Promise((res) => {
    if (dlg.open) dlg.close();
    dlgResolve = res; dlg.innerHTML = html; dlg.returnValue = ''; dlg.showModal();
    if (onOpen) onOpen();
  });
}
function closeDlg(v) { const r = dlgResolve; dlgResolve = null; if (dlg.open) dlg.close(); if (r) r(v); }
dlg.addEventListener('cancel', (e) => { e.preventDefault(); closeDlg(null); });
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) return closeDlg(null);
  const b = e.target.closest('[data-v]'); if (b) closeDlg(b.dataset.v);
});
function ask(title, text, options) {
  return dialog(`<div class="body"><h2>${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ''}<div class="stack">${options.map(([v, l, k]) => `<button class="${k || 'quiet'}${k === 'gold' || k === 'danger' ? ' big' : ''}" data-v="${v}">${esc(l)}</button>`).join('')}</div></div>`);
}

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let voiceBroken = false;
// Escucha con el reconocimiento de Safari. Si el iPhone no lo permite, deja una casilla para el micrófono del teclado.
async function listen(title, example) {
  if (SR && !voiceBroken && navigator.onLine !== false) {
    let rec;
    const r = await dialog(`<div class="body"><h2>${esc(title)}</h2><div class="wave">${SVG.mic}Escuchando</div><p id="heard" aria-live="polite">${esc(example)}</p><div class="stack"><button class="big gold" data-v="#stop">He terminado</button><button class="quiet" data-v="#type">Usar el teclado</button></div></div>`, () => {
      let text = '';
      rec = new SR(); rec.lang = 'es-ES'; rec.interimResults = true; rec.continuous = false;
      const mine = dlgResolve;
      const alive = () => dlgResolve === mine && dlg.open;
      rec.onresult = (e) => { text = [...e.results].map((x) => x[0].transcript).join(' '); rec.text = text; if (alive()) $('#heard').textContent = text; };
      rec.onerror = (e) => { rec.err = e.error; if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) voiceBroken = true; };
      rec.onend = () => { if (alive()) closeDlg(text ? '#ok' : '#type'); };
      try { rec.start(); } catch (e) { voiceBroken = true; setTimeout(() => alive() && closeDlg('#type'), 0); }
    });
    try { rec.onend = null; rec.stop(); } catch (e) { /* ya parado */ }
    if (r === null) return null;
    if (r !== '#type' && rec.text) return rec.text;
  }
  return dialog(`<form><h2>${esc(title)}</h2><p>Toca la casilla y pulsa el micrófono del teclado del iPhone para dictar, o escríbelo.</p><input type="text" id="said" aria-label="${esc(title)}" placeholder="${esc(example)}" autocomplete="off"><div class="stack"><button class="big gold">Usar este texto</button><button type="button" class="quiet" data-v="">Cancelar</button></div></form>`, () => {
    $('#dlg form').onsubmit = (e) => { e.preventDefault(); closeDlg($('#said').value.trim() || null); };
    $('#said').focus();
  });
}

/* ---------- Pantallas ---------- */
let view = 'home', setup = null, sel = null, fresh = true, result = null, rankGame = null, rankBy = 'wins';
const app = $('#app');
function go(v) { view = v; render(); window.scrollTo(0, 0); }
function render() {
  const sc = $('.scroll'), pos = sc && [sc.scrollLeft, sc.scrollTop];
  const tabs = $('.tabs'), tx = tabs && tabs.scrollLeft;
  app.innerHTML = VIEWS[view]();
  if (view === 'play') { const s = $('.scroll'); if (pos) [s.scrollLeft, s.scrollTop] = pos; showCell(); }
  if (tx && $('.tabs')) $('.tabs').scrollLeft = tx;
}
function showCell() {
  const s = $('.scroll'), c = $('td.sel'); if (!s || !c) return;
  const top = c.offsetTop - 46, bottom = c.offsetTop + c.offsetHeight + 56, left = c.offsetLeft - 56, right = c.offsetLeft + c.offsetWidth;
  if (top < s.scrollTop) s.scrollTop = top; else if (bottom > s.scrollTop + s.clientHeight) s.scrollTop = bottom - s.clientHeight;
  if (left < s.scrollLeft) s.scrollLeft = left; else if (right > s.scrollLeft + s.clientWidth) s.scrollLeft = right - s.clientWidth;
}
const gcard = (g) => `<button class="gcard" style="--c:${g.c}" data-a="pick" data-id="${esc(g.id)}"><span>${glyph(g.id)}<b>${esc(g.n)}</b></span></button>`;
const pm = (key, val, min, max, label) => `<div><button class="pm" data-a="step" data-k="${key}" data-d="-1" aria-label="Menos ${label}" ${val <= min ? 'disabled' : ''}>−</button><output>${val}</output><button class="pm" data-a="step" data-k="${key}" data-d="1" aria-label="Más ${label}" ${val >= max ? 'disabled' : ''}>+</button></div>`;
const seg = (key, cur, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-a="set" data-k="${key}" data-val="${v}" aria-pressed="${String(cur) === String(v)}">${l}</button>`).join('')}</div>`;

const VIEWS = {
  home() {
    const a = db.active;
    return `<div class="screen"><div class="top"><h1>Elige juego</h1><button class="pill gold" data-a="ranking">Ranking</button></div>
${a ? `<button class="big gold" data-a="resume">Seguir con ${esc(gameOf(a.game).n)}, ronda ${a.rounds.length + 1}</button>` : ''}
<div class="main-cards">${GAMES.filter((g) => g.main).map(gcard).join('')}</div>
<div class="cards">${allGames().filter((g) => !g.main).map(gcard).join('')}<button class="gcard" style="--c:#17332A" data-a="newgame"><span>${glyph('mas')}<b>Otro juego</b></span></button></div></div>`;
  },
  setup() {
    const s = setup, g = gameOf(s.game);
    return `<div class="screen"><div class="top"><button class="icon" data-a="home" aria-label="Volver a los juegos">${SVG.back}</button><h1>${esc(g.n)}</h1></div>
<section class="panel"><div class="step"><h2>Jugadores</h2>${pm('count', s.count, 2, MAXP, 'jugadores')}</div></section>
<section class="panel"><h2>¿Quién gana?</h2>${seg('low', s.low, [['false', 'Quien tenga más puntos'], ['true', 'Quien tenga menos puntos']])}</section>
<section class="panel"><h2>Rondas</h2>${seg('limited', s.limited, [['false', 'Sin límite'], ['true', 'Elegir número']])}
${s.limited ? `<div class="step"><span>Rondas a jugar</span>${pm('max', s.max, 1, MAXR, 'rondas')}</div>` : '<p class="hint">Termináis cuando queráis desde la partida.</p>'}</section>
<section class="panel"><h2>Tope de puntos</h2>${seg('capped', s.capped, [['false', 'Sin tope'], ['true', 'Poner tope']])}
${s.capped ? `<div class="step"><span>Acaba si alguien llega a</span><input type="text" inputmode="numeric" id="limit" aria-label="Tope de puntos" value="${s.limit}" maxlength="5" style="width:96px;text-align:center"></div>` : ''}</section>
<div class="push stack"><button class="big gold" data-a="tonames">Poner nombres</button>${g.custom ? '<button class="quiet" data-a="delgame">Quitar este juego</button>' : ''}</div></div>`;
  },
  names() {
    const s = setup, used = new Set(s.names.map(norm));
    const sug = db.names.filter((n) => !used.has(norm(n))).slice(0, 12);
    return `<div class="screen"><div class="top"><button class="icon" data-a="tosetup" aria-label="Volver a los ajustes">${SVG.back}</button><h1>¿Quién juega?</h1></div>
<section class="panel"><button class="big" style="background:var(--ink);color:#fff;display:flex;align-items:center;justify-content:center;gap:10px" data-a="micall"><span class="mic" style="width:24px;height:24px;background:none">${SVG.mic}</span>Dictar todos los nombres</button>
${s.names.map((n, i) => `<div class="namerow" style="--c:${COLORS[i]}"><i></i><input type="text" data-name="${i}" value="${esc(n)}" placeholder="Jugador ${i + 1}" aria-label="Nombre del jugador ${i + 1}" maxlength="20" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="${i + 1 < s.count ? 'next' : 'done'}"><button class="mic" data-a="mic" data-i="${i}" aria-label="Dictar el nombre del jugador ${i + 1}">${SVG.mic}</button></div>`).join('')}</section>
<section class="stack" id="sug" ${sug.length ? '' : 'hidden'}><h2>Han jugado antes</h2><div class="chips">${sug.map((n) => `<button data-a="known" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></section>
<button class="big gold push" data-a="start">Empezar partida</button></div>`;
  },
  play() {
    const g = db.active, R = g.rounds.length, t = totals({ players: g.players, rounds: g.rounds.concat([g.draft]) });
    const partial = g.draft.some((x) => x !== null) && g.draft.some((x) => x === null);
    const best = (g.low ? Math.min : Math.max)(...t), hasLead = !partial && (R > 0 || g.draft.every((x) => x !== null)) && t.some((x) => x !== best);
    const many = g.players.length > 5, past = sel.r < R;
    const left = g.draft.filter((x, i) => x === null && i !== sel.p).length;
    const nextLabel = past ? 'Listo' : left ? 'Siguiente' : 'Guardar ronda';
    const rule = `a ${g.low ? 'menos' : 'más'} puntos${g.limit ? `, hasta ${g.limit}` : ''}`;
    const row = (vals, r) => `<tr class="${r === R ? 'now' : ''}"><th scope="row">${r + 1}</th>${vals.map((v, p) => `<td class="${sel.r === r && sel.p === p ? 'sel' : ''}" style="--c:${COLORS[p]}"><button data-a="cell" data-r="${r}" data-p="${p}" aria-label="${esc(g.players[p])}, ronda ${r + 1}: ${v === null ? 'sin puntos' : v}">${v === null ? '' : fmt(v)}</button></td>`).join('')}</tr>`;
    return `<div class="screen play"><div class="top"><button class="icon" data-a="home" aria-label="Volver a los juegos">${SVG.back}</button><div style="flex:1;min-width:0"><h1 style="font-size:24px;line-height:28px">${esc(gameOf(g.game).n)}</h1><p>Ronda ${R + 1}${g.max ? ` de ${g.max}` : ''}, ${rule}</p></div><button class="icon" data-a="menu" aria-label="Opciones de la partida">${SVG.more}</button></div>
<div class="sheet"><div class="scroll"><table style="${many ? `width:${56 + g.players.length * 68}px` : ''}"><thead><tr><th scope="col">Ronda</th>${g.players.map((n, i) => `<th scope="col" style="--c:${COLORS[i]}"><span>${esc(n.replace(/^Jugador (\d+)$/, 'J$1'))}</span></th>`).join('')}</tr></thead>
<tbody>${g.rounds.map(row).join('')}${row(g.draft, R)}</tbody>
<tfoot><tr><th scope="row">Total</th>${t.map((x) => `<td class="${hasLead && x === best ? 'lead' : ''}">${fmt(x)}</td>`).join('')}</tr></tfoot></table></div></div>
<button class="quiet finish" data-a="finish">Finalizar juego</button>
<div class="turn"><strong>${past ? `Corregir: ${esc(g.players[sel.p])}, ronda ${sel.r + 1}` : `Puntos de ${esc(g.players[sel.p])}`}</strong><div><button class="pill" data-a="sign" aria-label="Cambiar entre positivo y negativo">+/−</button><button class="pill" data-a="micscore">${SVG.mic}Dictar</button></div></div>
<div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-a="key" data-n="${n}">${n}</button>`).join('')}<button class="w" data-a="erase">Borrar</button><button data-a="key" data-n="0">0</button><button class="w gold" data-a="next">${nextLabel}</button></div></div>`;
  },
  end() {
    const g = db.history.find((h) => h.id === result); if (!g) { view = 'home'; return VIEWS.home(); }
    const st = standing(g), w = st.filter((p) => p.pos === 1);
    const names = w.length === 1 ? w[0].name : w.slice(0, -1).map((p) => p.name).join(', ') + ' y ' + w[w.length - 1].name;
    return `<div class="screen"><section class="win"><div>${glyph('copa')}<p>${w.length === 1 ? 'Gana la partida' : 'Empate en cabeza'}</p><h1>${esc(names)}</h1><p>${plural(w[0].total, 'punto', 'puntos').replace('-', '−')} en ${plural(g.rounds.length, 'ronda', 'rondas')}</p></div></section>
<ol class="rows">${st.map((p) => `<li class="${p.pos === 1 ? 'first' : ''}"><b>${p.pos}</b><div class="who"><b>${esc(p.name)}</b></div><div class="val">${fmt(p.total)}</div></li>`).join('')}</ol>
<div class="push stack"><button class="big gold" data-a="rematch">Jugar la revancha</button><button class="quiet" data-a="onemore">${w.length > 1 ? 'Desempatar con una ronda más' : 'Jugar una ronda más'}</button><button class="quiet" data-a="fix">Corregir puntos</button><button class="quiet" data-a="rankthis">Ver ranking de ${esc(gameOf(g.game).n)}</button><button class="quiet" data-a="home">Elegir otro juego</button></div></div>`;
  },
  ranking() {
    const ids = [...new Set(db.history.map((h) => h.game))];
    const games = allGames().filter((g) => ids.includes(g.id)).concat(ids.filter((id) => !allGames().some((g) => g.id === id)).map(gameOf));
    if (!ids.includes(rankGame)) rankGame = games[0] && games[0].id;
    const head = `<div class="top"><button class="icon" data-a="home" aria-label="Volver a los juegos">${SVG.back}</button><h1>Ranking</h1></div>`;
    const copy = `<section class="stack push"><h2>Copia de seguridad</h2><button class="quiet" data-a="export">Guardar una copia</button><button class="quiet" data-a="import">Recuperar una copia</button></section>`;
    if (!games.length) return `<div class="screen">${head}<section class="empty"><p>Aquí saldrán las victorias y los puntos de cada juego cuando terminéis la primera partida.</p><button class="big gold" data-a="home">Elegir juego</button></section>${copy}</div>`;
    const data = ranking(rankGame);
    let body;
    if (rankBy === 'wins') {
      const l = placed(data, (a, b) => b.wins - a.wins || b.wins / b.played - a.wins / a.played);
      body = `<ol class="rows">${l.map((p) => `<li class="${p.pos === 1 && p.wins ? 'first' : ''}"><b>${p.pos}</b><div class="who"><b>${esc(p.name)}</b><span>Gana el ${Math.round(100 * p.wins / p.played)} % de ${plural(p.played, 'partida', 'partidas')}</span></div><div class="val">${p.wins}<small>${p.wins === 1 ? 'victoria' : 'victorias'}</small></div></li>`).join('')}</ol>`;
    } else {
      body = ['low', 'high'].map((m) => {
        const has = data.filter((p) => p[m].r); if (!has.length) return '';
        has.forEach((p) => { p.avg = p[m].s / p[m].r; });
        const l = placed(has, (a, b) => (m === 'low' ? a.avg - b.avg : b.avg - a.avg));
        return `<h2>${m === 'low' ? 'Partidas a menos puntos' : 'Partidas a más puntos'}</h2><ol class="rows">${l.map((p) => `<li class="${p.pos === 1 ? 'first' : ''}"><b>${p.pos}</b><div class="who"><b>${esc(p.name)}</b><span>${fmt(p[m].s)} puntos en ${plural(p[m].r, 'ronda', 'rondas')}</span></div><div class="val">${fmt(Math.round(p.avg * 10) / 10)}<small>por ronda</small></div></li>`).join('')}</ol>`;
      }).join('');
    }
    const hist = db.history.filter((h) => h.game === rankGame).slice().sort((a, b) => b.date - a.date);
    return `<div class="screen">${head}<div class="tabs">${games.map((g) => `<button data-a="rtab" data-id="${esc(g.id)}" aria-pressed="${g.id === rankGame}">${esc(g.n)}</button>`).join('')}</div>
<section class="panel" style="padding:8px"><div class="seg"><button data-a="rby" data-val="wins" aria-pressed="${rankBy === 'wins'}">Por victorias</button><button data-a="rby" data-val="pts" aria-pressed="${rankBy === 'pts'}">Por puntos</button></div></section>
<div class="stack">${body}</div>
<section class="stack"><h2>Partidas jugadas</h2><ul class="rows hist">${hist.map((h) => { const st = standing(h); return `<li><div class="who"><b>${esc(st.filter((p) => p.pos === 1).map((p) => p.name).join(' y '))}</b><span>${new Date(h.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}. ${st.map((p) => `${esc(p.name)} ${fmt(p.total)}`).join(', ')}</span></div><button class="del" data-a="delmatch" data-id="${esc(h.id)}" aria-label="Borrar esta partida">${SVG.x}</button></li>`; }).join('')}</ul></section>${copy}</div>`;
  }
};

/* ---------- Partida ---------- */
function openSetup(id) {
  const g = gameOf(id), p = db.prefs[id] || {};
  setup = { game: id, low: p.low ?? g.low, limited: p.limited ?? false, max: p.max ?? 5, capped: p.capped ?? !!g.limit, limit: p.limit ?? g.limit ?? 500, count: Math.min(MAXP, Math.max(2, db.lastNames.length || 4)), names: [] };
  go('setup');
}
function newMatch(o) {
  db.active = { id: uid(), game: o.game, low: o.low, max: o.max, limit: o.limit, players: o.players, rounds: [], draft: o.players.map(() => null), date: Date.now() };
  sel = { r: 0, p: 0 }; fresh = true; save(); go('play');
}
const toDraft = () => { const g = db.active, i = g.draft.findIndex((x) => x === null); sel = { r: g.rounds.length, p: i < 0 ? 0 : i }; fresh = true; };
const getV = () => { const g = db.active; return sel.r < g.rounds.length ? g.rounds[sel.r][sel.p] : g.draft[sel.p]; };
function setV(v) { const g = db.active; if (sel.r < g.rounds.length) g.rounds[sel.r][sel.p] = v === null ? 0 : v; else g.draft[sel.p] = v; save(); }
function saveRound() {
  const g = db.active;
  g.rounds.push(g.draft); g.draft = g.players.map(() => null); toDraft(); save();
  if ((g.max && g.rounds.length >= g.max) || (g.limit && totals(g).some((t) => t >= g.limit))) finish(); else render();
}
function finish() {
  const g = db.active; delete g.draft; g.date = Date.now();
  db.history.push(g); db.active = null; result = g.id; save(); go('end');
  const w = standing(g).filter((p) => p.pos === 1);
  Party.show(w.map((p) => p.name), `${plural(w[0].total, 'punto', 'puntos').replace('-', '−')} en ${gameOf(g.game).n}`, db.mute, (m) => { db.mute = m; save(); });
}
function reopen(extra) {
  const k = db.history.findIndex((h) => h.id === result); if (k < 0) return;
  const g = db.history.splice(k, 1)[0];
  if (extra) { if (g.max) g.max = g.rounds.length + 1; if (g.limit && totals(g).some((t) => t >= g.limit)) g.limit = null; g.draft = g.players.map(() => null); db.active = g; toDraft(); }
  else { g.draft = g.rounds.pop(); db.active = g; sel = { r: g.rounds.length, p: 0 }; fresh = true; }
  save(); go('play');
}
async function guardActive() {
  if (!db.active) return true;
  const r = await ask(`Hay una partida de ${gameOf(db.active.game).n} a medias`, db.active.rounds.length ? 'Puedes terminarla ahora y contará para el ranking.' : 'Todavía no tiene ninguna ronda guardada.', [['go', 'Seguir con ella', 'gold'], ...(db.active.rounds.length ? [['end', 'Terminarla y empezar otra']] : []), ['drop', 'Descartarla y empezar otra', 'danger']]);
  if (r === 'go') { toDraft(); go('play'); return false; }
  if (r === 'end') { const g = db.active; delete g.draft; g.date = Date.now(); db.history.push(g); db.active = null; save(); return true; }
  if (r === 'drop') { db.active = null; save(); return true; }
  return false;
}
const fixSetupNames = () => { const s = setup; while (s.names.length < s.count) s.names.push(db.lastNames.length === s.count && !s.touched ? db.lastNames[s.names.length] : ''); s.names.length = s.count; };

const ACT = {
  home() { go('home'); },
  ranking() { rankGame = null; go('ranking'); },
  resume() { toDraft(); go('play'); },
  async pick(b) { if (await guardActive()) openSetup(b.dataset.id); },
  async newgame() {
    const name = await dialog(`<form><h2>Otro juego</h2><label for="gn">Nombre del juego</label><input type="text" id="gn" maxlength="18" autocomplete="off"><p id="gerr" role="alert" hidden></p><div class="stack"><button class="big gold">Crear juego</button><button type="button" class="quiet" data-v="">Cancelar</button></div></form>`, () => {
      $('#dlg form').onsubmit = (e) => {
        e.preventDefault(); const v = cap($('#gn').value), er = $('#gerr');
        const m = !v ? 'Escribe un nombre para el juego.' : allGames().some((g) => norm(g.n) === norm(v)) ? 'Ya tienes un juego con ese nombre.' : '';
        if (m) { er.textContent = m; er.hidden = false; $('#gn').focus(); } else closeDlg(v);
      };
      $('#gn').focus();
    });
    if (!name) return;
    const g = { id: 'c' + uid(), n: name, c: COLORS[(db.custom.length + 2) % 10], low: false, custom: true };
    db.custom.push(g); save();
    if (await guardActive()) openSetup(g.id); else if (view === 'home') render();
  },
  async delgame() {
    const g = gameOf(setup.game), n = db.history.filter((h) => h.game === g.id).length;
    if (await ask(`¿Quitar ${g.n}?`, n ? `Se borrarán también sus ${plural(n, 'partida', 'partidas')} del ranking. No se puede deshacer.` : 'No tiene partidas guardadas.', [['y', 'Quitar juego', 'danger'], ['', 'Cancelar']]) !== 'y') return;
    db.custom = db.custom.filter((x) => x.id !== g.id); db.history = db.history.filter((h) => h.game !== g.id); delete db.prefs[g.id]; save(); go('home');
  },
  step(b) { const k = b.dataset.k; setup[k] = Math.min(k === 'count' ? MAXP : MAXR, Math.max(k === 'count' ? 2 : 1, setup[k] + Number(b.dataset.d))); render(); },
  set(b) { setup[b.dataset.k] = b.dataset.val === 'true'; render(); },
  tonames() {
    if (setup.capped && !(setup.limit > 0)) { toast('Pon un tope mayor que cero'); $('#limit').focus(); return; }
    fixSetupNames(); go('names');
  },
  tosetup() { go('setup'); },
  known(b) {
    const i = setup.names.findIndex((n) => !n.trim());
    if (i < 0) return toast('Ya están todos los nombres');
    setup.names[i] = b.dataset.n; setup.touched = true; render();
  },
  async mic(b) { const i = +b.dataset.i, t = await listen(`Nombre del jugador ${i + 1}`, 'Por ejemplo: Marta'); if (t) { setup.names[i] = cap(t.replace(/[.,;]/g, '')); setup.touched = true; render(); } },
  async micall() {
    const t = await listen(`Di los ${setup.count} nombres`, 'Por ejemplo: Ana, Luis y Marta'); if (!t) return;
    const l = parseNames(t, setup.count); l.forEach((n, i) => { setup.names[i] = n; }); setup.touched = true; render();
    toast(l.length === setup.count ? 'Nombres apuntados' : `He entendido ${plural(l.length, 'nombre', 'nombres')}. Revísalos.`);
  },
  start() {
    const s = setup, names = s.names.map((n, i) => cap(n) || `Jugador ${i + 1}`), seen = new Set();
    for (let i = 0; i < names.length; i++) {
      if (seen.has(norm(names[i]))) { toast(`${names[i]} está repetido`); const el = $(`[data-name="${i}"]`); el.focus(); el.select(); return; }
      seen.add(norm(names[i]));
    }
    // Un nombre ya conocido conserva su forma original para no duplicarse en el ranking.
    const players = names.map((n) => db.names.find((k) => norm(k) === norm(n)) || n);
    const real = players.filter((n) => !/^Jugador \d+$/.test(n));
    db.names = [...new Set([...real, ...db.names])].slice(0, 60); db.lastNames = players.map((n) => (/^Jugador \d+$/.test(n) ? '' : n));
    db.prefs[s.game] = { low: s.low, limited: s.limited, max: s.max, capped: s.capped, limit: s.limit };
    newMatch({ game: s.game, low: s.low, max: s.limited ? s.max : null, limit: s.capped ? s.limit : null, players });
  },
  cell(b) { sel = { r: +b.dataset.r, p: +b.dataset.p }; fresh = true; render(); },
  key(b) {
    const v = getV(), n = Number(b.dataset.n);
    if (fresh || v === null) setV(n);
    else { const s = v < 0 || Object.is(v, -0) ? -1 : 1, a = Math.abs(v) * 10 + n; if (a > 99999) return; setV(s * a); }
    fresh = false; render();
  },
  erase() { const v = getV(); if (v === null) return; const a = Math.trunc(Math.abs(v) / 10); setV(fresh || !a ? null : Math.sign(v) * a); fresh = false; render(); },
  sign() { const v = getV(); if (!v) return toast('Escribe primero los puntos'); setV(-v); fresh = false; render(); },
  next() {
    const g = db.active;
    if (sel.r < g.rounds.length) { toDraft(); return render(); }
    if (g.draft[sel.p] === null) g.draft[sel.p] = 0;
    const n = g.players.length; let j = -1;
    for (let k = 1; k < n; k++) if (g.draft[(sel.p + k) % n] === null) { j = (sel.p + k) % n; break; }
    if (j < 0) return saveRound();
    sel.p = j; fresh = true; save(); render();
  },
  async micscore() {
    const g = db.active, past = sel.r < g.rounds.length;
    const t = await listen(past ? `Puntos de ${g.players[sel.p]}` : 'Di los puntos', past ? 'Por ejemplo: doce' : `Por ejemplo: ${g.players[0]} 12, ${g.players[1]} 5`); if (!t) return;
    const r = parseScores(t, g.players, sel.p), keys = Object.keys(r).map(Number);
    if (!keys.length) return toast('No he entendido ningún número');
    const arr = past ? g.rounds[sel.r] : g.draft;
    keys.forEach((i) => { arr[i] = Math.max(-99999, Math.min(99999, r[i])); }); save();
    if (!past) { const i = g.draft.findIndex((x) => x === null); sel.p = i < 0 ? keys[keys.length - 1] : i; }
    fresh = true; render(); toast(`Apuntado: ${keys.map((i) => `${g.players[i]} ${fmt(arr[i])}`).join(', ')}`);
  },
  async finish() {
    const g = db.active, R = g.rounds.length, n = g.draft.filter((x) => x !== null).length, full = n === g.players.length;
    if (!R && !n) return toast('Apunta antes al menos una ronda');
    const r = n && !full
      ? await ask('¿Finalizar el juego?', `La ronda ${R + 1} está a medias.`, [['zero', 'Contarla, con 0 a quien falte', 'gold'], ...(R ? [['skip', 'Finalizar sin esa ronda']] : []), ['', 'Seguir jugando']])
      : await ask('¿Finalizar el juego?', full ? `Se guarda también la ronda ${R + 1}, y el resultado cuenta para el ranking.` : 'El resultado cuenta para el ranking.', [['y', 'Finalizar juego', 'gold'], ['', 'Seguir jugando']]);
    if (!r) return;
    if (full || r === 'zero') g.rounds.push(g.draft.map((x) => x || 0));
    finish();
  },
  async menu() {
    const g = db.active, R = g.rounds.length;
    const r = await ask('Partida', '', [...(R ? [['undo', `Borrar la ronda ${R}`]] : []), ['drop', 'Descartar partida', 'danger'], ['', 'Seguir jugando']]);
    if (r === 'undo') { g.rounds.pop(); toDraft(); save(); render(); toast(`Ronda ${R} borrada`); }
    else if (r === 'drop' && (!R || await ask('¿Descartar la partida?', 'Se pierden todos sus puntos y no cuenta para el ranking.', [['y', 'Descartar partida', 'danger'], ['', 'Cancelar']]) === 'y')) { db.active = null; save(); go('home'); }
  },
  async rematch() { const g = db.history.find((h) => h.id === result); if (await guardActive()) newMatch({ game: g.game, low: g.low, max: db.prefs[g.game]?.limited ? db.prefs[g.game].max : null, limit: db.prefs[g.game]?.capped ? db.prefs[g.game].limit : null, players: g.players.slice() }); },
  onemore() { reopen(true); },
  fix() { reopen(false); },
  rankthis() { rankGame = db.history.find((h) => h.id === result).game; go('ranking'); },
  rtab(b) { rankGame = b.dataset.id; render(); },
  rby(b) { rankBy = b.dataset.val; render(); },
  async delmatch(b) {
    if (await ask('¿Borrar esta partida?', 'Dejará de contar para el ranking. No se puede deshacer.', [['y', 'Borrar partida', 'danger'], ['', 'Cancelar']]) !== 'y') return;
    db.history = db.history.filter((h) => h.id !== b.dataset.id); save(); render();
  },
  async export() {
    const f = new File([JSON.stringify(db)], `tapete-copia-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') toast('No se ha podido guardar la copia'); } return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  },
  import() {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json';
    i.onchange = async () => {
      try {
        const d = JSON.parse(await i.files[0].text());
        const okG = (g) => g && typeof g.id === 'string' && typeof g.n === 'string' && /^#[0-9a-f]{6}$/i.test(g.c);
        const okH = (h) => h && typeof h.id === 'string' && typeof h.game === 'string' && Array.isArray(h.players) && Array.isArray(h.rounds) && h.rounds.length && h.rounds.every((r) => Array.isArray(r) && r.length === h.players.length && r.every(Number.isFinite)) && Number.isFinite(h.date);
        if (!Array.isArray(d.history)) throw 0;
        const have = new Set(db.history.map((h) => h.id)), add = d.history.filter((h) => okH(h) && !have.has(h.id));
        db.history.push(...add);
        (d.custom || []).filter(okG).forEach((g) => { if (!allGames().some((x) => x.id === g.id)) db.custom.push(g); });
        db.names = [...new Set([...db.names, ...(d.names || []).filter((n) => typeof n === 'string')])].slice(0, 60);
        save(); render(); toast(add.length ? `${plural(add.length, 'partida recuperada', 'partidas recuperadas')}` : 'Esa copia no trae partidas nuevas');
      } catch (e) { toast('Ese archivo no es una copia de Tapete'); }
    };
    i.click();
  }
};
app.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b); });
app.addEventListener('input', (e) => {
  const t = e.target;
  if (t.dataset.name) { setup.names[+t.dataset.name] = t.value; setup.touched = true; }
  if (t.id === 'limit') { t.value = t.value.replace(/\D/g, ''); setup.limit = Number(t.value); }
});
app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || !e.target.dataset.name) return;
  const n = $(`[data-name="${+e.target.dataset.name + 1}"]`); if (n) n.focus(); else e.target.blur();
});
// Teclado físico, por si se usa en un iPad u ordenador
document.addEventListener('keydown', (e) => {
  if (view !== 'play' || dlg.open || $('#party').open || e.metaKey || e.ctrlKey) return;
  if (/^\d$/.test(e.key)) ACT.key({ dataset: { n: e.key } });
  else if (e.key === 'Backspace') ACT.erase();
  else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('button'))) ACT.next();
});

render();
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
