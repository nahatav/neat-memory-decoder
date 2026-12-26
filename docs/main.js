const $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg', BLUE = '#1a73e8', DARK = '#3c4043', GREY = '#9aa0a6';
function el(p, tag, a = {}, text) { const e = document.createElementNS(NS, tag); for (const k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; p.append(e); return e; }
const tip = $('#tip');
function hover(node, html) {
  node.addEventListener('pointermove', e => { tip.innerHTML = html; tip.style.opacity = 1; tip.style.left = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8) + 'px'; tip.style.top = e.clientY + 14 + 'px'; });
  node.addEventListener('pointerleave', () => tip.style.opacity = 0);
}
const path = (a, x, y) => a.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');

function hero(R) {
  const s = $('#hero');
  [0, 1].forEach(j => {
    const m = Math.max(...R.v.concat(R.p).map(r => Math.abs(r[j]))), x = i => i / (R.v.length - 1) * 340, y = v => 62 + 125 * j - v / m * 54;
    for (const [d, c, w] of [[R.v, DARK, 1.6], [R.p, BLUE, 2.4]]) el(s, 'path', { d: path(d.map(r => r[j]), x, y), fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linejoin': 'round' });
  });
}

function replay(R) {
  const cv = $('#cv'), g = cv.getContext('2d'), n = R.v.length, sec = R.bins * .004; let t = sec, on = false, last = 0, W;
  $('#rs').textContent = R.session; $('#rr').textContent = 'R² ' + R.r2.toFixed(2);
  const L = 62, top = 8, RH = 192, VH = 116, H = top + RH + 2 * (VH + 34) + 34, max = [0, 1].map(j => Math.max(...R.v.concat(R.p).map(r => Math.abs(r[j]))) * 1.05);
  const X = s => L + s / sec * (W - L - 8), y0 = j => top + RH + 34 + j * (VH + 34);
  function draw() {
    const k = devicePixelRatio || 1; W = cv.clientWidth; if (cv.width !== Math.round(W * k)) { cv.width = Math.round(W * k); cv.height = H * k; cv.style.height = H + 'px'; }
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, H); g.font = '13px "Google Sans Flex", Arial, sans-serif'; g.textBaseline = 'middle';
    const b = t / .004; for (const [s, c] of R.spikes) { g.fillStyle = s <= b ? 'rgba(60,64,67,.72)' : 'rgba(60,64,67,.13)'; g.fillRect(X(s * .004), top + c * 2, 1.4, 1.5); }
    g.fillStyle = '#5f6368'; g.save(); g.translate(14, top + RH / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('96 electrodes', 0, 0); g.restore();
    [0, 1].forEach(j => {
      const c = y0(j) + VH / 2, y = v => c - v / max[j] * VH / 2, tick = max[j] > 200 ? 200 : max[j] > 100 ? 100 : 50; g.textAlign = 'right';
      for (const v of [-tick, 0, tick]) { g.strokeStyle = v ? '#eef0f2' : '#dadce0'; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y(v)); g.lineTo(W - 8, y(v)); g.stroke(); g.fillStyle = '#5f6368'; g.fillText(v < 0 ? '−' + -v : v, L - 8, y(v)); }
      g.textAlign = 'left'; g.fillText(['Velocity along x, mm/s', 'Velocity along y, mm/s'][j], L, y0(j) - 12);
      for (const past of [false, true]) { g.save(); g.beginPath(); past ? g.rect(0, 0, X(t), H) : g.rect(X(t), 0, W, H); g.clip(); g.globalAlpha = past ? 1 : .16; g.lineJoin = 'round';
        for (const [d, col] of [[R.v, DARK], [R.p, BLUE]]) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); d.forEach((r, i) => g.lineTo(X(i * R.step * .004), y(r[j]))); g.stroke(); } g.restore(); }
    });
    g.fillStyle = '#5f6368'; g.textAlign = 'center'; for (let s = 0; s <= sec; s += 2) g.fillText(s + ' s', Math.min(X(s), W - 16), H - 12);
    g.strokeStyle = '#5f6368'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(t), top); g.lineTo(X(t), H - 26); g.stroke();
    const i = Math.min(n - 1, Math.round(t / (R.step * .004))), f = r => r.map(v => Math.round(v)).join(', ').replaceAll('-', '−');
    $('#read').textContent = `${t.toFixed(1)} s · recorded ${f(R.v[i])} · decoded ${f(R.p[i])} mm/s`; cv.setAttribute('aria-valuenow', t.toFixed(1));
  }
  const set = v => { t = Math.max(0, Math.min(sec, v)); draw(); }, stop = () => { on = false; $('#play').textContent = 'Play'; };
  function run(now) { if (!on) return; set(t + (now - last) / 1000); last = now; t >= sec ? stop() : requestAnimationFrame(run); }
  $('#play').onclick = () => { if (on) return stop(); if (t >= sec) t = 0; on = true; $('#play').textContent = 'Pause'; last = performance.now(); requestAnimationFrame(run); };
  const at = e => { stop(); set((e.clientX - cv.getBoundingClientRect().left - L) / (W - L - 8) * sec); };
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); at(e); }; cv.onpointermove = e => { if (e.buttons) at(e); };
  cv.onkeydown = e => { const d = { ArrowRight: .1, ArrowLeft: -.1 }[e.key]; if (d) { stop(); set(t + d); e.preventDefault(); } };
  addEventListener('resize', draw); document.fonts?.ready.then(draw); draw();
}

