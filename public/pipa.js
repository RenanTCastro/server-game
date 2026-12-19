// Pipa: cada um empina a sua, faz manobra e corta a linha dos outros. O mesmo arquivo roda no servidor (Node) e no navegador.
// Cada jogador move a propria pipa (andaPipa) e manda onde ela esta; quem comanda confere as linhas que se cruzam e decide quem cortou.
export const CP = { max: 10, tempo: 240, meta: 40, fim: 11, volta: 4, lmin: 13, lmax: 85, corte: 10, pega: 5, alvo: 4, perto: .95, mao: 1.45, some: 30, novo: 7 };
export const ehPipa = codigo => codigo[0] === 'P';              // salas de pipa comecam com P
export const PIPAS = [{ x: -14, z: -45 }, { x: 23, z: -24 }];   // onde fica a banca de pipa e onde a turma se junta
export const VENTO = [.30, -.76];                               // para onde o vento sopra
export const MANO = { l: ['Looping', 1], d: ['Dibicada', 1], c: ['Chicote', 1], r: ['Rasante', 2], p: ['Parafuso', 3] };
const R = Math.random, lim = (v, a, b) => Math.max(a, Math.min(b, v)), vira = a => Math.atan2(Math.sin(a), Math.cos(a)), r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100, ehBot = id => id[0] === '~';

// k: az rumo, el altura em angulo, L linha solta, th para onde o bico aponta (0 = cima), v velocidade, w linha correndo na mao
export const novaPipa = vz => ({ az: vz + (R() - .5) * .3, el: .5, L: 15, th: 0, v: 5, w: 0, m: null, ac: 0, act: 0 });
export const ondePipa = (k, x, y, z) => { const c = Math.cos(k.el) * k.L; return [x + Math.sin(k.az) * c, y + Math.sin(k.el) * k.L, z + Math.cos(k.az) * c]; };
// c.a: -1 esquerda .. 1 direita; c.p: 1 puxa a linha, -1 da linha
export function andaPipa(k, c, dt, vz) {
  let alvo = c.p > 0 ? 4 + 9 * c.p : 4 + 3.2 * c.p, vira_ = 0; const th0 = k.th;
  if (k.m) { const m = k.m; m.u += dt;
    if (m.t === 'l') { vira_ = m.d * 6.9; alvo = 11; if (m.u >= .95) k.m = null; }
    else if (m.t === 'd') { if (m.u < .7) { vira_ = vira(Math.PI - k.th) * 11; alvo = 27; } else { vira_ = vira(-k.th) * 8; alvo = 19; if (m.u > 1.35) k.m = null; } }
    else { vira_ = vira(m.d * 1.5 - k.th) * 12; alvo = 21; if (m.u > .5) k.m = null; } }
  else if (Math.abs(c.a) > .06) vira_ = c.a * 3.5; else vira_ = -vira(k.th) * (c.p > .3 ? .35 : 1.3);
  k.th = vira(k.th + vira_ * dt); k.v += (alvo - k.v) * Math.min(1, dt * 5);
  const cel = Math.max(.3, Math.cos(k.el)), sobe = Math.cos(k.th), fr = sobe > 0 ? lim((1.12 - k.el) / .4, 0, 1) : 1, da = vira(k.az - vz);
  k.az += k.v * Math.sin(k.th) / (k.L * cel) * dt - da * (.08 + .7 * Math.max(0, Math.abs(da) - .9)) * dt;
  k.el += k.v * sobe * fr / k.L * dt + ((c.p < 0 ? .52 : .72) - k.el) * (k.el > 1.05 ? 1.2 : .18) * dt - (c.p < 0 ? .05 : 0) * dt;
  const L0 = k.L; k.L = lim(k.L - (c.p > 0 ? 4.5 : 8) * c.p * dt, CP.lmin, CP.lmax); k.w = Math.abs(k.L - L0) / Math.max(dt, .001) + (k.m?.t === 'c' ? 7 : 0);
  const min = Math.asin(Math.min(.9, 3.2 / k.L)); if (k.el < min) { k.el = min; if (Math.cos(k.th) < 0) k.th = vira(k.th + vira(-k.th) * Math.min(1, dt * 9)); } k.el = Math.min(k.el, 1.3);
  k.ac += vira(k.th - th0); k.act += dt; if (k.act > 2.4 || k.ac * vira_ < 0 && Math.abs(vira_) > 1) { k.act = 0; k.ac = 0; } // quanto ja girou sem parar
  return k;
}
export const tensao = k => lim(k.w / 6 + k.v / 16, 0, 2.4);
// menor distancia entre duas linhas: [distancia, s, t]
function cruza(a, b, c, d) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]], w = [a[0] - c[0], a[1] - c[1], a[2] - c[2]], P = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], A = P(u, u), B = P(u, v), C = P(v, v), D = P(u, w), E = P(v, w), den = A * C - B * B;
  let s = den < 1e-6 ? 0 : lim((B * E - C * D) / den, 0, 1), t = C < 1e-6 ? 0 : lim((B * s + E) / C, 0, 1); s = A < 1e-6 ? 0 : lim((B * t - D) / A, 0, 1);
  return [Math.hypot(w[0] + u[0] * s - v[0] * t, w[1] + u[1] * s - v[1] * t, w[2] + u[2] * s - v[2] * t), s, t];
}
const nova = () => ({ e: 0, v: 1, h: 100, a: 0, d: 0, co: 0, g: 0, n: 0, ch: -1, up: 0, vt: 0 });

