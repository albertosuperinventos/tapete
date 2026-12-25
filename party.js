'use strict';
// Celebración del ganador: animación y fanfarria original, sintetizada en el propio móvil.
const Party = (() => {
  const COL = ['#C4202F', '#1D4FB8', '#7A2A9C', '#A84B00', '#0B7048'];
  const CUP = 'M16 6h32v6h12v8c0 9-6 14-14 15c-2 5-5 8-9 9v8h11v8h-32v-8h11v-8c-4-1-7-4-9-9c-8-1-14-6-14-15v-8h12ZM10 18v2c0 4 2 7 6 8v-10ZM54 18v2c0 4-2 7-6 8v-10Z';
  const box = document.getElementById('party');
  let ac = null, out = null, raf = 0, timer = 0;

  /* ----- Música ----- */
  const hz = (m) => 440 * 2 ** ((m - 69) / 12);
  const BEAT = 0.46;
  // [tiempo, duración, nota MIDI]
  const TUNE = [[0, .3, 67], [.33, .3, 67], [.67, .3, 67], [1, 1.4, 72], [2.5, .45, 76], [3, .9, 74], [4, .45, 71], [4.5, .45, 74], [5, 1.8, 76],
    [7, .3, 69], [7.33, .3, 69], [7.67, .3, 69], [8, 1.4, 77], [9.5, .45, 76], [10, .9, 74], [11, .45, 76], [11.5, .45, 77], [12, 1.8, 79],
    [14, .3, 79], [14.33, .3, 79], [14.67, .3, 79], [15, .9, 81], [16, .9, 77], [17, .9, 79], [18, .9, 83], [19, 4, 84]];
  const CHORDS = [[1, 2, [48, 55, 64]], [3, 2, [43, 55, 62]], [5, 2.8, [45, 57, 60]], [8, 2, [41, 57, 60]], [10, 2, [43, 55, 59]], [12, 2.8, [48, 55, 64]], [15, 2, [41, 57, 65]], [17, 2, [43, 59, 65]], [19, 4, [36, 48, 55, 64, 67]]];
  const DRUM = [1, 3, 5, 8, 10, 12, 15, 16, 17, 17.5, 18, 18.25, 18.5, 18.75, 19];
  const LENGTH = 24 * BEAT + 2;

  function brass(c, to, t, d, note, vol, bright) {
    const f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'lowpass'; f.Q.value = .8;
    f.frequency.setValueAtTime(350, t); f.frequency.linearRampToValueAtTime(bright, t + .07); f.frequency.linearRampToValueAtTime(bright * .6, t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .035); g.gain.setValueAtTime(vol * .85, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d + .12);
    f.connect(g).connect(to);
    for (const cents of [-7, 0, 6]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(note); o.detune.value = cents; o.connect(f); o.start(t); o.stop(t + d + .15); }
  }
  function drum(c, to, t, vol) {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(62, t + .16);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + .7);
    o.connect(g).connect(to); o.start(t); o.stop(t + .75);
  }
  function cymbal(c, to, t) {
    const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / c.sampleRate * 2.4);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'highpass'; f.frequency.value = 5200; g.gain.value = .13; s.connect(f).connect(g).connect(to); s.start(t);
  }
  function fanfare(c, dest, t0) {
    const mix = c.createGain(), comp = c.createDynamicsCompressor(), rev = c.createConvolver(), wet = c.createGain();
    const n = Math.floor(c.sampleRate * 1.8), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    rev.buffer = ir; wet.gain.value = .3; mix.gain.value = .75;
    mix.connect(comp); mix.connect(rev); rev.connect(wet).connect(comp); comp.connect(dest);
    const at = (b) => t0 + b * BEAT;
    for (const [b, d, m] of TUNE) { brass(c, mix, at(b), d * BEAT, m, .13, 3400); brass(c, mix, at(b), d * BEAT, m - 12, .07, 1800); }
    for (const [b, d, ms] of CHORDS) for (const m of ms) brass(c, mix, at(b), d * BEAT, m, .05, 1100);
    for (const b of DRUM) drum(c, mix, at(b), b % 1 ? .3 : .5);
    cymbal(c, mix, at(1)); cymbal(c, mix, at(12)); cymbal(c, mix, at(19));
    return mix;
  }
  // El iPhone solo deja sonar si el audio se ha activado con un toque.
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (!ac) ac = new AC(); if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { ac = null; }
  }
  const session = (t) => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) { /* no disponible */ } };
  function play() {
    stop(); session('playback'); unlock(); if (!ac) return;
    out = ac.createGain(); out.connect(ac.destination); fanfare(ac, out, ac.currentTime + .15);
    timer = setTimeout(stop, LENGTH * 1000 + 1500);
  }
  function stop() {
    clearTimeout(timer);
    if (out) { const o = out; out = null; o.gain.setTargetAtTime(0, ac.currentTime, .05); setTimeout(() => { o.disconnect(); if (!out) session('auto'); }, 400); }
  }

  /* ----- Lluvia de cartas ----- */
  function rain(cv) {
    const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1), x = cv.getContext('2d');
    cv.width = w * r; cv.height = h * r;
    const C = ['#FFD34E', '#FFFFFF', '#E8414F', '#4C86F0', '#B65BDB', '#FF9A3D'];
    const bits = Array.from({ length: 80 }, (_, i) => ({ x: Math.random() * w, y: -20 - Math.random() * h * 1.2, v: 120 + Math.random() * 170, s: 8 + Math.random() * 9, a: Math.random() * 6, q: 1 + Math.random() * 3, p: Math.random() * 6, c: C[i % C.length] }));
    const t0 = performance.now(); let last = t0;
    const step = (now) => {
      const dt = Math.min(.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
      x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); let alive = false;
      for (const b of bits) {
        b.y += b.v * dt; if (b.y > h + 20) { if (t > 9) continue; b.y = -20; b.x = Math.random() * w; } alive = true;
        x.save(); x.translate(b.x + Math.sin(t * 1.5 + b.p) * 22, b.y); x.rotate(b.a + t * b.q * .6); x.scale(Math.cos(t * b.q + b.p), 1);
        x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s * .7, b.s, b.s * 1.4); x.restore();
      }
      if (alive && box.open) raf = requestAnimationFrame(step); else x.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(step);
  }

  function close() { cancelAnimationFrame(raf); stop(); if (box.open) box.close(); box.textContent = ''; }
  function show(names, points, muted, onMute) {
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
    const many = names.length > 3;
    const words = many ? ['¡Empate!'] : names.flatMap((n, k) => n.split(' ').map((w) => w).concat(k < names.length - 1 ? ['y'] : []));
    const longest = Math.max(...words.map((w) => [...w].length));
    const fs = Math.floor(Math.max(12, Math.min(58, (Math.min(innerWidth, 560) - 32) / (longest * 1.22), (innerHeight - 440) / (words.length * 1.7))));
    box.textContent = ''; box.append(el('div', 'rays'));
    const cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');
    const st = el('div', 'stage');
    st.innerHTML = `<svg class="cup" viewBox="0 0 64 64" aria-hidden="true"><path d="${CUP}"/></svg>`;
    st.append(el('p', '', names.length > 1 ? 'Empate en cabeza' : '¡Tenemos ganador!'));
    const h = el('h1'); h.style.setProperty('--fs', fs + 'px'); h.setAttribute('aria-label', names.join(' y '));
    let k = 0;
    for (const w of words) {
      const row = el('span', 'word'); row.setAttribute('aria-hidden', 'true');
      for (const ch of w) { const i = el('i', '', ch); i.style.setProperty('--c', COL[k % COL.length]); i.style.setProperty('--d', (.8 + k * .11).toFixed(2) + 's'); row.append(i); k++; }
      h.append(row);
    }
    st.append(h); if (many) st.append(el('p', '', names.join(', ')));
    const pts = el('p', 'pts', points); pts.style.setProperty('--end', (1.2 + k * .11).toFixed(2) + 's'); st.append(pts);
    const acts = el('div', 'acts'), ok = el('button', 'big gold', 'Ver clasificación'), mu = el('button', 'quiet');
    const label = () => { mu.textContent = muted ? 'Activar la música' : 'Quitar la música'; };
    ok.id = 'party-close'; ok.onclick = close; label();
    mu.onclick = () => { muted = !muted; label(); onMute(muted); if (muted) stop(); else play(); };
    acts.append(ok, mu); box.append(cv, st, acts); box.showModal();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) rain(cv);
    if (!muted) play();
  }
  box.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  document.addEventListener('click', unlock, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return { show, close, fanfare, LENGTH };
})();