function diagram() {
  const s = $('#diagram'), box = (x, y, w, h, own, a, b) => { el(s, 'rect', { x, y, width: w, height: h, rx: 14, fill: own ? '#d3e3fd' : '#f1f3f4' }); el(s, 'text', { x: x + w / 2, y: y + h / 2 - (b ? 5 : -5), 'text-anchor': 'middle', class: 'strong' }, a); if (b) el(s, 'text', { x: x + w / 2, y: y + h / 2 + 15, 'text-anchor': 'middle', class: 'small' }, b); };
  const link = d => el(s, 'path', { d, fill: 'none', stroke: '#bdc1c6', 'stroke-width': 1.6 }), rows = [[10, 0, 'Two spiking networks', '80 neurons each'], [92, 0, 'Filter bank', 'smooths the last second'], [174, 1, 'Large memory network', '112 units per layer, about every 24 ms'], [256, 1, 'Small memory network', '96 units per layer, about every 32 ms']];
  for (const [y, own, a, b] of rows) { const m = y + 32; link(`M130 165C190 165 190 ${m} 250 ${m}`); link(`M540 ${m}C590 ${m} 590 165 640 165`); box(250, y, 290, 64, own, a, b); }
  box(4, 133, 126, 64, 0, 'Spikes', '96 electrodes'); box(640, 133, 196, 64, 0, 'Read-out', 'finger velocity, every 4 ms');
}

function dots(id, rows, lo, hi, ticks, dec) {                    // rows: {name, v, own, hollow, tip}
  const s = $(id), draw = () => {
    s.replaceChildren(); const W = s.clientWidth || 840, small = W < 560, L = small ? 150 : 250, RH = 34, H = rows.length * RH + 40, x = v => L + (v - lo) / (hi - lo) * (W - L - 56);
    s.setAttribute('viewBox', `0 0 ${W} ${H}`); s.style.height = H + 'px';
    for (const t of ticks) { el(s, 'line', { x1: x(t), x2: x(t), y1: 4, y2: H - 32, stroke: '#e8eaed' }); el(s, 'text', { x: x(t), y: H - 12, 'text-anchor': 'middle', class: 'small' }, t.toFixed(2)); }
    rows.forEach((r, i) => { const y = i * RH + 20, c = r.own ? BLUE : GREY;
      el(s, 'text', { x: L - 16, y: y + 5, 'text-anchor': 'end', class: r.own ? 'strong' : '' }, small && r.short || r.name); el(s, 'line', { x1: x(lo), x2: x(r.v), y1: y, y2: y, stroke: r.own ? '#a8c7fa' : '#e8eaed', 'stroke-width': 2 });
      el(s, 'circle', { cx: x(r.v), cy: y, r: 6.5, fill: r.hollow ? '#fff' : c, stroke: c, 'stroke-width': 2.5 }); el(s, 'text', { x: x(r.v) + 14, y: y + 5, class: r.own ? 'strong' : '' }, r.v.toFixed(dec));
      hover(el(s, 'rect', { x: 0, y: y - RH / 2, width: W, height: RH, fill: 'transparent' }), r.tip); });
  }; addEventListener('resize', draw); draw();
}

fetch('data.json?v=2').then(r => r.json()).then(D => {
  const P = D.parts, f = v => v.toFixed(4); document.querySelectorAll('[data-v]').forEach(e => e.textContent = f(P[e.dataset.v]));
  hero(D.replay); replay(D.replay); diagram();
  const drop = v => `<b>${f(v)}</b><br>${(P.all - v).toFixed(4)} below all parts`;
  dots('#abl', [{ name: 'All parts', v: P.all, own: 1, tip: `<b>${f(P.all)}</b>` }, ...[['Without the filter bank', 'no_bank', 'No filter bank'], ['Without the large memory network', 'no_large', 'No large memory'], ['Without the spiking networks', 'no_spiking', 'No spiking'], ['Without the small memory network', 'no_small', 'No small memory'], ['Without both memory networks', 'public', 'No memory'], ['Memory networks alone', 'own', 'Memory alone']].map(([name, k, short]) => ({ name, short, v: P[k], tip: drop(P[k]) })).sort((a, b) => b.v - a.v)], .76, .8, [.76, .77, .78, .79, .8], 3);
  const tb = $('#tab tbody'); for (const s of D.sessions) tb.insertAdjacentHTML('beforeend', `<tr><td>${s.session}</td><td class="n">${f(s.chip)}</td></tr>`); tb.insertAdjacentHTML('beforeend', `<tr class="total"><td>Mean</td><td class="n">${f(P.chip)}</td></tr>`);
  const best = {}; for (const e of D.board) if (e.ok && !e.org && !(e.team in best)) best[e.team] = e; const B = Object.values(best);
  dots('#board', [{ name: 'This design', v: P.chip, own: 1, hollow: 1, tip: `<b>This design: ${f(P.chip)}</b><br>Our own calculation. Power not measured yet.` }, ...B.map(e => ({ name: e.team, short: e.team.split('-')[0], v: e.r2, tip: `<b>${e.team}: ${f(e.r2)}</b><br>${e.uw} µW` }))], .45, .8, [.5, .6, .7, .8], 3);
  for (const e of [{ team: 'This design (own calculation)', r2: P.chip, uw: 'not measured' }, ...B]) $('#btab tbody').insertAdjacentHTML('beforeend', `<tr><td>${e.team}</td><td class="n">${f(e.r2)}</td><td class="n">${e.uw}</td></tr>`);
});