// praca: true quando roda dentro do Explorar (sem tempo nem vencedor)
export function criaPipa(S0, desvio = 0, mapa = 0, pre = '', praca = false) {
  const C = PIPAS[mapa], vz = VENTO[mapa], S = S0 || { mm: 1, pp: 1, e: 1, h: '', f: 'livre', r: 0, T: 0, j: {}, o: {}, ca: [], tc: [], w: null, k: [] };
  if (S0) { if (S.T) S.T += desvio; for (const c of S.ca) { c.t += desvio; c.tp += desvio; } for (const i in S.j) if (S.j[i].vt) S.j[i].vt += desvio; }
  let suja = true, agora = 0, ant = 0, evN = S.k.reduce((a, q) => Math.max(a, q[0]), 0), conta = 0, can = S.ca.reduce((a, c) => Math.max(a, c.n), 0), pub = 0;
  const M = new Map(), roupa = new Map(), hp = new Map(), ult = new Map(), pos = new Map(), novo = new Map();      // M: pipa dos bots
  const toca = () => { suja = true; }, diz = (t, i, x = 0, y = 0, z = 0) => { S.k.push([++evN, t, i, x, y, z]); if (S.k.length > 14) S.k.shift(); toca(); };
  const pontos = (i, n) => { const j = S.j[i]; if (!j || S.f === 'fim') return; j.a += n; toca(); if (!praca && j.a >= CP.meta && S.f === 'acao') acaba(i); };
  function acaba(i) { let g = i; if (!g) { let m = 0; for (const q in S.j) if (S.j[q].a > m) { m = S.j[q].a; g = q; } } S.f = 'fim'; S.T = agora + CP.fim * 1000; S.w = [g || '', g ? S.j[g].a : 0]; for (const q in S.j) S.j[q].up = 0; S.tc = []; diz('f', g || ''); }
  function comeca() { S.f = 'acao'; S.r++; S.T = praca ? 0 : agora + CP.tempo * 1000; S.w = null; S.ca = []; if (!praca) for (const i in S.j) Object.assign(S.j[i], { a: 0, d: 0, co: 0, up: 0, vt: 0, h: 100 }); hp.clear(); diz('r', '', S.r); }
  function poeBot() { let i; do i = '~' + pre + conta++; while (S.j[i]); const u = new Set(Object.keys(S.j).map(q => roupa.get(q) ?? S.j[q].ch)), L = [2, 5, 8, 1, 9, 3, 7, 4, 6, 0].filter(c => !u.has(c)), nb = M.size, a = nb * 2.1 + 1; S.j[i] = { ...nova(), ch: L[R() * Math.min(L.length, 5) | 0] ?? 2, vt: agora + 600 + R() * 2500 };
    M.set(i, { x: r2(C.x + Math.sin(a) * (4 + nb * 1.6)), z: r2(C.z + Math.cos(a) * (4 + nb * 1.6)), k: null, t: 3 + R() * 4, al: '', fa: R() * 6, dif: praca ? .2 + R() * .3 : .3 + R() * .4, mn: 2, L: 35 + R() * 25 }); toca(); }
  const tiraBot = i => { delete S.j[i]; delete S.o[i]; M.delete(i); hp.delete(i); novo.delete(i); toca(); };
  function corta(i, por, p) { const j = S.j[i], b = S.j[por]; if (!j?.up) return; j.up = 0; j.d++; j.vt = agora + CP.volta * 1000; j.h = 0; hp.delete(i); const q = p.slice(), al = Math.max(3, q[1]);
    if (b) { b.co++; } diz('x', i, por, r1(q[0]), r1(q[1])); S.ca = [...S.ca, { n: ++can, i, c: roupa.get(i) ?? j.ch, x: r1(q[0]), y: r1(q[1]), z: r1(q[2]), fx: r1(lim(q[0] + Math.sin(vz) * al * .5, C.x - 38, C.x + 38)), fz: r1(lim(q[2] + Math.cos(vz) * al * .5, C.z - 38, C.z + 38)), t: agora, tp: agora + al / 3.4 * 1000 }].slice(-4); if (b) pontos(por, CP.corte); }
  function cerebro(i, m, dt, P) { // o bot passeia, escolhe uma linha e passa a dele por cima
    const j = S.j[i]; if (!j.up) { if (agora >= j.vt && S.f === 'acao') { j.up = 1; j.h = 100; hp.set(i, 100); novo.set(i, agora + 2500); m.k = novaPipa(vz); m.t = 4 + R() * 4; m.al = ''; toca(); } return; }
    const k = m.k ||= novaPipa(vz); m.t -= dt; if (m.t < 0) { const L = [...P.keys()].filter(q => q !== i && S.j[q]?.up); if (m.al || !L.length) { m.al = ''; m.t = 6 + R() * 8 * (1.3 - m.dif); m.L = 30 + R() * 35; } else { const hu = L.filter(q => !ehBot(q)); m.al = R() < .35 && hu.length ? hu[R() * hu.length | 0] : L[R() * L.length | 0]; m.t = 4 + R() * 4; } }
    m.fa += dt; let azd = vz + Math.sin(m.fa * .35 + m.x) * .45, eld = .70 + Math.sin(m.fa * .5 + m.z) * .22, Ld = m.L, forte = .3; const a = m.al && P.get(m.al);
    if (a) { const f = .74, x = a.m[0] + (a.k[0] - a.m[0]) * f - m.x, y = a.m[1] + (a.k[1] - a.m[1]) * f - CP.mao, z = a.m[2] + (a.k[2] - a.m[2]) * f - m.z, h = Math.hypot(x, z); azd = Math.atan2(x, z) + Math.sin(m.fa * 1.7) * .13; eld = lim(Math.atan2(y, h), .15, 1.1) + Math.cos(m.fa * 1.3) * .05; Ld = lim(Math.hypot(h, y) * 1.2, CP.lmin + 2, CP.lmax); forte = m.dif; }
    const x = vira(azd - k.az) * Math.cos(k.el), y = eld - k.el, dd = Math.hypot(x, y), de = vira(Math.atan2(x, y) - k.th), longe = dd > .05; m.mn -= dt; if (m.mn < 0) { m.mn = 5 + R() * 8; if (R() < .6) k.m = { t: a && R() < .6 ? 'c' : 'l', u: 0, d: R() < .5 ? -1 : 1 }; }
    andaPipa(k, { a: longe ? lim(de * 1.5, -1, 1) : 0, p: k.L > Ld + 2 ? forte : k.L < Ld - 2 ? -.75 : longe ? forte * .6 : 0 }, dt, vz);
  }
  return {
    S, get suja() { const x = suja; suja = false; return x; },
    // E empinar ou recolher, X recolher, M manobra, J pegar pipa caida
    evento(id, t, a) { const j = S.j[id] ||= (toca(), nova());
      if (t === 'E' || t === 'X') { if (j.up) { j.up = 0; hp.delete(id); toca(); } else if (t === 'E' && S.f !== 'fim' && agora >= j.vt) { j.up = 1; j.h = 100; hp.set(id, 100); novo.set(id, agora + CP.novo * 1000); toca(); } }
      else if (t === 'M' && j.up && S.f === 'acao' && typeof a === 'string' && Object.hasOwn(MANO, a)) { const u = ult.get(id) || { t: 0, m: '', n: 0 }; if (agora - u.t < 800) return; u.n = u.m === a ? u.n + 1 : 1; u.m = a; u.t = agora; ult.set(id, u); const p = u.n > 2 ? 0 : MANO[a][1]; diz('m', id, a, p); if (p) pontos(id, p); } // repetir a mesma nao vale
      else if (t === 'J') { const c = S.ca.find(c => c.n === a), q = pos.get(id); if (!c || !q || agora < c.tp || Math.hypot(q[0] - c.fx, q[2] - c.fz) > 9) return; S.ca = S.ca.filter(o => o !== c); diz('j', id, c.i); pontos(id, CP.pega); }
    },
    passo(jog, ag) { agora = ag; const dt = ant ? lim((ag - ant) / 1000, 0, .2) : 0; ant = ag; pos.clear();
      for (const [i, d] of jog) { if (!S.j[i]) { S.j[i] = nova(); toca(); } if (typeof d?.c === 'number') roupa.set(i, d.c); if (Number.isFinite(d?.x) && Number.isFinite(d?.z)) pos.set(i, [d.x, Number.isFinite(d.y) ? lim(d.y, -2, 20) : .1, d.z]); }
      for (const i of Object.keys(S.j)) if (!ehBot(i) && !jog.has(i)) { delete S.j[i]; roupa.delete(i); hp.delete(i); ult.delete(i); pos.delete(i); novo.delete(i); toca(); }
      if (!jog.size) return;
      if (S.f === 'livre') comeca(); else if (S.f === 'fim') { if (agora >= S.T) comeca(); } else if (S.T && agora >= S.T) acaba('');
      const no = [...jog.keys()].filter(i => S.j[i].up).length, quer = praca ? no ? Math.max(0, 3 - no) : 0 : Math.max(0, CP.alvo - jog.size); while (M.size < quer) poeBot(); if (M.size > quer && (!praca || !no)) tiraBot([...M.keys()].pop()); else if (M.size > quer) { const i = [...M.keys()].find(i => !S.j[i].up); if (i) tiraBot(i); }
      for (const i in S.j) if (ehBot(i) && !M.has(i)) tiraBot(i); // sobrou de quem comandava antes
      // pipas no ar: m mao, k pipa, f tensao
      const P = new Map(); for (const [i, d] of jog) { const q = d?.pi, h = pos.get(i); if (!S.j[i].up || !h || !Array.isArray(q) || q.length < 5 || !q.every(Number.isFinite)) continue; const m = [h[0], h[1] + CP.mao, h[2]]; if (Math.hypot(q[0] - m[0], q[1] - m[1], q[2] - m[2]) > CP.lmax + 8) continue; P.set(i, { m, k: q.slice(0, 3), f: lim(q[3], 0, 2.4) }); }
      for (const [i, m] of M) if (S.j[i].up && m.k) P.set(i, { m: [m.x, CP.mao + .1, m.z], k: ondePipa(m.k, m.x, CP.mao + .1, m.z), f: tensao(m.k) * (.55 + .4 * m.dif) });
      for (const [i, m] of M) cerebro(i, m, dt, P);
      const tc = [], L = [...P], dano = new Map(); if (S.f === 'acao') for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const [i, p] = L[a], [o, q] = L[b]; if (ehBot(i) && ehBot(o) && R() < .5) continue; const [d, s, t] = cruza(p.m, p.k, q.m, q.k); if (d > CP.perto || s < .08 || t < .08 || agora < (novo.get(i) || 0) || agora < (novo.get(o) || 0)) continue; // quem acabou de subir esta protegido
        tc.push([i, o, r1(p.m[0] + (p.k[0] - p.m[0]) * s), r1(p.m[1] + (p.k[1] - p.m[1]) * s), r1(p.m[2] + (p.k[2] - p.m[2]) * s)]); const da = (f, g) => 17 * (.08 + g) / (.55 + .45 * f) * dt; for (const [v, w, x] of [[i, o, da(p.f, q.f)], [o, i, da(q.f, p.f)]]) { const u = dano.get(v) || [0, w]; u[0] += x; u[1] = w; dano.set(v, u); } }
      if (tc.length || S.tc.length) { S.tc = tc.slice(0, 5); toca(); }
      for (const [i] of L) { const j = S.j[i], h = hp.get(i) ?? 100, u = dano.get(i), n = u ? h - u[0] : Math.min(100, h + 3.5 * dt); hp.set(i, n); const q = Math.max(0, Math.ceil(n)); if (q !== j.h) { j.h = q; toca(); } }
      const mortos = [...dano].filter(([i]) => hp.get(i) <= 0).sort((a, b) => hp.get(a[0]) - hp.get(b[0])); for (const [i, u] of mortos) if (S.j[u[1]]?.up || ehBot(i) === ehBot(u[1])) corta(i, u[1], P.get(i).k); else hp.set(i, 4); // os dois acabando juntos: cai so o mais gasto
      const c0 = S.ca.length; if (c0 && S.ca.some(c => agora > c.tp + CP.some * 1000)) { S.ca = S.ca.filter(c => agora <= c.tp + CP.some * 1000); toca(); }
      if (M.size && agora - pub > 85) { pub = agora; const o = {}; for (const [i, m] of M) { const j = S.j[i]; if (j.up && m.k) { const q = ondePipa(m.k, m.x, CP.mao + .1, m.z); o[i] = [m.x, m.z, r2(vira(m.k.az)), r1(q[0]), r1(q[1]), r1(q[2]), r2(tensao(m.k)), r2(m.k.th)]; } else o[i] = [m.x, m.z, r2(vz)]; } S.o = o; toca(); } else if (!M.size && Object.keys(S.o).length) { S.o = {}; toca(); }
    }
  };
}
